const router = require('express').Router();
const pool = require('../config/db');
const { requireAuth, requireRole } = require('../middleware/auth');

router.use(requireAuth);
const landlord = requireRole('landlord');
const tenant = requireRole('tenant');
function fail(message, status = 400) { throw Object.assign(new Error(message), { status }); }
function validId(value) {
  const id = Number(value);
  if (!Number.isSafeInteger(id) || id < 1) fail('Announcement not found.', 404);
  return id;
}
function announcementInput(body) {
  const title = typeof body?.title === 'string' ? body.title.trim() : '';
  const text = typeof body?.body === 'string' ? body.body.trim() : '';
  if (!title || title.length > 150 || !text || text.length > 10000 || typeof body?.pinned !== 'boolean') {
    fail('Add a title and message within the length limits.');
  }
  return { title, text, pinned: body.pinned };
}
function commentInput(value) {
  const body = typeof value === 'string' ? value.trim() : '';
  if (!body || body.length > 1000) fail('Write a comment of up to 1,000 characters.');
  return body;
}

router.get('/', async (req, res) => {
  const [announcements] = req.user.role === 'landlord'
    ? await pool.execute(`SELECT a.id,a.title,a.body,a.pinned,a.created_at,a.updated_at,p.name AS property_name,u.full_name AS author,u.role AS author_role,up.photo AS author_photo,COALESCE(a.author_id,a.landlord_id) AS author_id
      FROM announcements a JOIN users u ON u.id=COALESCE(a.author_id,a.landlord_id) LEFT JOIN user_profiles up ON up.user_id=u.id LEFT JOIN properties p ON p.landlord_id=a.landlord_id
      WHERE a.landlord_id=? ORDER BY a.pinned DESC,a.created_at DESC,a.id DESC`, [req.user.id])
    : await pool.execute(`SELECT a.id,a.title,a.body,a.pinned,a.created_at,a.updated_at,p.name AS property_name,u.full_name AS author,u.role AS author_role,up.photo AS author_photo,COALESCE(a.author_id,a.landlord_id) AS author_id
      FROM announcements a JOIN users u ON u.id=COALESCE(a.author_id,a.landlord_id) LEFT JOIN user_profiles up ON up.user_id=u.id LEFT JOIN properties p ON p.landlord_id=a.landlord_id
      WHERE a.landlord_id IN (SELECT DISTINCT r.landlord_id FROM room_assignments x JOIN rooms r ON r.id=x.room_id
        WHERE x.tenant_id=? AND x.move_out_date IS NULL)
      ORDER BY a.pinned DESC,a.created_at DESC,a.id DESC`, [req.user.id]);
  const [activeRooms] = req.user.role === 'tenant'
    ? await pool.execute(`SELECT r.landlord_id,p.name AS property_name FROM room_assignments x
      JOIN rooms r ON r.id=x.room_id LEFT JOIN properties p ON p.landlord_id=r.landlord_id
      WHERE x.tenant_id=? AND x.move_out_date IS NULL ORDER BY x.id DESC LIMIT 1`, [req.user.id])
    : [[]];
  res.json({ announcements, can_post: req.user.role === 'landlord' || activeRooms.length > 0, posting_property: activeRooms[0]?.property_name || null });
});

router.get('/:id/comments', async (req, res) => {
  const id = validId(req.params.id);
  const [visible] = req.user.role === 'landlord'
    ? await pool.execute('SELECT id FROM announcements WHERE id=? AND landlord_id=?', [id, req.user.id])
    : await pool.execute(`SELECT a.id FROM announcements a WHERE a.id=? AND EXISTS (
        SELECT 1 FROM room_assignments x JOIN rooms r ON r.id=x.room_id
        WHERE x.tenant_id=? AND x.move_out_date IS NULL AND r.landlord_id=a.landlord_id
      )`, [id, req.user.id]);
  if (!visible.length) fail('Announcement not found.', 404);
  const [comments] = await pool.execute(`SELECT c.id,c.body,c.created_at,c.tenant_id=? AS is_mine,u.full_name AS author,u.role AS author_role,p.photo
    FROM announcement_comments c JOIN users u ON u.id=c.tenant_id
    LEFT JOIN user_profiles p ON p.user_id=c.tenant_id
    WHERE c.announcement_id=? ORDER BY c.created_at ASC,c.id ASC`, [req.user.id, id]);
  res.json({ comments });
});

