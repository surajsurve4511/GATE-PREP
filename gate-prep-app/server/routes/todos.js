const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/auth');
const db = require('../db');

router.get('/todos', authMiddleware, async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM todos WHERE user_id = ? ORDER BY created_at DESC', [req.user.id]);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/todos', authMiddleware, async (req, res) => {
  const { text } = req.body;
  try {
    const [result] = await db.query('INSERT INTO todos (text, user_id) VALUES (?, ?) RETURNING id', [text, req.user.id]);
    res.json({ id: result.insertId, text, is_done: false });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/todos/:id', authMiddleware, async (req, res) => {
  const { is_done } = req.body;
  try {
    await db.query('UPDATE todos SET is_done = ? WHERE id = ? AND user_id = ?', [is_done, req.params.id, req.user.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/todos/:id', authMiddleware, async (req, res) => {
  try {
    await db.query('DELETE FROM todos WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
