const router = require('express').Router();
const pool = require('../config/db');
const { requireAuth, requireRole } = require('../middleware/auth');

router.use(requireAuth);
const tenant = requireRole('tenant');
const landlord = requireRole('landlord');
const statuses = ['Approved', 'Rejected', 'Additional Information Required'];
const activeRoomMessage = 'You currently have an active room assignment. Please complete the move-out process before applying for another room.';

function fail(message, status = 400) { throw Object.assign(new Error(message), { status }); }
function id(value) { const number = Number(value); if (!Number.isSafeInteger(number) || number < 1) fail('Application not found.', 404); return number; }
function field(value, max, label, required = true) {
  const cleaned = typeof value === 'string' ? value.trim() : '';
  if ((required && !cleaned) || cleaned.length > max) fail(`Enter a valid ${label}.`);
  return cleaned;
}
function email(value) {
  const cleaned = field(value ?? '', 255, 'email address', false).toLowerCase();
  if (cleaned && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) fail('Enter a valid email address.');
  return cleaned || null;
}
function document(value, required = true) {
  if (!value && !required) return null;
  if (typeof value !== 'string' || value.length > 2800000) fail('Choose a JPEG, PNG, or PDF ID under 2 MB.');
  const match = /^data:(image\/jpeg|image\/png|application\/pdf);base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
  if (!match) fail('Choose a JPEG, PNG, or PDF ID.');
  const bytes = Buffer.from(match[2], 'base64');
  const valid = match[1] === 'image/png' ? bytes.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'))
    : match[1] === 'image/jpeg' ? bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255
    : bytes.subarray(0, 5).toString() === '%PDF-';
  if (!valid || bytes.length === 0 || bytes.length > 2 * 1024 * 1024) fail('Choose a valid JPEG, PNG, or PDF ID under 2 MB.');
  return { value, type: match[1] };
}
function date(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || !Number.isFinite(Date.parse(value)) || new Date(value).toISOString().slice(0, 10) !== value) fail('Choose a valid move-in date.');
  return value;
}
async function transaction(work) {
  const db = await pool.getConnection();
  try { await db.beginTransaction(); const result = await work(db); await db.commit(); return result; }
  catch (error) { await db.rollback(); throw error; }
  finally { db.release(); }
}
async function availability(db, roomId) {
  const [rooms] = await db.execute(`SELECT r.id,r.room_number,r.capacity,r.monthly_rent,r.landlord_id,p.name AS property_name
    FROM rooms r JOIN properties p ON p.landlord_id=r.landlord_id WHERE r.id=? FOR UPDATE`, [roomId]);
  if (!rooms.length) fail('Room not found.', 404);
  const [occupied] = await db.execute('SELECT COUNT(*) AS total FROM room_assignments WHERE room_id=? AND move_out_date IS NULL', [roomId]);
  const [reserved] = await db.execute('SELECT COUNT(*) AS total FROM tenant_invitations WHERE room_id=? AND status="pending"', [roomId]);
  return { ...rooms[0], spaces: Number(rooms[0].capacity) - Number(occupied[0].total) - Number(reserved[0].total) };
}

router.get('/rooms', tenant, async (_req, res) => {
  const [rooms] = await pool.query(`SELECT r.id,r.room_number,r.capacity,r.monthly_rent,r.description,r.amenities,p.name AS property_name,p.address,rp.photo,
    (SELECT COUNT(*) FROM room_assignments a WHERE a.room_id=r.id AND a.move_out_date IS NULL) AS occupied,
    (SELECT COUNT(*) FROM tenant_invitations i WHERE i.room_id=r.id AND i.status="pending") AS reserved
    FROM rooms r JOIN properties p ON p.landlord_id=r.landlord_id LEFT JOIN room_photos rp ON rp.room_id=r.id ORDER BY p.name,r.room_number`);
  const [gallery] = await pool.query('SELECT room_id,photo FROM room_gallery_photos ORDER BY room_id,position,id');
  res.json(rooms.map(room => {
    const spaces = Math.max(0, Number(room.capacity) - Number(room.occupied) - Number(room.reserved));
    return { ...room, available_spaces: spaces,
      availability_status: spaces ? Number(room.occupied) ? 'Partly occupied' : 'Available' : Number(room.reserved) ? 'Reserved' : 'Full',
      photos: [room.photo, ...gallery.filter(item => item.room_id === room.id).map(item => item.photo)].filter(Boolean) };
  }));
});

