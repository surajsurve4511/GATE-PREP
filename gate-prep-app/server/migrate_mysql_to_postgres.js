#!/usr/bin/env node
/**
 * Migration Script: MySQL dump -> PostgreSQL for GATE app
 *
 * Usage:
 *   node server/migrate_mysql_to_postgres.js ../all_mysql_databases.sql
 */

const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const args = process.argv.slice(2);
if (args.length === 0) {
	console.error('❌ Usage: node server/migrate_mysql_to_postgres.js <path_to_mysql_backup.sql>');
	console.error('   Example: node server/migrate_mysql_to_postgres.js ../all_mysql_databases.sql');
	process.exit(1);
}

const backupFilePath = args[0];

if (!fs.existsSync(backupFilePath)) {
	console.error(`❌ Backup file not found: ${backupFilePath}`);
	process.exit(1);
}

const TABLE_COLUMNS = {
	courses: ['id', 'code', 'name'],
	subjects: ['id', 'course_id', 'name', 'weightage'],
	topics: ['id', 'subject_id', 'name', 'status'],
	resources: ['id', 'title', 'type', 'url', 'subject_id', 'category'],
	study_sessions: ['id', 'start_time', 'end_time', 'duration', 'mode', 'session_label', 'notes'],
	todos: ['id', 'text', 'is_done', 'created_at'],
	syllabus_progress: ['topic_id', 'is_completed', 'updated_at'],
	topic_pyq_progress: ['id', 'topic_name', 'year', 'is_solved'],
	paper_progress: ['id', 'year', 'stream', 'is_solved'],
	playlists: ['id', 'title', 'url', 'thumbnail', 'subject_id', 'created_at'],
	playlist_videos: ['id', 'playlist_id', 'title', 'thumbnail', 'is_completed', 'position'],
	library_paths: ['id', 'name', 'path', 'type', 'category'],
	users: ['id', 'username', 'target_exam'],
};

const TABLE_PK = {
	courses: 'id',
	subjects: 'id',
	topics: 'id',
	resources: 'id',
	study_sessions: 'id',
	todos: 'id',
	syllabus_progress: 'topic_id',
	topic_pyq_progress: 'id',
	paper_progress: 'id',
	playlists: 'id',
	playlist_videos: 'id',
	library_paths: 'id',
	users: 'id',
};

function toBoolean(value) {
	if (value === null || value === undefined) return false;
	if (typeof value === 'boolean') return value;
	if (typeof value === 'number') return value === 1;
	const normalized = String(value).trim().toLowerCase();
	return normalized === '1' || normalized === 'true' || normalized === 't';
}

