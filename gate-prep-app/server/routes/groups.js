const express = require('express');
const crypto = require('crypto');
const router = express.Router();
const { authMiddleware } = require('../middleware/auth');
const db = require('../db');

// Helper to generate clean invite codes
function generateInviteCode(examTarget) {
  const prefix = (examTarget || 'GATE')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 6) || 'STUDY';
  const randomSuffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `${prefix}-${randomSuffix}`;
}

// 1. GET /api/groups - List user's joined groups + discoverable public groups
router.get(['/', '/groups'], authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;

    // Joined groups
    const [joinedGroups] = await db.query(
      `SELECT g.*, 
              sgm.role as member_role,
              sgm.joined_at,
              (SELECT COUNT(*)::int FROM study_group_members WHERE group_id = g.id) AS member_count,
              COALESCE(
                (SELECT ROUND(SUM(s.duration) / 3600.0, 1)
                 FROM study_group_members m
                 JOIN study_sessions s ON s.user_id = m.user_id
                 WHERE m.group_id = g.id AND s.start_time >= CURRENT_DATE - INTERVAL '7 days'), 0.0
              ) AS weekly_logged_hours
       FROM study_groups g
       JOIN study_group_members sgm ON g.id = sgm.group_id
       WHERE sgm.user_id = ?
       ORDER BY g.created_at DESC`,
      [userId]
    );

    // Public groups not yet joined
    const [publicGroups] = await db.query(
      `SELECT g.*,
              (SELECT COUNT(*)::int FROM study_group_members WHERE group_id = g.id) AS member_count
       FROM study_groups g
       WHERE g.is_private = FALSE
         AND g.id NOT IN (SELECT group_id FROM study_group_members WHERE user_id = ?)
       ORDER BY member_count DESC, g.created_at DESC
       LIMIT 20`,
      [userId]
    );

    res.json({
      joined: joinedGroups,
      discoverable: publicGroups
    });
  } catch (err) {
    console.error('Error fetching study groups:', err);
    res.status(500).json({ error: err.message });
  }
});

// 2. POST /api/groups - Create a new study group
router.post(['/', '/groups'], authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const { name, description = '', exam_target = 'GATE DA', weekly_goal_hours = 50.0, is_private = false } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Group name is required' });
    }
    if (!exam_target || !exam_target.trim()) {
      return res.status(400).json({ error: 'Exam target is required' });
    }

    const inviteCode = generateInviteCode(exam_target);

    const [, inserted] = await db.query(
      `INSERT INTO study_groups (name, description, exam_target, invite_code, creator_id, weekly_goal_hours, is_private, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
       RETURNING *`,
      [name.trim(), description.trim(), exam_target.trim(), inviteCode, userId, Number(weekly_goal_hours) || 50.0, !!is_private]
    );

    const group = inserted[0];

    // Creator automatically becomes an 'admin' member
    await db.query(
      `INSERT INTO study_group_members (group_id, user_id, role, joined_at)
       VALUES (?, ?, 'admin', CURRENT_TIMESTAMP)`,
      [group.id, userId]
    );

    // Log creation activity
    await db.query(
      `INSERT INTO study_group_activities (group_id, user_id, activity_type, details, created_at)
       VALUES (?, ?, 'created_group', ?::jsonb, CURRENT_TIMESTAMP)`,
      [group.id, userId, JSON.stringify({ name: group.name, creator_name: req.user.name })]
    );

    res.status(201).json({
      ...group,
      member_role: 'admin',
      member_count: 1,
      weekly_logged_hours: 0.0
    });
  } catch (err) {
    console.error('Error creating study group:', err);
    res.status(500).json({ error: err.message });
  }
});

// 3. POST /api/groups/join - Join group using invite code
router.post(['/join', '/groups/join'], authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const { invite_code } = req.body;

    if (!invite_code || !invite_code.trim()) {
      return res.status(400).json({ error: 'Invite code is required' });
    }

    const [groups] = await db.query(
      `SELECT * FROM study_groups WHERE UPPER(invite_code) = UPPER(?)`,
      [invite_code.trim()]
    );

    if (groups.length === 0) {
      return res.status(404).json({ error: 'Invalid invite code. No matching group found.' });
    }

    const group = groups[0];

    // Check if already a member
    const [existing] = await db.query(
      `SELECT * FROM study_group_members WHERE group_id = ? AND user_id = ?`,
      [group.id, userId]
    );

    if (existing.length > 0) {
      return res.status(400).json({ error: 'You are already a member of this study group' });
    }

    // Insert membership
    await db.query(
      `INSERT INTO study_group_members (group_id, user_id, role, joined_at)
       VALUES (?, ?, 'member', CURRENT_TIMESTAMP)`,
      [group.id, userId]
    );

    // Log activity
    await db.query(
      `INSERT INTO study_group_activities (group_id, user_id, activity_type, details, created_at)
       VALUES (?, ?, 'joined', ?::jsonb, CURRENT_TIMESTAMP)`,
      [group.id, userId, JSON.stringify({ member_name: req.user.name })]
    );

    const [counts] = await db.query(
      `SELECT COUNT(*)::int as count FROM study_group_members WHERE group_id = ?`,
      [group.id]
    );

    res.json({
      ...group,
      member_role: 'member',
      member_count: counts[0]?.count || 1
    });
  } catch (err) {
    console.error('Error joining group:', err);
    res.status(500).json({ error: err.message });
  }
});