router.get('/mine', tenant, async (req, res) => {
  const [rows] = await pool.execute(`SELECT a.id,a.status,a.full_name,a.contact_number,a.email,a.notes,a.landlord_message,a.created_at,a.updated_at,a.reviewed_at,
    r.room_number,r.monthly_rent,rp.photo,p.name AS property_name,i.status AS invitation_status
    FROM room_applications a JOIN rooms r ON r.id=a.room_id JOIN properties p ON p.landlord_id=r.landlord_id
    LEFT JOIN room_photos rp ON rp.room_id=r.id LEFT JOIN tenant_invitations i ON i.id=a.invitation_id
    WHERE a.tenant_id=? ORDER BY a.created_at DESC,a.id DESC`, [req.user.id]);
  res.json(rows);
});

router.get('/eligibility', tenant, async (req, res) => {
  const [rows] = await pool.execute('SELECT id FROM room_assignments WHERE tenant_id=? AND move_out_date IS NULL LIMIT 1', [req.user.id]);
  res.set('Cache-Control', 'no-store').json({ can_apply: rows.length === 0, message: rows.length ? activeRoomMessage : '' });
});

router.get('/landlord', landlord, async (req, res) => {
  const [rows] = await pool.execute(`SELECT a.id,a.status,a.full_name,a.contact_number,a.created_at,a.updated_at,a.reviewed_at,a.landlord_message,
    r.room_number,r.monthly_rent,p.name AS property_name,up.photo AS applicant_photo
    FROM room_applications a JOIN rooms r ON r.id=a.room_id JOIN properties p ON p.landlord_id=r.landlord_id
    LEFT JOIN user_profiles up ON up.user_id=a.tenant_id WHERE r.landlord_id=? ORDER BY (a.status='Pending') DESC,a.created_at DESC,a.id DESC`, [req.user.id]);
  res.json(rows);
});

router.get('/notifications', async (req, res) => {
  const [rows] = await pool.execute(`SELECT n.id,n.application_id,n.message,n.read_at,n.created_at,r.room_number
    FROM application_notifications n JOIN room_applications a ON a.id=n.application_id JOIN rooms r ON r.id=a.room_id
    WHERE n.recipient_id=? ORDER BY n.created_at DESC,n.id DESC LIMIT 20`, [req.user.id]);
  res.json(rows);
});
router.patch('/notifications/:id/read', async (req, res) => {
  const [result] = await pool.execute('UPDATE application_notifications SET read_at=CURRENT_TIMESTAMP WHERE id=? AND recipient_id=? AND read_at IS NULL', [id(req.params.id), req.user.id]);
  if (!result.affectedRows) fail('Notification not found.', 404);
  res.json({ message: 'Notification read.' });
});

router.get('/:id', async (req, res) => {
  const [rows] = await pool.execute(`SELECT a.id,a.room_id,a.tenant_id,a.full_name,a.contact_number,a.email,a.valid_id,a.valid_id_type,a.notes,a.status,a.landlord_message,a.created_at,a.updated_at,a.reviewed_at,
    r.room_number,r.monthly_rent,p.name AS property_name
    FROM room_applications a JOIN rooms r ON r.id=a.room_id JOIN properties p ON p.landlord_id=r.landlord_id
    WHERE a.id=? AND (a.tenant_id=? OR r.landlord_id=?) LIMIT 1`, [id(req.params.id), req.user.id, req.user.id]);
  if (!rows.length) fail('Application not found.', 404);
  res.set('Cache-Control', 'no-store').json(rows[0]);
});