function stripQuotes(token) {
	if (token === null) return null;
	const trimmed = token.trim();
	if (trimmed.toUpperCase() === 'NULL') return null;
	if (trimmed.startsWith("'") && trimmed.endsWith("'")) {
		const inner = trimmed.slice(1, -1);
		return inner
			.replace(/\\'/g, "'")
			.replace(/\\\\/g, '\\')
			.replace(/\\n/g, '\n')
			.replace(/\\r/g, '\r')
			.replace(/\\t/g, '\t');
	}
	if (/^-?\d+$/.test(trimmed)) return Number(trimmed);
	return trimmed;
}

function splitRows(valuesPart) {
	const rows = [];
	let current = '';
	let level = 0;
	let inString = false;
	let escaped = false;

	for (let index = 0; index < valuesPart.length; index++) {
		const character = valuesPart[index];

		if (escaped) {
			current += character;
			escaped = false;
			continue;
		}

		if (inString && character === '\\') {
			current += character;
			escaped = true;
			continue;
		}

		if (character === "'") {
			inString = !inString;
			current += character;
			continue;
		}

		if (!inString && character === '(') {
			level++;
			current += character;
			continue;
		}

		if (!inString && character === ')') {
			level--;
			current += character;
			if (level === 0) {
				rows.push(current.trim());
				current = '';
			}
			continue;
		}

		if (!inString && level === 0 && character === ',') {
			continue;
		}

		current += character;
	}

	return rows;
}

function splitFields(rowText) {
	const cleaned = rowText.trim().replace(/^\(/, '').replace(/\)$/, '');
	const fields = [];
	let current = '';
	let inString = false;
	let escaped = false;

	for (let index = 0; index < cleaned.length; index++) {
		const character = cleaned[index];

		if (escaped) {
			current += character;
			escaped = false;
			continue;
		}

		if (inString && character === '\\') {
			current += character;
			escaped = true;
			continue;
		}

		if (character === "'") {
			inString = !inString;
			current += character;
			continue;
		}

		if (!inString && character === ',') {
			fields.push(current.trim());
			current = '';
			continue;
		}

		current += character;
	}

	if (current.length > 0) {
		fields.push(current.trim());
	}

	return fields.map(stripQuotes);
}

function mapValues(tableName, values) {
	switch (tableName) {
		case 'study_sessions':
			return [
				values[0],
				values[2],
				values[3],
				values[7] ?? (values[4] ? Number(values[4]) * 60 : null),
				values[8],
				values[6] || '',
				values[5] || '',
			];
		case 'resources':
			return [
				values[0],
				values[1],
				values[2],
				values[3],
				values[4] == null ? null : String(values[4]),
				values[5],
			];
		case 'topic_pyq_progress':
			return [values[0], values[1], String(values[2]), toBoolean(values[3])];
		case 'paper_progress':
			return [values[0], values[1], values[2], toBoolean(values[3])];
		case 'todos':
			return [values[0], values[1], toBoolean(values[2]), values[3]];
		case 'syllabus_progress':
			return [values[0], toBoolean(values[1]), values[2]];
		case 'playlist_videos':
			return [values[0], values[1], values[2], values[3], toBoolean(values[4]), values[5]];
		default:
			return values;
	}
}

async function ensureSchema(pool) {
	const ddl = [
		`CREATE TABLE IF NOT EXISTS courses (
			id INTEGER PRIMARY KEY,
			code VARCHAR(10) UNIQUE NOT NULL,
			name VARCHAR(100) NOT NULL
		)`,
		`CREATE TABLE IF NOT EXISTS subjects (
			id INTEGER PRIMARY KEY,
			course_id INTEGER REFERENCES courses(id) ON DELETE SET NULL,
			name VARCHAR(100) NOT NULL,
			weightage VARCHAR(50)
		)`,
		`CREATE TABLE IF NOT EXISTS topics (
			id INTEGER PRIMARY KEY,
			subject_id INTEGER REFERENCES subjects(id) ON DELETE SET NULL,
			name VARCHAR(255) NOT NULL,
			status VARCHAR(30) DEFAULT 'NOT_STARTED'
		)`,
		`CREATE TABLE IF NOT EXISTS resources (
			id INTEGER PRIMARY KEY,
			title VARCHAR(255) NOT NULL,
			type VARCHAR(50),
			url TEXT,
			subject_id VARCHAR(50),
			category VARCHAR(50),
			created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
		)`,
		`CREATE TABLE IF NOT EXISTS study_sessions (
			id INTEGER PRIMARY KEY,
			start_time TIMESTAMP,
			end_time TIMESTAMP,
			duration INT,
			mode VARCHAR(20),
			session_label VARCHAR(255),
			notes TEXT,
			created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
		)`,
		`CREATE TABLE IF NOT EXISTS todos (
			id INTEGER PRIMARY KEY,
			text VARCHAR(255) NOT NULL,
			is_done BOOLEAN DEFAULT FALSE,
			created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
		)`,
		`CREATE TABLE IF NOT EXISTS syllabus_progress (
			topic_id VARCHAR(255) PRIMARY KEY,
			is_completed BOOLEAN DEFAULT FALSE,
			updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
		)`,
		`CREATE TABLE IF NOT EXISTS topic_pyq_progress (
			id INTEGER PRIMARY KEY,
			topic_name VARCHAR(255) NOT NULL,
			year VARCHAR(10) NOT NULL,
			is_solved BOOLEAN DEFAULT FALSE,
			updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
			UNIQUE (topic_name, year)
		)`,
		`CREATE TABLE IF NOT EXISTS paper_progress (
			id INTEGER PRIMARY KEY,
			year INT NOT NULL,
			stream VARCHAR(10) NOT NULL,
			is_solved BOOLEAN DEFAULT FALSE,
			UNIQUE (year, stream)
		)`,
		`CREATE TABLE IF NOT EXISTS playlists (
			id VARCHAR(255) PRIMARY KEY,
			title VARCHAR(255),
			url TEXT,
			thumbnail TEXT,
			subject_id VARCHAR(50),
			created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
		)`,
		`CREATE TABLE IF NOT EXISTS playlist_videos (
			id VARCHAR(255) PRIMARY KEY,
			playlist_id VARCHAR(255) REFERENCES playlists(id) ON DELETE CASCADE,
			title VARCHAR(255),
			thumbnail TEXT,
			is_completed BOOLEAN DEFAULT FALSE,
			position INT
		)`,
		`CREATE TABLE IF NOT EXISTS library_paths (
			id INTEGER PRIMARY KEY,
			name VARCHAR(255) NOT NULL,
			path TEXT NOT NULL,
			type VARCHAR(50),
			category VARCHAR(50),
			created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
		)`,
		`CREATE TABLE IF NOT EXISTS users (
			id INTEGER PRIMARY KEY,
			username VARCHAR(50) NOT NULL,
			target_exam VARCHAR(20) DEFAULT 'BOTH'
		)`,
	];

	for (const sql of ddl) {
		await pool.query(sql);
	}
}

async function resetSequences(pool) {
	const serialTables = [
		'courses',
		'subjects',
		'topics',
		'resources',
		'study_sessions',
		'todos',
		'topic_pyq_progress',
		'paper_progress',
		'library_paths',
		'users',
	];

	for (const table of serialTables) {
		await pool.query(
			`SELECT setval(pg_get_serial_sequence('${table}', 'id'), COALESCE((SELECT MAX(id) FROM ${table}), 1), true)`
		).catch(() => {});
	}
}

async function runMigration() {
	const pool = new Pool({
		host: process.env.DB_HOST || 'localhost',
		user: process.env.DB_USER,
		password: process.env.DB_PASSWORD,
		database: process.env.DB_NAME || 'gate',
		port: Number(process.env.DB_PORT || 5432),
	});

	try {
		console.log('📖 Reading MySQL backup file...');
		const sqlContent = fs.readFileSync(backupFilePath, 'utf8');

		const gateDbMatch = sqlContent.match(/-- Current Database: `gate`[\s\S]*?(?=-- Current Database:|$)/);

		if (!gateDbMatch || !gateDbMatch[0]) {
			console.error('❌ Could not find `gate` database section in MySQL dump.');
			process.exit(1);
		}

		const gateSection = gateDbMatch[0];

		console.log('✅ Backup file loaded.');
		console.log('🧱 Ensuring PostgreSQL schema exists...');
		await ensureSchema(pool);

		const insertStatements = gateSection.match(/INSERT INTO\s+`[^`]+`\s+VALUES\s+[\s\S]*?;/gi) || [];

		if (insertStatements.length === 0) {
			console.error('❌ No INSERT statements found in gate section.');
			process.exit(1);
		}

		console.log(`🔍 Found ${insertStatements.length} INSERT statements.`);
		console.log('⏳ Importing data...\n');

		const importedTables = new Set();
		let rowCount = 0;
		let skippedCount = 0;

		for (const statement of insertStatements) {
			const tableMatch = statement.match(/INSERT INTO\s+`([^`]+)`\s+VALUES\s+([\s\S]*);/i);
			if (!tableMatch) continue;

			const tableName = tableMatch[1];
			const valuesPart = tableMatch[2];

			if (!TABLE_COLUMNS[tableName]) {
				skippedCount++;
				continue;
			}

			const rows = splitRows(valuesPart);
			const columns = TABLE_COLUMNS[tableName];
			const pk = TABLE_PK[tableName];

			for (const rowText of rows) {
				try {
					const rawValues = splitFields(rowText);
					const mappedValues = mapValues(tableName, rawValues);

					const placeholders = mappedValues.map((_, idx) => `$${idx + 1}`).join(', ');
					const sql = `INSERT INTO ${tableName} (${columns.join(', ')}) VALUES (${placeholders}) ON CONFLICT (${pk}) DO NOTHING`;

					await pool.query(sql, mappedValues);
					rowCount++;
					importedTables.add(tableName);
				} catch (error) {
					console.error(`⚠️  Row import failed for table '${tableName}':`, error.message);
					skippedCount++;
				}
			}
		}

		await resetSequences(pool);

		console.log('\n✅ Migration completed!');
		console.log(`   Tables imported: ${importedTables.size}`);
		console.log(`   Rows processed: ${rowCount}`);
		if (skippedCount > 0) {
			console.log(`   Skipped rows/statements: ${skippedCount}`);
		}

		console.log('\n📊 Verifying migration...');
		const result = await pool.query(`
			SELECT tablename FROM pg_tables
			WHERE schemaname = 'public'
			ORDER BY tablename
		`);

		console.log('\n🗄️  Tables in gate database:');
		result.rows.forEach((row) => {
			console.log(`   - ${row.tablename}`);
		});

		await pool.end();
	} catch (error) {
		console.error('❌ Migration failed:', error.message);
		await pool.end();
		process.exit(1);
	}
}

runMigration();
