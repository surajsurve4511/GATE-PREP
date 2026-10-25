const db = require('../db');

/**
 * Middleware factory to enforce parental rules on student actions.
 * @param {string} ruleType - The rule type to check (e.g. 'BLOCK_AI')
 */
const enforceParentalRules = (ruleType = 'BLOCK_AI') => {
  return async (req, res, next) => {
    try {
      // 1. Only enforce rules on STUDENT role
      if (!req.user || req.user.role !== 'STUDENT') {
        return next();
      }

      const studentId = req.user.id;

      // 2. Query active rules for this student
      let query;
      let params;

      if (ruleType === 'BLOCK_AI') {
        query = `
          SELECT * FROM parental_rules
          WHERE student_id = ?
            AND is_active = TRUE
            AND (is_blocked IS NULL OR is_blocked = TRUE)
            AND (
              rule_type = 'BLOCK_AI'
              OR (rule_type = 'BLOCK_FEATURE' AND LOWER(COALESCE(feature_name, '')) IN ('ai', 'chat', 'ai_chat', 'ai_tutor'))
              OR (COALESCE(rule_value->>'blocked', 'true') = 'true' AND rule_type = 'BLOCK_AI')
            )
          ORDER BY created_at DESC
        `;
        params = [studentId];
      } else {
        query = `
          SELECT * FROM parental_rules
          WHERE student_id = ?
            AND rule_type = ?
            AND is_active = TRUE
            AND (is_blocked IS NULL OR is_blocked = TRUE)
          ORDER BY created_at DESC
        `;
        params = [studentId, ruleType];
      }

      const [matchingRules] = await db.query(query, params);

      if (matchingRules && matchingRules.length > 0) {
        const activeRule = matchingRules[0];

        // 3. Find linked parents to notify
        const [links] = await db.query(
          'SELECT parent_id FROM parent_links WHERE student_id = ?',
          [studentId]
        );

        const featureName = ruleType === 'BLOCK_AI' ? 'AI Tutor' : ruleType;
        const alertType = 'RULE_VIOLATION';
        const alertTitle = 'Blocked Feature Attempt';
        const alertMessage = `Student attempted to access ${featureName} while blocked by parental rule.`;
        const details = JSON.stringify({
          path: req.originalUrl || req.url,
          rule_type: ruleType,
          rule_id: activeRule.id,
          timestamp: new Date().toISOString()
        });

        if (links && links.length > 0) {
          for (const link of links) {
            await db.query(`
              INSERT INTO parent_notifications (parent_id, student_id, rule_id, type, title, message, details, is_read)
              VALUES (?, ?, ?, ?, ?, ?, ?::jsonb, FALSE)
            `, [link.parent_id, studentId, activeRule.id, alertType, alertTitle, alertMessage, details]);
          }
        } else if (activeRule.parent_id) {
          await db.query(`
            INSERT INTO parent_notifications (parent_id, student_id, rule_id, type, title, message, details, is_read)
            VALUES (?, ?, ?, ?, ?, ?, ?::jsonb, FALSE)
          `, [activeRule.parent_id, studentId, activeRule.id, alertType, alertTitle, alertMessage, details]);
        } else {
          await db.query(`
            INSERT INTO parent_notifications (parent_id, student_id, rule_id, type, title, message, details, is_read)
            VALUES (NULL, ?, ?, ?, ?, ?, ?::jsonb, FALSE)
          `, [studentId, activeRule.id, alertType, alertTitle, alertMessage, details]);
        }

        // 4. Return 403 Forbidden
        return res.status(403).json({
          error: 'Access to this feature has been blocked by parental controls.',
          code: 'PARENTAL_CONTROL_BLOCKED',
          rule: ruleType
        });
      }

      next();
    } catch (err) {
      console.error('Parental rule enforcement error:', err);
      return res.status(500).json({ error: 'Failed to evaluate parental rules' });
    }
  };
};

module.exports = { enforceParentalRules };
