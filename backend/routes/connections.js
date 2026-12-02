const router = require('express').Router();
const crypto = require('node:crypto');
const pool = require('../config/db');
const { requireAuth, requireRole } = require('../middleware/auth');
router.use(requireAuth);
const landlord = requireRole('landlord');
const tenant = requireRole('tenant');
router.get('/code', landlord, async (req,res) => {
  const [rows] = await pool.execute('SELECT code FROM property_join_codes WHERE landlord_id=?',[req.user.id]);
  res.json({code:rows[0]?.code || null});
});
router.post('/code', landlord, async (req,res) => {
  const [property] = await pool.execute('SELECT landlord_id FROM properties WHERE landlord_id=?',[req.user.id]);
  if (!property.length) return res.status(400).json({message:'Save your boarding house details first.'});
  const code=crypto.randomBytes(8).toString('hex').toUpperCase();
  await pool.execute('INSERT INTO property_join_codes(landlord_id,code) VALUES (?,?) ON DUPLICATE KEY UPDATE code=VALUES(code)',[req.user.id,code]);
  res.json({code});
});
router.get('/',async (req,res) => {
  const owner=req.user.role==='landlord';
  const [rows]=await pool.execute(`SELECT j.id,j.status,j.created_at,u.full_name,u.username,u.email,p.photo,h.name AS property_name FROM property_join_requests j JOIN users u ON u.id=j.tenant_id LEFT JOIN user_profiles p ON p.user_id=u.id JOIN properties h ON h.landlord_id=j.landlord_id WHERE j.${owner?'landlord_id':'tenant_id'}=? ORDER BY j.created_at DESC`,[req.user.id]);
  res.json(rows);
});
router.post('/',tenant,async (req,res) => {
  const code=String(req.body?.code || '').trim().toUpperCase();
  if (!/^[A-F0-9]{16}$/.test(code)) return res.status(400).json({message:'Enter a valid boarding house code.'});
  const [rows]=await pool.execute('SELECT landlord_id FROM property_join_codes WHERE code=?',[code]);
  if (!rows.length) return res.status(404).json({message:'Code not found. Ask your landlord for the current code.'});
  const [active]=await pool.execute('SELECT id FROM room_assignments WHERE tenant_id=? AND move_out_date IS NULL',[req.user.id]);
  if (active.length) return res.status(409).json({message:'You already have a room. Arrange your move-out before joining another property.'});
  await pool.execute('INSERT INTO property_join_requests(landlord_id,tenant_id) VALUES (?,?)',[rows[0].landlord_id,req.user.id]);
  res.status(201).json({message:'Request sent. Your landlord will review it.'});
});
router.post('/:id/respond',landlord,async (req,res) => {
  const {action,room_id,move_in_date,agreed_rent}=req.body || {};
  if (!['approved','declined'].includes(action)) return res.status(400).json({message:'Choose approve or decline.'});
  if(action==='approved' && (!Number.isSafeInteger(Number(room_id)) || Number(room_id)<1 || !/^\d{4}-\d{2}-\d{2}$/.test(move_in_date || '') || !Number.isFinite(Date.parse(move_in_date)) || new Date(move_in_date).toISOString().slice(0,10)!==move_in_date || !/^\d{1,8}(\.\d{1,2})?$/.test(String(agreed_rent)))) return res.status(400).json({message:'Choose a room, valid move-in date, and monthly rent.'});
  const db=await pool.getConnection();
  try {
    await db.beginTransaction();
    const [requests]=await db.execute('SELECT j.*,u.email FROM property_join_requests j JOIN users u ON u.id=j.tenant_id WHERE j.id=? AND j.landlord_id=? AND j.status="pending" FOR UPDATE',[req.params.id,req.user.id]);
    if(!requests.length){await db.rollback();return res.status(404).json({message:'Pending request not found.'});}
    if(action==='approved') {
      const [rooms]=await db.execute('SELECT id,capacity FROM rooms WHERE id=? AND landlord_id=? FOR UPDATE',[room_id,req.user.id]);
      if(!rooms.length){await db.rollback();return res.status(404).json({message:'Room not found.'});}
      const [counts]=await db.execute('SELECT COUNT(*) AS n FROM room_assignments WHERE room_id=? AND move_out_date IS NULL',[room_id]);
        const [reserved]=await db.execute('SELECT COUNT(*) AS n FROM tenant_invitations WHERE room_id=? AND status="pending"',[room_id]);
        if(Number(counts[0].n)+Number(reserved[0].n)>=Number(rooms[0].capacity)){await db.rollback();return res.status(409).json({message:'This room has no available spaces.'});}
      const [active]=await db.execute('SELECT id FROM room_assignments WHERE tenant_id=? AND move_out_date IS NULL',[requests[0].tenant_id]);
      if(active.length){await db.rollback();return res.status(409).json({message:'This tenant already has an active room.'});}
      const [pending]=await db.execute('SELECT id FROM tenant_invitations WHERE room_id=? AND status="pending" AND (tenant_id=? OR email=?)',[room_id,requests[0].tenant_id,requests[0].email]);
      if(pending.length){await db.rollback();return res.status(409).json({message:'This tenant already has a pending invitation to this room.'});}
      await db.execute('INSERT INTO tenant_invitations(room_id,tenant_id,email,move_in_date,agreed_rent) VALUES (?,?,?,?,?)',[room_id,requests[0].tenant_id,requests[0].email,move_in_date,agreed_rent]);
    }
    await db.execute('UPDATE property_join_requests SET status=? WHERE id=?',[action,req.params.id]);
    await db.commit();res.json({message:action==='approved'?'Approved. The tenant can now accept the room and rent on their Profile page.':'Request declined.'});
  } catch(error){await db.rollback();throw error;} finally {db.release();}
});
router.get('/past',landlord,async (req,res) => {
  const [rows]=await pool.execute('SELECT a.id,u.full_name,u.username,u.email,p.photo,r.room_number,DATE_FORMAT(a.move_in_date,"%Y-%m-%d") AS move_in_date,DATE_FORMAT(a.move_out_date,"%Y-%m-%d") AS move_out_date,d.agreed_rent FROM room_assignments a JOIN rooms r ON r.id=a.room_id JOIN users u ON u.id=a.tenant_id LEFT JOIN user_profiles p ON p.user_id=u.id LEFT JOIN assignment_details d ON d.assignment_id=a.id WHERE r.landlord_id=? AND a.move_out_date IS NOT NULL ORDER BY a.move_out_date DESC',[req.user.id]);res.json(rows);
});
function pastError(message,status) { return Object.assign(new Error(message),{status}); }
function validDate(value) { return typeof value==='string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0,10)===value; }
router.put('/past/:id',landlord,async (req,res) => {
  const {move_in_date,move_out_date,agreed_rent}=req.body || {};
  if(!validDate(move_in_date) || !validDate(move_out_date) || move_out_date<move_in_date) throw pastError('Enter valid stay dates. Move-out must be on or after move-in.',400);
  const [today]=await pool.query('SELECT DATE_FORMAT(CURRENT_DATE(), "%Y-%m-%d") AS date');
  if(move_out_date>today[0].date) throw pastError('Move-out cannot be in the future.',400);
  if(!/^\d{1,8}(\.\d{1,2})?$/.test(String(agreed_rent))) throw pastError('Enter a valid agreed rent.',400);
  const db=await pool.getConnection();
  try {
    await db.beginTransaction();
    const [rows]=await db.execute('SELECT a.id,a.tenant_id FROM room_assignments a JOIN rooms r ON r.id=a.room_id WHERE a.id=? AND r.landlord_id=? AND a.move_out_date IS NOT NULL FOR UPDATE',[req.params.id,req.user.id]);
    if(!rows.length) throw pastError('Past stay not found.',404);
    const [overlap]=await db.execute('SELECT id FROM room_assignments WHERE tenant_id=? AND id<>? AND move_in_date<=? AND (move_out_date IS NULL OR move_out_date>=?) LIMIT 1',[rows[0].tenant_id,req.params.id,move_out_date,move_in_date]);
    if(overlap.length) throw pastError('These dates overlap another stay for this tenant.',409);
    await db.execute('UPDATE room_assignments SET move_in_date=?,move_out_date=? WHERE id=?',[move_in_date,move_out_date,req.params.id]);
    await db.execute('INSERT INTO assignment_details(assignment_id,agreed_rent) VALUES (?,?) ON DUPLICATE KEY UPDATE agreed_rent=VALUES(agreed_rent)',[req.params.id,agreed_rent]);
    await db.commit();
    res.json({message:'Past stay updated.'});
  } catch(error) { await db.rollback(); throw error; } finally { db.release(); }
});
router.delete('/past/:id',landlord,async (req,res) => {
  const db=await pool.getConnection();
  try {
    await db.beginTransaction();
    const [rows]=await db.execute('SELECT a.id FROM room_assignments a JOIN rooms r ON r.id=a.room_id WHERE a.id=? AND r.landlord_id=? AND a.move_out_date IS NOT NULL FOR UPDATE',[req.params.id,req.user.id]);
    if(!rows.length) throw pastError('Past stay not found.',404);
    const [bills]=await db.execute('SELECT id FROM bills WHERE assignment_id=? LIMIT 1',[req.params.id]);
    const [requests]=await db.execute('SELECT id FROM maintenance_requests WHERE assignment_id=? LIMIT 1',[req.params.id]);
    if(bills.length || requests.length) throw pastError('This stay has bills or maintenance requests and cannot be deleted.',409);
    await db.execute('DELETE FROM assignment_details WHERE assignment_id=?',[req.params.id]);
    await db.execute('DELETE FROM room_assignments WHERE id=?',[req.params.id]);
    await db.commit();
    res.json({message:'Past stay deleted. The tenant account was kept.'});
  } catch(error) { await db.rollback(); throw error; } finally { db.release(); }
});
router.use((error,_req,res,_next)=>{if(error.status)return res.status(error.status).json({message:error.message});if(error.code==='ER_ROW_IS_REFERENCED_2')return res.status(409).json({message:'This stay is linked to other records and cannot be deleted.'});if(error.code==='ER_DUP_ENTRY')return res.status(409).json({message:'You already sent a request to this boarding house. Contact the landlord for an update.'});console.error('Connection API:',error.code);res.status(500).json({message:'Unable to process the request. Please try again.'});});
module.exports=router;
