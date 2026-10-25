const express = require('express');
const router = express.Router();
const db = require('../db');
const { authMiddleware } = require('../middleware/auth');

router.use(authMiddleware);

/**
 * Handler for GET messages
 * Supports:
 *   - partner_id / other_user_id / contact_id / recipient_id / receiver_id
 *   - after / since (ISO timestamp)
 *   - after_id (number)
 *   - limit (default: 50)
 */
const getMessages = async (req, res) => {
  try {
    const currentUserId = req.user.id;
    const partnerId = req.query.partner_id || req.query.other_user_id || req.query.contact_id || req.query.recipient_id || req.query.receiver_id || req.query.student_id || req.query.mentor_id;
    const { after, since, after_id, limit = 50 } = req.query;

    let query = `
      SELECT m.id, m.sender_id, m.receiver_id, m.content,
             m.is_read, m.created_at,
             u_sender.name AS sender_name, u_sender.role AS sender_role, u_sender.avatar_url AS sender_avatar,
             u_receiver.name AS receiver_name, u_receiver.role AS receiver_role, u_receiver.avatar_url AS receiver_avatar
      FROM messages m
      JOIN users u_sender ON m.sender_id = u_sender.id
      JOIN users u_receiver ON m.receiver_id = u_receiver.id
    `;
    const params = [];

    if (partnerId) {
      query += ` WHERE ((m.sender_id = ? AND m.receiver_id = ?) OR (m.sender_id = ? AND m.receiver_id = ?))`;
      params.push(currentUserId, partnerId, partnerId, currentUserId);
    } else {
      query += ` WHERE (m.sender_id = ? OR m.receiver_id = ?)`;
      params.push(currentUserId, currentUserId);
    }

    if (after || since) {
      query += ` AND m.created_at > ?`;
      params.push(after || since);
    }

    if (after_id) {
      query += ` AND m.id > ?`;
      params.push(parseInt(after_id, 10));
    }

    query += ` ORDER BY m.created_at ASC, m.id ASC LIMIT ?`;
    params.push(parseInt(limit, 10) || 50);

    const [rows] = await db.query(query, params);

    // Map rows to include aliases recipient_id / message / recipient_name for cross-compatibility
    const formatted = rows.map((r) => ({
      ...r,
      recipient_id: r.receiver_id,
      recipient_name: r.receiver_name,
      message: r.content
    }));

    res.json(formatted);
  } catch (err) {
    console.error('Error fetching messages:', err);
    res.status(500).json({ error: 'Failed to fetch messages' });
  }
};

/**
 * Handler for POST message
 * Expects receiver_id (or recipient_id), content (or message, text)
 */
const postMessage = async (req, res) => {
  try {
    const senderId = req.user.id;
    const receiverId = req.body.receiver_id || req.body.recipient_id || req.body.to_user_id || req.body.student_id || req.body.mentor_id;
    const rawContent = req.body.content !== undefined ? req.body.content : (req.body.message !== undefined ? req.body.message : req.body.text);

    if (!receiverId) {
      return res.status(400).json({ error: 'Missing required field: receiver_id' });
    }

    if (typeof rawContent !== 'string' || rawContent.trim().length === 0) {
      return res.status(400).json({ error: 'Message content cannot be empty' });
    }
    const content = rawContent.trim();

    // Verify receiver exists
    const [receiverRows] = await db.query('SELECT id, name, role FROM users WHERE id = ?', [receiverId]);
    if (!receiverRows || receiverRows.length === 0) {
      return res.status(404).json({ error: 'Receiver user not found' });
    }

    const [, rows] = await db.query(`
      INSERT INTO messages (sender_id, receiver_id, content)
      VALUES (?, ?, ?)
      RETURNING id, sender_id, receiver_id, content, is_read, created_at
    `, [senderId, receiverId, content]);

    const savedMessage = rows[0];
    const responsePayload = {
      ...savedMessage,
      recipient_id: savedMessage.receiver_id
    };

    // Optional notification trigger for recipient
    try {
      const senderName = req.user.name || 'User';
      await db.query(`
        INSERT INTO user_notifications (user_id, type, title, message, link, details)
        VALUES (?, 'NEW_MESSAGE', ?, ?, ?, ?)
      `, [
        receiverId,
        `New message from ${senderName}`,
        content.length > 80 ? `${content.substring(0, 77)}...` : content,
        '/messages',
        JSON.stringify({ message_id: savedMessage.id, sender_id: senderId, sender_name: senderName })
      ]);
    } catch (notifErr) {
      console.error('Non-critical notification error on message send:', notifErr.message);
    }

    res.status(201).json(responsePayload);
  } catch (err) {
    console.error('Error sending message:', err);
    res.status(500).json({ error: 'Failed to send message' });
  }
};

/**
 * Handler for GET /unread-count
 */
const getUnreadCount = async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT COUNT(*) AS unread_count FROM messages WHERE receiver_id = ? AND is_read = FALSE',
      [req.user.id]
    );
    res.json({ unread_count: parseInt(rows[0]?.unread_count || 0, 10) });
  } catch (err) {
    console.error('Error fetching unread messages count:', err);
    res.status(500).json({ error: 'Failed to fetch unread count' });
  }
};

/**
 * Handler for GET /conversations
 */
