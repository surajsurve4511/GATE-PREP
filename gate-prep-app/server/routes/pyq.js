const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/auth');
const db = require('../db');

router.get('/pyq/progress', authMiddleware, async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM topic_pyq_progress WHERE user_id = ?', [req.user.id]);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/pyq/toggle', authMiddleware, async (req, res) => {
  const { topic_name, year } = req.body;
  try {
    const [existing] = await db.query('SELECT * FROM topic_pyq_progress WHERE topic_name = ? AND year = ? AND user_id = ?', [topic_name, year, req.user.id]);
    if (existing.length > 0) {
      const newState = !existing[0].is_solved;
      await db.query('UPDATE topic_pyq_progress SET is_solved = ? WHERE id = ? AND user_id = ?', [newState, existing[0].id, req.user.id]);
      res.json({ success: true, is_solved: newState });
    } else {
      await db.query('INSERT INTO topic_pyq_progress (topic_name, year, is_solved, user_id) VALUES (?, ?, TRUE, ?)', [topic_name, year, req.user.id]);
      res.json({ success: true, is_solved: true });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/papers/progress', authMiddleware, async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM paper_progress WHERE user_id = ? ORDER BY year DESC', [req.user.id]);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/papers/toggle', authMiddleware, async (req, res) => {
  const { year, stream } = req.body;
  try {
    const [existing] = await db.query('SELECT * FROM paper_progress WHERE year = ? AND stream = ? AND user_id = ?', [year, stream, req.user.id]);
    if (existing.length > 0) {
      const newState = !existing[0].is_solved;
      await db.query('UPDATE paper_progress SET is_solved = ? WHERE id = ? AND user_id = ?', [newState, existing[0].id, req.user.id]);
      res.json({ success: true, is_solved: newState });
    } else {
      await db.query('INSERT INTO paper_progress (year, stream, is_solved, user_id) VALUES (?, ?, TRUE, ?)', [year, stream, req.user.id]);
      res.json({ success: true, is_solved: true });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
