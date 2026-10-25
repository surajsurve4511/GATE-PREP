const express = require('express');
const router = express.Router();
const db = require('../db');
const { authMiddleware } = require('../middleware/auth');

router.use(authMiddleware);

/**
 * Handler for GET /api/notifications
 * Supports query params:
 *   - unread_only (boolean/string)
 *   - limit (default: 50)
 *   - format ('array' / 'flat' for direct array; default is { notifications, unread_count })
 */
const getNotifications = async (req, res) => {
  try {
    const { unread_only, limit = 50, format, flat } = req.query;
    let query = 'SELECT * FROM user_notifications WHERE user_id = ?';
    const params = [req.user.id];

    if (unread_only === 'true' || unread_only === true || unread_only === '1') {
      query += ' AND is_read = FALSE';
    }

    query += ' ORDER BY created_at DESC LIMIT ?';
    params.push(parseInt(limit, 10) || 50);

    const [rows] = await db.query(query, params);

    const [countRows] = await db.query(
      'SELECT COUNT(*) AS unread_count FROM user_notifications WHERE user_id = ? AND is_read = FALSE',
      [req.user.id]
    );
    const unreadCount = parseInt(countRows[0]?.unread_count || 0, 10);

    if (format === 'array' || flat === 'true' || req.headers['x-return-array'] === 'true') {
      return res.json(rows);
    }

    res.json({
      notifications: rows,
      unread_count: unreadCount
    });
  } catch (err) {
    console.error('Error fetching notifications:', err);
    res.status(500).json({ error: 'Failed to fetch notifications' });
  }
};

/**
 * Handler for GET /api/notifications/unread-count
 */
const getUnreadCount = async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT COUNT(*) AS unread_count FROM user_notifications WHERE user_id = ? AND is_read = FALSE',
      [req.user.id]
    );
    res.json({ unread_count: parseInt(rows[0]?.unread_count || 0, 10) });
  } catch (err) {
    console.error('Error fetching unread notifications count:', err);
    res.status(500).json({ error: 'Failed to fetch unread count' });
  }
};

/**
 * Handler for PATCH /api/notifications/:id/read
 */
const markSingleRead = async (req, res) => {
  try {
    const { id } = req.params;
    const [, rows] = await db.query(`
      UPDATE user_notifications
      SET is_read = TRUE
      WHERE id = ? AND user_id = ?
      RETURNING *
    `, [id, req.user.id]);

    if (!rows || rows.length === 0) {
      return res.status(404).json({ error: 'Notification not found' });
    }

    res.json({
      success: true,
      id: rows[0].id,
      notification: rows[0]
    });
  } catch (err) {
    console.error('Error marking notification read:', err);
    res.status(500).json({ error: 'Failed to mark notification read' });
  }
};

/**
 * Handler for marking all notifications read
 */
const markAllRead = async (req, res) => {
  try {
    const [meta] = await db.query(`
      UPDATE user_notifications
      SET is_read = TRUE
      WHERE user_id = ? AND is_read = FALSE
    `, [req.user.id]);

    res.json({
      success: true,
      count: meta.affectedRows || 0,
      affectedRows: meta.affectedRows || 0
    });
  } catch (err) {
    console.error('Error marking all notifications read:', err);
    res.status(500).json({ error: 'Failed to mark all notifications read' });
  }
};

/**
 * Handler for DELETE /api/notifications/:id
 */
const deleteNotification = async (req, res) => {
  try {
    const { id } = req.params;
    const [meta] = await db.query(`
      DELETE FROM user_notifications WHERE id = ? AND user_id = ?
    `, [id, req.user.id]);

    if (meta.affectedRows === 0) {
      return res.status(404).json({ error: 'Notification not found' });
    }

    res.json({ success: true });
  } catch (err) {
    console.error('Error deleting notification:', err);
    res.status(500).json({ error: 'Failed to delete notification' });
  }
};

// Route registrations supporting root-relative and resource-prefixed paths
router.get('/', getNotifications);
router.get('/notifications', getNotifications);

router.get('/unread-count', getUnreadCount);
router.get('/notifications/unread-count', getUnreadCount);

router.patch('/read-all', markAllRead);
router.patch('/notifications/read-all', markAllRead);
router.post('/read-all', markAllRead);
router.post('/notifications/read-all', markAllRead);
router.patch('/mark-all-read', markAllRead);
router.patch('/notifications/mark-all-read', markAllRead);
router.post('/mark-all-read', markAllRead);
router.post('/notifications/mark-all-read', markAllRead);

router.patch('/:id/read', markSingleRead);
router.patch('/notifications/:id/read', markSingleRead);
router.put('/:id/read', markSingleRead);
router.put('/notifications/:id/read', markSingleRead);

router.delete('/:id', deleteNotification);
router.delete('/notifications/:id', deleteNotification);

module.exports = router;
