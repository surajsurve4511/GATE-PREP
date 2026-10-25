import re

with open('/home/suraj/Suraj/MY_OS/GATE PREP/gate-prep-app/server/db/init.js', 'r') as f:
    content = f.read()

tables = [
    'study_sessions', 'todos', 'syllabus_progress', 'resources', 'playlists', 'playlist_videos',
    'library_paths', 'topic_pyq_progress', 'paper_progress', 'upsc_syllabus_progress', 'study_phases',
    'current_affairs', 'weekly_reviews', 'study_schedule', 'study_xp', 'daily_intentions',
    'focus_journal', 'spaced_reviews', 'achievements'
]

# Add user_id column to CREATE TABLE statements
for table in tables:
    if table in ['syllabus_progress', 'upsc_syllabus_progress']:
        content = re.sub(
            fr'CREATE TABLE IF NOT EXISTS {table} \(\s*topic_id VARCHAR\(255\) PRIMARY KEY,',
            f'CREATE TABLE IF NOT EXISTS {table} (\n        topic_id VARCHAR(255),\n        user_id UUID REFERENCES users(id) ON DELETE CASCADE,\n        PRIMARY KEY(user_id, topic_id),',
            content
        )
    elif table == 'topic_pyq_progress':
        content = re.sub(
            r'UNIQUE \(topic_name, year\)',
            r'UNIQUE (user_id, topic_name, year)',
            content
        )
        content = re.sub(
            fr'CREATE TABLE IF NOT EXISTS {table} \(\s*id SERIAL PRIMARY KEY,',
            f'CREATE TABLE IF NOT EXISTS {table} (\n        id SERIAL PRIMARY KEY,\n        user_id UUID REFERENCES users(id) ON DELETE CASCADE,',
            content
        )
    elif table == 'study_schedule':
        content = re.sub(
            fr'CREATE TABLE IF NOT EXISTS {table} \(\s*id SERIAL PRIMARY KEY,',
            f'CREATE TABLE IF NOT EXISTS {table} (\n      id SERIAL PRIMARY KEY,\n      user_id UUID REFERENCES users(id) ON DELETE CASCADE,',
            content
        )
    elif table == 'daily_intentions':
        content = re.sub(
            fr'CREATE TABLE IF NOT EXISTS {table} \(\s*id SERIAL PRIMARY KEY,\s*date DATE NOT NULL UNIQUE,',
            f'CREATE TABLE IF NOT EXISTS {table} (\n      user_id UUID REFERENCES users(id) ON DELETE CASCADE,\n      date DATE NOT NULL,\n      PRIMARY KEY(user_id, date),',
            content
        )
    elif table == 'paper_progress':
        content = re.sub(
            r'UNIQUE \(year, stream\)',
            r'UNIQUE (user_id, year, stream)',
            content
        )
        content = re.sub(
            fr'CREATE TABLE IF NOT EXISTS {table} \(\s*id SERIAL PRIMARY KEY,',
            f'CREATE TABLE IF NOT EXISTS {table} (\n        id SERIAL PRIMARY KEY,\n        user_id UUID REFERENCES users(id) ON DELETE CASCADE,',
            content
        )
    elif table == 'playlists':
        content = re.sub(
            fr'CREATE TABLE IF NOT EXISTS {table} \(\s*id VARCHAR\(255\) PRIMARY KEY,',
            f'CREATE TABLE IF NOT EXISTS {table} (\n        id VARCHAR(255) PRIMARY KEY,\n        user_id UUID REFERENCES users(id) ON DELETE CASCADE,',
            content
        )
    elif table == 'playlist_videos':
        content = re.sub(
            fr'CREATE TABLE IF NOT EXISTS {table} \(\s*id VARCHAR\(255\) PRIMARY KEY,',
            f'CREATE TABLE IF NOT EXISTS {table} (\n        id VARCHAR(255) PRIMARY KEY,\n        user_id UUID REFERENCES users(id) ON DELETE CASCADE,',
            content
        )
    else:
        content = re.sub(
            fr'CREATE TABLE IF NOT EXISTS {table} \(\s*id SERIAL PRIMARY KEY,',
            f'CREATE TABLE IF NOT EXISTS {table} (\n        id SERIAL PRIMARY KEY,\n        user_id UUID REFERENCES users(id) ON DELETE CASCADE,',
            content
        )

# Add ALTER TABLE statements
alter_statements = []
for table in tables:
    alter_statements.append(f"    try {{ await db.query('ALTER TABLE {table} ADD COLUMN user_id UUID REFERENCES users(id) ON DELETE CASCADE'); }} catch (e) {{}}")

alter_block = '\n'.join(alter_statements)

content = content.replace(
    'console.log("Database schema initialized/updated.");',
    f'{alter_block}\n    console.log("Database schema initialized/updated.");'
)

with open('/home/suraj/Suraj/MY_OS/GATE PREP/gate-prep-app/server/db/init.js', 'w') as f:
    f.write(content)
