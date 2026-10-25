const express = require('express');
const crypto = require('crypto');
const router = express.Router();
const { authMiddleware } = require('../middleware/auth');
const db = require('../db');

// Helper to escape text according to RFC 5545
function formatIcsText(str) {
  if (!str) return '';
  return String(str)
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

// Helper to format date into UTC timestamp YYYYMMDDTHHMMSSZ
function toIcsTimestamp(date) {
  const d = new Date(date);
  return d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
}

// Helper to format date into YYYYMMDD
function toIcsDateOnly(date) {
  const d = new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}${month}${day}`;
}

// Generate the RFC 5545 iCalendar content
async function buildCalendarIcs(userId) {
  const [userRows] = await db.query('SELECT name, email FROM users WHERE id = ?', [userId]);
  const userName = userRows[0]?.name || 'Student';

  // Fetch mentor tasks with deadlines
  const [tasks] = await db.query(
    `SELECT id, title, description, due_date, priority, status
     FROM mentor_tasks
     WHERE student_id = ? AND due_date IS NOT NULL`,
    [userId]
  );

  // Fetch spaced reviews due
  const [reviews] = await db.query(
    `SELECT id, topic_name,
            COALESCE(
              CASE WHEN NOT review_1_done THEN review_1_date END,
              CASE WHEN NOT review_3_done THEN review_3_date END,
              CASE WHEN NOT review_7_done THEN review_7_date END,
              CASE WHEN NOT review_14_done THEN review_14_date END,
              CASE WHEN NOT review_30_done THEN review_30_date END,
              review_1_date,
              completed_date
            ) AS next_review_date
     FROM spaced_reviews
     WHERE user_id = ? AND (review_1_date IS NOT NULL OR completed_date IS NOT NULL)`,
    [userId]
  );

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//GATE Nexus//Study Suite//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:GATE Nexus - ${formatIcsText(userName)}'s Study Plan`,
    'X-WR-TIMEZONE:Asia/Kolkata',
    'X-WR-CALDESC:Daily timetable slots, exam countdowns, mentor assignments, and spaced reviews.'
  ];

  const nowStamp = toIcsTimestamp(new Date());

  // 1. RECURRING DAILY STUDY SLOTS (RFC 5545 RRULE)
  // Base date for recurring events (e.g. current year Monday)
  const baseMonday = '20260105'; // A Monday
  const baseSaturday = '20260110'; // A Saturday
  const baseSunday = '20260111'; // A Sunday

  const recurringSlots = [
    // Weekday Slots (MO,TU,WE,TH,FR)
    {
      uid: `gate-weekday-slot1-${userId}`,
      summary: '⚡ GATE DA: Theory & Concept Deep Dive',
      desc: 'Morning peak focus block. No phones. Core subject theory & derivations.',
      start: `${baseMonday}T050000`,
      end: `${baseMonday}T070000`,
      rrule: 'RRULE:FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR',
      cat: 'GATE DA'
    },
    {
      uid: `gate-weekday-slot2-${userId}`,
      summary: '📖 UPSC: NCERT Reading & Foundation',
      desc: 'Morning UPSC GS reading, static syllabus coverage, and PYQs.',
      start: `${baseMonday}T070000`,
      end: `${baseMonday}T090000`,
      rrule: 'RRULE:FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR',
      cat: 'UPSC'
    },
    {
      uid: `gate-weekday-slot3-${userId}`,
      summary: '🎯 GATE DA: PYQs & Problem Solving',
      desc: 'Afternoon problem solving on morning theory. High volume question practice.',
      start: `${baseMonday}T150000`,
      end: `${baseMonday}T163000`,
      rrule: 'RRULE:FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR',
      cat: 'GATE DA'
    },
    {
      uid: `gate-weekday-slot4-${userId}`,
      summary: '📰 UPSC / Current Affairs: The Hindu & Notes',
      desc: 'Daily newspaper reading (30 min) + notes consolidation (30 min).',
      start: `${baseMonday}T163000`,
      end: `${baseMonday}T180000`,
      rrule: 'RRULE:FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR',
      cat: 'CURRENT AFFAIRS'
    },
    // Saturday Slots (SA)
    {
      uid: `gate-sat-slot1-${userId}`,
      summary: '🔥 GATE DA: Weekend Deep-Dive Revision',
      desc: '2 full topics consolidation & formula derivations.',
      start: `${baseSaturday}T050000`,
      end: `${baseSaturday}T090000`,
      rrule: 'RRULE:FREQ=WEEKLY;BYDAY=SA',
      cat: 'GATE DA'
    },
    {
      uid: `gate-sat-slot2-${userId}`,
      summary: '🧪 GATE DA: Full Mock Test (Timed CBT)',
      desc: 'Simulated 3-hour exam conditions in GATE CBT player.',
      start: `${baseSaturday}T090000`,
      end: `${baseSaturday}T120000`,
      rrule: 'RRULE:FREQ=WEEKLY;BYDAY=SA',
      cat: 'MOCK TEST'
    },
    // Sunday Slots (SU)
    {
      uid: `gate-sun-slot1-${userId}`,
      summary: '📚 UPSC: Subject Deep Dive & PYQ Session',
      desc: 'Extensive reading and answer writing practice.',
      start: `${baseSunday}T050000`,
      end: `${baseSunday}T090000`,
      rrule: 'RRULE:FREQ=WEEKLY;BYDAY=SU',
      cat: 'UPSC'
    },
    {
      uid: `gate-sun-slot2-${userId}`,
      summary: '🔄 Weekly Calibration & Plan Adjustment',
      desc: 'Review what slipped, calculate weekly hours, calibrate next week timetable.',
      start: `${baseSunday}T090000`,
      end: `${baseSunday}T120000`,
      rrule: 'RRULE:FREQ=WEEKLY;BYDAY=SU',
      cat: 'CALIBRATION'
    }
  ];

  for (const slot of recurringSlots) {
    lines.push(
      'BEGIN:VEVENT',
      `UID:${slot.uid}`,
      `DTSTAMP:${nowStamp}`,
      `DTSTART;TZID=Asia/Kolkata:${slot.start}`,
      `DTEND;TZID=Asia/Kolkata:${slot.end}`,
      slot.rrule,
      `SUMMARY:${formatIcsText(slot.summary)}`,
      `DESCRIPTION:${formatIcsText(slot.desc)}`,
      `CATEGORIES:${slot.cat}`,
      'STATUS:CONFIRMED',
      'TRANSP:OPAQUE',
      'END:VEVENT'
    );
  }

  // 2. OFFICIAL EXAM COUNTDOWNS & MILESTONES (All-day events)
  const examMilestones = [
    {
      uid: `exam-gate-2026-${userId}`,
      summary: '🏆 TARGET: GATE DA & CS 2026 Examination',
      desc: 'Official GATE 2026 Examination weekend. Peak preparation complete.',
      date: '20260207',
      cat: 'EXAM'
    },
    {
      uid: `exam-upsc-2026-${userId}`,
      summary: '🏛️ TARGET: UPSC Civil Services Prelims 2026',
      desc: 'UPSC CSE Prelims GS-I & CSAT Exam Day.',
      date: '20260524',
      cat: 'EXAM'
    }
  ];

  for (const milestone of examMilestones) {
    lines.push(
      'BEGIN:VEVENT',
      `UID:${milestone.uid}`,
      `DTSTAMP:${nowStamp}`,
      `DTSTART;VALUE=DATE:${milestone.date}`,
      `DTEND;VALUE=DATE:${milestone.date}`,
      `SUMMARY:${formatIcsText(milestone.summary)}`,
      `DESCRIPTION:${formatIcsText(milestone.desc)}`,
      `CATEGORIES:${milestone.cat}`,
      'TRANSP:TRANSPARENT',
      'END:VEVENT'
    );
  }

  // 3. MENTOR ASSIGNED TASKS WITH DEADLINES
  for (const task of tasks) {
    const dueFormatted = toIcsDateOnly(task.due_date);
    lines.push(
      'BEGIN:VEVENT',
      `UID:mentor-task-${task.id}-${userId}`,
      `DTSTAMP:${nowStamp}`,
      `DTSTART;VALUE=DATE:${dueFormatted}`,
      `DTEND;VALUE=DATE:${dueFormatted}`,
      `SUMMARY:📌 Task Deadline: ${formatIcsText(task.title)}`,
      `DESCRIPTION:Assigned by your mentor.\\nPriority: ${task.priority || 'Normal'}\\nStatus: ${task.status || 'Pending'}\\nDetails: ${formatIcsText(task.description || '')}`,
      'CATEGORIES:MENTOR TASK',
      'STATUS:CONFIRMED',
      'END:VEVENT'
    );
  }

  // 4. DUE SPACED REPETITION REVIEWS
  for (const rev of reviews) {
    const revFormatted = toIcsDateOnly(rev.next_review_date);
    lines.push(
      'BEGIN:VEVENT',
      `UID:spaced-review-${rev.id}-${userId}`,
      `DTSTAMP:${nowStamp}`,
      `DTSTART;VALUE=DATE:${revFormatted}`,
      `DTEND;VALUE=DATE:${revFormatted}`,
      `SUMMARY:🔄 Spaced Review: ${formatIcsText(rev.topic_name)}`,
      `DESCRIPTION:Spaced repetition review is scheduled for today in Mind Coach. Spend 15 minutes reviewing active recall notes.`,
      'CATEGORIES:SPACED REVIEWS',
      'STATUS:CONFIRMED',
      'END:VEVENT'
    );
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

// 1. GET /api/calendar/feed-url - Return user's private subscription URL and token
router.get(['/feed-url', '/calendar/feed-url'], authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    let [userRows] = await db.query('SELECT calendar_token FROM users WHERE id = ?', [userId]);

    let token = userRows[0]?.calendar_token;
    if (!token) {
      token = crypto.randomBytes(24).toString('hex');
      await db.query('UPDATE users SET calendar_token = ? WHERE id = ?', [token, userId]);
    }

    const host = req.get('host') || 'localhost:5000';
    const protocol = req.protocol || 'http';
    const feedUrl = `${protocol}://${host}/api/calendar/feed/${token}.ics`;
    const webcalUrl = `webcal://${host}/api/calendar/feed/${token}.ics`;
    const downloadUrl = `${protocol}://${host}/api/calendar/download.ics`;

    res.json({
      token,
      feed_url: feedUrl,
      webcal_url: webcalUrl,
      download_url: downloadUrl
    });
  } catch (err) {
    console.error('Error fetching calendar feed URL:', err);
    res.status(500).json({ error: err.message });
  }
});

