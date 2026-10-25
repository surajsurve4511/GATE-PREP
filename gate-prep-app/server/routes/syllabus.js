const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/auth');
const db = require('../db');

router.get('/syllabus/progress', authMiddleware, async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM syllabus_progress WHERE user_id = ?', [req.user.id]);
    const map = {};
    rows.forEach(r => map[r.topic_id] = r.is_completed);
    res.json(map);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/syllabus/toggle', authMiddleware, async (req, res) => {
  const { topic_id } = req.body;
  try {
    const [existing] = await db.query('SELECT is_completed FROM syllabus_progress WHERE topic_id = ? AND user_id = ?', [topic_id, req.user.id]);
    let newState = true;
    if (existing.length > 0) {
      newState = !existing[0].is_completed;
      await db.query('UPDATE syllabus_progress SET is_completed = ? WHERE topic_id = ? AND user_id = ?', [newState, topic_id, req.user.id]);
    } else {
      await db.query('INSERT INTO syllabus_progress (topic_id, is_completed, user_id) VALUES (?, TRUE, ?)', [topic_id, req.user.id]);
    }
    res.json({ success: true, is_completed: newState });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/upsc/progress', authMiddleware, async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM upsc_syllabus_progress WHERE user_id = ?', [req.user.id]);
    const map = {};
    rows.forEach(r => map[r.topic_id] = r.is_completed);
    res.json(map);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/upsc/toggle', authMiddleware, async (req, res) => {
  const { topic_id } = req.body;
  try {
    const [existing] = await db.query('SELECT is_completed FROM upsc_syllabus_progress WHERE topic_id = ? AND user_id = ?', [topic_id, req.user.id]);
    let newState = true;
    if (existing.length > 0) {
      newState = !existing[0].is_completed;
      await db.query('UPDATE upsc_syllabus_progress SET is_completed = ? WHERE topic_id = ? AND user_id = ?', [newState, topic_id, req.user.id]);
    } else {
      await db.query('INSERT INTO upsc_syllabus_progress (topic_id, is_completed, user_id) VALUES (?, TRUE, ?)', [topic_id, req.user.id]);
    }
    res.json({ success: true, is_completed: newState });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
