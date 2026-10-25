const express = require('express');
const router = express.Router();
const db = require('../db');
const { authMiddleware } = require('../middleware/auth');

router.get('/phases', authMiddleware, async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM study_phases WHERE user_id = ? ORDER BY phase_number ASC', [req.user.id]);
    res.json(rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.put('/phases/:id', authMiddleware, async (req, res) => {
  const { status, notes } = req.body;
  try {
    await db.query('UPDATE study_phases SET status = ?, notes = ? WHERE id = ? AND user_id = ?', [status, notes, req.params.id, req.user.id]);
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/affairs', authMiddleware, async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM current_affairs WHERE user_id = ? ORDER BY date DESC LIMIT 50', [req.user.id]);
    res.json(rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/affairs', authMiddleware, async (req, res) => {
  const { date, headline, source, notes, linked_topic } = req.body;
  try {
    const [result] = await db.query(
      'INSERT INTO current_affairs (date, headline, source, notes, linked_topic, user_id) VALUES (?, ?, ?, ?, ?, ?) RETURNING id',
      [date || new Date().toISOString().split('T')[0], headline, source || 'The Hindu', notes, linked_topic, req.user.id]
    );
    res.json({ id: result.insertId, ...req.body });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.delete('/affairs/:id', authMiddleware, async (req, res) => {
  try {
    await db.query('DELETE FROM current_affairs WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/reviews', authMiddleware, async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM weekly_reviews WHERE user_id = ? ORDER BY week_start DESC LIMIT 20', [req.user.id]);
    res.json(rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/reviews', authMiddleware, async (req, res) => {
  const { week_start, completed_plan, slipped_items, adjustments, gate_score, upsc_score } = req.body;
  try {
    const [result] = await db.query(
      'INSERT INTO weekly_reviews (week_start, completed_plan, slipped_items, adjustments, gate_score, upsc_score, user_id) VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING id',
      [week_start, completed_plan, slipped_items, adjustments, gate_score, upsc_score, req.user.id]
    );
    res.json({ id: result.insertId, ...req.body });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/schedule', authMiddleware, async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM study_schedule WHERE is_active = TRUE AND user_id = ? ORDER BY id ASC', [req.user.id]);
    res.json(rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