// 2. POST /api/calendar/reset-token - Invalidate old token and issue fresh one
router.post(['/reset-token', '/calendar/reset-token'], authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const newToken = crypto.randomBytes(24).toString('hex');
    await db.query('UPDATE users SET calendar_token = ? WHERE id = ?', [newToken, userId]);

    const host = req.get('host') || 'localhost:5000';
    const protocol = req.protocol || 'http';
    const feedUrl = `${protocol}://${host}/api/calendar/feed/${newToken}.ics`;
    const webcalUrl = `webcal://${host}/api/calendar/feed/${newToken}.ics`;

    res.json({
      token: newToken,
      feed_url: feedUrl,
      webcal_url: webcalUrl,
      message: 'Calendar token successfully rotated. Previous URLs have been invalidated.'
    });
  } catch (err) {
    console.error('Error resetting calendar token:', err);
    res.status(500).json({ error: err.message });
  }
});

// 3. GET /api/calendar/download.ics - Authenticated one-time .ics download
router.get(['/download.ics', '/calendar/download.ics'], authMiddleware, async (req, res) => {
  try {
    const icsContent = await buildCalendarIcs(req.user.id);
    res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="gate_nexus_schedule.ics"');
    res.send(icsContent);
  } catch (err) {
    console.error('Error generating calendar download:', err);
    res.status(500).json({ error: err.message });
  }
});

// 4. GET /api/calendar/feed/:token.ics - Public token-authenticated live iCalendar feed
router.get(['/feed/:token.ics', '/calendar/feed/:token.ics'], async (req, res) => {
  try {
    const { token } = req.params;
    if (!token) {
      return res.status(400).send('Missing calendar token');
    }

    const [users] = await db.query('SELECT id, name FROM users WHERE calendar_token = ?', [token]);
    if (users.length === 0) {
      return res.status(404).send('Invalid or expired calendar subscription feed token.');
    }

    const userId = users[0].id;
    const icsContent = await buildCalendarIcs(userId);

    res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
    res.setHeader('Content-Disposition', 'inline; filename="gate_nexus_feed.ics"');
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.send(icsContent);
  } catch (err) {
    console.error('Error generating calendar feed:', err);
    res.status(500).send('Internal server error generating calendar feed');
  }
});

module.exports = router;
