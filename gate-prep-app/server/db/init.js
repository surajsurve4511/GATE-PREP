const db = require('../db');
const bcrypt = require('bcrypt');
const { seedMockTests } = require('./seed_questions');

const initDB = async () => {
  try {
    await db.query(`
      CREATE TABLE IF NOT EXISTS study_sessions (
        id SERIAL PRIMARY KEY,
        user_id UUID REFERENCES users(id) ON DELETE CASCADE,
        start_time TIMESTAMP,
        end_time TIMESTAMP,
        duration INT, 
        mode VARCHAR(20),
        session_label VARCHAR(255),
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    try { await db.query(`ALTER TABLE study_sessions ADD COLUMN IF NOT EXISTS session_label VARCHAR(255)`); } catch (e) {}
    try { await db.query(`ALTER TABLE study_sessions ADD COLUMN IF NOT EXISTS duration INT`); } catch (e) {}
    try { await db.query(`ALTER TABLE study_sessions ADD COLUMN IF NOT EXISTS mode VARCHAR(20)`); } catch (e) {}
    try { await db.query(`ALTER TABLE study_sessions ADD COLUMN IF NOT EXISTS notes TEXT`); } catch (e) {}

    await db.query(`
      CREATE TABLE IF NOT EXISTS todos (
        id SERIAL PRIMARY KEY,
        user_id UUID REFERENCES users(id) ON DELETE CASCADE,
        text VARCHAR(255) NOT NULL,
        is_done BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await db.query(`
      CREATE TABLE IF NOT EXISTS syllabus_progress (
        topic_id VARCHAR(255),
        user_id UUID REFERENCES users(id) ON DELETE CASCADE,
        PRIMARY KEY(user_id, topic_id),
        is_completed BOOLEAN DEFAULT FALSE,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await db.query(`
      CREATE TABLE IF NOT EXISTS resources (
        id SERIAL PRIMARY KEY,
        user_id UUID REFERENCES users(id) ON DELETE CASCADE,
        title VARCHAR(255) NOT NULL,
        type VARCHAR(50),
        url TEXT,
        subject_id VARCHAR(50),
        category VARCHAR(50),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await db.query(`
      CREATE TABLE IF NOT EXISTS playlists (
        id VARCHAR(255) PRIMARY KEY,
        user_id UUID REFERENCES users(id) ON DELETE CASCADE,
        title VARCHAR(255),
        url TEXT,
        thumbnail TEXT,
        subject_id VARCHAR(50),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await db.query(`
      CREATE TABLE IF NOT EXISTS playlist_videos (
        id VARCHAR(255) PRIMARY KEY,
        user_id UUID REFERENCES users(id) ON DELETE CASCADE,
        playlist_id VARCHAR(255),
        title VARCHAR(255),
        thumbnail TEXT,
        is_completed BOOLEAN DEFAULT FALSE,
        position INT,
        FOREIGN KEY (playlist_id) REFERENCES playlists(id) ON DELETE CASCADE
      )
    `);

    await db.query(`
      CREATE TABLE IF NOT EXISTS library_paths (
        id SERIAL PRIMARY KEY,
        user_id UUID REFERENCES users(id) ON DELETE CASCADE,
        name VARCHAR(255) NOT NULL,
        path TEXT NOT NULL,
        type VARCHAR(50),
        category VARCHAR(50),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await db.query(`
      CREATE TABLE IF NOT EXISTS topic_pyq_progress (
        id SERIAL PRIMARY KEY,
        user_id UUID REFERENCES users(id) ON DELETE CASCADE,
        topic_name VARCHAR(255) NOT NULL,
        year VARCHAR(10) NOT NULL,
        is_solved BOOLEAN DEFAULT FALSE,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE (user_id, topic_name, year)
      )
    `);

    await db.query(`
      CREATE TABLE IF NOT EXISTS paper_progress (
        id SERIAL PRIMARY KEY,
        user_id UUID REFERENCES users(id) ON DELETE CASCADE,
        year INT NOT NULL,
        stream VARCHAR(10) NOT NULL,
        is_solved BOOLEAN DEFAULT FALSE,
        UNIQUE (user_id, year, stream)
      )
    `);

    console.log("Database schema initialized/updated.");
    
    await db.query(`CREATE TABLE IF NOT EXISTS upsc_syllabus_progress (
      topic_id VARCHAR(255),
      user_id UUID REFERENCES users(id) ON DELETE CASCADE,
      PRIMARY KEY(user_id, topic_id),
      is_completed BOOLEAN DEFAULT FALSE,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`);

    await db.query(`CREATE TABLE IF NOT EXISTS study_phases (
      id SERIAL PRIMARY KEY,
      user_id UUID REFERENCES users(id) ON DELETE CASCADE,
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
      user_id UUID REFERENCES users(id) ON DELETE CASCADE,
      date DATE NOT NULL,
      headline VARCHAR(500) NOT NULL,
      source VARCHAR(100) DEFAULT 'The Hindu',
      notes TEXT,
      linked_topic VARCHAR(100),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`);

    await db.query(`CREATE TABLE IF NOT EXISTS weekly_reviews (
      id SERIAL PRIMARY KEY,
      user_id UUID REFERENCES users(id) ON DELETE CASCADE,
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
      user_id UUID REFERENCES users(id) ON DELETE CASCADE,
      day_type VARCHAR(20) NOT NULL DEFAULT 'weekday',
      time_slot VARCHAR(50) NOT NULL,
      block_name VARCHAR(100) NOT NULL,
      activity TEXT,
      notes TEXT,
      is_active BOOLEAN DEFAULT TRUE
    )`);

    console.log("Extended schema (UPSC + Planner) initialized.");

    await db.query(`CREATE TABLE IF NOT EXISTS study_xp (
      id SERIAL PRIMARY KEY,
      user_id UUID REFERENCES users(id) ON DELETE CASCADE,
      xp_earned INT NOT NULL DEFAULT 0,
      source VARCHAR(100),
      notes TEXT,
      date DATE NOT NULL DEFAULT CURRENT_DATE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`);

    await db.query(`CREATE TABLE IF NOT EXISTS daily_intentions (
      user_id UUID REFERENCES users(id) ON DELETE CASCADE,
      date DATE NOT NULL,
      PRIMARY KEY (user_id, date),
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
      user_id UUID REFERENCES users(id) ON DELETE CASCADE,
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
      user_id UUID REFERENCES users(id) ON DELETE CASCADE,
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
      user_id UUID REFERENCES users(id) ON DELETE CASCADE,
      code VARCHAR(100) NOT NULL,
      title VARCHAR(255) NOT NULL,
      description TEXT,
      icon VARCHAR(10) DEFAULT '🏆',
      xp_reward INT DEFAULT 50,
      unlocked_at TIMESTAMP,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      UNIQUE (user_id, code)
    )`);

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
        } catch (e) { }
      }
    }

    const serialTables = [
      'study_sessions', 'todos', 'resources', 'library_paths',
      'topic_pyq_progress', 'paper_progress', 'courses', 'subjects', 'topics',
      'messages', 'user_notifications',
      'mock_tests', 'test_questions', 'test_attempts', 'test_answers'
    ];
    for (const table of serialTables) {
      try {
        await db.query(`CREATE SEQUENCE IF NOT EXISTS ${table}_id_seq`);
        await db.query(`ALTER TABLE ${table} ALTER COLUMN id SET DEFAULT nextval('${table}_id_seq')`);
        await db.query(`ALTER SEQUENCE ${table}_id_seq OWNED BY ${table}.id`);
        await db.query(`SELECT setval('${table}_id_seq', COALESCE((SELECT MAX(id) FROM ${table}), 0) + 1, false)`);
      } catch (e) { }
    }

    console.log("Psychology Engine schema initialized.");

    // --- NEW TABLES FOR AUTH / MENTORS / PARENTS ---
    await db.query(`
      CREATE TABLE IF NOT EXISTS users (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        email VARCHAR(255) UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        name VARCHAR(255) NOT NULL,
        role VARCHAR(20) NOT NULL DEFAULT 'STUDENT',
        avatar_url TEXT,
        is_active BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    try { await db.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS calendar_token VARCHAR(64) UNIQUE`); } catch (e) {}
    try { await db.query(`CREATE INDEX IF NOT EXISTS idx_users_calendar_token ON users(calendar_token)`); } catch (e) {}

    await db.query(`
      CREATE TABLE IF NOT EXISTS mentor_assignments (
        id SERIAL PRIMARY KEY,
        mentor_id UUID REFERENCES users(id) ON DELETE CASCADE,
        student_id UUID REFERENCES users(id) ON DELETE CASCADE,
        status VARCHAR(20) DEFAULT 'active',
        assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        notes TEXT,
        UNIQUE(mentor_id, student_id)
      )
    `);

    await db.query(`
      CREATE TABLE IF NOT EXISTS parent_links (
        id SERIAL PRIMARY KEY,
        parent_id UUID REFERENCES users(id) ON DELETE CASCADE,
        student_id UUID REFERENCES users(id) ON DELETE CASCADE,
        permissions JSONB DEFAULT '{"view_progress": true, "view_sessions": true, "set_limits": false}',
        linked_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(parent_id, student_id)
      )
    `);

    await db.query(`
      CREATE TABLE IF NOT EXISTS mentor_tasks (
        id SERIAL PRIMARY KEY,
        mentor_id UUID REFERENCES users(id) ON DELETE CASCADE,
        student_id UUID REFERENCES users(id) ON DELETE CASCADE,
        title VARCHAR(255) NOT NULL,
        description TEXT,
        due_date DATE,
        priority VARCHAR(20) DEFAULT 'normal',
        status VARCHAR(20) DEFAULT 'pending',  -- pending, in_progress, completed
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await db.query(`
      CREATE TABLE IF NOT EXISTS mentor_feedback (
        id SERIAL PRIMARY KEY,
        mentor_id UUID REFERENCES users(id) ON DELETE CASCADE,
        student_id UUID REFERENCES users(id) ON DELETE CASCADE,
        context_type VARCHAR(50),  -- 'weekly_review', 'journal', 'task'
        context_id INT,
        feedback_text TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await db.query(`
      CREATE TABLE IF NOT EXISTS invite_codes (
        id SERIAL PRIMARY KEY,
        code VARCHAR(20) UNIQUE NOT NULL,
        created_by UUID REFERENCES users(id),
        role_for VARCHAR(20) NOT NULL,
        student_id UUID REFERENCES users(id),
        used_by UUID REFERENCES users(id),
        expires_at TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await db.query(`
      CREATE TABLE IF NOT EXISTS refresh_tokens (
        id SERIAL PRIMARY KEY,
        user_id UUID REFERENCES users(id) ON DELETE CASCADE,
        token TEXT UNIQUE NOT NULL,
        expires_at TIMESTAMP NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    const existingTables = [
      'study_sessions', 'todos', 'syllabus_progress', 'resources', 'playlists', 'playlist_videos',
      'library_paths', 'topic_pyq_progress', 'paper_progress', 'upsc_syllabus_progress', 'study_phases',
      'current_affairs', 'weekly_reviews', 'study_schedule', 'study_xp', 'daily_intentions',
      'focus_journal', 'spaced_reviews', 'achievements'
    ];
    for (const table of existingTables) {
      try { await db.query(`ALTER TABLE ${table} ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES users(id) ON DELETE CASCADE`); } catch (e) {}
    }

    console.log("Auth schema initialized.");

    // --- PHASE 3: PARENTAL CONTROLS SCHEMA ---
    await db.query(`
      CREATE TABLE IF NOT EXISTS parental_rules (
        id SERIAL PRIMARY KEY,
        parent_id UUID REFERENCES users(id) ON DELETE CASCADE,
        student_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
        rule_type VARCHAR(50) NOT NULL DEFAULT 'BLOCK_AI',
        feature_name VARCHAR(100),
        is_blocked BOOLEAN DEFAULT TRUE,
        rule_value JSONB DEFAULT '{}',
        is_active BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(parent_id, student_id, rule_type)
      )
    `);

    try { await db.query(`ALTER TABLE parental_rules ADD COLUMN IF NOT EXISTS feature_name VARCHAR(100)`); } catch (e) {}
    try { await db.query(`ALTER TABLE parental_rules ADD COLUMN IF NOT EXISTS is_blocked BOOLEAN DEFAULT TRUE`); } catch (e) {}
    try { await db.query(`ALTER TABLE parental_rules ADD COLUMN IF NOT EXISTS rule_value JSONB DEFAULT '{}'`); } catch (e) {}
    try { await db.query(`ALTER TABLE parental_rules ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE`); } catch (e) {}
    try { await db.query(`CREATE INDEX IF NOT EXISTS idx_parental_rules_student ON parental_rules(student_id)`); } catch (e) {}

    await db.query(`
      CREATE TABLE IF NOT EXISTS parent_notifications (
        id SERIAL PRIMARY KEY,
        parent_id UUID REFERENCES users(id) ON DELETE CASCADE,
        student_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
        rule_id INT REFERENCES parental_rules(id) ON DELETE SET NULL,
        type VARCHAR(50) NOT NULL DEFAULT 'RULE_VIOLATION',
        title VARCHAR(255) DEFAULT 'Parental Control Alert',
        message TEXT NOT NULL,
        details JSONB DEFAULT '{}',
        is_read BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    try { await db.query(`ALTER TABLE parent_notifications ADD COLUMN IF NOT EXISTS rule_id INT REFERENCES parental_rules(id) ON DELETE SET NULL`); } catch (e) {}
    try { await db.query(`ALTER TABLE parent_notifications ADD COLUMN IF NOT EXISTS title VARCHAR(255) DEFAULT 'Parental Control Alert'`); } catch (e) {}
    try { await db.query(`ALTER TABLE parent_notifications ADD COLUMN IF NOT EXISTS details JSONB DEFAULT '{}'`); } catch (e) {}
    try { await db.query(`CREATE INDEX IF NOT EXISTS idx_parent_notifications_parent ON parent_notifications(parent_id)`); } catch (e) {}
    try { await db.query(`CREATE INDEX IF NOT EXISTS idx_parent_notifications_student ON parent_notifications(student_id)`); } catch (e) {}

    console.log("Parental Controls schema initialized.");

    // --- PHASE 4: COMMUNICATION & NOTIFICATIONS SCHEMA ---
    await db.query(`
      CREATE TABLE IF NOT EXISTS messages (
        id SERIAL PRIMARY KEY,
        sender_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
        receiver_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
        content TEXT NOT NULL,
        is_read BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    try { await db.query(`CREATE INDEX IF NOT EXISTS idx_messages_sender ON messages(sender_id)`); } catch (e) {}
    try { await db.query(`CREATE INDEX IF NOT EXISTS idx_messages_receiver ON messages(receiver_id)`); } catch (e) {}
    try { await db.query(`CREATE INDEX IF NOT EXISTS idx_messages_conversation ON messages(sender_id, receiver_id, created_at)`); } catch (e) {}
    try { await db.query(`CREATE INDEX IF NOT EXISTS idx_messages_created ON messages(created_at)`); } catch (e) {}

    await db.query(`
      CREATE TABLE IF NOT EXISTS user_notifications (
        id SERIAL PRIMARY KEY,
        user_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
        type VARCHAR(50) NOT NULL DEFAULT 'TASK_ASSIGNED',
        title VARCHAR(255) NOT NULL,
        message TEXT NOT NULL,
        link TEXT,
        details JSONB DEFAULT '{}',
        is_read BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    try { await db.query(`CREATE INDEX IF NOT EXISTS idx_user_notifications_user_id ON user_notifications(user_id)`); } catch (e) {}
    try { await db.query(`CREATE INDEX IF NOT EXISTS idx_user_notifications_unread ON user_notifications(user_id, is_read)`); } catch (e) {}
    try { await db.query(`CREATE INDEX IF NOT EXISTS idx_user_notifications_created ON user_notifications(user_id, created_at DESC)`); } catch (e) {}

    console.log("Communication & Notifications schema initialized.");

    // --- PHASE 5.1: MOCK TEST ENGINE SCHEMA ---
    await db.query(`
      CREATE TABLE IF NOT EXISTS mock_tests (
        id SERIAL PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        description TEXT,
        stream VARCHAR(50) DEFAULT 'ALL',
        course_id INT,
        category VARCHAR(50) DEFAULT 'FULL_MOCK',
        subject VARCHAR(150),
        topic VARCHAR(150),
        difficulty VARCHAR(20) DEFAULT 'MEDIUM',
        duration INT NOT NULL DEFAULT 60,
        duration_minutes INT NOT NULL DEFAULT 60,
        total_questions INT NOT NULL DEFAULT 0,
        total_marks NUMERIC(6, 2) NOT NULL DEFAULT 0.0,
        question_ids JSONB DEFAULT '[]'::jsonb,
        is_custom BOOLEAN DEFAULT FALSE,
        is_active BOOLEAN DEFAULT TRUE,
        created_by UUID REFERENCES users(id) ON DELETE SET NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    try { await db.query(`ALTER TABLE mock_tests ADD COLUMN IF NOT EXISTS duration INT DEFAULT 60`); } catch (e) {}
    try { await db.query(`ALTER TABLE mock_tests ADD COLUMN IF NOT EXISTS duration_minutes INT DEFAULT 60`); } catch (e) {}
    try { await db.query(`ALTER TABLE mock_tests ADD COLUMN IF NOT EXISTS stream VARCHAR(50) DEFAULT 'ALL'`); } catch (e) {}
    try { await db.query(`ALTER TABLE mock_tests ADD COLUMN IF NOT EXISTS course_id INT`); } catch (e) {}
    try { await db.query(`ALTER TABLE mock_tests ADD COLUMN IF NOT EXISTS category VARCHAR(50) DEFAULT 'FULL_MOCK'`); } catch (e) {}
    try { await db.query(`ALTER TABLE mock_tests ADD COLUMN IF NOT EXISTS subject VARCHAR(150)`); } catch (e) {}
    try { await db.query(`ALTER TABLE mock_tests ADD COLUMN IF NOT EXISTS topic VARCHAR(150)`); } catch (e) {}
    try { await db.query(`ALTER TABLE mock_tests ADD COLUMN IF NOT EXISTS difficulty VARCHAR(20) DEFAULT 'MEDIUM'`); } catch (e) {}
    try { await db.query(`ALTER TABLE mock_tests ADD COLUMN IF NOT EXISTS total_questions INT DEFAULT 0`); } catch (e) {}
    try { await db.query(`ALTER TABLE mock_tests ADD COLUMN IF NOT EXISTS total_marks NUMERIC(6, 2) DEFAULT 0.0`); } catch (e) {}
    try { await db.query(`ALTER TABLE mock_tests ADD COLUMN IF NOT EXISTS question_ids JSONB DEFAULT '[]'::jsonb`); } catch (e) {}
    try { await db.query(`ALTER TABLE mock_tests ADD COLUMN IF NOT EXISTS is_custom BOOLEAN DEFAULT FALSE`); } catch (e) {}
    try { await db.query(`ALTER TABLE mock_tests ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE`); } catch (e) {}
    try { await db.query(`ALTER TABLE mock_tests ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES users(id) ON DELETE SET NULL`); } catch (e) {}
    try { await db.query(`ALTER TABLE mock_tests ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP`); } catch (e) {}
    try { await db.query(`ALTER TABLE mock_tests ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP`); } catch (e) {}
    try { await db.query(`CREATE INDEX IF NOT EXISTS idx_mock_tests_stream ON mock_tests(stream)`); } catch (e) {}
    try { await db.query(`CREATE INDEX IF NOT EXISTS idx_mock_tests_course_id ON mock_tests(course_id)`); } catch (e) {}
    try { await db.query(`CREATE INDEX IF NOT EXISTS idx_mock_tests_category ON mock_tests(category)`); } catch (e) {}
    try { await db.query(`CREATE INDEX IF NOT EXISTS idx_mock_tests_created_by ON mock_tests(created_by)`); } catch (e) {}
    try { await db.query(`CREATE INDEX IF NOT EXISTS idx_mock_tests_is_active ON mock_tests(is_active)`); } catch (e) {}

    await db.query(`
      CREATE TABLE IF NOT EXISTS test_questions (
        id SERIAL PRIMARY KEY,
        test_id INT REFERENCES mock_tests(id) ON DELETE CASCADE,
        stream VARCHAR(20) NOT NULL DEFAULT 'DA',
        course_id INT,
        subject VARCHAR(150) NOT NULL,
        topic VARCHAR(150) NOT NULL,
        question_type VARCHAR(10) NOT NULL DEFAULT 'MCQ',
        type VARCHAR(10) NOT NULL DEFAULT 'MCQ',
        question_text TEXT NOT NULL,
        options JSONB,
        correct_answer JSONB NOT NULL,
        tolerance_min NUMERIC(12, 4),
        tolerance_max NUMERIC(12, 4),
        numerical_min NUMERIC(12, 4),
        numerical_max NUMERIC(12, 4),
        numerical_tolerance NUMERIC(12, 4) DEFAULT 0.0,
        marks NUMERIC(4, 2) NOT NULL DEFAULT 1.0,
        negative_marks NUMERIC(4, 2) NOT NULL DEFAULT 0.33,
        explanation TEXT,
        difficulty VARCHAR(20) DEFAULT 'MEDIUM',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    try { await db.query(`ALTER TABLE test_questions ADD COLUMN IF NOT EXISTS test_id INT REFERENCES mock_tests(id) ON DELETE CASCADE`); } catch (e) {}
    try { await db.query(`ALTER TABLE test_questions ADD COLUMN IF NOT EXISTS stream VARCHAR(20) DEFAULT 'DA'`); } catch (e) {}
    try { await db.query(`ALTER TABLE test_questions ADD COLUMN IF NOT EXISTS course_id INT`); } catch (e) {}
    try { await db.query(`ALTER TABLE test_questions ADD COLUMN IF NOT EXISTS subject VARCHAR(150)`); } catch (e) {}
    try { await db.query(`ALTER TABLE test_questions ADD COLUMN IF NOT EXISTS topic VARCHAR(150)`); } catch (e) {}
    try { await db.query(`ALTER TABLE test_questions ADD COLUMN IF NOT EXISTS question_type VARCHAR(10) DEFAULT 'MCQ'`); } catch (e) {}
    try { await db.query(`ALTER TABLE test_questions ADD COLUMN IF NOT EXISTS type VARCHAR(10) DEFAULT 'MCQ'`); } catch (e) {}
    try { await db.query(`ALTER TABLE test_questions ADD COLUMN IF NOT EXISTS question_text TEXT`); } catch (e) {}
    try { await db.query(`ALTER TABLE test_questions ADD COLUMN IF NOT EXISTS options JSONB`); } catch (e) {}
    try { await db.query(`ALTER TABLE test_questions ADD COLUMN IF NOT EXISTS correct_answer JSONB`); } catch (e) {}
    try { await db.query(`ALTER TABLE test_questions ADD COLUMN IF NOT EXISTS tolerance_min NUMERIC(12, 4)`); } catch (e) {}
    try { await db.query(`ALTER TABLE test_questions ADD COLUMN IF NOT EXISTS tolerance_max NUMERIC(12, 4)`); } catch (e) {}
    try { await db.query(`ALTER TABLE test_questions ADD COLUMN IF NOT EXISTS numerical_min NUMERIC(12, 4)`); } catch (e) {}
    try { await db.query(`ALTER TABLE test_questions ADD COLUMN IF NOT EXISTS numerical_max NUMERIC(12, 4)`); } catch (e) {}
    try { await db.query(`ALTER TABLE test_questions ADD COLUMN IF NOT EXISTS numerical_tolerance NUMERIC(12, 4) DEFAULT 0.0`); } catch (e) {}
    try { await db.query(`ALTER TABLE test_questions ADD COLUMN IF NOT EXISTS marks NUMERIC(4, 2) DEFAULT 1.0`); } catch (e) {}
    try { await db.query(`ALTER TABLE test_questions ADD COLUMN IF NOT EXISTS negative_marks NUMERIC(4, 2) DEFAULT 0.33`); } catch (e) {}
    try { await db.query(`ALTER TABLE test_questions ADD COLUMN IF NOT EXISTS explanation TEXT`); } catch (e) {}
    try { await db.query(`ALTER TABLE test_questions ADD COLUMN IF NOT EXISTS difficulty VARCHAR(20) DEFAULT 'MEDIUM'`); } catch (e) {}
    try { await db.query(`CREATE INDEX IF NOT EXISTS idx_test_questions_test_id ON test_questions(test_id)`); } catch (e) {}
    try { await db.query(`CREATE INDEX IF NOT EXISTS idx_test_questions_stream ON test_questions(stream)`); } catch (e) {}
    try { await db.query(`CREATE INDEX IF NOT EXISTS idx_test_questions_course_id ON test_questions(course_id)`); } catch (e) {}
    try { await db.query(`CREATE INDEX IF NOT EXISTS idx_test_questions_subject ON test_questions(subject)`); } catch (e) {}
    try { await db.query(`CREATE INDEX IF NOT EXISTS idx_test_questions_topic ON test_questions(topic)`); } catch (e) {}
    try { await db.query(`CREATE INDEX IF NOT EXISTS idx_test_questions_qtype ON test_questions(question_type)`); } catch (e) {}
    try { await db.query(`CREATE INDEX IF NOT EXISTS idx_test_questions_type ON test_questions(type)`); } catch (e) {}

    await db.query(`
      CREATE TABLE IF NOT EXISTS test_attempts (
        id SERIAL PRIMARY KEY,
        user_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
        test_id INT REFERENCES mock_tests(id) ON DELETE CASCADE NOT NULL,
        status VARCHAR(20) NOT NULL DEFAULT 'in_progress',
        start_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        end_time TIMESTAMP,
        duration_seconds INT DEFAULT 0,
        time_taken_seconds INT DEFAULT 0,
        total_questions INT NOT NULL DEFAULT 0,
        total_marks NUMERIC(6, 2) NOT NULL DEFAULT 0.0,
        max_score NUMERIC(6, 2) NOT NULL DEFAULT 0.0,
        score NUMERIC(6, 2) NOT NULL DEFAULT 0.0,
        accuracy NUMERIC(5, 2) NOT NULL DEFAULT 0.0,
        attempted_count INT NOT NULL DEFAULT 0,
        correct_count INT NOT NULL DEFAULT 0,
        incorrect_count INT NOT NULL DEFAULT 0,
        unattempted_count INT NOT NULL DEFAULT 0,
        positive_marks NUMERIC(6, 2) NOT NULL DEFAULT 0.0,
        negative_marks NUMERIC(6, 2) NOT NULL DEFAULT 0.0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    try { await db.query(`ALTER TABLE test_attempts ADD COLUMN IF NOT EXISTS duration_seconds INT DEFAULT 0`); } catch (e) {}
    try { await db.query(`ALTER TABLE test_attempts ADD COLUMN IF NOT EXISTS time_taken_seconds INT DEFAULT 0`); } catch (e) {}
    try { await db.query(`ALTER TABLE test_attempts ADD COLUMN IF NOT EXISTS total_questions INT DEFAULT 0`); } catch (e) {}
    try { await db.query(`ALTER TABLE test_attempts ADD COLUMN IF NOT EXISTS total_marks NUMERIC(6, 2) DEFAULT 0.0`); } catch (e) {}
    try { await db.query(`ALTER TABLE test_attempts ADD COLUMN IF NOT EXISTS max_score NUMERIC(6, 2) DEFAULT 0.0`); } catch (e) {}
    try { await db.query(`ALTER TABLE test_attempts ADD COLUMN IF NOT EXISTS score NUMERIC(6, 2) DEFAULT 0.0`); } catch (e) {}
    try { await db.query(`ALTER TABLE test_attempts ADD COLUMN IF NOT EXISTS accuracy NUMERIC(5, 2) DEFAULT 0.0`); } catch (e) {}
    try { await db.query(`ALTER TABLE test_attempts ADD COLUMN IF NOT EXISTS attempted_count INT DEFAULT 0`); } catch (e) {}
    try { await db.query(`ALTER TABLE test_attempts ADD COLUMN IF NOT EXISTS correct_count INT DEFAULT 0`); } catch (e) {}
    try { await db.query(`ALTER TABLE test_attempts ADD COLUMN IF NOT EXISTS incorrect_count INT DEFAULT 0`); } catch (e) {}
    try { await db.query(`ALTER TABLE test_attempts ADD COLUMN IF NOT EXISTS unattempted_count INT DEFAULT 0`); } catch (e) {}
    try { await db.query(`ALTER TABLE test_attempts ADD COLUMN IF NOT EXISTS positive_marks NUMERIC(6, 2) DEFAULT 0.0`); } catch (e) {}
    try { await db.query(`ALTER TABLE test_attempts ADD COLUMN IF NOT EXISTS negative_marks NUMERIC(6, 2) DEFAULT 0.0`); } catch (e) {}
    try { await db.query(`CREATE INDEX IF NOT EXISTS idx_test_attempts_user_id ON test_attempts(user_id)`); } catch (e) {}
    try { await db.query(`CREATE INDEX IF NOT EXISTS idx_test_attempts_test_id ON test_attempts(test_id)`); } catch (e) {}
    try { await db.query(`CREATE INDEX IF NOT EXISTS idx_test_attempts_status ON test_attempts(status)`); } catch (e) {}
    try { await db.query(`CREATE INDEX IF NOT EXISTS idx_test_attempts_user_test ON test_attempts(user_id, test_id)`); } catch (e) {}

    await db.query(`
      CREATE TABLE IF NOT EXISTS test_answers (
        id SERIAL PRIMARY KEY,
        attempt_id INT REFERENCES test_attempts(id) ON DELETE CASCADE NOT NULL,
        question_id INT REFERENCES test_questions(id) ON DELETE CASCADE NOT NULL,
        selected_option JSONB,
        user_answer JSONB,
        is_attempted BOOLEAN DEFAULT FALSE,
        is_correct BOOLEAN DEFAULT FALSE,
        marks_awarded NUMERIC(5, 2) NOT NULL DEFAULT 0.0,
        marks_obtained NUMERIC(5, 2) NOT NULL DEFAULT 0.0,
        status VARCHAR(40) DEFAULT 'NOT_ANSWERED',
        time_spent_seconds INT DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(attempt_id, question_id)
      )
    `);

    try { await db.query(`ALTER TABLE test_answers ADD COLUMN IF NOT EXISTS selected_option JSONB`); } catch (e) {}
    try { await db.query(`ALTER TABLE test_answers ADD COLUMN IF NOT EXISTS user_answer JSONB`); } catch (e) {}
    try { await db.query(`ALTER TABLE test_answers ADD COLUMN IF NOT EXISTS is_attempted BOOLEAN DEFAULT FALSE`); } catch (e) {}
    try { await db.query(`ALTER TABLE test_answers ADD COLUMN IF NOT EXISTS is_correct BOOLEAN DEFAULT FALSE`); } catch (e) {}
    try { await db.query(`ALTER TABLE test_answers ADD COLUMN IF NOT EXISTS marks_awarded NUMERIC(5, 2) DEFAULT 0.0`); } catch (e) {}
    try { await db.query(`ALTER TABLE test_answers ADD COLUMN IF NOT EXISTS marks_obtained NUMERIC(5, 2) DEFAULT 0.0`); } catch (e) {}
    try { await db.query(`ALTER TABLE test_answers ADD COLUMN IF NOT EXISTS status VARCHAR(40) DEFAULT 'NOT_ANSWERED'`); } catch (e) {}
    try { await db.query(`ALTER TABLE test_answers ADD COLUMN IF NOT EXISTS time_spent_seconds INT DEFAULT 0`); } catch (e) {}
    try { await db.query(`CREATE INDEX IF NOT EXISTS idx_test_answers_attempt_id ON test_answers(attempt_id)`); } catch (e) {}
    try { await db.query(`CREATE INDEX IF NOT EXISTS idx_test_answers_question_id ON test_answers(question_id)`); } catch (e) {}
    try { await db.query(`CREATE INDEX IF NOT EXISTS idx_test_answers_attempt_question ON test_answers(attempt_id, question_id)`); } catch (e) {}

    const mockTestSerialTables = ['mock_tests', 'test_questions', 'test_attempts', 'test_answers'];
    for (const table of mockTestSerialTables) {
      try {
        await db.query(`CREATE SEQUENCE IF NOT EXISTS ${table}_id_seq`);
        await db.query(`ALTER TABLE ${table} ALTER COLUMN id SET DEFAULT nextval('${table}_id_seq')`);
        await db.query(`ALTER SEQUENCE ${table}_id_seq OWNED BY ${table}.id`);
        await db.query(`SELECT setval('${table}_id_seq', COALESCE((SELECT MAX(id) FROM ${table}), 0) + 1, false)`);
      } catch (e) {}
    }

    console.log("Phase 5.1 (Mock Test Engine) schema initialized.");

    // Seed mock tests and questions
    await seedMockTests(db);

    // Phase 5.2: Note-Taking & Knowledge Base Schema
    try {
      await db.query(`
        CREATE TABLE IF NOT EXISTS notes (
          id SERIAL PRIMARY KEY,
          user_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
          title VARCHAR(255) NOT NULL,
          content TEXT DEFAULT '',
          subject VARCHAR(100),
          topic_id VARCHAR(100),
          tags JSONB DEFAULT '[]'::jsonb,
          is_pinned BOOLEAN DEFAULT FALSE,
          color VARCHAR(30) DEFAULT 'default',
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);
    } catch (e) {}

    try { await db.query(`ALTER TABLE notes ADD COLUMN IF NOT EXISTS subject VARCHAR(100)`); } catch (e) {}
    try { await db.query(`ALTER TABLE notes ADD COLUMN IF NOT EXISTS topic_id VARCHAR(100)`); } catch (e) {}
    try { await db.query(`ALTER TABLE notes ADD COLUMN IF NOT EXISTS tags JSONB DEFAULT '[]'::jsonb`); } catch (e) {}
    try { await db.query(`ALTER TABLE notes ADD COLUMN IF NOT EXISTS is_pinned BOOLEAN DEFAULT FALSE`); } catch (e) {}
    try { await db.query(`ALTER TABLE notes ADD COLUMN IF NOT EXISTS color VARCHAR(30) DEFAULT 'default'`); } catch (e) {}
    try { await db.query(`ALTER TABLE notes ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP`); } catch (e) {}
    try { await db.query(`CREATE INDEX IF NOT EXISTS idx_notes_user ON notes(user_id)`); } catch (e) {}
    try { await db.query(`CREATE INDEX IF NOT EXISTS idx_notes_topic ON notes(topic_id)`); } catch (e) {}
    try { await db.query(`CREATE INDEX IF NOT EXISTS idx_notes_subject ON notes(subject)`); } catch (e) {}

    try {
      await db.query(`CREATE SEQUENCE IF NOT EXISTS notes_id_seq`);
      await db.query(`ALTER TABLE notes ALTER COLUMN id SET DEFAULT nextval('notes_id_seq')`);
      await db.query(`ALTER SEQUENCE notes_id_seq OWNED BY notes.id`);
      await db.query(`SELECT setval('notes_id_seq', COALESCE((SELECT MAX(id) FROM notes), 0) + 1, false)`);
    } catch (e) {}

    console.log("Phase 5.2 (Note-Taking Engine) schema initialized.");

    // Phase 5.3: Study Groups & Peer Collaboration Schema
    try {
      await db.query(`
        CREATE TABLE IF NOT EXISTS study_groups (
          id SERIAL PRIMARY KEY,
          name VARCHAR(255) NOT NULL,
          description TEXT,
          exam_target VARCHAR(100) NOT NULL,
          invite_code VARCHAR(30) UNIQUE NOT NULL,
          creator_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
          weekly_goal_hours NUMERIC(6, 2) DEFAULT 50.0,
          is_private BOOLEAN DEFAULT FALSE,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);
    } catch (e) {}

    try { await db.query(`ALTER TABLE study_groups ADD COLUMN IF NOT EXISTS weekly_goal_hours NUMERIC(6, 2) DEFAULT 50.0`); } catch (e) {}
    try { await db.query(`ALTER TABLE study_groups ADD COLUMN IF NOT EXISTS is_private BOOLEAN DEFAULT FALSE`); } catch (e) {}
    try { await db.query(`CREATE INDEX IF NOT EXISTS idx_study_groups_invite ON study_groups(invite_code)`); } catch (e) {}

    try {
      await db.query(`
        CREATE TABLE IF NOT EXISTS study_group_members (
          id SERIAL PRIMARY KEY,
          group_id INT REFERENCES study_groups(id) ON DELETE CASCADE NOT NULL,
          user_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
          role VARCHAR(20) DEFAULT 'member',
          joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          UNIQUE(group_id, user_id)
        )
      `);
    } catch (e) {}

    try { await db.query(`CREATE INDEX IF NOT EXISTS idx_group_members_user ON study_group_members(user_id)`); } catch (e) {}
    try { await db.query(`CREATE INDEX IF NOT EXISTS idx_group_members_group ON study_group_members(group_id)`); } catch (e) {}

    try {
      await db.query(`
        CREATE TABLE IF NOT EXISTS study_group_activities (
          id SERIAL PRIMARY KEY,
          group_id INT REFERENCES study_groups(id) ON DELETE CASCADE NOT NULL,
          user_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
          activity_type VARCHAR(50) NOT NULL,
          details JSONB DEFAULT '{}'::jsonb,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);
    } catch (e) {}

    try { await db.query(`CREATE INDEX IF NOT EXISTS idx_group_activities_group ON study_group_activities(group_id)`); } catch (e) {}

    for (const table of ['study_groups', 'study_group_members', 'study_group_activities']) {
      try {
        await db.query(`CREATE SEQUENCE IF NOT EXISTS ${table}_id_seq`);
        await db.query(`ALTER TABLE ${table} ALTER COLUMN id SET DEFAULT nextval('${table}_id_seq')`);
        await db.query(`ALTER SEQUENCE ${table}_id_seq OWNED BY ${table}.id`);
        await db.query(`SELECT setval('${table}_id_seq', COALESCE((SELECT MAX(id) FROM ${table}), 0) + 1, false)`);
      } catch (e) {}
    }

    console.log("Phase 5.3 (Study Groups Engine) schema initialized.");

    // --- PHASE 5.6: FLASHCARDS & ACTIVE RECALL ENGINE SCHEMA ---
    try {
      await db.query(`
        CREATE TABLE IF NOT EXISTS flashcard_decks (
          id SERIAL PRIMARY KEY,
          user_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
          title VARCHAR(255) NOT NULL,
          description TEXT,
          subject VARCHAR(100),
          color VARCHAR(50) DEFAULT 'blue',
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);
    } catch (e) {}

    try { await db.query(`CREATE INDEX IF NOT EXISTS idx_flashcard_decks_user ON flashcard_decks(user_id)`); } catch (e) {}

    try {
      await db.query(`
        CREATE TABLE IF NOT EXISTS flashcards (
          id SERIAL PRIMARY KEY,
          user_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
          deck_id INT REFERENCES flashcard_decks(id) ON DELETE CASCADE NOT NULL,
          front TEXT NOT NULL,
          back TEXT NOT NULL,
          hint TEXT,
          ease_factor NUMERIC(4, 2) DEFAULT 2.50,
          interval_days INT DEFAULT 0,
          repetitions INT DEFAULT 0,
          next_review_date DATE DEFAULT CURRENT_DATE,
          last_reviewed_at TIMESTAMP,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);
    } catch (e) {}

    try { await db.query(`CREATE INDEX IF NOT EXISTS idx_flashcards_user ON flashcards(user_id)`); } catch (e) {}
    try { await db.query(`CREATE INDEX IF NOT EXISTS idx_flashcards_deck ON flashcards(deck_id)`); } catch (e) {}
    try { await db.query(`CREATE INDEX IF NOT EXISTS idx_flashcards_due ON flashcards(user_id, next_review_date)`); } catch (e) {}

    for (const table of ['flashcard_decks', 'flashcards']) {
      try {
        await db.query(`CREATE SEQUENCE IF NOT EXISTS ${table}_id_seq`);
        await db.query(`ALTER TABLE ${table} ALTER COLUMN id SET DEFAULT nextval('${table}_id_seq')`);
        await db.query(`ALTER SEQUENCE ${table}_id_seq OWNED BY ${table}.id`);
        await db.query(`SELECT setval('${table}_id_seq', COALESCE((SELECT MAX(id) FROM ${table}), 0) + 1, false)`);
      } catch (e) {}
    }

    console.log("Phase 5.6 (Flashcards & Active Recall Engine) schema initialized.");

    // Seed default demo users for out-of-the-box login
    await seedDefaultUsers(db);
  } catch (err) {
    console.error("Schema Init Error:", err);
  }
};

const seedDefaultUsers = async (db) => {
  try {
    const defaultUsers = [
      {
        email: 'student@gatenexus.com',
        name: 'GATE Student',
        role: 'STUDENT',
        password: 'gate1234'
      },
      {
        email: 'mentor@gatenexus.com',
        name: 'Dr. Alan Turing',
        role: 'MENTOR',
        password: 'gate1234'
      },
      {
        email: 'parent@gatenexus.com',
        name: 'Parent Sharma',
        role: 'PARENT',
        password: 'gate1234'
      }
    ];

    const userMap = {};
    for (const u of defaultUsers) {
      const [existing] = await db.query('SELECT id, role FROM users WHERE email = $1', [u.email]);
      if (existing.length === 0) {
        const hash = await bcrypt.hash(u.password, 10);
        const [, inserted] = await db.query(
          `INSERT INTO users (email, password_hash, name, role) VALUES ($1, $2, $3, $4) RETURNING id, role`,
          [u.email, hash, u.name, u.role]
        );
        userMap[u.role] = inserted[0]?.id;
      } else {
        userMap[u.role] = existing[0]?.id;
      }
    }

    // Link mentor to student
    if (userMap.MENTOR && userMap.STUDENT) {
      const [assignment] = await db.query(
        'SELECT id FROM mentor_assignments WHERE mentor_id = $1 AND student_id = $2',
        [userMap.MENTOR, userMap.STUDENT]
      );
      if (assignment.length === 0) {
        await db.query(
          'INSERT INTO mentor_assignments (mentor_id, student_id) VALUES ($1, $2)',
          [userMap.MENTOR, userMap.STUDENT]
        );
      }
    }

    // Link parent to student
    if (userMap.PARENT && userMap.STUDENT) {
      const [link] = await db.query(
        'SELECT id FROM parent_links WHERE parent_id = $1 AND student_id = $2',
        [userMap.PARENT, userMap.STUDENT]
      );
      if (link.length === 0) {
        await db.query(
          'INSERT INTO parent_links (parent_id, student_id) VALUES ($1, $2)',
          [userMap.PARENT, userMap.STUDENT]
        );
      }
    }
  } catch (err) {
    console.warn('Default users seeding note:', err.message);
  }
};

module.exports = { initDB };
