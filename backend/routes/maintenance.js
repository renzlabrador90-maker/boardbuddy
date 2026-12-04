const router = require('express').Router();
const pool = require('../config/db');
const { requireAuth, requireRole } = require('../middleware/auth');

router.use(requireAuth);
const landlord = requireRole('landlord');
const tenant = requireRole('tenant');
const categories = ['Plumbing', 'Electrical', 'Furniture', 'Appliance', 'Other'];
const statuses = ['Pending', 'In Progress', 'Completed'];

function fail(message, status = 400) { throw Object.assign(new Error(message), { status }); }
function id(value) {
  const number = Number(value);
  if (!Number.isSafeInteger(number) || number < 1) fail('Request not found.', 404);
  return number;
}
function photo(value) {
  if (value == null) return null;
  if (typeof value !== 'string' || value.length > 2800000) fail('Choose a JPEG or PNG photo under 2 MB.');
  const match = /^data:image\/(png|jpeg);base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
  if (!match) fail('Choose a JPEG or PNG photo.');
  const bytes = Buffer.from(match[2], 'base64');
  const valid = match[1] === 'png'
    ? bytes.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'))
    : bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
  if (!valid || bytes.length > 2 * 1024 * 1024) fail('Choose a valid JPEG or PNG photo under 2 MB.');
  return value;
}

router.get('/', async (req, res) => {
  const where = req.user.role === 'landlord' ? 'r.landlord_id=?' : 'a.tenant_id=?';
  const [requests] = await pool.execute(`SELECT m.id,m.title,m.description,m.category,m.urgency,m.status,m.created_at,m.updated_at,
    r.room_number,u.full_name AS tenant_name,profile.photo AS tenant_photo,p.issue_photo,p.completion_photo
    FROM maintenance_requests m JOIN room_assignments a ON a.id=m.assignment_id
    JOIN rooms r ON r.id=a.room_id JOIN users u ON u.id=a.tenant_id
    LEFT JOIN user_profiles profile ON profile.user_id=u.id
    LEFT JOIN maintenance_request_photos p ON p.request_id=m.id
    WHERE ${where} ORDER BY m.created_at DESC,m.id DESC`, [req.user.id]);
  if (!requests.length) return res.json({ requests });
  const [comments] = await pool.execute(`SELECT c.id,c.request_id,c.body,c.created_at,u.full_name AS author,profile.photo
    FROM maintenance_comments c JOIN maintenance_requests m ON m.id=c.request_id
    JOIN room_assignments a ON a.id=m.assignment_id JOIN rooms r ON r.id=a.room_id
    JOIN users u ON u.id=c.tenant_id LEFT JOIN user_profiles profile ON profile.user_id=u.id
    WHERE ${where} ORDER BY c.created_at,c.id`, [req.user.id]);
  res.json({ requests: requests.map(request => ({ ...request, comments: comments.filter(comment => comment.request_id === request.id) })) });
});

router.post('/', tenant, async (req, res) => {
  const body = req.body || {};
  const title = typeof body.title === 'string' ? body.title.trim() : '';
  const description = typeof body.description === 'string' ? body.description.trim() : '';
  if (!title || title.length > 150 || !description || description.length > 5000 || !categories.includes(body.category) || !['Normal', 'Urgent'].includes(body.urgency)) {
    fail('Add a title, details, issue type, and urgency.');
  }
  const issuePhoto = photo(body.issue_photo);
  const db = await pool.getConnection();
  try {
    await db.beginTransaction();
    const [assignments] = await db.execute('SELECT id FROM room_assignments WHERE tenant_id=? AND move_out_date IS NULL FOR UPDATE', [req.user.id]);
    if (!assignments.length) fail('You need an assigned room before sending a maintenance request.', 403);
    const [result] = await db.execute('INSERT INTO maintenance_requests(assignment_id,title,description,category,urgency) VALUES (?,?,?,?,?)', [assignments[0].id, title, description, body.category, body.urgency]);
    if (issuePhoto) await db.execute('INSERT INTO maintenance_request_photos(request_id,issue_photo) VALUES (?,?)', [result.insertId, issuePhoto]);
    await db.commit();
    res.status(201).json({ id: result.insertId, message: 'Maintenance request sent to your landlord.' });
  } catch (error) { await db.rollback(); throw error; }
  finally { db.release(); }
});

router.post('/:id/comments', tenant, async (req, res) => {
  const requestId = id(req.params.id);
  const body = typeof req.body?.body === 'string' ? req.body.body.trim() : '';
  if (!body || body.length > 1000) fail('Write a comment of up to 1,000 characters.');
  const [result] = await pool.execute(`INSERT INTO maintenance_comments(request_id,tenant_id,body)
    SELECT m.id,?,? FROM maintenance_requests m JOIN room_assignments a ON a.id=m.assignment_id
    WHERE m.id=? AND a.tenant_id=?`, [req.user.id, body, requestId, req.user.id]);
  if (!result.affectedRows) fail('Request not found.', 404);
  res.status(201).json({ id: result.insertId, message: 'Comment posted.' });
});

router.patch('/:id/status', landlord, async (req, res) => {
  const status = req.body?.status;
  if (!statuses.includes(status)) fail('Choose a valid request status.');
  const [result] = await pool.execute(`UPDATE maintenance_requests m
    JOIN room_assignments a ON a.id=m.assignment_id JOIN rooms r ON r.id=a.room_id
    SET m.status=? WHERE m.id=? AND r.landlord_id=?`, [status, id(req.params.id), req.user.id]);
  if (!result.affectedRows) fail('Request not found.', 404);
  res.json({ message: 'Maintenance status updated.' });
});

router.patch('/:id/completion-photo', landlord, async (req, res) => {
  const requestId = id(req.params.id);
  const completionPhoto = photo(req.body?.completion_photo);
  const db = await pool.getConnection();
  try {
    await db.beginTransaction();
    const [requests] = await db.execute(`SELECT m.status FROM maintenance_requests m
      JOIN room_assignments a ON a.id=m.assignment_id JOIN rooms r ON r.id=a.room_id
      WHERE m.id=? AND r.landlord_id=? FOR UPDATE`, [requestId, req.user.id]);
    if (!requests.length) fail('Request not found.', 404);
    if (requests[0].status !== 'Completed') fail('Mark the request Completed before adding a repair photo.');
    await db.execute(`INSERT INTO maintenance_request_photos(request_id,completion_photo) VALUES (?,?)
      ON DUPLICATE KEY UPDATE completion_photo=VALUES(completion_photo)`, [requestId, completionPhoto]);
    await db.commit();
    res.json({ message: completionPhoto ? 'Repair photo saved.' : 'Repair photo removed.' });
  } catch (error) { await db.rollback(); throw error; }
  finally { db.release(); }
});

router.use((error, _req, res, _next) => {
  if (error.status) return res.status(error.status).json({ message: error.message });
  console.error('Maintenance API:', error.code || error.message);
  res.status(500).json({ message: 'Unable to load or save maintenance requests. Please try again.' });
});

module.exports = router;
