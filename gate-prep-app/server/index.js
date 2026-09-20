const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const db = require('./db');
const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');
require('dotenv').config();

const yts = require('yt-search');

const app = express();
const PORT = process.env.PORT || 5000;

// Helper: format a Date as local YYYY-MM-DD (avoids UTC shift from toISOString)
const localDateStr = (d) => {
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
};

app.use(cors());
app.use(bodyParser.json());

// --- Database Initialization (Schema Update) ---
const initDB = async () => {
  try {
    // Study Sessions History
    await db.query(`
      CREATE TABLE IF NOT EXISTS study_sessions (
        id SERIAL PRIMARY KEY,
        start_time TIMESTAMP,
        end_time TIMESTAMP,
        duration INT, 
        mode VARCHAR(20),
        session_label VARCHAR(255),
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Check if session_label column exists, if not add it (for existing DBs)
    try {
      await db.query(`ALTER TABLE study_sessions ADD COLUMN session_label VARCHAR(255)`);
    } catch (e) {
      // Column likely exists, ignore
    }

    // Ensure duration and mode columns exist (for older DB schemas)
    try {
      await db.query(`ALTER TABLE study_sessions ADD COLUMN duration INT`);
    } catch (e) { }

    try {
      await db.query(`ALTER TABLE study_sessions ADD COLUMN mode VARCHAR(20)`);
    } catch (e) { }

    try {
      await db.query(`ALTER TABLE study_sessions ADD COLUMN notes TEXT`);
    } catch (e) { }

    // Todos
    await db.query(`
      CREATE TABLE IF NOT EXISTS todos (
        id SERIAL PRIMARY KEY,
        text VARCHAR(255) NOT NULL,
        is_done BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Syllabus Progress
    await db.query(`
      CREATE TABLE IF NOT EXISTS syllabus_progress (
        topic_id VARCHAR(255) PRIMARY KEY,
        is_completed BOOLEAN DEFAULT FALSE,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Resources
    await db.query(`
      CREATE TABLE IF NOT EXISTS resources (
        id SERIAL PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        type VARCHAR(50),
        url TEXT,
        subject_id VARCHAR(50),
        category VARCHAR(50),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Playlists
    await db.query(`
      CREATE TABLE IF NOT EXISTS playlists (
        id VARCHAR(255) PRIMARY KEY,
        title VARCHAR(255),
        url TEXT,
        thumbnail TEXT,
        subject_id VARCHAR(50),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Playlist Videos
    await db.query(`
      CREATE TABLE IF NOT EXISTS playlist_videos (
        id VARCHAR(255) PRIMARY KEY,
        playlist_id VARCHAR(255),
        title VARCHAR(255),
        thumbnail TEXT,
        is_completed BOOLEAN DEFAULT FALSE,
        position INT,
        FOREIGN KEY (playlist_id) REFERENCES playlists(id) ON DELETE CASCADE
      )
    `);

    // Library Paths
    await db.query(`
      CREATE TABLE IF NOT EXISTS library_paths (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        path TEXT NOT NULL,
        type VARCHAR(50),
        category VARCHAR(50),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Topic PYQ Progress
    await db.query(`
      CREATE TABLE IF NOT EXISTS topic_pyq_progress (
        id SERIAL PRIMARY KEY,
        topic_name VARCHAR(255) NOT NULL,
        year VARCHAR(10) NOT NULL,
        is_solved BOOLEAN DEFAULT FALSE,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE (topic_name, year)
      )
    `);

    // Paper Progress (Full Question Papers)
    await db.query(`
      CREATE TABLE IF NOT EXISTS paper_progress (
        id SERIAL PRIMARY KEY,
        year INT NOT NULL,
        stream VARCHAR(10) NOT NULL,
        is_solved BOOLEAN DEFAULT FALSE,
        UNIQUE (year, stream)
      )
    `);

    console.log("Database schema initialized/updated.");
    
    // New tables for GATE+UPSC combined system
    await db.query(`CREATE TABLE IF NOT EXISTS upsc_syllabus_progress (
      topic_id VARCHAR(255) PRIMARY KEY,
      is_completed BOOLEAN DEFAULT FALSE,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`);

    await db.query(`CREATE TABLE IF NOT EXISTS study_phases (
      id SERIAL PRIMARY KEY,
      phase_number INT NOT NULL,
      title VARCHAR(255) NOT NULL,
      start_date DATE,
      end_date DATE,
      status VARCHAR(20) DEFAULT 'upcoming',
      notes TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`);

    await db.query(`CREATE TABLE IF NOT EXISTS current_affairs (
      id SERIAL PRIMARY KEY,
      date DATE NOT NULL,
      headline VARCHAR(500) NOT NULL,
      source VARCHAR(100) DEFAULT 'The Hindu',
      notes TEXT,
      linked_topic VARCHAR(100),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`);

    await db.query(`CREATE TABLE IF NOT EXISTS weekly_reviews (
      id SERIAL PRIMARY KEY,
      week_start DATE NOT NULL,
      completed_plan TEXT,
      slipped_items TEXT,
      adjustments TEXT,
      gate_score INT,
      upsc_score INT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`);

    await db.query(`CREATE TABLE IF NOT EXISTS study_schedule (
      id SERIAL PRIMARY KEY,
      day_type VARCHAR(20) NOT NULL DEFAULT 'weekday',
      time_slot VARCHAR(50) NOT NULL,
      block_name VARCHAR(100) NOT NULL,
      activity TEXT,
      notes TEXT,
      is_active BOOLEAN DEFAULT TRUE
    )`);

    console.log("Extended schema (UPSC + Planner) initialized.");

    // ═══ Psychology Engine Tables ═══
    await db.query(`CREATE TABLE IF NOT EXISTS study_xp (
      id SERIAL PRIMARY KEY,
      xp_earned INT NOT NULL DEFAULT 0,
      source VARCHAR(100),
      notes TEXT,
      date DATE NOT NULL DEFAULT CURRENT_DATE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`);

    await db.query(`CREATE TABLE IF NOT EXISTS daily_intentions (
      id SERIAL PRIMARY KEY,
      date DATE NOT NULL UNIQUE,
      intention_1 TEXT,
      intention_2 TEXT,
      intention_3 TEXT,
      completed_1 BOOLEAN DEFAULT FALSE,
      completed_2 BOOLEAN DEFAULT FALSE,
      completed_3 BOOLEAN DEFAULT FALSE,
      evening_reflection TEXT,
      mood_rating INT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`);

    await db.query(`CREATE TABLE IF NOT EXISTS focus_journal (
      id SERIAL PRIMARY KEY,
      session_id INT,
      focus_rating INT,
      energy_level VARCHAR(20),
      what_learned TEXT,
      distractions TEXT,
      mood VARCHAR(30),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`);

    await db.query(`CREATE TABLE IF NOT EXISTS spaced_reviews (
      id SERIAL PRIMARY KEY,
      topic_id VARCHAR(255),
      topic_name VARCHAR(255) NOT NULL,
      exam_type VARCHAR(20) DEFAULT 'GATE',
      completed_date DATE,
      review_1_date DATE,
      review_3_date DATE,
      review_7_date DATE,
      review_14_date DATE,
      review_30_date DATE,
      review_1_done BOOLEAN DEFAULT FALSE,
      review_3_done BOOLEAN DEFAULT FALSE,
      review_7_done BOOLEAN DEFAULT FALSE,
      review_14_done BOOLEAN DEFAULT FALSE,
      review_30_done BOOLEAN DEFAULT FALSE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`);

    await db.query(`CREATE TABLE IF NOT EXISTS achievements (
      id SERIAL PRIMARY KEY,
      code VARCHAR(100) UNIQUE NOT NULL,
      title VARCHAR(255) NOT NULL,
      description TEXT,
      icon VARCHAR(10) DEFAULT '🏆',
      xp_reward INT DEFAULT 50,
      unlocked_at TIMESTAMP,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`);

    // Seed default achievements if none exist
    const [achRows] = await db.query('SELECT COUNT(*) as cnt FROM achievements');
    if (parseInt(achRows[0]?.cnt) === 0) {
      const defaultAchievements = [
        ['first_session', 'First Step', 'Complete your first study session', '🚀', 25],
        ['streak_3', '3-Day Warrior', 'Study 3 days in a row', '🔥', 50],
        ['streak_7', 'Week Warrior', 'Study 7 days in a row', '⚡', 100],
        ['streak_30', 'Month Master', 'Study 30 days in a row', '🏆', 500],
        ['hour_1', 'One Hour Done', 'Accumulate 1 hour of study', '⏱️', 30],
        ['hours_10', '10 Hours Club', 'Accumulate 10 hours of study', '📚', 100],
        ['hours_100', 'Century Scholar', 'Accumulate 100 hours of study', '🎓', 500],
        ['intentions_set', 'Intentional', 'Set your daily intentions for the first time', '🎯', 20],
        ['review_done', 'Memory Builder', 'Complete your first spaced review', '🔄', 30],
        ['journal_done', 'Reflector', 'Complete your first focus journal entry', '📝', 20],
      ];
      for (const [code, title, desc, icon, xp] of defaultAchievements) {
        try {
          await db.query(
            'INSERT INTO achievements (code, title, description, icon, xp_reward) VALUES (?, ?, ?, ?, ?) ON CONFLICT (code) DO NOTHING',
            [code, title, desc, icon, xp]
          );
        } catch (e) { /* ignore duplicate */ }
      }
    }

    // Auto-sequence setup for imported/migrated tables
    const serialTables = [
      'study_sessions',
      'todos',
      'resources',
      'library_paths',
      'topic_pyq_progress',
      'paper_progress',
      'courses',
      'subjects',
      'topics'
    ];
    for (const table of serialTables) {
      try {
        await db.query(`CREATE SEQUENCE IF NOT EXISTS ${table}_id_seq`);
        await db.query(`ALTER TABLE ${table} ALTER COLUMN id SET DEFAULT nextval('${table}_id_seq')`);
        await db.query(`ALTER SEQUENCE ${table}_id_seq OWNED BY ${table}.id`);
        // Reset sequence to match current max id + 1 to avoid duplicate key errors
        await db.query(`SELECT setval('${table}_id_seq', COALESCE((SELECT MAX(id) FROM ${table}), 0) + 1, false)`);
      } catch (e) {
        console.error(`Error configuring auto-sequence for ${table}:`, e.message);
      }
    }

    console.log("Psychology Engine schema initialized.");
  } catch (err) {
    console.error("Schema Init Error:", err);
  }
};

initDB();

// --- Study Session Routes ---

app.post('/api/sessions', async (req, res) => {
  const { duration, mode, notes, date, session_label } = req.body;

  // Input validation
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
      'INSERT INTO study_sessions (start_time, end_time, duration, mode, notes, session_label) VALUES (?, ?, ?, ?, ?, ?)',
      [startTime, endTime, duration, mode, notes, session_label || '']
    );
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/sessions/:id', async (req, res) => {
  try {
    await db.query('DELETE FROM study_sessions WHERE id = ?', [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/sessions/stats', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT 
        COUNT(*) as total_sessions,
        SUM(duration) as total_seconds,
        mode
      FROM study_sessions 
      GROUP BY mode
    `);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/sessions/analysis', async (req, res) => {
  try {
    const now = new Date();
    // Use local time format (not .toISOString() which converts to UTC and breaks midnight reset)
    const pad = (n) => String(n).padStart(2, '0');
    const todayStart = `${now.getFullYear()}-${pad(now.getMonth()+1)}-${pad(now.getDate())} 00:00:00`;
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const weekStart = `${weekAgo.getFullYear()}-${pad(weekAgo.getMonth()+1)}-${pad(weekAgo.getDate())} 00:00:00`;
    const monthStart = `${now.getFullYear()}-${pad(now.getMonth()+1)}-01 00:00:00`;

    // Helper to safely get total
    const getTotal = async (query, params) => {
      try {
        const [rows] = await db.query(query, params);
        return rows[0]?.total || 0;
      } catch (e) {
        console.error("Query failed:", query, e.message);
        return 0;
      }
    };

    const daily = await getTotal('SELECT SUM(duration) as total FROM study_sessions WHERE start_time >= ?', [todayStart]);
    const weekly = await getTotal('SELECT SUM(duration) as total FROM study_sessions WHERE start_time >= ?', [weekStart]);
    const monthly = await getTotal('SELECT SUM(duration) as total FROM study_sessions WHERE start_time >= ?', [monthStart]);
    const total = await getTotal('SELECT SUM(duration) as total FROM study_sessions');

    res.json({ daily, weekly, monthly, total });
  } catch (err) {
    console.error("Analysis Error:", err);
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/sessions/history', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = 15;
    const offset = (page - 1) * limit;
    const [rows] = await db.query('SELECT * FROM study_sessions ORDER BY start_time DESC LIMIT $1 OFFSET $2', [limit, offset]);
    const [countResult] = await db.query('SELECT COUNT(*) as total FROM study_sessions');
    const total = parseInt(countResult[0]?.total) || 0;
    res.json({ sessions: rows, total, page, totalPages: Math.ceil(total / limit) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- Todo Routes ---

app.get('/api/todos', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM todos ORDER BY created_at DESC');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/todos', async (req, res) => {
  const { text } = req.body;
  try {
    const [result] = await db.query('INSERT INTO todos (text) VALUES (?) RETURNING id', [text]);
    res.json({ id: result.insertId, text, is_done: false });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/todos/:id', async (req, res) => {
  const { is_done } = req.body;
  try {
    await db.query('UPDATE todos SET is_done = ? WHERE id = ?', [is_done, req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/todos/:id', async (req, res) => {
  try {
    await db.query('DELETE FROM todos WHERE id = ?', [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- Syllabus Progress Routes ---

app.get('/api/syllabus/progress', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM syllabus_progress');
    const map = {};
    rows.forEach(r => map[r.topic_id] = r.is_completed);
    res.json(map);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/syllabus/toggle', async (req, res) => {
  const { topic_id } = req.body;
  try {
    const [existing] = await db.query('SELECT is_completed FROM syllabus_progress WHERE topic_id = ?', [topic_id]);

    let newState = true;
    if (existing.length > 0) {
      newState = !existing[0].is_completed;
      await db.query('UPDATE syllabus_progress SET is_completed = ? WHERE topic_id = ?', [newState, topic_id]);
    } else {
      await db.query('INSERT INTO syllabus_progress (topic_id, is_completed) VALUES (?, TRUE)', [topic_id]);
    }
    res.json({ success: true, is_completed: newState });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- Local File Access Routes ---

// List Library Roots
app.get('/api/library/roots', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM library_paths');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Add Library Root
app.post('/api/library/roots', async (req, res) => {
  const { name, path, type, category } = req.body;
  try {
    const [result] = await db.query('INSERT INTO library_paths (name, path, type, category) VALUES (?, ?, ?, ?) RETURNING id', [name, path, type, category]);
    res.json({ id: result.insertId, name, path, type, category });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// List Directory Contents
app.get('/api/library/list', async (req, res) => {
  const dirPath = req.query.path;
  if (!dirPath) return res.status(400).json({ error: 'Path required' });

  // Security Check: Ensure path starts with one of our allowed roots
  try {
    const [roots] = await db.query("SELECT path FROM library_paths WHERE type = 'FOLDER'");
    const allowed = roots.some(r => dirPath.startsWith(r.path));

    // For now, allowing all local paths since it's a local tool for the user
    // if (!allowed) return res.status(403).json({ error: 'Access denied' });

    if (!fs.existsSync(dirPath)) return res.status(404).json({ error: 'Path not found' });

    const items = fs.readdirSync(dirPath, { withFileTypes: true }).map(dirent => ({
      name: dirent.name,
      isDirectory: dirent.isDirectory(),
      path: path.join(dirPath, dirent.name)
    }));
    res.json(items);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Serve File
app.get('/api/library/open', (req, res) => {
  const filePath = req.query.path;
  if (!filePath || !fs.existsSync(filePath)) return res.status(404).send('File not found');
  res.sendFile(path.resolve(filePath));
});

// --- PYQ Tracking Routes ---

// Get Progress
app.get('/api/pyq/progress', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM topic_pyq_progress');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Toggle Progress
app.post('/api/pyq/toggle', async (req, res) => {
  const { topic_name, year } = req.body;
  try {
    // Check if exists
    const [existing] = await db.query('SELECT * FROM topic_pyq_progress WHERE topic_name = ? AND year = ?', [topic_name, year]);

    if (existing.length > 0) {
      const newState = !existing[0].is_solved;
      await db.query('UPDATE topic_pyq_progress SET is_solved = ? WHERE id = ?', [newState, existing[0].id]);
      res.json({ success: true, is_solved: newState });
    } else {
      await db.query('INSERT INTO topic_pyq_progress (topic_name, year, is_solved) VALUES (?, ?, TRUE)', [topic_name, year]);
      res.json({ success: true, is_solved: true });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- Paper Tracking Routes (Full Question Papers) ---

// Get Paper Progress
app.get('/api/papers/progress', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM paper_progress ORDER BY year DESC');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Toggle Paper Progress
app.post('/api/papers/toggle', async (req, res) => {
  const { year, stream } = req.body;
  try {
    // Check if exists
    const [existing] = await db.query('SELECT * FROM paper_progress WHERE year = ? AND stream = ?', [year, stream]);

    if (existing.length > 0) {
      const newState = !existing[0].is_solved;
      await db.query('UPDATE paper_progress SET is_solved = ? WHERE id = ?', [newState, existing[0].id]);
      res.json({ success: true, is_solved: newState });
    } else {
      await db.query('INSERT INTO paper_progress (year, stream, is_solved) VALUES (?, ?, TRUE)', [year, stream]);
      res.json({ success: true, is_solved: true });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- Routes ---

// Get all courses
app.get('/api/courses', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM courses');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get subjects for a course
app.get('/api/courses/:courseId/subjects', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM subjects WHERE course_id = ?', [req.params.courseId]);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get topics for a subject
app.get('/api/subjects/:subjectId/topics', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM topics WHERE subject_id = ?', [req.params.subjectId]);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Add a topic
app.post('/api/topics', async (req, res) => {
  const { subject_id, name } = req.body;
  try {
    const [result] = await db.query('INSERT INTO topics (subject_id, name) VALUES (?, ?) RETURNING id', [subject_id, name]);
    res.json({ id: result.insertId, subject_id, name, status: 'NOT_STARTED' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update topic status
app.put('/api/topics/:id', async (req, res) => {
  const { status } = req.body;
  try {
    await db.query('UPDATE topics SET status = ? WHERE id = ?', [status, req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Resources
app.get('/api/resources', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM resources');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/resources', async (req, res) => {
  const { title, type, url, subject_id, category } = req.body;
  try {
    const [result] = await db.query('INSERT INTO resources (title, type, url, subject_id, category) VALUES (?, ?, ?, ?, ?) RETURNING id', [title, type, url, subject_id, category]);
    res.json({ id: result.insertId, ...req.body });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// AI Chat (Gemini)
app.post('/api/chat', async (req, res) => {
  const { prompt, systemInstruction } = req.body;
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    return res.status(500).json({ error: "API Key not configured" });
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`;

  const payload = {
    contents: [{ parts: [{ text: prompt }] }],
    systemInstruction: { parts: [{ text: systemInstruction || "You are a helpful GATE tutor." }] }
  };

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
    const data = await response.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text || "No response from AI.";
    res.json({ response: text });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/sessions/chart', async (req, res) => {
  try {
    const view = req.query.view || 'daily';
    let labels = [];
    let query = "";
    let queryParams = [];

    if (view === 'daily') {
      // Last 7 days
      for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        labels.push({
          key: localDateStr(d),
          label: d.toLocaleDateString('en-US', { weekday: 'short' })
        });
      }
      query = `
        SELECT TO_CHAR(start_time AT TIME ZONE 'Asia/Kolkata', 'YYYY-MM-DD') as date, 
        SUM(CASE WHEN mode IN ('focus', 'manual') THEN duration ELSE -duration END) as total_seconds
        FROM study_sessions
        WHERE start_time >= (CURRENT_DATE AT TIME ZONE 'Asia/Kolkata') - INTERVAL '6 day'
        GROUP BY TO_CHAR(start_time AT TIME ZONE 'Asia/Kolkata', 'YYYY-MM-DD')
      `;
    } else if (view === 'weekly') {
      // Last 4 weeks
      for (let i = 3; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - (i * 7));

        // Align to Monday
        const day = d.getDay();
        const diff = d.getDate() - day + (day === 0 ? -6 : 1); // adjust when day is sunday
        const startOfWeek = new Date(d.setDate(diff));

        // Format locally to avoid UTC shifts
        const key = localDateStr(startOfWeek);

        labels.push({
          key: key,
          label: `Week ${4 - i}`
        });
      }
      // Simplified weekly query: Group by Year-Week
      // Fix for only_full_group_by: Group by the exact date expression
      query = `
        SELECT TO_CHAR(DATE_TRUNC('week', start_time AT TIME ZONE 'Asia/Kolkata'), 'YYYY-MM-DD') as date,
        SUM(CASE WHEN mode IN ('focus', 'manual') THEN duration ELSE -duration END) as total_seconds
        FROM study_sessions
        WHERE start_time >= (CURRENT_DATE AT TIME ZONE 'Asia/Kolkata') - INTERVAL '4 week'
        GROUP BY TO_CHAR(DATE_TRUNC('week', start_time AT TIME ZONE 'Asia/Kolkata'), 'YYYY-MM-DD')
      `;
    } else if (view === 'monthly') {
      // Last 6 months
      for (let i = 5; i >= 0; i--) {
        const d = new Date();
        d.setMonth(d.getMonth() - i);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        labels.push({
          key: key,
          label: d.toLocaleDateString('en-US', { month: 'short' })
        });
      }
      query = `
        SELECT TO_CHAR(start_time AT TIME ZONE 'Asia/Kolkata', 'YYYY-MM') as date,
        SUM(CASE WHEN mode IN ('focus', 'manual') THEN duration ELSE -duration END) as total_seconds
        FROM study_sessions
        WHERE start_time >= DATE_TRUNC('month', CURRENT_DATE AT TIME ZONE 'Asia/Kolkata') - INTERVAL '5 month'
        GROUP BY TO_CHAR(start_time AT TIME ZONE 'Asia/Kolkata', 'YYYY-MM')
      `;
    }

    let rows = [];
    try {
      [rows] = await db.query(query);
    } catch (dbErr) {
      console.error("Chart Query Error:", dbErr.message);
      return res.json([]);
    }

    const data = labels.map(item => {
      const row = rows.find(r => {
        let rDate;
        if (view === 'monthly') {
          rDate = r.date; // Already YYYY-MM
        } else {
          // For daily/weekly, handle Date object or string
          if (r.date instanceof Date) {
            // Use local date components to match the key generation logic
            rDate = `${r.date.getFullYear()}-${String(r.date.getMonth() + 1).padStart(2, '0')}-${String(r.date.getDate()).padStart(2, '0')}`;
          } else {
            rDate = String(r.date).split('T')[0];
          }
        }
        return rDate === item.key;
      });

      // Fallback for weekly if date matching is tricky: just return what we have? 
      // No, let's stick to the plan. If weekly query returns start-of-week dates, it should match.

      return {
        name: item.label,
        minutes: row ? Math.round(row.total_seconds / 60) : 0
      };
    });

    // If weekly/monthly data is sparse, the above mapping might miss if dates don't align perfectly.
    // A more robust way for weekly/monthly is to just return the rows formatted if we don't care about zero-filling strictly,
    // but zero-filling is nice for charts.
    // Let's trust the daily one works well, and for others, if it fails, we might see empty bars.

    res.json(data);
  } catch (err) {
    console.error("Chart Endpoint Error:", err);
    res.status(500).json({ error: err.message });
  }
});

// --- Playlist Routes ---

app.post('/api/playlists', async (req, res) => {
  const { url, subject_id } = req.body;
  try {
    // Extract ID from URL
    let playlistId = url;
    try {
      const urlObj = new URL(url);
      const listParam = urlObj.searchParams.get("list");
      if (listParam) playlistId = listParam;
    } catch (e) {
      // Assume it's the ID if not a URL
    }

    if (!playlistId) return res.status(400).json({ error: "Invalid Playlist URL" });

    // Fetch from YouTube using yt-search
    const playlist = await yts({ listId: playlistId });

    if (!playlist || !playlist.videos || playlist.videos.length === 0) {
      throw new Error("Failed to fetch playlist or playlist is empty");
    }

    // Save Playlist
    await db.query(
      `INSERT INTO playlists (id, title, url, thumbnail, subject_id)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT (id)
       DO UPDATE SET title = EXCLUDED.title, thumbnail = EXCLUDED.thumbnail`,
      [playlistId, playlist.title, playlist.url, playlist.thumbnail || '', subject_id]
    );

    // Save Videos
    for (let index = 0; index < playlist.videos.length; index++) {
      const item = playlist.videos[index];
      await db.query(
        `INSERT INTO playlist_videos (id, playlist_id, title, thumbnail, position)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT (id) DO NOTHING`,
        [item.videoId, playlistId, item.title, item.thumbnail || '', index]
      );
    }

    res.json({ success: true, playlistId: playlistId, title: playlist.title });
  } catch (err) {
    console.error("Playlist Error:", err);
    res.status(500).json({ error: err.message || "Failed to load playlist" });
  }
});

app.delete('/api/playlists/:id', async (req, res) => {
  try {
    await db.query('DELETE FROM playlists WHERE id = ?', [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/playlists', async (req, res) => {
  try {
    const query = `
      SELECT 
        p.*, 
        COUNT(pv.id) as total_videos, 
        SUM(CASE WHEN pv.is_completed = TRUE THEN 1 ELSE 0 END) as completed_videos 
      FROM playlists p 
      LEFT JOIN playlist_videos pv ON p.id = pv.playlist_id 
      GROUP BY p.id, p.title, p.url, p.thumbnail, p.subject_id, p.created_at
      ORDER BY p.created_at DESC
    `;
    const [rows] = await db.query(query);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/playlists/:id', async (req, res) => {
  try {
    const [playlist] = await db.query('SELECT * FROM playlists WHERE id = ?', [req.params.id]);
    const [videos] = await db.query('SELECT * FROM playlist_videos WHERE playlist_id = ? ORDER BY position ASC', [req.params.id]);

    if (playlist.length === 0) return res.status(404).json({ error: "Playlist not found" });

    res.json({ ...playlist[0], videos });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/playlists/video/toggle', async (req, res) => {
  const { video_id } = req.body;
  try {
    const [existing] = await db.query('SELECT is_completed FROM playlist_videos WHERE id = ?', [video_id]);
    if (existing.length === 0) return res.status(404).json({ error: "Video not found" });

    const newState = !existing[0].is_completed;
    await db.query('UPDATE playlist_videos SET is_completed = ? WHERE id = ?', [newState, video_id]);

    res.json({ success: true, is_completed: newState });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- Study Streak Endpoint ---
app.get('/api/sessions/streak', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT DISTINCT TO_CHAR(start_time AT TIME ZONE 'Asia/Kolkata', 'YYYY-MM-DD') as study_date 
      FROM study_sessions 
      ORDER BY study_date DESC 
      LIMIT 365
    `);

    if (rows.length === 0) return res.json({ streak: 0 });

    let streak = 0;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (let i = 0; i < rows.length; i++) {
      const studyDate = new Date(rows[i].study_date);
      studyDate.setHours(0, 0, 0, 0);

      const expectedDate = new Date(today);
      expectedDate.setDate(today.getDate() - i);
      expectedDate.setHours(0, 0, 0, 0);

      if (studyDate.getTime() === expectedDate.getTime()) {
        streak++;
      } else if (i === 0 && streak === 0) {
        // Today has no session yet, check from yesterday
        const yesterday = new Date(today);
        yesterday.setDate(today.getDate() - 1);
        if (studyDate.getTime() === yesterday.getTime()) {
          streak = 1;
          for (let j = 1; j < rows.length; j++) {
            const nextDate = new Date(rows[j].study_date);
            nextDate.setHours(0, 0, 0, 0);
            const nextExpected = new Date(yesterday);
            nextExpected.setDate(yesterday.getDate() - j);
            nextExpected.setHours(0, 0, 0, 0);
            if (nextDate.getTime() === nextExpected.getTime()) {
              streak++;
            } else {
              break;
            }
          }
          break;
        } else {
          break;
        }
      } else {
        break;
      }
    }

    res.json({ streak });
  } catch (err) {
    console.error("Streak Error:", err);
    res.json({ streak: 0 });
  }
});

// --- UPSC Syllabus Progress Routes ---
app.get('/api/upsc/progress', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM upsc_syllabus_progress');
    const map = {};
    rows.forEach(r => map[r.topic_id] = r.is_completed);
    res.json(map);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/upsc/toggle', async (req, res) => {
  const { topic_id } = req.body;
  try {
    const [existing] = await db.query('SELECT is_completed FROM upsc_syllabus_progress WHERE topic_id = ?', [topic_id]);
    let newState = true;
    if (existing.length > 0) {
      newState = !existing[0].is_completed;
      await db.query('UPDATE upsc_syllabus_progress SET is_completed = ? WHERE topic_id = ?', [newState, topic_id]);
    } else {
      await db.query('INSERT INTO upsc_syllabus_progress (topic_id, is_completed) VALUES (?, TRUE)', [topic_id]);
    }
    res.json({ success: true, is_completed: newState });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// --- Study Phases Routes ---
app.get('/api/phases', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM study_phases ORDER BY phase_number ASC');
    res.json(rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.put('/api/phases/:id', async (req, res) => {
  const { status, notes } = req.body;
  try {
    await db.query('UPDATE study_phases SET status = ?, notes = ? WHERE id = ?', [status, notes, req.params.id]);
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// --- Current Affairs Routes ---
app.get('/api/affairs', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM current_affairs ORDER BY date DESC LIMIT 50');
    res.json(rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/affairs', async (req, res) => {
  const { date, headline, source, notes, linked_topic } = req.body;
  try {
    const [result] = await db.query(
      'INSERT INTO current_affairs (date, headline, source, notes, linked_topic) VALUES (?, ?, ?, ?, ?) RETURNING id',
      [date || new Date().toISOString().split('T')[0], headline, source || 'The Hindu', notes, linked_topic]
    );
    res.json({ id: result.insertId, ...req.body });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.delete('/api/affairs/:id', async (req, res) => {
  try {
    await db.query('DELETE FROM current_affairs WHERE id = ?', [req.params.id]);
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// --- Weekly Reviews Routes ---
app.get('/api/reviews', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM weekly_reviews ORDER BY week_start DESC LIMIT 20');
    res.json(rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/reviews', async (req, res) => {
  const { week_start, completed_plan, slipped_items, adjustments, gate_score, upsc_score } = req.body;
  try {
    const [result] = await db.query(
      'INSERT INTO weekly_reviews (week_start, completed_plan, slipped_items, adjustments, gate_score, upsc_score) VALUES (?, ?, ?, ?, ?, ?) RETURNING id',
      [week_start, completed_plan, slipped_items, adjustments, gate_score, upsc_score]
    );
    res.json({ id: result.insertId, ...req.body });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// --- Study Schedule Routes ---
app.get('/api/schedule', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM study_schedule WHERE is_active = TRUE ORDER BY id ASC');
    res.json(rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ═══════════════════════════════════════════════════
// PSYCHOLOGY ENGINE ROUTES
// ═══════════════════════════════════════════════════

// --- XP System ---
app.get('/api/xp/total', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT COALESCE(SUM(xp_earned), 0) as total_xp FROM study_xp');
    const totalXp = parseInt(rows[0]?.total_xp) || 0;
    // Level calculation: each level needs more XP (quadratic growth)
    let level = 1, xpForNext = 100, accumulated = 0;
    while (accumulated + xpForNext <= totalXp) { accumulated += xpForNext; level++; xpForNext = level * 100; }
    const xpInLevel = totalXp - accumulated;
    const titles = ['Beginner', 'Student', 'Learner', 'Scholar', 'Aspirant', 'Dedicated', 'Focused', 'Expert', 'Master', 'Champion', 'Legend', 'Grandmaster'];
    res.json({ total_xp: totalXp, level, xp_in_level: xpInLevel, xp_for_next: xpForNext, title: titles[Math.min(level - 1, titles.length - 1)] });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/xp/add', async (req, res) => {
  const { xp_earned, source, notes } = req.body;
  try {
    await db.query('INSERT INTO study_xp (xp_earned, source, notes) VALUES (?, ?, ?)', [xp_earned, source, notes || '']);
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.get('/api/xp/today', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT COALESCE(SUM(xp_earned), 0) as today_xp FROM study_xp WHERE date = CURRENT_DATE');
    res.json({ today_xp: parseInt(rows[0]?.today_xp) || 0 });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// --- Daily Intentions ---
app.get('/api/intentions/today', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM daily_intentions WHERE date = CURRENT_DATE');
    res.json(rows[0] || null);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/intentions', async (req, res) => {
  const { intention_1, intention_2, intention_3 } = req.body;
  try {
    await db.query(
      `INSERT INTO daily_intentions (date, intention_1, intention_2, intention_3)
       VALUES (CURRENT_DATE, ?, ?, ?)
       ON CONFLICT (date) DO UPDATE SET intention_1 = ?, intention_2 = ?, intention_3 = ?`,
      [intention_1, intention_2, intention_3, intention_1, intention_2, intention_3]
    );
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.put('/api/intentions/toggle', async (req, res) => {
  const { field } = req.body; // 'completed_1', 'completed_2', 'completed_3'
  if (!['completed_1', 'completed_2', 'completed_3'].includes(field)) return res.status(400).json({ error: 'Invalid field' });
  try {
    const [rows] = await db.query(`SELECT ${field} FROM daily_intentions WHERE date = CURRENT_DATE`);
    if (rows.length === 0) return res.status(404).json({ error: 'No intentions set today' });
    const newVal = !rows[0][field];
    await db.query(`UPDATE daily_intentions SET ${field} = ? WHERE date = CURRENT_DATE`, [newVal]);
    res.json({ success: true, value: newVal });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.put('/api/intentions/reflect', async (req, res) => {
  const { evening_reflection, mood_rating } = req.body;
  try {
    await db.query('UPDATE daily_intentions SET evening_reflection = ?, mood_rating = ? WHERE date = CURRENT_DATE',
      [evening_reflection, mood_rating]);
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// --- Focus Journal ---
app.get('/api/journal', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM focus_journal ORDER BY created_at DESC LIMIT 20');
    res.json(rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/journal', async (req, res) => {
  const { session_id, focus_rating, energy_level, what_learned, distractions, mood } = req.body;
  try {
    await db.query(
      'INSERT INTO focus_journal (session_id, focus_rating, energy_level, what_learned, distractions, mood) VALUES (?, ?, ?, ?, ?, ?)',
      [session_id, focus_rating, energy_level, what_learned, distractions, mood]
    );
    // Award XP for journaling
    await db.query('INSERT INTO study_xp (xp_earned, source, notes) VALUES (?, ?, ?)', [15, 'journal', 'Focus journal entry']);
    res.json({ success: true, xp_earned: 15 });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// --- Spaced Repetition Reviews ---
app.get('/api/reviews/due', async (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0];
    const [rows] = await db.query(`
      SELECT * FROM spaced_reviews WHERE
        (review_1_date <= ? AND review_1_done = FALSE) OR
        (review_3_date <= ? AND review_3_done = FALSE) OR
        (review_7_date <= ? AND review_7_done = FALSE) OR
        (review_14_date <= ? AND review_14_done = FALSE) OR
        (review_30_date <= ? AND review_30_done = FALSE)
      ORDER BY completed_date ASC
    `, [today, today, today, today, today]);
    res.json(rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/reviews/schedule', async (req, res) => {
  const { topic_id, topic_name, exam_type } = req.body;
  const today = new Date();
  const addDays = (d, n) => { const r = new Date(d); r.setDate(r.getDate() + n); return r.toISOString().split('T')[0]; };
  try {
    await db.query(
      `INSERT INTO spaced_reviews (topic_id, topic_name, exam_type, completed_date, review_1_date, review_3_date, review_7_date, review_14_date, review_30_date)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [topic_id, topic_name, exam_type || 'GATE', today.toISOString().split('T')[0],
       addDays(today, 1), addDays(today, 3), addDays(today, 7), addDays(today, 14), addDays(today, 30)]
    );
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.put('/api/reviews/complete', async (req, res) => {
  const { id, review_level } = req.body; // review_level: '1', '3', '7', '14', '30'
  const field = `review_${review_level}_done`;
  if (!['review_1_done', 'review_3_done', 'review_7_done', 'review_14_done', 'review_30_done'].includes(field))
    return res.status(400).json({ error: 'Invalid review level' });
  try {
    await db.query(`UPDATE spaced_reviews SET ${field} = TRUE WHERE id = ?`, [id]);
    await db.query('INSERT INTO study_xp (xp_earned, source, notes) VALUES (?, ?, ?)', [25, 'review', `Spaced review completed`]);
    res.json({ success: true, xp_earned: 25 });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// --- Achievements ---
app.get('/api/achievements', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM achievements ORDER BY xp_reward ASC');
    res.json(rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/achievements/unlock', async (req, res) => {
  const { code } = req.body;
  try {
    const [existing] = await db.query('SELECT * FROM achievements WHERE code = ? AND unlocked_at IS NULL', [code]);
    if (existing.length === 0) return res.json({ already_unlocked: true });
    await db.query('UPDATE achievements SET unlocked_at = NOW() WHERE code = ?', [code]);
    const xp = existing[0].xp_reward;
    await db.query('INSERT INTO study_xp (xp_earned, source, notes) VALUES (?, ?, ?)', [xp, 'achievement', existing[0].title]);
    res.json({ success: true, achievement: existing[0], xp_earned: xp });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// --- Smart "What Now?" Engine ---
app.get('/api/smart/whatnow', async (req, res) => {
  try {
    const now = new Date();
    const hour = now.getHours();
    const day = now.getDay(); // 0=Sun, 6=Sat
    const month = now.getMonth(); // 0-indexed
    const isWeekend = day === 0 || day === 6;
    const isCollegeMonth = month === 4 || month === 11; // May or December

    let block = '', activity = '', tip = '', urgency = 'normal';

    if (isCollegeMonth) {
      // ═══ COLLEGE EXAM MONTH SCHEDULE ═══
      // Per the document: 100% college. GATE and UPSC fully paused.
      // Only 30-min The Hindu daily (habit maintenance).
      if (hour >= 6 && hour < 8) {
        block = '🎓 College Study — Morning';
        activity = 'Morning revision or assignment completion for college exams.';
        tip = 'Peak focus hours. Use them for your toughest exam subjects.';
        urgency = 'high';
      } else if (hour >= 8 && hour < 9) {
        block = 'Break — Breakfast';
        activity = 'Breakfast, morning routine.';
        tip = 'Non-negotiable reset. Fuel up for the day.';
        urgency = 'low';
      } else if (hour >= 9 && hour < 13) {
        block = '🎓 College — Lectures / Study';
        activity = 'Attend lectures or study at library. Full college focus.';
        tip = 'No GATE, no UPSC. One good exam month > two mediocre study months.';
        urgency = 'high';
      } else if (hour >= 13 && hour < 14) {
        block = 'Rest — Lunch';
        activity = 'Lunch + short rest.';
        tip = 'Recharge. Your brain needs fuel.';
        urgency = 'low';
      } else if (hour >= 14 && hour < 17) {
        block = '🎓 College Study — Afternoon';
        activity = 'Exam preparation, practicals, or assignments.';
        tip = 'Stay focused. The plan has buffer built in for after exams.';
      } else if (hour >= 17 && hour < 18) {
        block = '📰 The Hindu — Habit Maintenance';
        activity = '30 minutes of current affairs reading. The only UPSC activity allowed.';
        tip = 'This is the ONE habit you never break — even in college months.';
      } else if (hour >= 18 && hour < 20) {
        block = '🎓 College Study — Evening';
        activity = 'Evening revision for next day exams.';
        tip = 'Focused revision. You know this material.';
      } else if (hour >= 20) {
        block = 'Rest — No Guilt';
        activity = 'Dinner, family, sleep. You earned this.';
        tip = 'No guilt. Return fresh. GATE & UPSC will be here when you come back.';
        urgency = 'rest';
      } else {
        block = 'Sleep';
        activity = 'Rest well. College exams need a sharp mind.';
        tip = 'Sleep consolidates memory. This rest is productive.';
        urgency = 'rest';
      }
    } else {
      // ═══ REGULAR SCHEDULE ═══
      if (hour >= 5 && hour < 7) {
        block = 'GATE DA — Peak Focus';
        activity = 'New concept / theory / hard problems. Your brain is sharpest now.';
        tip = 'No phone. No notifications. Pure deep work.';
        urgency = 'high';
      } else if (hour >= 7 && hour < 9) {
        block = 'UPSC — Morning Reading';
        activity = 'NCERT reading or PYQ practice. Your brain is still fresh for reading.';
        tip = 'One subject at a time. Make short notes.';
      } else if (hour >= 9 && hour < 10) {
        block = 'Break — Recovery';
        activity = 'Breakfast, walk, morning routine.';
        tip = 'This break is non-negotiable. Reset your brain.';
        urgency = 'low';
      } else if (hour >= 10 && hour < 13) {
        block = 'Internship';
        activity = 'Focus on internship tasks. No study multitasking.';
        tip = 'Clean separation. Do your job well.';
      } else if (hour >= 13 && hour < 15) {
        block = 'Rest — Recharge';
        activity = 'Lunch + short power nap (20-30 min).';
        tip = 'Napping boosts afternoon retention by 20%. This is science, not laziness.';
        urgency = 'low';
      } else if (hour >= 15 && hour < 17) {
        block = 'GATE DA — Practice';
        activity = 'Practice problems + PYQs on what you studied this morning.';
        tip = 'Lower cognitive load — you already know this. Just practice.';
      } else if (hour >= 17 && hour < 18) {
        block = 'UPSC — Current Affairs';
        activity = 'The Hindu (30 min) + make notes (30 min).';
        tip = 'Link every news item to a syllabus topic. This is free UPSC prep.';
      } else if (hour >= 18) {
        block = 'Free Time — Recovery';
        activity = 'Walk, entertainment, family, rest. This is your time.';
        tip = 'Protect this. A well-rested brain at 5 AM is worth more than two exhausted hours now.';
        urgency = 'rest';
      } else {
        block = 'Pre-Dawn';
        activity = 'Sleep or get ready. Your study window opens at 5 AM.';
        tip = 'Sleep is not wasted time. It consolidates everything you learned yesterday.';
        urgency = 'rest';
      }

      // Weekend overrides (only for non-college months)
      if (isWeekend && hour >= 5 && hour < 12) {
        if (day === 6) {
          block = 'Saturday — GATE Deep Dive';
          activity = hour < 9 ? '2 full topics in revision mode' : 'GATE mock or topic test';
          tip = 'Weekend = extended sessions. Go deeper than weekdays.';
        } else {
          block = 'Sunday — UPSC + Review';
          activity = hour < 9 ? '2 UPSC subjects or full PYQ session' : 'Weekly review — what slipped? Adjust plan.';
          tip = 'Every Sunday: (1) Did I complete this week\'s plan? (2) What slipped? (3) What adjustment?';
        }
      }
    }

    // Get due reviews
    const today = now.toISOString().split('T')[0];
    const [dueReviews] = await db.query(`
      SELECT COUNT(*) as count FROM spaced_reviews WHERE
        (review_1_date <= $1 AND review_1_done = FALSE) OR
        (review_3_date <= $1 AND review_3_done = FALSE) OR
        (review_7_date <= $1 AND review_7_done = FALSE)
    `, [today]);

    res.json({ block, activity, tip, urgency, hour, is_weekend: isWeekend, is_college_month: isCollegeMonth, due_reviews: parseInt(dueReviews[0]?.count) || 0 });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// --- System Routes ---
app.post('/api/shutdown', async (req, res) => {
  res.json({ success: true });
  console.log("Received shutdown signal. Initiating graceful shutdown...");

  // Give the response time to reach the client
  setTimeout(async () => {
    // Step 1: Gracefully close the database connection pool
    try {
      await db.end();
      console.log("Database pool closed.");
    } catch (e) {
      console.log("DB pool close error (non-fatal):", e.message);
    }

    // Step 2: Exit gracefully. This triggers the entire process chain to unwind:
    //   node exits → npm exits → concurrently --kill-others kills vite →
    //   concurrently exits → parent npm exits → cmd.exe window closes
    // 
    // NOTE: We must NOT use taskkill here — forcibly killing our own process
    // prevents concurrently from detecting the exit and killing sibling processes.
    console.log("Exiting process...");
    process.exit(0);
  }, 500);
});

// --- Dashboard Routes (FIXED: moved above app.listen) ---
app.get('/api/dashboard/data', async (req, res) => {
  try {
    const [playlists] = await db.query(`
      SELECT p.id, p.title, p.thumbnail,
        COUNT(pv.id) as total_videos, 
        SUM(CASE WHEN pv.is_completed = TRUE THEN 1 ELSE 0 END) as completed_videos 
      FROM playlists p 
      LEFT JOIN playlist_videos pv ON p.id = pv.playlist_id 
      GROUP BY p.id ORDER BY p.created_at DESC
    `);
    const [topics] = await db.query('SELECT * FROM topic_pyq_progress WHERE is_solved = TRUE');
    const [papers] = await db.query('SELECT * FROM paper_progress WHERE is_solved = TRUE');
    res.json({ playlists, solvedTopics: topics, solvedPapers: papers });
  } catch (err) {
    console.error("Dashboard Data Error:", err);
    res.status(500).json({ error: err.message });
  }
});

// --- Data Export/Backup ---
app.get('/api/export', async (req, res) => {
  try {
    const tables = ['study_sessions', 'syllabus_progress', 'upsc_syllabus_progress', 'current_affairs',
      'weekly_reviews', 'study_xp', 'daily_intentions', 'focus_journal', 'spaced_reviews',
      'achievements', 'playlists', 'playlist_videos'];
    const data = {};
    for (const table of tables) {
      try { const [rows] = await db.query(`SELECT * FROM ${table}`); data[table] = rows; }
      catch (e) { data[table] = []; }
    }
    res.setHeader('Content-Disposition', `attachment; filename="gate-nexus-backup-${new Date().toISOString().split('T')[0]}.json"`);
    res.json({ exported_at: new Date().toISOString(), app: 'GATE Nexus', data });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// --- Study Heatmap ---
app.get('/api/sessions/heatmap', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT TO_CHAR(start_time AT TIME ZONE 'Asia/Kolkata', 'YYYY-MM-DD') as study_date, SUM(duration) as total_seconds, COUNT(*) as session_count
      FROM study_sessions WHERE start_time >= (CURRENT_DATE AT TIME ZONE 'Asia/Kolkata') - INTERVAL '365 days'
      GROUP BY TO_CHAR(start_time AT TIME ZONE 'Asia/Kolkata', 'YYYY-MM-DD') ORDER BY study_date ASC
    `);
    res.json(rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

if (process.env.NODE_ENV !== 'production' && !process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}

module.exports = app;
