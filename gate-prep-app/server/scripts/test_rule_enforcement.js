const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const http = require('http');
const assert = require('assert');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const db = require('../db');

process.env.NODE_ENV = 'test';
const app = require('../index');

const JWT_SECRET = process.env.JWT_SECRET || 'gate-nexus-dev-secret-change-in-production';

async function checkUrl(url) {
  return new Promise((resolve) => {
    const req = http.get(url, (res) => {
      resolve(true);
    });
    req.on('error', () => resolve(false));
    req.setTimeout(500, () => {
      req.destroy();
      resolve(false);
    });
  });
}

function generateToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, name: user.name, role: user.role },
    JWT_SECRET,
    { expiresIn: '24h' }
  );
}

async function setupStudentAndParent(baseUrl) {
  const timestamp = Date.now();
  const studentEmail = `student_rule_${timestamp}@gateprep.test`;
  const studentPassword = 'password123';
  const studentName = `Student Rule ${timestamp}`;

  const parentEmail = `parent_rule_${timestamp}@gateprep.test`;
  const parentPassword = 'password123';
  const parentName = `Parent Rule ${timestamp}`;

  // Try standard HTTP flow first
  const regRes = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: studentEmail,
      password: studentPassword,
      name: studentName,
      role: 'STUDENT'
    })
  });

  if (regRes.status === 201) {
    const regData = await regRes.json();
    const student = regData.user;
    const studentToken = regData.accessToken;

    const inviteRes = await fetch(`${baseUrl}/api/auth/invite`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${studentToken}`
      },
      body: JSON.stringify({ role_for: 'PARENT' })
    });
    const inviteData = await inviteRes.json();

    const redeemRes = await fetch(`${baseUrl}/api/auth/redeem-invite`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: parentEmail,
        password: parentPassword,
        name: parentName,
        code: inviteData.code
      })
    });
    const redeemData = await redeemRes.json();
    const parent = redeemData.user;
    const parentToken = redeemData.accessToken;

    return { student, studentToken, parent, parentToken };
  }

  // Fallback to direct DB creation if auth rate limiter is active
  console.log('Register endpoint rate-limited; falling back to direct DB setup...');
  const hash = await bcrypt.hash(studentPassword, 10);
  const [, sRows] = await db.query(
    'INSERT INTO users (email, password_hash, name, role) VALUES (?, ?, ?, ?) RETURNING id, email, name, role',
    [studentEmail, hash, studentName, 'STUDENT']
  );
  const student = sRows[0];
  const studentToken = generateToken(student);

  const [, pRows] = await db.query(
    'INSERT INTO users (email, password_hash, name, role) VALUES (?, ?, ?, ?) RETURNING id, email, name, role',
    [parentEmail, hash, parentName, 'PARENT']
  );
  const parent = pRows[0];
  const parentToken = generateToken(parent);

  await db.query(
    'INSERT INTO parent_links (parent_id, student_id) VALUES (?, ?)',
    [parent.id, student.id]
  );

  return { student, studentToken, parent, parentToken };
}

async function run() {
  console.log('=== Running Parental Controls Backend Test: Rule Enforcement ===');

  if (app.dbReady) {
    await app.dbReady;
  }

  let server = null;
  let baseUrl = 'http://127.0.0.1:5000';

  const isRunning = await checkUrl(`${baseUrl}/api/todos`);
  if (!isRunning) {
    server = app.listen(0);
    const port = server.address().port;
    baseUrl = `http://127.0.0.1:${port}`;
    console.log(`Started ephemeral test server on ${baseUrl}`);
  } else {
    console.log(`Using existing server at ${baseUrl}`);
  }

  try {
    // 1. Setup linked student and parent
    console.log('1. Setting up linked student and parent...');
    const { student, studentToken, parent, parentToken } = await setupStudentAndParent(baseUrl);
    console.log(`✓ Student ID: ${student.id}, Parent ID: ${parent.id}`);

    // 2. Insert blocking rule for AI feature into parental_rules
    console.log('2. Inserting BLOCK_AI rule into parental_rules...');
    await db.query(`
      INSERT INTO parental_rules (parent_id, student_id, rule_type, feature_name, is_blocked, is_active, rule_value)
      VALUES (?, ?, 'BLOCK_AI', 'ai', TRUE, TRUE, '{"blocked": true}'::jsonb)
      ON CONFLICT (parent_id, student_id, rule_type)
      DO UPDATE SET is_active = TRUE, is_blocked = TRUE, updated_at = CURRENT_TIMESTAMP
    `, [parent.id, student.id]);
    console.log('✓ Rule inserted (BLOCK_AI, is_active=true, is_blocked=true)');

    // 3. Student makes authenticated request to POST /api/ai/chat
    console.log('3. Student sending request to POST /api/ai/chat while rule is active...');
    const aiChatRes = await fetch(`${baseUrl}/api/ai/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${studentToken}`
      },
      body: JSON.stringify({ prompt: 'Explain Dijkstra algorithm' })
    });

    const aiChatBody = await aiChatRes.json();
    console.log(`Response status: ${aiChatRes.status}, body:`, aiChatBody);

    assert.strictEqual(
      aiChatRes.status,
      403,
      `Expected status 403 Forbidden for POST /api/ai/chat, got ${aiChatRes.status}`
    );
    assert.strictEqual(
      aiChatBody.code,
      'PARENTAL_CONTROL_BLOCKED',
      `Expected error code PARENTAL_CONTROL_BLOCKED, got ${aiChatBody.code}`
    );
    console.log('✓ POST /api/ai/chat returned 403 Forbidden with PARENTAL_CONTROL_BLOCKED');

    // 4. Test route alias: POST /api/chat should ALSO return 403 Forbidden
    console.log('4. Testing route alias POST /api/chat with student token...');
    const chatRes = await fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${studentToken}`
      },
      body: JSON.stringify({ prompt: 'Explain Prim algorithm' })
    });
    const chatBody = await chatRes.json();
    assert.strictEqual(
      chatRes.status,
      403,
      `Expected status 403 Forbidden for POST /api/chat alias, got ${chatRes.status}`
    );
    console.log('✓ POST /api/chat alias also returned 403 Forbidden');

    // 5. Verify parent_notifications was inserted
    console.log('5. Verifying notification was recorded in parent_notifications...');
    const [notifs] = await db.query(
      'SELECT * FROM parent_notifications WHERE student_id = ? AND parent_id = ? ORDER BY created_at DESC',
      [student.id, parent.id]
    );

    assert.ok(notifs && notifs.length > 0, 'No notification row found in parent_notifications');
    const latestNotif = notifs[0];
    assert.strictEqual(latestNotif.type, 'RULE_VIOLATION', `Expected type RULE_VIOLATION, got ${latestNotif.type}`);
    assert.strictEqual(latestNotif.is_read, false, 'Expected is_read to be false');
    assert.ok(latestNotif.message.includes('AI Tutor') || latestNotif.message.includes('BLOCK_AI'), 'Message missing feature reference');
    console.log(`✓ Notification verified in DB: ID ${latestNotif.id}, message: "${latestNotif.message}"`);

    // 6. Test Unblock: Deactivate rule and verify student is NO LONGER blocked with 403
    console.log('6. Deactivating rule and testing student access...');
    await db.query(
      'UPDATE parental_rules SET is_active = FALSE, is_blocked = FALSE WHERE student_id = ? AND rule_type = ?',
      [student.id, 'BLOCK_AI']
    );

    const unblockedRes = await fetch(`${baseUrl}/api/ai/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${studentToken}`
      },
      body: JSON.stringify({ prompt: 'Explain Bellman-Ford' })
    });

    console.log(`Unblocked response status: ${unblockedRes.status}`);
    // Status must NOT be 403 (it can be 200 if API key exists, or 500 if GEMINI_API_KEY is not configured in dev)
    assert.notStrictEqual(
      unblockedRes.status,
      403,
      'Student should not be blocked after rule deactivation!'
    );
    console.log('✓ Student was not blocked with 403 after rule was deactivated');

    // 7. Verify Parent can view the notification via GET /api/parent/notifications
    console.log('7. Verifying Parent GET /api/parent/notifications endpoint...');
    const parentNotifRes = await fetch(`${baseUrl}/api/parent/notifications`, {
      headers: { 'Authorization': `Bearer ${parentToken}` }
    });
    const parentNotifs = await parentNotifRes.json();
    assert.strictEqual(parentNotifRes.status, 200);
    assert.ok(Array.isArray(parentNotifs), 'Expected array of notifications');
    assert.ok(parentNotifs.some(n => n.id === latestNotif.id), 'Alert notification not returned to parent');
    console.log('✓ Parent received notification via GET /api/parent/notifications');

    // 8. Verify Parent can mark notification as read via PATCH /api/parent/notifications/:id/read
    console.log('8. Testing PATCH /api/parent/notifications/:id/read...');
    const markReadRes = await fetch(`${baseUrl}/api/parent/notifications/${latestNotif.id}/read`, {
      method: 'PATCH',
      headers: { 'Authorization': `Bearer ${parentToken}` }
    });
    const markReadBody = await markReadRes.json();
    assert.strictEqual(markReadRes.status, 200);
    assert.strictEqual(markReadBody.success, true);
    assert.strictEqual(markReadBody.notification.is_read, true);
    console.log('✓ Notification successfully marked as read');

    console.log('\n======================================================');
    console.log('🎉 ALL RULE ENFORCEMENT ACCEPTANCE CRITERIA TESTS PASSED!');
    console.log('======================================================');

    if (server) server.close();
    await db.end();
    process.exit(0);
  } catch (err) {
    console.error('❌ Test failed with error:', err);
    if (server) server.close();
    try { await db.end(); } catch (e) {}
    process.exit(1);
  }
}

run();
