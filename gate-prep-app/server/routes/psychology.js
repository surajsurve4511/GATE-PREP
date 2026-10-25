const express = require('express');
const router = express.Router();
const db = require('../db');
const { authMiddleware } = require('../middleware/auth');

router.get('/xp/total', authMiddleware, async (req, res) => {
  try {
    const [rows] = await db.query('SELECT COALESCE(SUM(xp_earned), 0) as total_xp FROM study_xp WHERE user_id = ?', [req.user.id]);
    const totalXp = parseInt(rows[0]?.total_xp) || 0;
    let level = 1, xpForNext = 100, accumulated = 0;
    while (accumulated + xpForNext <= totalXp) { accumulated += xpForNext; level++; xpForNext = level * 100; }
    const xpInLevel = totalXp - accumulated;
    const titles = ['Beginner', 'Student', 'Learner', 'Scholar', 'Aspirant', 'Dedicated', 'Focused', 'Expert', 'Master', 'Champion', 'Legend', 'Grandmaster'];
    res.json({ total_xp: totalXp, level, xp_in_level: xpInLevel, xp_for_next: xpForNext, title: titles[Math.min(level - 1, titles.length - 1)] });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/xp/add', authMiddleware, async (req, res) => {
  const { xp_earned, source, notes } = req.body;
  try {
    await db.query('INSERT INTO study_xp (xp_earned, source, notes, user_id) VALUES (?, ?, ?, ?)', [xp_earned, source, notes || '', req.user.id]);
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/xp/today', authMiddleware, async (req, res) => {
  try {
    const [rows] = await db.query('SELECT COALESCE(SUM(xp_earned), 0) as today_xp FROM study_xp WHERE date = CURRENT_DATE AND user_id = ?', [req.user.id]);
    res.json({ today_xp: parseInt(rows[0]?.today_xp) || 0 });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/intentions/today', authMiddleware, async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM daily_intentions WHERE date = CURRENT_DATE AND user_id = ?', [req.user.id]);
    res.json(rows[0] || null);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/intentions', authMiddleware, async (req, res) => {
  const { intention_1, intention_2, intention_3 } = req.body;
  try {
    await db.query(
      `INSERT INTO daily_intentions (date, intention_1, intention_2, intention_3, user_id)
       VALUES (CURRENT_DATE, ?, ?, ?, ?)
       ON CONFLICT (date, user_id) DO UPDATE SET intention_1 = ?, intention_2 = ?, intention_3 = ?`,
      [intention_1, intention_2, intention_3, req.user.id, intention_1, intention_2, intention_3]
    );
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.put('/intentions/toggle', authMiddleware, async (req, res) => {
  const { field } = req.body;
  if (!['completed_1', 'completed_2', 'completed_3'].includes(field)) return res.status(400).json({ error: 'Invalid field' });
  try {
    const [rows] = await db.query(`SELECT ${field} FROM daily_intentions WHERE date = CURRENT_DATE AND user_id = ?`, [req.user.id]);
    if (rows.length === 0) return res.status(404).json({ error: 'No intentions set today' });
    const newVal = !rows[0][field];
    await db.query(`UPDATE daily_intentions SET ${field} = ? WHERE date = CURRENT_DATE AND user_id = ?`, [newVal, req.user.id]);
    res.json({ success: true, value: newVal });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.put('/intentions/reflect', authMiddleware, async (req, res) => {
  const { evening_reflection, mood_rating } = req.body;
  try {
    await db.query('UPDATE daily_intentions SET evening_reflection = ?, mood_rating = ? WHERE date = CURRENT_DATE AND user_id = ?',
      [evening_reflection, mood_rating, req.user.id]);
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/journal', authMiddleware, async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM focus_journal WHERE user_id = ? ORDER BY created_at DESC LIMIT 20', [req.user.id]);
    res.json(rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/journal', authMiddleware, async (req, res) => {
  const { session_id, focus_rating, energy_level, what_learned, distractions, mood } = req.body;
  try {
    await db.query(
      'INSERT INTO focus_journal (session_id, focus_rating, energy_level, what_learned, distractions, mood, user_id) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [session_id, focus_rating, energy_level, what_learned, distractions, mood, req.user.id]
    );
    await db.query('INSERT INTO study_xp (xp_earned, source, notes, user_id) VALUES (?, ?, ?, ?)', [15, 'journal', 'Focus journal entry', req.user.id]);
    res.json({ success: true, xp_earned: 15 });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/reviews/due', authMiddleware, async (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0];
    const [rows] = await db.query(`
      SELECT * FROM spaced_reviews WHERE user_id = ? AND (
        (review_1_date <= ? AND review_1_done = FALSE) OR
        (review_3_date <= ? AND review_3_done = FALSE) OR
        (review_7_date <= ? AND review_7_done = FALSE) OR
        (review_14_date <= ? AND review_14_done = FALSE) OR
        (review_30_date <= ? AND review_30_done = FALSE)
      )
      ORDER BY completed_date ASC
    `, [req.user.id, today, today, today, today, today]);
    res.json(rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/reviews/schedule', authMiddleware, async (req, res) => {
  const { topic_id, topic_name, exam_type } = req.body;
  const today = new Date();
  const addDays = (d, n) => { const r = new Date(d); r.setDate(r.getDate() + n); return r.toISOString().split('T')[0]; };
  try {
    await db.query(
      `INSERT INTO spaced_reviews (topic_id, topic_name, exam_type, completed_date, review_1_date, review_3_date, review_7_date, review_14_date, review_30_date, user_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [topic_id, topic_name, exam_type || 'GATE', today.toISOString().split('T')[0],
       addDays(today, 1), addDays(today, 3), addDays(today, 7), addDays(today, 14), addDays(today, 30), req.user.id]
    );
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.put('/reviews/complete', authMiddleware, async (req, res) => {
  const { id, review_level } = req.body;
  const field = `review_${review_level}_done`;
  if (!['review_1_done', 'review_3_done', 'review_7_done', 'review_14_done', 'review_30_done'].includes(field))
    return res.status(400).json({ error: 'Invalid review level' });
  try {
    await db.query(`UPDATE spaced_reviews SET ${field} = TRUE WHERE id = ? AND user_id = ?`, [id, req.user.id]);
    await db.query('INSERT INTO study_xp (xp_earned, source, notes, user_id) VALUES (?, ?, ?, ?)', [25, 'review', `Spaced review completed`, req.user.id]);
    res.json({ success: true, xp_earned: 25 });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/achievements', authMiddleware, async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM achievements WHERE user_id = ? ORDER BY xp_reward ASC', [req.user.id]);
    res.json(rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/achievements/unlock', authMiddleware, async (req, res) => {
  const { code } = req.body;
  try {
    const [existing] = await db.query('SELECT * FROM achievements WHERE code = ? AND unlocked_at IS NULL AND user_id = ?', [code, req.user.id]);
    if (existing.length === 0) return res.json({ already_unlocked: true });
    await db.query('UPDATE achievements SET unlocked_at = NOW() WHERE code = ? AND user_id = ?', [code, req.user.id]);
    const xp = existing[0].xp_reward;
    await db.query('INSERT INTO study_xp (xp_earned, source, notes, user_id) VALUES (?, ?, ?, ?)', [xp, 'achievement', existing[0].title, req.user.id]);
    res.json({ success: true, achievement: existing[0], xp_earned: xp });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/smart/whatnow', authMiddleware, async (req, res) => {
  try {
    const now = new Date();
    const hour = now.getHours();
    const day = now.getDay();
    const month = now.getMonth();
    const isWeekend = day === 0 || day === 6;
    const isCollegeMonth = month === 4 || month === 11;

    let block = '', activity = '', tip = '', urgency = 'normal';

    if (isCollegeMonth) {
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

      if (isWeekend && hour >= 5 && hour < 12) {
        if (day === 6) {
          block = 'Saturday — GATE Deep Dive';
          activity = hour < 9 ? '2 full topics in revision mode' : 'GATE mock or topic test';
          tip = 'Weekend = extended sessions. Go deeper than weekdays.';
        } else {
          block = 'Sunday — UPSC + Review';
          activity = hour < 9 ? '2 UPSC subjects or full PYQ session' : 'Weekly review — what slipped? Adjust plan.';
          tip = "Every Sunday: (1) Did I complete this week's plan? (2) What slipped? (3) What adjustment?";
        }
      }
    }

    const today = now.toISOString().split('T')[0];
    const [dueReviews] = await db.query(`
      SELECT COUNT(*) as count FROM spaced_reviews WHERE user_id = $1 AND (
        (review_1_date <= $2 AND review_1_done = FALSE) OR
        (review_3_date <= $2 AND review_3_done = FALSE) OR
        (review_7_date <= $2 AND review_7_done = FALSE)
      )
    `, [req.user.id, today]);

    res.json({ block, activity, tip, urgency, hour, is_weekend: isWeekend, is_college_month: isCollegeMonth, due_reviews: parseInt(dueReviews[0]?.count) || 0 });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
