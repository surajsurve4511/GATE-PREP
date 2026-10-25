const express = require('express');
const router = express.Router();
const db = require('../db');
const { authMiddleware } = require('../middleware/auth');

router.get('/dashboard/data', authMiddleware, async (req, res) => {
  try {
    const [playlists] = await db.query(`
      SELECT p.id, p.title, p.thumbnail,
        COUNT(pv.id) as total_videos, 
        SUM(CASE WHEN pv.is_completed = TRUE THEN 1 ELSE 0 END) as completed_videos 
      FROM playlists p 
      LEFT JOIN playlist_videos pv ON p.id = pv.playlist_id AND pv.user_id = p.user_id
      WHERE p.user_id = ?
      GROUP BY p.id ORDER BY p.created_at DESC
    `, [req.user.id]);
    const [topics] = await db.query('SELECT * FROM topic_pyq_progress WHERE is_solved = TRUE AND user_id = ?', [req.user.id]);
    const [papers] = await db.query('SELECT * FROM paper_progress WHERE is_solved = TRUE AND user_id = ?', [req.user.id]);
    res.json({ playlists, solvedTopics: topics, solvedPapers: papers });
  } catch (err) {
    console.error("Dashboard Data Error:", err);
    res.status(500).json({ error: err.message });
  }
});

router.get('/export', authMiddleware, async (req, res) => {
  try {
    const tables = ['study_sessions', 'syllabus_progress', 'upsc_syllabus_progress', 'current_affairs',
      'weekly_reviews', 'study_xp', 'daily_intentions', 'focus_journal', 'spaced_reviews',
      'achievements', 'playlists', 'playlist_videos'];
    const data = {};
    for (const table of tables) {
      try { const [rows] = await db.query(`SELECT * FROM ${table} WHERE user_id = ?`, [req.user.id]); data[table] = rows; }
      catch (e) { data[table] = []; }
    }
    res.setHeader('Content-Disposition', `attachment; filename="gate-nexus-backup-${new Date().toISOString().split('T')[0]}.json"`);
    res.json({ exported_at: new Date().toISOString(), app: 'GATE Nexus', data });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