router.post('/', async (req, res) => {
  const { title, text, pinned } = announcementInput(req.body);
  if (!['landlord', 'tenant'].includes(req.user.role)) fail('Not allowed to post announcements.', 403);
  let result;
  if (req.user.role === 'landlord') {
    [result] = await pool.execute('INSERT INTO announcements(landlord_id,author_id,title,body,pinned) VALUES (?,?,?,?,?)', [req.user.id, req.user.id, title, text, pinned]);
  } else {
    [result] = await pool.execute(`INSERT INTO announcements(landlord_id,author_id,title,body,pinned)
      SELECT r.landlord_id,?,?,?,FALSE FROM room_assignments x JOIN rooms r ON r.id=x.room_id
      WHERE x.tenant_id=? AND x.move_out_date IS NULL ORDER BY x.id DESC LIMIT 1`, [req.user.id, title, text, req.user.id]);
    if (!result.affectedRows) fail('Join a boarding house before posting an announcement.', 403);
  }
  res.status(201).json({ id: result.insertId, message: 'Announcement posted.' });
});

router.post('/:id/comments', tenant, async (req, res) => {
  const id = validId(req.params.id);
  const body = commentInput(req.body?.body);
  const [result] = await pool.execute(`INSERT INTO announcement_comments(announcement_id,tenant_id,body)
    SELECT a.id,?,? FROM announcements a WHERE a.id=? AND EXISTS (
      SELECT 1 FROM room_assignments x JOIN rooms r ON r.id=x.room_id
      WHERE x.tenant_id=? AND x.move_out_date IS NULL AND r.landlord_id=a.landlord_id
    )`, [req.user.id, body, id, req.user.id]);
  if (!result.affectedRows) fail('Announcement not found.', 404);
  res.status(201).json({ id: result.insertId, message: 'Comment posted.' });
});

router.patch('/:id/comments/:commentId', tenant, async (req, res) => {
  const id = validId(req.params.id);
  const commentId = validId(req.params.commentId);
  const body = commentInput(req.body?.body);
  const [result] = await pool.execute(
    'UPDATE announcement_comments SET body=? WHERE id=? AND announcement_id=? AND tenant_id=?',
    [body, commentId, id, req.user.id]
  );
  if (!result.affectedRows) fail('Comment not found.', 404);
  res.json({ message: 'Comment updated.' });
});

router.delete('/:id/comments/:commentId', async (req, res) => {
  const id = validId(req.params.id);
  const commentId = validId(req.params.commentId);
  if (!['landlord', 'tenant'].includes(req.user.role)) fail('Not allowed to delete comments.', 403);
  const [result] = req.user.role === 'landlord'
    ? await pool.execute(`DELETE c FROM announcement_comments c
      JOIN announcements a ON a.id=c.announcement_id
      WHERE c.id=? AND a.id=? AND a.landlord_id=?`, [commentId, id, req.user.id])
    : await pool.execute('DELETE FROM announcement_comments WHERE id=? AND announcement_id=? AND tenant_id=?', [commentId, id, req.user.id]);
  if (!result.affectedRows) fail('Comment not found.', 404);
  res.json({ message: 'Comment deleted.' });
});

router.put('/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id < 1) fail('Announcement not found.', 404);
  const { title, text, pinned } = announcementInput(req.body);
  if (!['landlord', 'tenant'].includes(req.user.role)) fail('Not allowed to edit announcements.', 403);
  const [result] = req.user.role === 'landlord'
    ? await pool.execute('UPDATE announcements SET title=?,body=?,pinned=? WHERE id=? AND landlord_id=? AND COALESCE(author_id,landlord_id)=?', [title, text, pinned, id, req.user.id, req.user.id])
    : await pool.execute(`UPDATE announcements a SET a.title=?,a.body=? WHERE a.id=? AND a.author_id=? AND EXISTS (
      SELECT 1 FROM room_assignments x JOIN rooms r ON r.id=x.room_id
      WHERE x.tenant_id=? AND x.move_out_date IS NULL AND r.landlord_id=a.landlord_id
    )`, [title, text, id, req.user.id, req.user.id]);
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
