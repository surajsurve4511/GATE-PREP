const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const helmet = require('helmet');
const db = require('./db');
const { initDB } = require('./db/init');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

const localDateStr = (d) => {
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
};
global.localDateStr = localDateStr;

app.use(helmet());
app.use(cors());
app.use(bodyParser.json());

// Liveness must be reachable before routers that require authentication.
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Import Routes
const authRouter = require('./routes/auth');
const sessionsRouter = require('./routes/sessions');
const todosRouter = require('./routes/todos');
const syllabusRouter = require('./routes/syllabus');
const libraryRouter = require('./routes/library');
const pyqRouter = require('./routes/pyq');
const playlistsRouter = require('./routes/playlists');
const psychologyRouter = require('./routes/psychology');
const plannerRouter = require('./routes/planner');
const dashboardRouter = require('./routes/dashboard');
const aiRouter = require('./routes/ai');
const coursesRouter = require('./routes/courses');
const mentorRouter = require('./routes/mentor');
const parentRouter = require('./routes/parent');
const messagesRouter = require('./routes/messages');
const notificationsRouter = require('./routes/notifications');
const testsRouter = require('./routes/tests');
const notesRouter = require('./routes/notes');
const groupsRouter = require('./routes/groups');
const calendarRouter = require('./routes/calendar');
const flashcardsRouter = require('./routes/flashcards');

// Mount Routes
app.use('/api', authRouter);
app.use('/api', sessionsRouter);
app.use('/api', todosRouter);
app.use('/api', syllabusRouter);
app.use('/api', libraryRouter);
app.use('/api', pyqRouter);
app.use('/api', playlistsRouter);
app.use('/api', psychologyRouter);
app.use('/api', plannerRouter);
app.use('/api', dashboardRouter);
app.use('/api', aiRouter);
app.use('/api/ai', aiRouter);
app.use('/api', coursesRouter);
app.use('/api/mentor', mentorRouter);
app.use('/api/parent', parentRouter);
app.use('/api/messages', messagesRouter);
app.use('/api/notifications', notificationsRouter);
app.use('/api/tests', testsRouter);
app.use('/api/notes', notesRouter);
app.use('/api', notesRouter);
app.use('/api/groups', groupsRouter);
app.use('/api', groupsRouter);
app.use('/api/calendar', calendarRouter);
app.use('/api', calendarRouter);
app.use('/api/flashcards', flashcardsRouter);
app.use('/api', flashcardsRouter);

// Initialize DB Schema
app.dbReady = initDB();

app.post('/api/shutdown', async (req, res) => {
  res.json({ success: true });
  console.log("Received shutdown signal. Initiating graceful shutdown...");
  setTimeout(async () => {
    try {
      await db.end();
      console.log("Database pool closed.");
    } catch (e) {
      console.log("DB pool close error:", e.message);
    }
    console.log("Exiting process...");
    process.exit(0);
  }, 500);
});

if (process.env.NODE_ENV !== 'production' && !process.env.VERCEL && process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}

module.exports = app;
