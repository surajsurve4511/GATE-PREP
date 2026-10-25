const express = require('express');
const router = express.Router();
const db = require('../db');
const { authMiddleware } = require('../middleware/auth');
const { requireRole } = require('../middleware/rbac');

// Mentor Only Routes
router.get('/students', authMiddleware, requireRole('MENTOR'), async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT u.id, u.name, u.email, u.avatar_url, ma.status, ma.assigned_at 
      FROM mentor_assignments ma
      JOIN users u ON ma.student_id = u.id
      WHERE ma.mentor_id = ?
    `, [req.user.id]);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch students' });
  }
});

router.get('/students/:student_id/progress', authMiddleware, requireRole('MENTOR'), async (req, res) => {
  try {
    const { student_id } = req.params;
    
    // Syllabus progress
    const [syllabus] = await db.query(`
      SELECT * FROM syllabus_progress WHERE user_id = ?
    `, [student_id]);
    
    // Recent sessions
    const [sessions] = await db.query(`
      SELECT * FROM study_sessions WHERE user_id = ? ORDER BY created_at DESC LIMIT 10
    `, [student_id]);
    
    // XP
    const [xpRows] = await db.query(`
      SELECT SUM(xp_earned) as total_xp FROM study_xp WHERE user_id = ?
    `, [student_id]);
    const xp = xpRows[0]?.total_xp || 0;

    // Tasks
    const [tasks] = await db.query(`
      SELECT * FROM mentor_tasks WHERE student_id = ? AND mentor_id = ? ORDER BY created_at DESC
    `, [student_id, req.user.id]);

    res.json({ syllabus, sessions, xp, tasks });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch student progress' });
  }
});

router.post('/tasks', authMiddleware, requireRole('MENTOR'), async (req, res) => {
  try {
    const { student_id, title, description, due_date, priority } = req.body;
    const [, rows] = await db.query(`
      INSERT INTO mentor_tasks (mentor_id, student_id, title, description, due_date, priority)
      VALUES (?, ?, ?, ?, ?, ?)
      RETURNING *
    `, [req.user.id, student_id, title, description, due_date, priority]);

    const task = rows[0];

    // Notification Hook: Insert notification for the assigned student
    try {
      const mentorName = req.user.name || 'Your mentor';
      const notificationTitle = 'New Task Assigned';
      const notificationMessage = `Mentor assigned you a new task: "${title || 'Untitled Task'}"`;
      const notificationDetails = JSON.stringify({
        task_id: task.id,
        mentor_id: req.user.id,
        mentor_name: mentorName,
        priority: priority || 'normal',
        due_date: due_date || null
      });

      await db.query(`
        INSERT INTO user_notifications (user_id, type, title, message, link, details)
        VALUES (?, 'TASK_ASSIGNED', ?, ?, ?, ?)
      `, [
        student_id,
        notificationTitle,
        notificationMessage,
        '/student-tasks',
        notificationDetails
      ]);
    } catch (notifErr) {
      console.error('Failed to create notification for task assignment:', notifErr);
    }

    res.status(201).json(task);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to create task' });
  }
});

router.put('/tasks/:id', authMiddleware, requireRole('MENTOR'), async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description, due_date, priority, status } = req.body;
    const [, rows] = await db.query(`
      UPDATE mentor_tasks
      SET title = COALESCE(?, title),
          description = COALESCE(?, description),
          due_date = COALESCE(?, due_date),
          priority = COALESCE(?, priority),
          status = COALESCE(?, status)
      WHERE id = ? AND mentor_id = ?
      RETURNING *
    `, [title, description, due_date, priority, status, id, req.user.id]);
    if (!rows || rows.length === 0) return res.status(404).json({ error: 'Task not found' });
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update task' });
  }
});

router.delete('/tasks/:id', authMiddleware, requireRole('MENTOR'), async (req, res) => {
  try {
    const { id } = req.params;
    const [meta] = await db.query(`
      DELETE FROM mentor_tasks WHERE id = ? AND mentor_id = ?
    `, [id, req.user.id]);
    if (meta.affectedRows === 0) return res.status(404).json({ error: 'Task not found' });
    res.json({ message: 'Task deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to delete task' });
  }
});

router.post('/feedback', authMiddleware, requireRole('MENTOR'), async (req, res) => {
  try {
    const { student_id, context_type, context_id, feedback_text } = req.body;
    const [, rows] = await db.query(`
      INSERT INTO mentor_feedback (mentor_id, student_id, context_type, context_id, feedback_text)
      VALUES (?, ?, ?, ?, ?)
      RETURNING *
    `, [req.user.id, student_id, context_type, context_id, feedback_text]);
    res.status(201).json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to create feedback' });
  }
});

// Student Routes
router.get('/my-tasks', authMiddleware, async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT * FROM mentor_tasks WHERE student_id = ? ORDER BY created_at DESC
    `, [req.user.id]);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch tasks' });
  }
});

router.put('/my-tasks/:id/status', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const [, rows] = await db.query(`
      UPDATE mentor_tasks SET status = ? WHERE id = ? AND student_id = ? RETURNING *
    `, [status, id, req.user.id]);
    if (!rows || rows.length === 0) return res.status(404).json({ error: 'Task not found' });
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update task status' });
  }
});

router.get('/my-mentors', authMiddleware, async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT u.id, u.name, u.email, u.avatar_url, ma.status, ma.assigned_at 
      FROM mentor_assignments ma
      JOIN users u ON ma.mentor_id = u.id
      WHERE ma.student_id = ?
    `, [req.user.id]);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch mentors' });
  }
});

module.exports = router;