const getConversations = async (req, res) => {
  try {
    const currentUserId = req.user.id;

    // 1. Fetch assigned contacts from mentor_assignments
    const [assignedRows] = await db.query(`
      SELECT u.id, u.name, u.email, u.role, u.avatar_url, ma.status
      FROM mentor_assignments ma
      JOIN users u ON (CASE WHEN ma.mentor_id = ? THEN ma.student_id = u.id ELSE ma.mentor_id = u.id END)
      WHERE ma.mentor_id = ? OR ma.student_id = ?
    `, [currentUserId, currentUserId, currentUserId]);

    // 2. Fetch last message and unread count per contact
    const [msgRows] = await db.query(`
      SELECT 
        CASE WHEN sender_id = ? THEN receiver_id ELSE sender_id END AS contact_id,
        m.content AS last_message,
        m.created_at AS last_message_at,
        m.is_read
      FROM messages m
      WHERE m.id IN (
        SELECT MAX(id) FROM messages
        WHERE sender_id = ? OR receiver_id = ?
        GROUP BY CASE WHEN sender_id = ? THEN receiver_id ELSE sender_id END
      )
    `, [currentUserId, currentUserId, currentUserId, currentUserId]);

    const [unreadRows] = await db.query(`
      SELECT sender_id AS contact_id, COUNT(*) AS unread_count
      FROM messages
      WHERE receiver_id = ? AND is_read = FALSE
      GROUP BY sender_id
    `, [currentUserId]);

    const lastMsgMap = new Map();
    for (const r of msgRows) {
      lastMsgMap.set(r.contact_id, r);
    }

    const unreadMap = new Map();
    for (const r of unreadRows) {
      unreadMap.set(r.contact_id, parseInt(r.unread_count, 10));
    }

    const contactsMap = new Map();
    for (const u of assignedRows) {
      const last = lastMsgMap.get(u.id);
      contactsMap.set(u.id, {
        partner_id: u.id,
        contact_id: u.id,
        name: u.name,
        email: u.email,
        role: u.role,
        avatar_url: u.avatar_url,
        last_message: last ? last.last_message : null,
        last_message_at: last ? last.last_message_at : null,
        updated_at: last ? last.last_message_at : null,
        unread_count: unreadMap.get(u.id) || 0
      });
    }

    // Include chat partners from previous messages even if not actively in mentor_assignments
    for (const [contactId, last] of lastMsgMap.entries()) {
      if (!contactsMap.has(contactId)) {
        const [userRows] = await db.query('SELECT id, name, email, role, avatar_url FROM users WHERE id = ?', [contactId]);
        if (userRows.length > 0) {
          const u = userRows[0];
          contactsMap.set(contactId, {
            partner_id: u.id,
            contact_id: u.id,
            name: u.name,
            email: u.email,
            role: u.role,
            avatar_url: u.avatar_url,
            last_message: last.last_message,
            last_message_at: last.last_message_at,
            updated_at: last.last_message_at,
            unread_count: unreadMap.get(contactId) || 0
          });
        }
      }
    }

    const conversations = Array.from(contactsMap.values()).sort((a, b) => {
      if (a.last_message_at && b.last_message_at) {
        return new Date(b.last_message_at) - new Date(a.last_message_at);
      }
      return a.last_message_at ? -1 : (b.last_message_at ? 1 : 0);
    });

    res.json(conversations);
  } catch (err) {
    console.error('Error fetching conversations:', err);
    res.status(500).json({ error: 'Failed to fetch conversations' });
  }
};

/**
 * Handler for marking single message as read
 */
const markSingleRead = async (req, res) => {
  try {
    const { id } = req.params;
    const [, rows] = await db.query(`
      UPDATE messages SET is_read = TRUE WHERE id = ? AND receiver_id = ? RETURNING *
    `, [id, req.user.id]);

    if (!rows || rows.length === 0) {
      return res.status(404).json({ error: 'Message not found or user is not receiver' });
    }

    const updated = {
      ...rows[0],
      recipient_id: rows[0].receiver_id,
      message: rows[0].content
    };
    res.json({ success: true, message: updated });
  } catch (err) {
    console.error('Error marking message read:', err);
    res.status(500).json({ error: 'Failed to mark message read' });
  }
};

/**
 * Handler for marking conversation as read
 */
const markConversationRead = async (req, res) => {
  try {
    const senderId = req.body.sender_id || req.body.partner_id || req.body.contact_id;
    if (!senderId) {
      return res.status(400).json({ error: 'Missing required field: sender_id' });
    }

    const [result] = await db.query(`
      UPDATE messages SET is_read = TRUE WHERE receiver_id = ? AND sender_id = ? AND is_read = FALSE
    `, [req.user.id, senderId]);

    res.json({ success: true, count: result.affectedRows });
  } catch (err) {
    console.error('Error marking conversation read:', err);
    res.status(500).json({ error: 'Failed to mark conversation read' });
  }
};

// Route registrations supporting root-relative and resource-prefixed paths
router.get('/', getMessages);
router.get('/messages', getMessages);

router.post('/', postMessage);
router.post('/messages', postMessage);

router.get('/unread-count', getUnreadCount);
router.get('/messages/unread-count', getUnreadCount);

router.get('/conversations', getConversations);
router.get('/messages/conversations', getConversations);

router.patch('/:id/read', markSingleRead);
router.patch('/messages/:id/read', markSingleRead);
router.put('/:id/read', markSingleRead);
router.put('/messages/:id/read', markSingleRead);

router.post('/mark-read', markConversationRead);
router.post('/messages/mark-read', markConversationRead);

module.exports = router;
