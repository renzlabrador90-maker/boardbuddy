const router = require('express').Router();
const pool = require('../config/db');
const { requireAuth, requireRole } = require('../middleware/auth');
router.use(requireAuth);
router.use((req, _res, next) => { req.body = req.body || {}; next(); });
const landlord = requireRole('landlord');
function fail(message, status = 400) { const error = new Error(message); error.status = status; throw error; }
function text(value, max, required = false) {
  if (typeof value !== 'string' || value.trim().length > max || (required && !value.trim())) fail('Please complete the fields within their length limits.');
  return value.trim();
}
function photo(value) {
  if (!value) return null;
  if (typeof value !== 'string' || value.length > 2800000) fail('Choose a JPEG or PNG photo under 2 MB.');
  const match = /^data:image\/(png|jpeg);base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
  if (!match) fail('Choose a JPEG or PNG photo.');
  const bytes = Buffer.from(match[2], 'base64');
  const valid = match[1] === 'png' ? bytes.subarray(0,8).equals(Buffer.from('89504e470d0a1a0a','hex')) : bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
  if (!valid || bytes.length > 2 * 1024 * 1024) fail('Choose a valid JPEG or PNG photo under 2 MB.');
  return value;
}
function money(value) {
  if (!/^\d{1,8}(\.\d{1,2})?$/.test(String(value))) fail('Enter a valid rent amount with up to two decimal places.');
  return Number(value);
}
function date(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || !Number.isFinite(Date.parse(value)) || new Date(value).toISOString().slice(0,10) !== value) fail('Enter a valid date.');
  return value;
}
async function invitationRecipient(db, value) {
  const recipient = text(value, 255, true).toLowerCase();
  if (recipient.includes('@') && !recipient.startsWith('@')) {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipient)) fail('Enter a valid tenant email or username.');
    const [users] = await db.execute('SELECT id, role FROM users WHERE email=? LIMIT 1', [recipient]);
    if (users.length && users[0].role !== 'tenant') fail('This account is not a tenant account.');
    return { tenantId: users[0]?.id || null, email: recipient };
  }
  const username = recipient.startsWith('@') ? recipient.slice(1) : recipient;
  if (!/^[a-z0-9_]{3,30}$/.test(username)) fail('Enter a valid tenant email or username.');
  const [users] = await db.execute('SELECT id, email, role FROM users WHERE username=? LIMIT 1', [username]);
  if (!users.length || users[0].role !== 'tenant') fail('No tenant account has this username.', 404);
  return { tenantId: users[0].id, email: users[0].email };
}
async function transaction(work) {
  const db = await pool.getConnection();
  try { await db.beginTransaction(); const result = await work(db); await db.commit(); return result; }
  catch (error) { await db.rollback(); throw error; }
  finally { db.release(); }
}
router.get('/profile', async (req,res) => {
  const [rows] = await pool.execute('SELECT u.full_name,u.phone,p.photo FROM users u LEFT JOIN user_profiles p ON p.user_id=u.id WHERE u.id=?',[req.user.id]);
  res.json(rows[0]);
});
router.get('/property-overview', async (req,res) => {
  if (req.user.role === 'landlord') {
    const [rows] = await pool.execute('SELECT COUNT(*) AS rooms,COALESCE(SUM(capacity),0) AS capacity,(SELECT COUNT(*) FROM room_assignments a JOIN rooms r2 ON r2.id=a.room_id WHERE r2.landlord_id=? AND a.move_out_date IS NULL) AS tenants,(SELECT COUNT(DISTINCT a.room_id) FROM room_assignments a JOIN rooms r3 ON r3.id=a.room_id WHERE r3.landlord_id=? AND a.move_out_date IS NULL) AS occupied FROM rooms WHERE landlord_id=?',[req.user.id,req.user.id,req.user.id]);
    return res.json(rows[0]);
  }
  const [rows] = await pool.execute('SELECT r.room_number FROM room_assignments a JOIN rooms r ON r.id=a.room_id WHERE a.tenant_id=? AND a.move_out_date IS NULL',[req.user.id]);
  res.json({room:rows[0]?.room_number || 'Unassigned'});
});
router.get('/dashboard-card-visuals', landlord, async (req,res) => {
  const [rooms]=await pool.execute('SELECT r.room_number,p.photo FROM rooms r LEFT JOIN room_photos p ON p.room_id=r.id WHERE r.landlord_id=? AND EXISTS(SELECT 1 FROM room_assignments a WHERE a.room_id=r.id AND a.move_out_date IS NULL) ORDER BY r.room_number,r.id LIMIT 3',[req.user.id]);
  const [tenants]=await pool.execute('SELECT u.id,u.full_name,p.photo FROM room_assignments a JOIN rooms r ON r.id=a.room_id JOIN users u ON u.id=a.tenant_id JOIN user_profiles p ON p.user_id=u.id WHERE r.landlord_id=? AND a.move_out_date IS NULL AND p.photo IS NOT NULL AND p.photo<>"" ORDER BY a.id DESC',[req.user.id]);
  res.set('Cache-Control','no-store').json({rooms,tenants});
});
router.put('/profile', async (req,res) => {
  const name = text(req.body.full_name,150,true), phone = text(req.body.phone,30), image = photo(req.body.photo);
  await transaction(async db => {
    await db.execute('UPDATE users SET full_name=?,phone=? WHERE id=?',[name,phone,req.user.id]);
    await db.execute('INSERT INTO user_profiles(user_id,photo) VALUES (?,?) ON DUPLICATE KEY UPDATE photo=VALUES(photo)',[req.user.id,image]);
  });
  res.json({ message:'Profile saved.' });
});
router.get('/property', landlord, async (req,res) => {
  const [rows] = await pool.execute('SELECT * FROM properties WHERE landlord_id=?',[req.user.id]); res.json(rows[0] || null);
});
router.put('/property', landlord, async (req,res) => {
  const b=req.body;
  await pool.execute('INSERT INTO properties(landlord_id,name,address,phone,house_rules,photo) VALUES (?,?,?,?,?,?) ON DUPLICATE KEY UPDATE name=VALUES(name),address=VALUES(address),phone=VALUES(phone),house_rules=VALUES(house_rules),photo=VALUES(photo)',[req.user.id,text(b.name,150,true),text(b.address,500,true),text(b.phone,30),text(b.house_rules,10000),photo(b.photo)]);
  res.json({message:'Property saved.'});
});
router.get('/rooms',landlord,async (req,res) => {
  const [rows]=await pool.execute('SELECT r.*,p.photo,(SELECT COUNT(*) FROM room_assignments a WHERE a.room_id=r.id AND a.move_out_date IS NULL) AS occupied,(SELECT COUNT(*) FROM tenant_invitations i WHERE i.room_id=r.id AND i.status="pending") AS reserved,(EXISTS(SELECT 1 FROM room_assignments a WHERE a.room_id=r.id) OR EXISTS(SELECT 1 FROM tenant_invitations i WHERE i.room_id=r.id) OR EXISTS(SELECT 1 FROM room_applications app WHERE app.room_id=r.id)) AS has_history FROM rooms r LEFT JOIN room_photos p ON p.room_id=r.id WHERE r.landlord_id=? ORDER BY r.room_number',[req.user.id]);
  const [photos]=await pool.execute('SELECT g.room_id,g.photo FROM room_gallery_photos g JOIN rooms r ON r.id=g.room_id WHERE r.landlord_id=? ORDER BY g.position,g.id',[req.user.id]);
  res.json(rows.map(room=>({...room,gallery:photos.filter(item=>item.room_id===room.id).map(item=>item.photo)})));
});
router.post('/rooms',landlord,async (req,res) => saveRoom(req,res));
router.put('/rooms/:id',landlord,async (req,res) => saveRoom(req,res));
router.delete('/rooms/:id',landlord,async (req,res) => {
  const roomId=Number(req.params.id);
  if (!Number.isSafeInteger(roomId) || roomId<1) fail('Room not found.',404);
  await transaction(async db => {
    const [rooms]=await db.execute('SELECT id FROM rooms WHERE id=? AND landlord_id=? FOR UPDATE',[roomId,req.user.id]);
    if (!rooms.length) fail('Room not found.',404);
    const [history]=await db.execute('SELECT (SELECT COUNT(*) FROM room_assignments WHERE room_id=?) AS assignments,(SELECT COUNT(*) FROM tenant_invitations WHERE room_id=?) AS invitations,(SELECT COUNT(*) FROM room_applications WHERE room_id=?) AS applications',[roomId,roomId,roomId]);
    if (Number(history[0].assignments)+Number(history[0].invitations)+Number(history[0].applications)>0) fail('This room has tenant, invitation, or application history and cannot be deleted.',409);
    await db.execute('DELETE FROM rooms WHERE id=? AND landlord_id=?',[roomId,req.user.id]);
  });
  res.json({message:'Room deleted.'});
});
async function saveRoom(req,res) {
  const b=req.body, number=text(b.room_number,30,true), rent=money(b.monthly_rent), image=photo(b.photo), capacity=Number(b.capacity);
  const description=text(b.description ?? '',3000), amenities=text(b.amenities ?? '',2000);
  if(b.gallery !== undefined && (!Array.isArray(b.gallery) || b.gallery.length>4)) fail('Choose up to four extra room photos.');
  const gallery=b.gallery?.map(photo);
  if(gallery?.some(item=>!item)) fail('Choose valid room photos.');
  if (!Number.isInteger(capacity)||capacity<1||capacity>255) fail('Capacity must be between 1 and 255.');
  const id=await transaction(async db => {
    const [property]=await db.execute('SELECT landlord_id FROM properties WHERE landlord_id=?',[req.user.id]);
    if (!property.length) fail('Save your boarding house settings first.');
    let id=req.params.id;
    if (id) {
      const [rooms]=await db.execute('SELECT id FROM rooms WHERE id=? AND landlord_id=? FOR UPDATE',[id,req.user.id]);
      if (!rooms.length) fail('Room not found.',404);
      const [count]=await db.execute('SELECT COUNT(*) AS n FROM room_assignments WHERE room_id=? AND move_out_date IS NULL',[id]);
      const [reserved]=await db.execute('SELECT COUNT(*) AS n FROM tenant_invitations WHERE room_id=? AND status="pending"',[id]);
      if (capacity<Number(count[0].n)+Number(reserved[0].n)) fail('Capacity cannot be lower than the number of current tenants and pending room offers.');
      await db.execute('UPDATE rooms SET room_number=?,capacity=?,monthly_rent=?,description=?,amenities=? WHERE id=?',[number,capacity,rent,description,amenities,id]);
    } else {
      const [result]=await db.execute('INSERT INTO rooms(landlord_id,room_number,capacity,monthly_rent,description,amenities) VALUES (?,?,?,?,?,?)',[req.user.id,number,capacity,rent,description,amenities]); id=result.insertId;
    }
    await db.execute('INSERT INTO room_photos(room_id,photo) VALUES (?,?) ON DUPLICATE KEY UPDATE photo=VALUES(photo)',[id,image]);
    if(gallery){
      await db.execute('DELETE FROM room_gallery_photos WHERE room_id=?',[id]);
      for(const [position,item] of gallery.entries()) await db.execute('INSERT INTO room_gallery_photos(room_id,photo,position) VALUES (?,?,?)',[id,item,position]);
    }
    return id;
  }); res.json({id,message:'Room saved.'});
}
router.get('/tenants',landlord,async (req,res) => {
  const [tenants]=await pool.execute('SELECT a.id,a.room_id,u.full_name,u.username,u.email,u.phone,(SELECT p.photo FROM user_profiles p WHERE p.user_id=u.id) AS photo,r.room_number,DATE_FORMAT(a.move_in_date,"%Y-%m-%d") AS move_in_date,d.agreed_rent FROM room_assignments a JOIN users u ON u.id=a.tenant_id JOIN rooms r ON r.id=a.room_id LEFT JOIN assignment_details d ON d.assignment_id=a.id WHERE r.landlord_id=? AND a.move_out_date IS NULL',[req.user.id]);
  const [invitations]=await pool.execute('SELECT i.*,u.username,p.photo,r.room_number FROM tenant_invitations i LEFT JOIN users u ON u.id=i.tenant_id LEFT JOIN user_profiles p ON p.user_id=u.id JOIN rooms r ON r.id=i.room_id WHERE r.landlord_id=? AND i.status="pending"',[req.user.id]); res.json({tenants,invitations});
});
router.get('/tenant-lookup',landlord,async (req,res) => {
  const entered = req.query.username;
  const username = typeof entered === 'string' ? entered.trim().toLowerCase().replace(/^@/, '') : '';
  if (!/^[a-z0-9_]{3,30}$/.test(username)) fail('Enter a valid tenant username.');
  const [tenants] = await pool.execute('SELECT u.username,p.photo FROM users u LEFT JOIN user_profiles p ON p.user_id=u.id WHERE u.username=? AND u.role="tenant" LIMIT 1',[username]);
  if (!tenants.length) fail('No tenant account has this username.',404);
  res.set('Cache-Control','no-store').json(tenants[0]);
});
router.post('/invitations',landlord,async (req,res) => {
  const b=req.body,start=date(b.move_in_date);
  if (!Number.isSafeInteger(Number(b.room_id)) || Number(b.room_id)<1) fail('Choose a room.');
  await transaction(async db => {
    const [rooms]=await db.execute('SELECT id,capacity,monthly_rent FROM rooms WHERE id=? AND landlord_id=? FOR UPDATE',[b.room_id,req.user.id]);
    if (!rooms.length) fail('Room not found.',404);
    const { tenantId, email } = await invitationRecipient(db, b.recipient ?? b.email);
    const [existing]=await db.execute('SELECT id FROM tenant_invitations WHERE room_id=? AND status="pending" AND (tenant_id=? OR email=?)',[b.room_id,tenantId,email]);
    if (existing.length) fail('This tenant already has a pending invitation for this room.',409);
    const [occupied]=await db.execute('SELECT COUNT(*) AS total FROM room_assignments WHERE room_id=? AND move_out_date IS NULL',[b.room_id]);
    const [reserved]=await db.execute('SELECT COUNT(*) AS total FROM tenant_invitations WHERE room_id=? AND status="pending"',[b.room_id]);
    if(Number(occupied[0].total)+Number(reserved[0].total)>=Number(rooms[0].capacity)) fail('This room has no available spaces.',409);
    await db.execute('INSERT INTO tenant_invitations(room_id,tenant_id,email,move_in_date,agreed_rent) VALUES (?,?,?,?,?)',[b.room_id,tenantId,email,start,rooms[0].monthly_rent]);
  }); res.status(201).json({message:'Invitation created. The tenant can accept it on their Profile page.'});
});
router.get('/tenancy',requireRole('tenant'),async (req,res) => {
  const [assignments]=await pool.execute('SELECT a.room_id,r.room_number,r.capacity,rp.photo,DATE_FORMAT(a.move_in_date,"%Y-%m-%d") AS move_in_date,d.agreed_rent,p.name,p.address,p.phone,p.house_rules FROM room_assignments a JOIN rooms r ON r.id=a.room_id LEFT JOIN room_photos rp ON rp.room_id=r.id LEFT JOIN properties p ON p.landlord_id=r.landlord_id LEFT JOIN assignment_details d ON d.assignment_id=a.id WHERE a.tenant_id=? AND a.move_out_date IS NULL',[req.user.id]);
  const [roommates]=assignments.length ? await pool.execute(`SELECT u.full_name,p.photo,DATE_FORMAT(a.move_in_date,'%Y-%m-%d') AS move_in_date
    FROM room_assignments a JOIN users u ON u.id=a.tenant_id
    LEFT JOIN user_profiles p ON p.user_id=u.id
    WHERE a.room_id=? AND a.tenant_id<>? AND a.move_out_date IS NULL
    ORDER BY u.full_name,u.id`,[assignments[0].room_id,req.user.id]) : [[]];
  const [invitations]=await pool.execute('SELECT i.id,i.agreed_rent,DATE_FORMAT(i.move_in_date,"%Y-%m-%d") AS move_in_date,r.room_number,p.name FROM tenant_invitations i JOIN rooms r ON r.id=i.room_id JOIN properties p ON p.landlord_id=r.landlord_id WHERE i.status="pending" AND (i.tenant_id=? OR (i.tenant_id IS NULL AND i.email=?))',[req.user.id,req.user.email]);
  const assignment=assignments[0] || null;
  if (assignment) delete assignment.room_id;
  res.json({assignment,roommates,invitations});
});
router.post('/tenancy/move-out',requireRole('tenant'),async (req,res) => {
  const [result] = await pool.execute('UPDATE room_assignments SET move_out_date=CURRENT_DATE() WHERE tenant_id=? AND move_out_date IS NULL AND move_in_date<=CURRENT_DATE()',[req.user.id]);
  if (!result.affectedRows) fail('You do not have an active room to move out of today.',409);
  res.json({message:'Move-out recorded. Your room assignment has ended.'});
});
router.post('/invitations/:id/respond',requireRole('tenant'),async (req,res) => {
  const action=req.body.action;
  if (!['accepted','declined'].includes(action)) fail('Choose accept or decline.');
  await transaction(async db => {
    const [rows]=await db.execute('SELECT * FROM tenant_invitations WHERE id=? AND status="pending" AND (tenant_id=? OR (tenant_id IS NULL AND email=?)) FOR UPDATE',[req.params.id,req.user.id,req.user.email]);
    if (!rows.length) fail('Invitation is no longer available.',404);
    const invite=rows[0];
    if (action==='accepted') {
      const [rooms]=await db.execute('SELECT capacity FROM rooms WHERE id=? FOR UPDATE',[invite.room_id]);
      const [count]=await db.execute('SELECT COUNT(*) AS n FROM room_assignments WHERE room_id=? AND move_out_date IS NULL',[invite.room_id]);
      if (count[0].n>=rooms[0].capacity) fail('This room is full. Please contact the landlord.',409);
      const [result]=await db.execute('INSERT INTO room_assignments(tenant_id,room_id,move_in_date) VALUES (?,?,?)',[req.user.id,invite.room_id,invite.move_in_date]);
      await db.execute('INSERT INTO assignment_details(assignment_id,agreed_rent) VALUES (?,?)',[result.insertId,invite.agreed_rent]);
    }
    await db.execute('UPDATE tenant_invitations SET status=? WHERE id=?',[action,invite.id]);
  }); res.json({message:`Invitation ${action}.`});
});
router.post('/invitations/:id/cancel',landlord,async (req,res) => {
  const [result]=await pool.execute('UPDATE tenant_invitations i JOIN rooms r ON r.id=i.room_id SET i.status="cancelled" WHERE i.id=? AND r.landlord_id=? AND i.status="pending"',[req.params.id,req.user.id]);
  if (!result.affectedRows) fail('Invitation not found.',404); res.json({message:'Invitation cancelled.'});
});
router.post('/tenants/:id/move-out',landlord,async (req,res) => {
  const end=date(req.body.move_out_date);
  const [today] = await pool.query('SELECT DATE_FORMAT(CURRENT_DATE(), "%Y-%m-%d") AS today');
  if (end > today[0].today) fail('Move-out cannot be in the future. Record it when the tenant leaves.');
  const [result]=await pool.execute('UPDATE room_assignments a JOIN rooms r ON r.id=a.room_id SET a.move_out_date=? WHERE a.id=? AND r.landlord_id=? AND a.move_out_date IS NULL AND a.move_in_date<=?',[end,req.params.id,req.user.id,end]);
  if (!result.affectedRows) fail('Check the assignment and move-out date.'); res.json({message:'Move-out recorded.'});
});
router.use((error,_req,res,_next) => {
  if (error.code==='ER_DUP_ENTRY') return res.status(409).json({message:'This room number already exists, or the tenant already has an active room.'});
  if (error.code==='ER_ROW_IS_REFERENCED_2' || error.code==='ER_ROW_IS_REFERENCED') return res.status(409).json({message:'This room has related records and cannot be deleted.'});
  if (error.status) return res.status(error.status).json({message:error.message});
  console.error('Property API:',error.code || error.message); res.status(500).json({message:'Unable to save or load details. Check the database setup and try again.'});
});
module.exports=router;
