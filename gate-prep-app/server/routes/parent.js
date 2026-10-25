const express = require('express');
const router = express.Router();
const db = require('../db');
const { authMiddleware } = require('../middleware/auth');
const { requireRole } = require('../middleware/rbac');

// All endpoints in this router require authentication and PARENT role
router.use(authMiddleware, requireRole('PARENT'));

/**
 * GET /api/parent/students
 * List all students linked to the requesting parent
 */
router.get('/students', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT u.id, u.name, u.email, u.avatar_url, pl.permissions, pl.linked_at
      FROM parent_links pl
      JOIN users u ON pl.student_id = u.id
      WHERE pl.parent_id = ?
      ORDER BY pl.linked_at DESC
    `, [req.user.id]);
    res.json(rows);
  } catch (err) {
    console.error('Error fetching linked students:', err);
    res.status(500).json({ error: 'Failed to fetch linked students' });
  }
});

/**
 * GET /api/parent/student-progress
 * Fetches progress, XP, sessions, rules, and alerts for linked student
 */
router.get('/student-progress', async (req, res) => {
  try {
    const parentId = req.user.id;
    const requestedStudentId = req.query.student_id;

    // 1. Verify linked student
    let linkQuery = `
      SELECT pl.student_id, u.id, u.name, u.email, u.avatar_url
      FROM parent_links pl
      JOIN users u ON pl.student_id = u.id
      WHERE pl.parent_id = ?
    `;
    const linkParams = [parentId];

    if (requestedStudentId) {
      linkQuery += ' AND pl.student_id = ?';
      linkParams.push(requestedStudentId);
    }
    linkQuery += ' LIMIT 1';

    const [links] = await db.query(linkQuery, linkParams);

    if (!links || links.length === 0) {
      if (requestedStudentId) {
        return res.status(403).json({ error: 'Student is not linked to this parent' });
      }
      return res.status(404).json({ error: 'No linked student found' });
    }

    const student = links[0];
    const studentId = student.id;

    // 2. Fetch Total XP
    const [xpRows] = await db.query(
      'SELECT COALESCE(SUM(xp_earned), 0) AS total_xp FROM study_xp WHERE user_id = ?',
      [studentId]
    );
    const xp = parseInt(xpRows[0]?.total_xp || 0, 10);

    // 3. Fetch Completed Topics from syllabus_progress
    const [topicRows] = await db.query(
      'SELECT topic_id, is_completed, updated_at FROM syllabus_progress WHERE user_id = ? AND is_completed = TRUE',
      [studentId]
    );
    const completedTopicIds = topicRows.map(r => r.topic_id);

    // 4. Fetch Recent Study Sessions
    const [sessionRows] = await db.query(`
      SELECT id, user_id, start_time, end_time, duration, mode, session_label, notes, created_at
      FROM study_sessions
      WHERE user_id = ?
      ORDER BY start_time DESC NULLS LAST, created_at DESC
      LIMIT 10
    `, [studentId]);

    // 5. Fetch Rules for this student
    const [ruleRows] = await db.query(
      'SELECT * FROM parental_rules WHERE student_id = ? ORDER BY created_at DESC',
      [studentId]
    );

    // 6. Fetch Notifications
    const [notifRows] = await db.query(
      'SELECT * FROM parent_notifications WHERE (parent_id = ? OR parent_id IS NULL) AND student_id = ? ORDER BY created_at DESC',
      [parentId, studentId]
    );

    res.json({
      student: {
        id: student.id,
        name: student.name,
        email: student.email,
        avatar_url: student.avatar_url
      },
      xp,
      completed_topics: completedTopicIds.length,
      completed_topic_ids: completedTopicIds,
      syllabus: topicRows,
      recent_sessions: sessionRows,
      sessions: sessionRows,
      rules: ruleRows,
      notifications: notifRows
    });
  } catch (err) {
    console.error('Error fetching student progress:', err);
    res.status(500).json({ error: 'Failed to fetch student progress' });
  }
});

/**
 * GET /api/parent/rules
 * Fetch rules configured for the parent's linked student(s)
 */
router.get('/rules', async (req, res) => {
  try {
    const { student_id } = req.query;
    let query = 'SELECT * FROM parental_rules WHERE parent_id = ?';
    const params = [req.user.id];

    if (student_id) {
      query += ' AND student_id = ?';
      params.push(student_id);
    }
    query += ' ORDER BY created_at DESC';

    const [rows] = await db.query(query, params);
    res.json(rows);
  } catch (err) {
    console.error('Error fetching rules:', err);
    res.status(500).json({ error: 'Failed to fetch rules' });
  }
});

/**
 * POST /api/parent/rules
 * Create or update a parental rule (upsert on parent_id, student_id, rule_type)
 */
router.post('/rules', async (req, res) => {
  try {
    let {
      student_id,
      rule_type = 'BLOCK_AI',
      feature_name,
      is_blocked = true,
      is_active = true,
      rule_value = {}
    } = req.body;

    const parentId = req.user.id;

    // If student_id is not provided, look up the parent's first linked student
    if (!student_id) {
      const [links] = await db.query(
        'SELECT student_id FROM parent_links WHERE parent_id = ? LIMIT 1',
        [parentId]
      );
      if (!links || links.length === 0) {
        return res.status(404).json({ error: 'No linked student found' });
      }
      student_id = links[0].student_id;
    } else {
      // Validate that student_id is actually linked to this parent
      const [links] = await db.query(
        'SELECT 1 FROM parent_links WHERE parent_id = ? AND student_id = ?',
        [parentId, student_id]
      );
      if (!links || links.length === 0) {
        return res.status(403).json({ error: 'Student is not linked to this parent' });
      }
    }

    if (rule_type === 'BLOCK_AI' && !feature_name) {
      feature_name = 'ai';
    }

    const jsonValue = typeof rule_value === 'object' ? JSON.stringify(rule_value) : JSON.stringify({ value: rule_value });

    const [, inserted] = await db.query(`
      INSERT INTO parental_rules (parent_id, student_id, rule_type, feature_name, is_blocked, is_active, rule_value, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?::jsonb, CURRENT_TIMESTAMP)
      ON CONFLICT (parent_id, student_id, rule_type)
      DO UPDATE SET
        feature_name = EXCLUDED.feature_name,
        is_blocked = EXCLUDED.is_blocked,
        is_active = EXCLUDED.is_active,
        rule_value = EXCLUDED.rule_value,
        updated_at = CURRENT_TIMESTAMP
      RETURNING *
    `, [parentId, student_id, rule_type, feature_name, is_blocked, is_active, jsonValue]);

    const rule = inserted && inserted[0] ? inserted[0] : null;
    res.json({ success: true, rule });
  } catch (err) {
    console.error('Error saving rule:', err);
    res.status(500).json({ error: 'Failed to save rule' });
  }
});

/**
 * PUT /api/parent/rules/:id
 * Update an existing rule
 */
router.put('/rules/:id', async (req, res) => {
  try {
    const { is_active, is_blocked, rule_value, feature_name } = req.body;
    const ruleId = req.params.id;
    const parentId = req.user.id;

    const updates = [];
    const params = [];

    if (typeof is_active !== 'undefined') {
      updates.push(`is_active = ?`);
      params.push(is_active);
    }
    if (typeof is_blocked !== 'undefined') {
      updates.push(`is_blocked = ?`);
      params.push(is_blocked);
    }
    if (typeof feature_name !== 'undefined') {
      updates.push(`feature_name = ?`);
      params.push(feature_name);
    }
    if (typeof rule_value !== 'undefined') {
      updates.push(`rule_value = ?::jsonb`);
      params.push(typeof rule_value === 'object' ? JSON.stringify(rule_value) : JSON.stringify({ value: rule_value }));
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }

    updates.push('updated_at = CURRENT_TIMESTAMP');
    params.push(ruleId, parentId);

    const [, updated] = await db.query(`
      UPDATE parental_rules
      SET ${updates.join(', ')}
      WHERE id = ? AND parent_id = ?
      RETURNING *
    `, params);

    if (!updated || updated.length === 0) {
      return res.status(404).json({ error: 'Rule not found' });
    }

    res.json({ success: true, rule: updated[0] });
  } catch (err) {
    console.error('Error updating rule:', err);
    res.status(500).json({ error: 'Failed to update rule' });
  }
});

/**
 * DELETE /api/parent/rules/:id
 * Delete a rule
 */
router.delete('/rules/:id', async (req, res) => {
  try {
    const [, deleted] = await db.query(
      'DELETE FROM parental_rules WHERE id = ? AND parent_id = ? RETURNING *',
      [req.params.id, req.user.id]
    );

    if (!deleted || deleted.length === 0) {
      return res.status(404).json({ error: 'Rule not found' });
    }

    res.json({ success: true, message: 'Rule deleted successfully' });
  } catch (err) {
    console.error('Error deleting rule:', err);
    res.status(500).json({ error: 'Failed to delete rule' });
  }
});

/**
 * GET /api/parent/notifications
 * Fetch notifications for this parent
 */
router.get('/notifications', async (req, res) => {
  try {
    const { student_id } = req.query;
    let query = 'SELECT * FROM parent_notifications WHERE (parent_id = ? OR parent_id IS NULL)';
    const params = [req.user.id];

    if (student_id) {
      query += ' AND student_id = ?';
      params.push(student_id);
    }
    query += ' ORDER BY created_at DESC';

    const [rows] = await db.query(query, params);
    res.json(rows);
  } catch (err) {
    console.error('Error fetching notifications:', err);
    res.status(500).json({ error: 'Failed to fetch notifications' });
  }
});

/**
 * PATCH /api/parent/notifications/:id/read
 * Mark a notification as read
 */
const markReadHandler = async (req, res) => {
  try {
    const [, updated] = await db.query(`
      UPDATE parent_notifications
      SET is_read = TRUE
      WHERE id = ? AND (parent_id = ? OR parent_id IS NULL)
      RETURNING *
    `, [req.params.id, req.user.id]);

    if (!updated || updated.length === 0) {
      return res.status(404).json({ error: 'Notification not found' });
    }

    res.json({ success: true, notification: updated[0] });
  } catch (err) {
    console.error('Error marking notification as read:', err);
    res.status(500).json({ error: 'Failed to mark notification as read' });
  }
};

router.patch('/notifications/:id/read', markReadHandler);
router.put('/notifications/:id/read', markReadHandler);

module.exports = router;
