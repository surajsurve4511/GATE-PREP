const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const http = require('http');
const assert = require('assert');
const db = require('../db');

// Set test environment so server doesn't auto-bind to fixed port
process.env.NODE_ENV = 'test';
const app = require('../index');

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

async function run() {
  console.log('=== Running Parental Controls Backend Test: Parent API ===');

  if (app.dbReady) {
    await app.dbReady;
  }

  let server = null;
  let baseUrl = 'http://127.0.0.1:5000';

  // Check if a server is already running on port 5000
  const isRunning = await checkUrl(`${baseUrl}/api/todos`);
  if (!isRunning) {
    server = app.listen(0);
    const port = server.address().port;
    baseUrl = `http://127.0.0.1:${port}`;
    console.log(`Started ephemeral test server on ${baseUrl}`);
  } else {
    console.log(`Using existing server at ${baseUrl}`);
  }

  const timestamp = Date.now();
  const studentEmail = `student_${timestamp}@gateprep.test`;
  const studentPassword = 'password123';
  const studentName = `Student ${timestamp}`;

  const parentEmail = `parent_${timestamp}@gateprep.test`;
  const parentPassword = 'password123';
  const parentName = `Parent ${timestamp}`;

  let studentId = null;
  let studentToken = null;
  let parentId = null;
  let parentToken = null;
  let inviteCode = null;

  try {
    // 1. Register student via POST /api/auth/register
    console.log('1. Registering student...');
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

    const regData = await regRes.json();
    assert.strictEqual(regRes.status, 201, `Failed to register student: ${JSON.stringify(regData)}`);
    assert.ok(regData.accessToken, 'Missing student accessToken');
    assert.ok(regData.user?.id, 'Missing student user.id');
    studentId = regData.user.id;
    studentToken = regData.accessToken;
    console.log(`✓ Student created successfully: ID ${studentId}`);

    // 2. Student generates invite code for parent via POST /api/auth/invite
    console.log('2. Generating parent invite code...');
    const inviteRes = await fetch(`${baseUrl}/api/auth/invite`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${studentToken}`
      },
      body: JSON.stringify({ role_for: 'PARENT' })
    });

    const inviteData = await inviteRes.json();
    assert.strictEqual(inviteRes.status, 200, `Failed to generate invite code: ${JSON.stringify(inviteData)}`);
    assert.ok(inviteData.code, 'Missing invite code');
    inviteCode = inviteData.code;
    console.log(`✓ Invite code generated: ${inviteCode}`);

    // 3. Parent redeems invite code via POST /api/auth/redeem-invite
    console.log('3. Parent redeeming invite code...');
    const redeemRes = await fetch(`${baseUrl}/api/auth/redeem-invite`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: parentEmail,
        password: parentPassword,
        name: parentName,
        code: inviteCode
      })
    });

    const redeemData = await redeemRes.json();
    assert.strictEqual(redeemRes.status, 201, `Failed to redeem invite: ${JSON.stringify(redeemData)}`);
    assert.strictEqual(redeemData.user?.role, 'PARENT', 'Redeemed user role is not PARENT');
    assert.ok(redeemData.accessToken, 'Missing parent accessToken');
    parentId = redeemData.user.id;
    parentToken = redeemData.accessToken;
    console.log(`✓ Parent registered and linked: ID ${parentId}`);

    // Verify parent_links in DB
    const [linkRows] = await db.query(
      'SELECT * FROM parent_links WHERE parent_id = ? AND student_id = ?',
      [parentId, studentId]
    );
    assert.strictEqual(linkRows.length, 1, 'parent_links entry was not created in database');
    console.log('✓ parent_links DB record verified');

    // 4. Seed student progress data
    console.log('4. Seeding student progress data (XP, topic, study session)...');
    const testTopicId = `gate-cs-algo-${timestamp}`;
    await db.query(
      'INSERT INTO study_xp (user_id, xp_earned, source, notes) VALUES (?, 250, ?, ?)',
      [studentId, 'Session Completion', 'Seeded test XP']
    );
    await db.query(
      'INSERT INTO syllabus_progress (user_id, topic_id, is_completed) VALUES (?, ?, TRUE) ON CONFLICT (topic_id) DO UPDATE SET is_completed = TRUE, user_id = EXCLUDED.user_id',
      [studentId, testTopicId]
    );
    await db.query(
      'INSERT INTO study_sessions (user_id, duration, mode, session_label, notes) VALUES (?, 1800, ?, ?, ?)',
      [studentId, 'focus', 'Dynamic Programming Focus', 'Test study session']
    );
    console.log('✓ Seed data inserted');

    // 5. Parent calls GET /api/parent/student-progress
    console.log('5. Parent calling GET /api/parent/student-progress...');
    const progressRes = await fetch(`${baseUrl}/api/parent/student-progress`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${parentToken}`
      }
    });

    const progressData = await progressRes.json();
    assert.strictEqual(progressRes.status, 200, `Expected 200 OK from /api/parent/student-progress, got ${progressRes.status}: ${JSON.stringify(progressData)}`);
    
    // Verify response structure and data
    assert.ok(progressData.student, 'Missing student object in progress response');
    assert.strictEqual(progressData.student.id, studentId, 'Mismatched student ID in response');
    assert.strictEqual(progressData.student.email, studentEmail, 'Mismatched student email');
    assert.strictEqual(progressData.student.name, studentName, 'Mismatched student name');
    
    assert.strictEqual(typeof progressData.xp, 'number', 'XP is not a number');
    assert.ok(progressData.xp >= 250, `Expected XP >= 250, got ${progressData.xp}`);

    assert.ok(progressData.completed_topics >= 1, `Expected completed_topics >= 1, got ${progressData.completed_topics}`);
    assert.ok(Array.isArray(progressData.completed_topic_ids), 'completed_topic_ids is not an array');
    assert.ok(progressData.completed_topic_ids.includes(testTopicId), 'completed_topic_ids missing test topic');

    const sessions = progressData.recent_sessions || progressData.sessions;
    assert.ok(Array.isArray(sessions), 'sessions is not an array');
    assert.ok(sessions.length >= 1, 'sessions list is empty');
    assert.strictEqual(sessions[0].session_label, 'Dynamic Programming Focus', 'Mismatched session label');

    assert.ok(Array.isArray(progressData.rules), 'rules is not an array');
    assert.ok(Array.isArray(progressData.notifications), 'notifications is not an array');
    console.log('✓ Student progress payload fully verified:', {
      student: progressData.student.name,
      xp: progressData.xp,
      completed_topics: progressData.completed_topics,
      sessions_count: sessions.length
    });

    // 6. Test Parent Rules endpoints: POST /api/parent/rules and GET /api/parent/rules
    console.log('6. Testing POST /api/parent/rules and GET /api/parent/rules...');
    const addRuleRes = await fetch(`${baseUrl}/api/parent/rules`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${parentToken}`
      },
      body: JSON.stringify({
        student_id: studentId,
        rule_type: 'MAX_DAILY_HOURS',
        feature_name: 'daily_limit',
        rule_value: { max_hours: 4 },
        is_active: true
      })
    });
    const addRuleData = await addRuleRes.json();
    assert.strictEqual(addRuleRes.status, 200, `Failed to create rule: ${JSON.stringify(addRuleData)}`);
    assert.ok(addRuleData.rule?.id, 'Missing rule ID');

    const getRulesRes = await fetch(`${baseUrl}/api/parent/rules`, {
      headers: { 'Authorization': `Bearer ${parentToken}` }
    });
    const rulesList = await getRulesRes.json();
    assert.strictEqual(getRulesRes.status, 200);
    assert.ok(Array.isArray(rulesList), 'Rules response is not an array');
    assert.ok(rulesList.some(r => r.rule_type === 'MAX_DAILY_HOURS'), 'Newly created rule not found in list');
    console.log('✓ Parent rules endpoints verified');

    console.log('\n======================================================');
    console.log('🎉 ALL PARENT API ACCEPTANCE CRITERIA TESTS PASSED!');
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
