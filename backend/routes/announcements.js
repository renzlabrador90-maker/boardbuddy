const router = require('express').Router();
const pool = require('../config/db');
const { requireAuth, requireRole } = require('../middleware/auth');

router.use(requireAuth);
const landlord = requireRole('landlord');
function fail(message, status = 400) { throw Object.assign(new Error(message), { status }); }
function announcementInput(body) {
  const title = typeof body?.title === 'string' ? body.title.trim() : '';
  const text = typeof body?.body === 'string' ? body.body.trim() : '';
  if (!title || title.length > 150 || !text || text.length > 10000 || typeof body?.pinned !== 'boolean') {
    fail('Add a title and message within the length limits.');
  }
  return { title, text, pinned: body.pinned };
}

router.get('/', async (req, res) => {
  const [announcements] = req.user.role === 'landlord'
    ? await pool.execute(`SELECT a.id,a.title,a.body,a.pinned,a.created_at,a.updated_at,p.name AS property_name,u.full_name AS author
      FROM announcements a JOIN users u ON u.id=a.landlord_id LEFT JOIN properties p ON p.landlord_id=a.landlord_id
      WHERE a.landlord_id=? ORDER BY a.pinned DESC,a.created_at DESC,a.id DESC`, [req.user.id])
    : await pool.execute(`SELECT a.id,a.title,a.body,a.pinned,a.created_at,a.updated_at,p.name AS property_name,u.full_name AS author
      FROM announcements a JOIN users u ON u.id=a.landlord_id LEFT JOIN properties p ON p.landlord_id=a.landlord_id
      WHERE a.landlord_id IN (SELECT DISTINCT r.landlord_id FROM room_assignments x JOIN rooms r ON r.id=x.room_id
        WHERE x.tenant_id=? AND x.move_out_date IS NULL)
      ORDER BY a.pinned DESC,a.created_at DESC,a.id DESC`, [req.user.id]);
  res.json({ announcements });
});

router.post('/', landlord, async (req, res) => {
  const { title, text, pinned } = announcementInput(req.body);
  const [result] = await pool.execute('INSERT INTO announcements(landlord_id,title,body,pinned) VALUES (?,?,?,?)', [req.user.id, title, text, pinned]);
  res.status(201).json({ id: result.insertId, message: 'Announcement posted.' });
});

router.put('/:id', landlord, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id < 1) fail('Announcement not found.', 404);
  const { title, text, pinned } = announcementInput(req.body);
  const [result] = await pool.execute(
    'UPDATE announcements SET title=?,body=?,pinned=? WHERE id=? AND landlord_id=?',
    [title, text, pinned, id, req.user.id]
  );
  if (!result.affectedRows) fail('Announcement not found.', 404);
  res.json({ message: 'Announcement updated.' });
});

router.patch('/:id/pin', landlord, async (req, res) => {
  if (typeof req.body?.pinned !== 'boolean') fail('Choose whether to pin this announcement.');
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id < 1) fail('Announcement not found.', 404);
  const [result] = await pool.execute('UPDATE announcements SET pinned=? WHERE id=? AND landlord_id=?', [req.body.pinned, id, req.user.id]);
  if (!result.affectedRows) fail('Announcement not found.', 404);
  res.json({ message: req.body.pinned ? 'Announcement pinned.' : 'Announcement unpinned.' });
});

router.use((error, _req, res, _next) => {
  if (error.status) return res.status(error.status).json({ message: error.message });
  console.error('Announcements API:', error.code || error.message);
  res.status(500).json({ message: 'Unable to load or save announcements. Please try again.' });
});

module.exports = router;
