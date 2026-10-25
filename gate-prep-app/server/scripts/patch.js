const fs = require('fs');

const file = '/home/suraj/Suraj/MY_OS/GATE PREP/gate-prep-app/server/db/init.js';
let content = fs.readFileSync(file, 'utf8');

const tables = [
    'study_sessions', 'todos', 'syllabus_progress', 'resources', 'playlists', 'playlist_videos',
    'library_paths', 'topic_pyq_progress', 'paper_progress', 'upsc_syllabus_progress', 'study_phases',
    'current_affairs', 'weekly_reviews', 'study_schedule', 'study_xp', 'daily_intentions',
    'focus_journal', 'spaced_reviews', 'achievements'
];

for (const table of tables) {
    if (['syllabus_progress', 'upsc_syllabus_progress'].includes(table)) {
        content = content.replace(
            new RegExp(`CREATE TABLE IF NOT EXISTS ${table} \\(\\s*topic_id VARCHAR\\(255\\) PRIMARY KEY,`),
            `CREATE TABLE IF NOT EXISTS ${table} (\n        topic_id VARCHAR(255),\n        user_id UUID REFERENCES users(id) ON DELETE CASCADE,\n        PRIMARY KEY(user_id, topic_id),`
        );
    } else if (table === 'topic_pyq_progress') {
        content = content.replace(/UNIQUE \(topic_name, year\)/, 'UNIQUE (user_id, topic_name, year)');
        content = content.replace(
            new RegExp(`CREATE TABLE IF NOT EXISTS ${table} \\(\\s*id SERIAL PRIMARY KEY,`),
            `CREATE TABLE IF NOT EXISTS ${table} (\n        id SERIAL PRIMARY KEY,\n        user_id UUID REFERENCES users(id) ON DELETE CASCADE,`
        );
    } else if (table === 'study_schedule') {
        content = content.replace(
            new RegExp(`CREATE TABLE IF NOT EXISTS ${table} \\(\\s*id SERIAL PRIMARY KEY,`),
            `CREATE TABLE IF NOT EXISTS ${table} (\n      id SERIAL PRIMARY KEY,\n      user_id UUID REFERENCES users(id) ON DELETE CASCADE,`
        );
    } else if (table === 'daily_intentions') {
        content = content.replace(
            new RegExp(`CREATE TABLE IF NOT EXISTS ${table} \\(\\s*id SERIAL PRIMARY KEY,\\s*date DATE NOT NULL UNIQUE,`),
            `CREATE TABLE IF NOT EXISTS ${table} (\n      user_id UUID REFERENCES users(id) ON DELETE CASCADE,\n      date DATE NOT NULL,\n      PRIMARY KEY(user_id, date),`
        );
    } else if (table === 'paper_progress') {
        content = content.replace(/UNIQUE \(year, stream\)/, 'UNIQUE (user_id, year, stream)');
        content = content.replace(
            new RegExp(`CREATE TABLE IF NOT EXISTS ${table} \\(\\s*id SERIAL PRIMARY KEY,`),
            `CREATE TABLE IF NOT EXISTS ${table} (\n        id SERIAL PRIMARY KEY,\n        user_id UUID REFERENCES users(id) ON DELETE CASCADE,`
        );
    } else if (table === 'playlists' || table === 'playlist_videos') {
        content = content.replace(
            new RegExp(`CREATE TABLE IF NOT EXISTS ${table} \\(\\s*id VARCHAR\\(255\\) PRIMARY KEY,`),
            `CREATE TABLE IF NOT EXISTS ${table} (\n        id VARCHAR(255) PRIMARY KEY,\n        user_id UUID REFERENCES users(id) ON DELETE CASCADE,`
        );
    } else {
        content = content.replace(
            new RegExp(`CREATE TABLE IF NOT EXISTS ${table} \\(\\s*id SERIAL PRIMARY KEY,`),
            `CREATE TABLE IF NOT EXISTS ${table} (\n        id SERIAL PRIMARY KEY,\n        user_id UUID REFERENCES users(id) ON DELETE CASCADE,`
        );
    }
}

const alter_statements = tables.map(table => `    try { await db.query('ALTER TABLE ${table} ADD COLUMN user_id UUID REFERENCES users(id) ON DELETE CASCADE'); } catch (e) {}`).join('\\n');

content = content.replace(
    'console.log("Database schema initialized/updated.");',
    `${alter_statements}\n    console.log("Database schema initialized/updated.");`
);

fs.writeFileSync(file, content);
