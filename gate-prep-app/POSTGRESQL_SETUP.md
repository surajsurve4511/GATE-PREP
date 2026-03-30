# GATE Prep App - PostgreSQL Setup (Ubuntu)

This guide walks you through migrating from MySQL to PostgreSQL and running the app on Ubuntu.

## Prerequisites

You should have:
- `all_mysql_databases.sql` - Your MySQL backup (in the parent directory)
- `all_databases.sql` - Optional PostgreSQL reference (not used for migration)
- Ubuntu with `sudo` access

## Step 1: Run the Automated Setup

```bash
cd /home/suraj/Suraj/MY_OS/GATE\ PREP/gate-prep-app
./setup.sh
```

The setup script will automatically:
1. ✅ Install Node.js (if not present)
2. ✅ Install PostgreSQL (if not present)  
3. ✅ Create `server/.env` with PostgreSQL configuration
4. ✅ Install all npm dependencies (root, client, server)
5. ✅ Create the `gate` PostgreSQL database
6. ✅ Add a "GATE Nexus" launcher to your applications menu

### During Setup:
When asked for PostgreSQL password, enter: **`Suraj9011@`**

> **Note:** The `.env` file will be created with your PostgreSQL credentials. It's already configured in the file but you can edit it later if needed.

---

## Step 2: Migrate Data from MySQL Backup

After setup completes, restore your data from the MySQL backup:

```bash
cd /home/suraj/Suraj/MY_OS/GATE\ PREP/gate-prep-app
node migrate_mysql_to_postgres.js ../all_mysql_databases.sql
```

This script will:
1. 📖 Read your MySQL backup file
2. 🔄 Convert MySQL syntax to PostgreSQL
3. 📝 Create tables if they don't exist
4. 📊 Import all your data (study sessions, todos, playlists, etc.)
5. ✅ Display a summary of what was imported

### Expected Output:
```
✅ Migration completed!
   Tables created: 7
   Rows inserted: 245
📊 Verifying migration...
🗄️  Tables in gate database:
   - paper_progress
   - playlist_videos
   - playlists
   - resources
   - study_sessions
   - syllabus_progress
   - todos
   - topic_pyq_progress
```

---

## Step 3: Launch the App

### Option A: Using the Launcher (GUI)
1. Open your Applications menu
2. Search for "GATE Nexus"
3. Click to launch

### Option B: Command Line
```bash
cd /home/suraj/Suraj/MY_OS/GATE\ PREP/gate-prep-app
./launch.sh
```

The app will:
- Start the Express backend (port 5000)
- Start the Vite development server (port 5173)
- Automatically open in your default browser at `http://localhost:5173`

---

## Troubleshooting

### PostgreSQL service won't start
```bash
sudo systemctl start postgresql
sudo systemctl status postgresql
```

### Connection refused error
Check that PostgreSQL is running:
```bash
sudo systemctl status postgresql
```

And verify credentials in `server/.env`:
```bash
cat gate-prep-app/server/.env
```

### Migration script can't find MySQL backup
Ensure `all_mysql_databases.sql` is in the parent directory:
```bash
ls -lh ~/Suraj/MY_OS/GATE\ PREP/all_mysql_databases.sql
```

### Tables already exist error
This is safe to ignore - the migration script will skip tables that already exist.

### Data Verification
After migration, verify your data was imported:

```bash
# Connect to PostgreSQL
sudo -u postgres psql -d gate

# List tables
\dt

# Count records
SELECT COUNT(*) FROM study_sessions;
SELECT COUNT(*) FROM todos;

# Exit
\q
```

---

## Stopping the App

Press `Ctrl+C` in the terminal where you ran `./launch.sh`

---

## Configuration

### Change Database Credentials
Edit `server/.env`:
```bash
nano gate-prep-app/server/.env
```

### Add Gemini API Key
```bash
# Edit .env and add your API key
GEMINI_API_KEY=your_key_here
```

Then restart the app.

---

## Database Backup

To backup your PostgreSQL database:

```bash
# Backup the 'gate' database
pg_dump -U postgres -d gate > gate_backup.sql

# Backup with data and schema
pg_dump -U postgres -d gate --no-owner > gate_backup.sql
```

---

## Next Steps

1. ✅ Verify all your data is migrated: `node migrate_mysql_to_postgres.js ../all_mysql_databases.sql`
2. 🚀 Launch the app: `./launch.sh`
3. 📚 Access at `http://localhost:5173`
4. 🎯 Continue your GATE preparation!

---

## Need Help?

If you encounter issues:
1. Check `server/.env` has correct PostgreSQL credentials
2. Ensure PostgreSQL is running: `sudo systemctl status postgresql`
3. Check server logs: `node server/index.js` (will show errors)
4. Verify MySQL backup file exists and is readable