router.post('/', tenant, async (req, res) => {
  const body = req.body || {};
  const roomId = id(body.room_id);
  const fullName = field(body.full_name, 150, 'full name');
  const phone = field(body.contact_number, 30, 'contact number');
  const applicantEmail = email(body.email);
  const notes = field(body.notes ?? '', 2000, 'notes', false);
  const validId = document(body.valid_id);
  const applicationId = await transaction(async db => {
    const room = await availability(db, roomId);
    if (room.spaces <= 0) fail('This room has no available spaces.', 409);
    const [active] = await db.execute('SELECT id FROM room_assignments WHERE tenant_id=? AND move_out_date IS NULL LIMIT 1', [req.user.id]);
    if (active.length) fail(activeRoomMessage, 409);
    const [existing] = await db.execute('SELECT id FROM room_applications WHERE tenant_id=? AND room_id=? AND status IN ("Pending","Approved","Additional Information Required") LIMIT 1', [req.user.id, roomId]);
    if (existing.length) fail('You already have an active application for this room.', 409);
    const [result] = await db.execute(`INSERT INTO room_applications(room_id,tenant_id,full_name,contact_number,email,valid_id,valid_id_type,notes)
      VALUES (?,?,?,?,?,?,?,?)`, [roomId, req.user.id, fullName, phone, applicantEmail, validId.value, validId.type, notes]);
    await db.execute('INSERT INTO application_notifications(application_id,recipient_id,message) VALUES (?,?,?)', [result.insertId, room.landlord_id, `${fullName} applied for Room ${room.room_number}.`]);
    return result.insertId;
  });
  res.status(201).json({ id: applicationId, status: 'Pending', message: 'Your application was sent to the landlord for review.' });
});

router.put('/:id', tenant, async (req, res) => {
  const body = req.body || {};
  const fullName = field(body.full_name, 150, 'full name');
  const phone = field(body.contact_number, 30, 'contact number');
  const applicantEmail = email(body.email);
  const notes = field(body.notes ?? '', 2000, 'notes', false);
  const newId = body.valid_id ? document(body.valid_id) : null;
  await transaction(async db => {
    const [rows] = await db.execute(`SELECT a.id,a.room_id,r.landlord_id,r.room_number FROM room_applications a
      JOIN rooms r ON r.id=a.room_id WHERE a.id=? AND a.tenant_id=? AND a.status="Pending" FOR UPDATE`, [id(req.params.id), req.user.id]);
    if (!rows.length) fail('Only your pending applications can be edited.', 409);
    const application = rows[0];
    await db.execute(`UPDATE room_applications SET full_name=?,contact_number=?,email=?,notes=?,
      valid_id=COALESCE(?,valid_id),valid_id_type=COALESCE(?,valid_id_type) WHERE id=?`,
    [fullName, phone, applicantEmail, notes, newId?.value ?? null, newId?.type ?? null, application.id]);
    await db.execute('INSERT INTO application_notifications(application_id,recipient_id,message) VALUES (?,?,?)',
      [application.id, application.landlord_id, `${fullName} edited their application for Room ${application.room_number}.`]);
  });
  res.json({ message: 'Your application was updated.' });
});

router.delete('/:id', tenant, async (req, res) => {
  await transaction(async db => {
    const [rows] = await db.execute('SELECT id FROM room_applications WHERE id=? AND tenant_id=? AND status="Pending" FOR UPDATE',
      [id(req.params.id), req.user.id]);
    if (!rows.length) fail('Only your pending applications can be deleted.', 409);
    await db.execute('DELETE FROM room_applications WHERE id=?', [rows[0].id]);
  });
  res.json({ message: 'Your pending application was deleted.' });
});

