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

router.get('/', async (req, res) => {
  const where = req.user.role === 'landlord' ? 'r.landlord_id=?' : 'a.tenant_id=?';
  const [requests] = await pool.execute(`SELECT m.id,m.title,m.description,m.category,m.urgency,m.status,m.created_at,m.updated_at,
    r.room_number,u.full_name AS tenant_name
    FROM maintenance_requests m JOIN room_assignments a ON a.id=m.assignment_id
    JOIN rooms r ON r.id=a.room_id JOIN users u ON u.id=a.tenant_id
    WHERE ${where} ORDER BY m.created_at DESC,m.id DESC`, [req.user.id]);
  res.json({ requests });
});

router.post('/', tenant, async (req, res) => {
  const body = req.body || {};
  const title = typeof body.title === 'string' ? body.title.trim() : '';
  const description = typeof body.description === 'string' ? body.description.trim() : '';
  if (!title || title.length > 150 || !description || description.length > 5000 || !categories.includes(body.category) || !['Normal', 'Urgent'].includes(body.urgency)) {
    fail('Add a title, details, issue type, and urgency.');
  }
  const [assignments] = await pool.execute('SELECT id FROM room_assignments WHERE tenant_id=? AND move_out_date IS NULL', [req.user.id]);
  if (!assignments.length) fail('You need an assigned room before sending a maintenance request.', 403);
  const [result] = await pool.execute('INSERT INTO maintenance_requests(assignment_id,title,description,category,urgency) VALUES (?,?,?,?,?)', [assignments[0].id, title, description, body.category, body.urgency]);
  res.status(201).json({ id: result.insertId, message: 'Maintenance request sent to your landlord.' });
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

router.use((error, _req, res, _next) => {
  if (error.status) return res.status(error.status).json({ message: error.message });
  console.error('Maintenance API:', error.code || error.message);
  res.status(500).json({ message: 'Unable to load or save maintenance requests. Please try again.' });
});

module.exports = router;