// 4. GET /api/groups/:id - Single group details & progress
router.get(['/:id', '/groups/:id'], authMiddleware, async (req, res, next) => {
  try {
    const groupId = parseInt(req.params.id, 10);
    if (isNaN(groupId)) {
      return next();
    }
    const userId = req.user.id;

    const [groups] = await db.query(`SELECT * FROM study_groups WHERE id = ?`, [groupId]);
    if (groups.length === 0) {
      return res.status(404).json({ error: 'Study group not found' });
    }

    const group = groups[0];

    // Check membership
    const [memberships] = await db.query(
      `SELECT role FROM study_group_members WHERE group_id = ? AND user_id = ?`,
      [groupId, userId]
    );

    const isMember = memberships.length > 0;
    if (group.is_private && !isMember) {
      return res.status(403).json({ error: 'This is a private group. Use an invite code to join.' });
    }

    const [memberCount] = await db.query(
      `SELECT COUNT(*)::int as count FROM study_group_members WHERE group_id = ?`,
      [groupId]
    );

    const [weeklyHoursRow] = await db.query(
      `SELECT COALESCE(ROUND(SUM(s.duration) / 3600.0, 1), 0.0) as hours
       FROM study_group_members m
       JOIN study_sessions s ON s.user_id = m.user_id
       WHERE m.group_id = ? AND s.start_time >= CURRENT_DATE - INTERVAL '7 days'`,
      [groupId]
    );

    const weeklyHours = parseFloat(weeklyHoursRow[0]?.hours || 0);
    const goalHours = parseFloat(group.weekly_goal_hours || 50);
    const progressPercent = goalHours > 0 ? Math.min(100, Math.round((weeklyHours / goalHours) * 100)) : 0;

    res.json({
      ...group,
      is_member: isMember,
      member_role: memberships[0]?.role || null,
      member_count: memberCount[0]?.count || 0,
      weekly_logged_hours: weeklyHours,
      goal_progress_percent: progressPercent
    });
  } catch (err) {
    console.error('Error fetching group details:', err);
    res.status(500).json({ error: err.message });
  }
});

// 5. GET /api/groups/:id/leaderboard - Weekly study hours & XP rankings
router.get(['/:id/leaderboard', '/groups/:id/leaderboard'], authMiddleware, async (req, res, next) => {
  try {
    const groupId = parseInt(req.params.id, 10);
    if (isNaN(groupId)) {
      return next();
    }
    const userId = req.user.id;

    // Check access
    const [groups] = await db.query(`SELECT is_private FROM study_groups WHERE id = ?`, [groupId]);
    if (groups.length === 0) {
      return res.status(404).json({ error: 'Study group not found' });
    }

    const [memberships] = await db.query(
      `SELECT id FROM study_group_members WHERE group_id = ? AND user_id = ?`,
      [groupId, userId]
    );

    if (groups[0].is_private && memberships.length === 0) {
      return res.status(403).json({ error: 'Access denied to private group leaderboard' });
    }

    const [leaderboardRows] = await db.query(
      `SELECT 
         u.id as user_id,
         u.name,
         u.avatar_url,
         sgm.role,
         COALESCE(ROUND(SUM(s.duration) / 3600.0, 1), 0.0) AS weekly_hours,
         COALESCE((SELECT SUM(xp_earned)::int FROM study_xp WHERE user_id = u.id), 0) AS total_xp
       FROM study_group_members sgm
       JOIN users u ON sgm.user_id = u.id
       LEFT JOIN study_sessions s ON s.user_id = u.id AND s.start_time >= CURRENT_DATE - INTERVAL '7 days'
       WHERE sgm.group_id = ?
       GROUP BY u.id, u.name, u.avatar_url, sgm.role
       ORDER BY weekly_hours DESC, total_xp DESC`,
      [groupId]
    );

    const ranked = leaderboardRows.map((item, index) => ({
      rank: index + 1,
      ...item,
      weekly_hours: parseFloat(item.weekly_hours),
      total_xp: parseInt(item.total_xp, 10)
    }));

    res.json(ranked);
  } catch (err) {
    console.error('Error fetching leaderboard:', err);
    res.status(500).json({ error: err.message });
  }
});

// 6. GET /api/groups/:id/feed - Activity stream
router.get(['/:id/feed', '/groups/:id/feed'], authMiddleware, async (req, res, next) => {
  try {
    const groupId = parseInt(req.params.id, 10);
    if (isNaN(groupId)) {
      return next();
    }
    const userId = req.user.id;

    const [groups] = await db.query(`SELECT is_private FROM study_groups WHERE id = ?`, [groupId]);
    if (groups.length === 0) {
      return res.status(404).json({ error: 'Study group not found' });
    }

    const [memberships] = await db.query(
      `SELECT id FROM study_group_members WHERE group_id = ? AND user_id = ?`,
      [groupId, userId]
    );

    if (groups[0].is_private && memberships.length === 0) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const [activities] = await db.query(
      `SELECT a.*, u.name as user_name, u.avatar_url
       FROM study_group_activities a
       JOIN users u ON a.user_id = u.id
       WHERE a.group_id = ?
       ORDER BY a.created_at DESC
       LIMIT 30`,
      [groupId]
    );

    res.json(activities);
  } catch (err) {
    console.error('Error fetching activity feed:', err);
    res.status(500).json({ error: err.message });
  }
});

// 7. POST /api/groups/:id/leave - Leave group
router.post(['/:id/leave', '/groups/:id/leave'], authMiddleware, async (req, res, next) => {
  try {
    const groupId = parseInt(req.params.id, 10);
    if (isNaN(groupId)) {
      return next();
    }
    const userId = req.user.id;

    await db.query(
      `DELETE FROM study_group_members WHERE group_id = ? AND user_id = ?`,
      [groupId, userId]
    );

    res.json({ success: true, message: 'Successfully left the study group' });
  } catch (err) {
    console.error('Error leaving group:', err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