router.put('/:id/resubmit', tenant, async (req, res) => {
  const body = req.body || {};
  const fullName = field(body.full_name, 150, 'full name');
  const phone = field(body.contact_number, 30, 'contact number');
  const applicantEmail = email(body.email);
  const notes = field(body.notes ?? '', 2000, 'notes', false);
  const newId = body.valid_id ? document(body.valid_id) : null;
  await transaction(async db => {
    const [rows] = await db.execute(`SELECT a.id,r.landlord_id,r.room_number FROM room_applications a JOIN rooms r ON r.id=a.room_id
      WHERE a.id=? AND a.tenant_id=? AND a.status="Additional Information Required" FOR UPDATE`, [id(req.params.id), req.user.id]);
    if (!rows.length) fail('This application cannot be updated.', 404);
    const [active] = await db.execute('SELECT id FROM room_assignments WHERE tenant_id=? AND move_out_date IS NULL LIMIT 1', [req.user.id]);
    if (active.length) fail(activeRoomMessage, 409);
    await db.execute(`UPDATE room_applications SET full_name=?,contact_number=?,email=?,notes=?,valid_id=COALESCE(?,valid_id),valid_id_type=COALESCE(?,valid_id_type),status="Pending",landlord_message=NULL,reviewed_at=NULL WHERE id=?`,
      [fullName, phone, applicantEmail, notes, newId?.value ?? null, newId?.type ?? null, rows[0].id]);
    await db.execute('INSERT INTO application_notifications(application_id,recipient_id,message) VALUES (?,?,?)', [rows[0].id, rows[0].landlord_id, `${fullName} updated their application for Room ${rows[0].room_number}.`]);
  });
  res.json({ message: 'Your updated application was sent to the landlord.' });
});

router.patch('/:id/review', landlord, async (req, res) => {
  const status = req.body?.status;
  if (!statuses.includes(status)) fail('Choose an application decision.');
  const message = field(req.body?.message ?? '', 2000, 'message', status === 'Additional Information Required');
  const moveIn = status === 'Approved' ? date(req.body?.move_in_date) : null;
  await transaction(async db => {
    const [rows] = await db.execute(`SELECT a.id,a.tenant_id,a.full_name,a.status,a.room_id,r.room_number,r.monthly_rent
      FROM room_applications a JOIN rooms r ON r.id=a.room_id WHERE a.id=? AND r.landlord_id=? FOR UPDATE`, [id(req.params.id), req.user.id]);
    if (!rows.length) fail('Application not found.', 404);
    const application = rows[0];
    if (application.status !== 'Pending') fail('Only pending applications can be reviewed.', 409);
    let invitationId = null;
    if (status === 'Approved') {
      const room = await availability(db, application.room_id);
      if (room.spaces <= 0) fail('This room has no available spaces.', 409);
      const [active] = await db.execute('SELECT id FROM room_assignments WHERE tenant_id=? AND move_out_date IS NULL LIMIT 1', [application.tenant_id]);
      if (active.length) fail('This tenant already has an assigned room.', 409);
      const [offers] = await db.execute('SELECT id FROM tenant_invitations WHERE tenant_id=? AND status="pending" LIMIT 1', [application.tenant_id]);
      if (offers.length) fail('This tenant already has a pending room invitation.', 409);
      const [user] = await db.execute('SELECT email FROM users WHERE id=?', [application.tenant_id]);
      const [offer] = await db.execute('INSERT INTO tenant_invitations(room_id,tenant_id,email,move_in_date,agreed_rent) VALUES (?,?,?,?,?)',
        [application.room_id, application.tenant_id, user[0].email, moveIn, application.monthly_rent]);
      invitationId = offer.insertId;
    }
    await db.execute('UPDATE room_applications SET status=?,landlord_message=?,reviewed_at=CURRENT_TIMESTAMP,invitation_id=? WHERE id=?', [status, message || null, invitationId, application.id]);
    await db.execute('UPDATE application_notifications SET read_at=CURRENT_TIMESTAMP WHERE application_id=? AND recipient_id=? AND read_at IS NULL', [application.id, req.user.id]);
    const notification = status === 'Approved' ? `Your application for Room ${application.room_number} was approved. Accept the room offer on your Profile page.`
      : status === 'Rejected' ? `Your application for Room ${application.room_number} was rejected.`
      : `The landlord needs more information for your Room ${application.room_number} application.`;
    await db.execute('INSERT INTO application_notifications(application_id,recipient_id,message) VALUES (?,?,?)', [application.id, application.tenant_id, notification]);
  });
  res.json({ message: `Application marked ${status}.` });
});

router.use((error, _req, res, _next) => {
  if (error.status) return res.status(error.status).json({ message: error.message });
  console.error('Applications API:', error.code || error.message);
  res.status(500).json({ message: 'Unable to load or save applications. Please try again.' });
});

module.exports = router;
