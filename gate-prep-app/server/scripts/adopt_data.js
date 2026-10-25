const db = require('../db');

const tables = [
  'study_sessions', 'todos', 'syllabus_progress', 'resources', 'playlists', 'playlist_videos',
  'library_paths', 'topic_pyq_progress', 'paper_progress', 'upsc_syllabus_progress', 'study_phases',
  'current_affairs', 'weekly_reviews', 'study_schedule', 'study_xp', 'daily_intentions',
  'focus_journal', 'spaced_reviews', 'achievements'
];

async function adoptData() {
  const email = process.argv[2];
  
  if (!email) {
    console.error("Please provide an email address.");
    process.exit(1);
  }

  try {
    const [rows] = await db.query('SELECT id FROM users WHERE email = ?', [email]);
    if (!rows || rows.length === 0) {
      console.error(`User with email ${email} not found.`);
      process.exit(1);
    }
    
    const userId = rows[0].id;
    console.log(`Found user with UUID: ${userId}. Updating tables...`);

    for (const table of tables) {
      try {
        const [result] = await db.query(`UPDATE ${table} SET user_id = ? WHERE user_id IS NULL`, [userId]);
        console.log(`Updated ${table} - rows affected: ${result.rowCount || 0}`);
      } catch (err) {
        console.error(`Failed to update table ${table}:`, err.message);
      }
    }
    
    console.log("Adoption complete.");
  } catch (err) {
    console.error("Error adopting data:", err);
  } finally {
    process.exit(0);
  }
}

adoptData();
