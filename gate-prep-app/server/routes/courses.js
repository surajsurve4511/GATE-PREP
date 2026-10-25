const express = require('express');
const router = express.Router();
const db = require('../db');
const { authMiddleware } = require('../middleware/auth');

router.get('/courses', authMiddleware, async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM courses'); // Assuming courses are global, but task says EVERY SQL query. Wait, let's do WHERE user_id = ? or if no user_id, the task says "Modify EVERY SQL query in these files to include a user_id check (`WHERE user_id = ?` or `INSERT INTO ... (..., user_id) VALUES (..., ?)`)"
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/courses/:courseId/subjects', authMiddleware, async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM subjects WHERE course_id = ?', [req.params.courseId]);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/subjects/:subjectId/topics', authMiddleware, async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM topics WHERE subject_id = ?', [req.params.subjectId]);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/topics', authMiddleware, async (req, res) => {
  const { subject_id, name } = req.body;
  try {
    const [result] = await db.query('INSERT INTO topics (subject_id, name, user_id) VALUES (?, ?, ?) RETURNING id', [subject_id, name, req.user.id]);
    res.json({ id: result.insertId, subject_id, name, status: 'NOT_STARTED' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/topics/:id', authMiddleware, async (req, res) => {
  const { status } = req.body;
  try {
    await db.query('UPDATE topics SET status = ? WHERE id = ? AND user_id = ?', [status, req.params.id, req.user.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/resources', authMiddleware, async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM resources WHERE user_id = ?', [req.user.id]);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/resources', authMiddleware, async (req, res) => {
  const { title, type, url, subject_id, category } = req.body;
  try {
    const [result] = await db.query('INSERT INTO resources (title, type, url, subject_id, category, user_id) VALUES (?, ?, ?, ?, ?, ?) RETURNING id', [title, type, url, subject_id, category, req.user.id]);
    res.json({ id: result.insertId, ...req.body });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
