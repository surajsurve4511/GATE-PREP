const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/auth');
const db = require('../db');

const localDateStr = (d) => {
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
};

router.post('/sessions', authMiddleware, async (req, res) => {
  const { duration, mode, notes, date, session_label } = req.body;
  if (!duration || typeof duration !== 'number' || duration <= 0) {
    return res.status(400).json({ error: 'Invalid duration. Must be a positive number.' });
  }
  const validModes = ['focus', 'short', 'long', 'manual'];
  if (mode && !validModes.includes(mode)) {
    return res.status(400).json({ error: `Invalid mode. Must be one of: ${validModes.join(', ')}` });
  }
  let endTime = new Date();
  if (date) {
    endTime = new Date(date);
    endTime.setHours(12, 0, 0, 0);
  }
  const startTime = new Date(endTime.getTime() - duration * 1000);
  try {
    await db.query(
      'INSERT INTO study_sessions (start_time, end_time, duration, mode, notes, session_label, user_id) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [startTime, endTime, duration, mode, notes, session_label || '', req.user.id]
    );
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/sessions/:id', authMiddleware, async (req, res) => {
  try {
    await db.query('DELETE FROM study_sessions WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/sessions/stats', authMiddleware, async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT 
        COUNT(*) as total_sessions,
        SUM(duration) as total_seconds,
        mode
      FROM study_sessions 
      WHERE user_id = ?
      GROUP BY mode
    `, [req.user.id]);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/sessions/analysis', authMiddleware, async (req, res) => {
  try {
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const todayStart = `${now.getFullYear()}-${pad(now.getMonth()+1)}-${pad(now.getDate())} 00:00:00`;
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const weekStart = `${weekAgo.getFullYear()}-${pad(weekAgo.getMonth()+1)}-${pad(weekAgo.getDate())} 00:00:00`;
    const monthStart = `${now.getFullYear()}-${pad(now.getMonth()+1)}-01 00:00:00`;

    const getTotal = async (query, params) => {
      try {
        const [rows] = await db.query(query, params);
        return rows[0]?.total || 0;
      } catch (e) {
        return 0;
      }
    };
    const daily = await getTotal('SELECT SUM(duration) as total FROM study_sessions WHERE start_time >= ? AND user_id = ?', [todayStart, req.user.id]);
    const weekly = await getTotal('SELECT SUM(duration) as total FROM study_sessions WHERE start_time >= ? AND user_id = ?', [weekStart, req.user.id]);
    const monthly = await getTotal('SELECT SUM(duration) as total FROM study_sessions WHERE start_time >= ? AND user_id = ?', [monthStart, req.user.id]);
    const total = await getTotal('SELECT SUM(duration) as total FROM study_sessions WHERE user_id = ?', [req.user.id]);
    res.json({ daily, weekly, monthly, total });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/sessions/history', authMiddleware, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = 15;
    const offset = (page - 1) * limit;
    const [rows] = await db.query('SELECT * FROM study_sessions WHERE user_id = $1 ORDER BY start_time DESC LIMIT $2 OFFSET $3', [req.user.id, limit, offset]);
    const [countResult] = await db.query('SELECT COUNT(*) as total FROM study_sessions WHERE user_id = ?', [req.user.id]);
    const total = parseInt(countResult[0]?.total) || 0;
    res.json({ sessions: rows, total, page, totalPages: Math.ceil(total / limit) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/sessions/chart', authMiddleware, async (req, res) => {
  try {
    const view = req.query.view || 'daily';
    let labels = [];
    let query = "";
    if (view === 'daily') {
      for (let i = 6; i >= 0; i--) {
        const d = new Date(); d.setDate(d.getDate() - i);
        labels.push({ key: localDateStr(d), label: d.toLocaleDateString('en-US', { weekday: 'short' }) });
      }
      query = `SELECT TO_CHAR(start_time AT TIME ZONE 'Asia/Kolkata', 'YYYY-MM-DD') as date, SUM(CASE WHEN mode IN ('focus', 'manual') THEN duration ELSE -duration END) as total_seconds FROM study_sessions WHERE start_time >= (CURRENT_DATE AT TIME ZONE 'Asia/Kolkata') - INTERVAL '6 day' AND user_id = ? GROUP BY TO_CHAR(start_time AT TIME ZONE 'Asia/Kolkata', 'YYYY-MM-DD')`;
    } else if (view === 'weekly') {
      for (let i = 3; i >= 0; i--) {
        const d = new Date(); d.setDate(d.getDate() - (i * 7));
        const day = d.getDay(); const diff = d.getDate() - day + (day === 0 ? -6 : 1);
        const startOfWeek = new Date(d.setDate(diff));
        labels.push({ key: localDateStr(startOfWeek), label: `Week ${4 - i}` });
      }
      query = `SELECT TO_CHAR(DATE_TRUNC('week', start_time AT TIME ZONE 'Asia/Kolkata'), 'YYYY-MM-DD') as date, SUM(CASE WHEN mode IN ('focus', 'manual') THEN duration ELSE -duration END) as total_seconds FROM study_sessions WHERE start_time >= (CURRENT_DATE AT TIME ZONE 'Asia/Kolkata') - INTERVAL '4 week' AND user_id = ? GROUP BY TO_CHAR(DATE_TRUNC('week', start_time AT TIME ZONE 'Asia/Kolkata'), 'YYYY-MM-DD')`;
    } else if (view === 'monthly') {
      for (let i = 5; i >= 0; i--) {
        const d = new Date(); d.setMonth(d.getMonth() - i);
        labels.push({ key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`, label: d.toLocaleDateString('en-US', { month: 'short' }) });
      }
      query = `SELECT TO_CHAR(start_time AT TIME ZONE 'Asia/Kolkata', 'YYYY-MM') as date, SUM(CASE WHEN mode IN ('focus', 'manual') THEN duration ELSE -duration END) as total_seconds FROM study_sessions WHERE start_time >= DATE_TRUNC('month', CURRENT_DATE AT TIME ZONE 'Asia/Kolkata') - INTERVAL '5 month' AND user_id = ? GROUP BY TO_CHAR(start_time AT TIME ZONE 'Asia/Kolkata', 'YYYY-MM')`;
    }
    let rows = [];
    try { [rows] = await db.query(query, [req.user.id]); } catch (e) { return res.json([]); }
    const data = labels.map(item => {
      const row = rows.find(r => {
        if (view === 'monthly') return r.date === item.key;
        if (r.date instanceof Date) return `${r.date.getFullYear()}-${String(r.date.getMonth() + 1).padStart(2, '0')}-${String(r.date.getDate()).padStart(2, '0')}` === item.key;
        return String(r.date).split('T')[0] === item.key;
      });
      return { name: item.label, minutes: row ? Math.round(row.total_seconds / 60) : 0 };
    });
    res.json(data);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/sessions/streak', authMiddleware, async (req, res) => {
  try {
    const [rows] = await db.query(`SELECT DISTINCT TO_CHAR(start_time AT TIME ZONE 'Asia/Kolkata', 'YYYY-MM-DD') as study_date FROM study_sessions WHERE user_id = ? ORDER BY study_date DESC LIMIT 365`, [req.user.id]);
    if (rows.length === 0) return res.json({ streak: 0 });
    let streak = 0; const today = new Date(); today.setHours(0, 0, 0, 0);
    for (let i = 0; i < rows.length; i++) {
      const studyDate = new Date(rows[i].study_date); studyDate.setHours(0, 0, 0, 0);
      const expectedDate = new Date(today); expectedDate.setDate(today.getDate() - i); expectedDate.setHours(0, 0, 0, 0);
      if (studyDate.getTime() === expectedDate.getTime()) streak++;
      else if (i === 0 && streak === 0) {
        const yesterday = new Date(today); yesterday.setDate(today.getDate() - 1);
        if (studyDate.getTime() === yesterday.getTime()) {
          streak = 1;
          for (let j = 1; j < rows.length; j++) {
            const nextDate = new Date(rows[j].study_date); nextDate.setHours(0, 0, 0, 0);
            const nextExpected = new Date(yesterday); nextExpected.setDate(yesterday.getDate() - j); nextExpected.setHours(0, 0, 0, 0);
            if (nextDate.getTime() === nextExpected.getTime()) streak++; else break;
          }
          break;
        } else break;
      } else break;
    }
    res.json({ streak });
  } catch (err) { res.json({ streak: 0 }); }
});

router.get('/sessions/heatmap', authMiddleware, async (req, res) => {
  try {
    const [rows] = await db.query(`SELECT TO_CHAR(start_time AT TIME ZONE 'Asia/Kolkata', 'YYYY-MM-DD') as study_date, SUM(duration) as total_seconds, COUNT(*) as session_count FROM study_sessions WHERE start_time >= (CURRENT_DATE AT TIME ZONE 'Asia/Kolkata') - INTERVAL '365 days' AND user_id = ? GROUP BY TO_CHAR(start_time AT TIME ZONE 'Asia/Kolkata', 'YYYY-MM-DD') ORDER BY study_date ASC`, [req.user.id]);
    res.json(rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
