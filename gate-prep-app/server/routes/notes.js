const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/auth');
const db = require('../db');

// GET /api/notes - List notes with optional search & filter
router.get('/notes', authMiddleware, async (req, res) => {
  try {
    const { subject, topic_id, tag, search, is_pinned } = req.query;
    let query = 'SELECT * FROM notes WHERE user_id = ?';
    const params = [req.user.id];

    if (subject) {
      query += ' AND subject = ?';
      params.push(subject);
    }
    if (topic_id) {
      query += ' AND topic_id = ?';
      params.push(topic_id);
    }
    if (tag) {
      query += ' AND tags @> ?::jsonb';
      params.push(JSON.stringify([tag]));
    }
    if (is_pinned !== undefined) {
      query += ' AND is_pinned = ?';
      params.push(is_pinned === 'true' || is_pinned === true);
    }
    if (search && search.trim()) {
      const term = `%${search.trim()}%`;
      query += ' AND (title ILIKE ? OR content ILIKE ?)';
      params.push(term, term);
    }

    query += ' ORDER BY is_pinned DESC, updated_at DESC';

    const [rows] = await db.query(query, params);
    res.json(rows);
  } catch (err) {
    console.error('Error fetching notes:', err);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/notes/topics/summary - Aggregated counts by topic
router.get('/notes/topics/summary', authMiddleware, async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT topic_id, subject, COUNT(*)::int AS count
       FROM notes
       WHERE user_id = ? AND topic_id IS NOT NULL AND topic_id != ''
       GROUP BY topic_id, subject`,
      [req.user.id]
    );
    res.json(rows);
  } catch (err) {
    console.error('Error fetching note topic summary:', err);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/notes/:id - Fetch single note
router.get('/notes/:id', authMiddleware, async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM notes WHERE id = ?', [req.params.id]);
    if (!rows || rows.length === 0) {
      return res.status(404).json({ error: 'Note not found' });
    }
    const note = rows[0];
    if (note.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }
    res.json(note);
  } catch (err) {
    console.error('Error fetching note:', err);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/notes - Create note
router.post('/notes', authMiddleware, async (req, res) => {
  try {
    const { title, content = '', subject = '', topic_id = '', tags = [], is_pinned = false, color = 'default' } = req.body;
    if (!title || !title.trim()) {
      return res.status(400).json({ error: 'Title is required' });
    }

    const tagsJson = Array.isArray(tags) ? JSON.stringify(tags) : JSON.stringify([]);

    const [, inserted] = await db.query(
      `INSERT INTO notes (user_id, title, content, subject, topic_id, tags, is_pinned, color, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?::jsonb, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
       RETURNING *`,
      [req.user.id, title.trim(), content, subject || null, topic_id || null, tagsJson, !!is_pinned, color || 'default']
    );

    res.status(201).json(inserted[0]);
  } catch (err) {
    console.error('Error creating note:', err);
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/notes/:id - Update note
router.put('/notes/:id', authMiddleware, async (req, res) => {
  try {
    const [existing] = await db.query('SELECT * FROM notes WHERE id = ?', [req.params.id]);
    if (!existing || existing.length === 0) {
      return res.status(404).json({ error: 'Note not found' });
    }
    if (existing[0].user_id !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const { title, content, subject, topic_id, tags, is_pinned, color } = req.body;
    const current = existing[0];

    const updatedTitle = title !== undefined ? title.trim() : current.title;
    if (!updatedTitle) {
      return res.status(400).json({ error: 'Title cannot be empty' });
    }
    const updatedContent = content !== undefined ? content : current.content;
    const updatedSubject = subject !== undefined ? (subject || null) : current.subject;
    const updatedTopicId = topic_id !== undefined ? (topic_id || null) : current.topic_id;
    const updatedTags = tags !== undefined ? (Array.isArray(tags) ? JSON.stringify(tags) : JSON.stringify([])) : JSON.stringify(current.tags || []);
    const updatedPinned = is_pinned !== undefined ? !!is_pinned : current.is_pinned;
    const updatedColor = color !== undefined ? color : current.color;

    const [, rows] = await db.query(
      `UPDATE notes
       SET title = ?, content = ?, subject = ?, topic_id = ?, tags = ?::jsonb, is_pinned = ?, color = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ? AND user_id = ?
       RETURNING *`,
      [updatedTitle, updatedContent, updatedSubject, updatedTopicId, updatedTags, updatedPinned, updatedColor, req.params.id, req.user.id]
    );

    res.json(rows[0]);
  } catch (err) {
    console.error('Error updating note:', err);
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/notes/:id - Delete note
router.delete('/notes/:id', authMiddleware, async (req, res) => {
  try {
    const [existing] = await db.query('SELECT * FROM notes WHERE id = ?', [req.params.id]);
    if (!existing || existing.length === 0) {
      return res.status(404).json({ error: 'Note not found' });
    }
    if (existing[0].user_id !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    await db.query('DELETE FROM notes WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    res.json({ success: true, id: Number(req.params.id) });
  } catch (err) {
    console.error('Error deleting note:', err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
