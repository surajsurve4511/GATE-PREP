process.env.NODE_ENV = 'test';
const http = require('http');
const assert = require('assert');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const db = require('../db');
const { initDB } = require('../db/init');
const app = require('../index');

let server;
let baseUrl;

const JWT_SECRET = process.env.JWT_SECRET || 'gate-nexus-dev-secret-change-in-production';

function generateToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, name: user.name, role: user.role },
    JWT_SECRET,
    { expiresIn: '24h' }
  );
}

const request = async (path, options = {}) => {
  const url = `${baseUrl}${path}`;
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  const res = await fetch(url, { ...options, headers });
  const contentType = res.headers.get('content-type') || '';
  let data;
  if (contentType.includes('application/json')) {
    try {
      data = await res.json();
    } catch (e) {
      data = null;
    }
  } else {
    data = await res.text();
  }
  return { status: res.status, ok: res.ok, headers: res.headers, body: data };
};

async function createTestStudent(name) {
  const ts = Date.now() + Math.floor(Math.random() * 10000);
  const email = `drill_${ts}@gateprep.test`;
  const password = 'password123';
  const hash = await bcrypt.hash(password, 10);
  const [, rows] = await db.query(
    'INSERT INTO users (email, password_hash, name, role) VALUES (?, ?, ?, ?) RETURNING id, email, name, role',
    [email, hash, name, 'STUDENT']
  );
  const user = rows[0];
  const token = generateToken(user);
  return { user, token };
}

async function run() {
  console.log('=== Running Phase 5.5 Backend Test: Advanced Analytics & Weak-Area Drill Engine ===\n');

  await initDB();

  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const port = server.address().port;
  baseUrl = `http://127.0.0.1:${port}`;
  console.log(`Started ephemeral test server on ${baseUrl}`);

  try {
    // 1. Setup Student
    console.log('--- Step 1: Setting up test student ---');
    const student = await createTestStudent('Drill Master');
    console.log(`✓ Student registered: ${student.user.id}`);

    // 2. Fetch seeded mock tests
    console.log('--- Step 2: Fetching available tests from catalog ---');
    const catalogRes = await request('/api/tests', {
      headers: { Authorization: `Bearer ${student.token}` }
    });
    assert.strictEqual(catalogRes.status, 200);
    assert.ok(catalogRes.body.length > 0);
    const test1 = catalogRes.body[0];
    console.log(`✓ Selected test: "${test1.title}" (ID: ${test1.id})`);

    // 3. Start Test Attempt
    console.log('--- Step 3: Starting test attempt ---');
    const startRes = await request(`/api/tests/${test1.id}/start`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${student.token}` }
    });
    assert.strictEqual(startRes.status, 201);
    const attemptId = startRes.body.attempt_id;
    const questions = startRes.body.questions;
    assert.ok(questions.length >= 3, 'Must have at least 3 questions to simulate responses');
    console.log(`✓ Attempt started: ${attemptId} with ${questions.length} questions`);

    // 4. Submit with deliberate errors to simulate weak topics
    console.log('--- Step 4: Submitting attempt with deliberate errors ---');
    // Q0 correct, Q1 incorrect, Q2 unattempted
    const q0 = questions[0];
    const q1 = questions[1];

    const answersPayload = [
      {
        question_id: q0.id,
        selected_option: q0.question_type === 'NAT' ? '15' : 'B',
        time_spent_seconds: 45
      },
      {
        question_id: q1.id,
        selected_option: q1.question_type === 'NAT' ? '-9999' : 'Z_WRONG',
        time_spent_seconds: 60
      }
    ];

    const submitRes = await request(`/api/tests/attempts/${attemptId}/submit`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${student.token}` },
      body: JSON.stringify({
        duration_seconds: 120,
        answers: answersPayload
      })
    });
    assert.strictEqual(submitRes.status, 200);
    console.log(`✓ Attempt submitted. Score: ${submitRes.body.score}, Accuracy: ${submitRes.body.accuracy}%`);

    // 5. Test Analytics API (trend, topics map, missed count)
    console.log('--- Step 5: Testing GET /api/tests/analytics ---');
    const analyticsRes = await request('/api/tests/analytics', {
      headers: { Authorization: `Bearer ${student.token}` }
    });
    assert.strictEqual(analyticsRes.status, 200);
    const analytics = analyticsRes.body;

    assert.ok(analytics.trend, 'Missing trend in analytics');
    assert.strictEqual(analytics.trend.length, 1, 'Expected 1 entry in score trend history');
    assert.strictEqual(analytics.trend[0].attempt_id, attemptId);
    assert.ok(analytics.topics, 'Missing topics dictionary in analytics');
    assert.ok(analytics.missed_questions_count >= 1, 'missed_questions_count must be at least 1');
    assert.ok(Array.isArray(analytics.weak_topics), 'weak_topics must be an array');
    console.log(`✓ Analytics verified: Trend entries = ${analytics.trend.length}, Missed questions = ${analytics.missed_questions_count}, Weak topics = ${analytics.weak_topics.length}`);

    // 6. Test 1-Click Weak-Area Drill Generator (POST /api/tests/drill/weak-areas)
    console.log('--- Step 6: Testing POST /api/tests/drill/weak-areas ---');
    const drillRes = await request('/api/tests/drill/weak-areas', {
      method: 'POST',
      headers: { Authorization: `Bearer ${student.token}` },
      body: JSON.stringify({ count: 5 })
    });
    assert.strictEqual(drillRes.status, 201, `Expected 201 Created, got ${drillRes.status}: ${JSON.stringify(drillRes.body)}`);
    assert.ok(drillRes.body.test, 'Drill response must contain test object');

    const drillTest = drillRes.body.test;
    assert.strictEqual(drillTest.category, 'WEAK_AREA_DRILL');
    assert.ok(drillTest.total_questions >= 3, 'Drill test must have questions');
    assert.ok(drillTest.title.includes('Drill'));
    console.log(`✓ Weak-area drill generated successfully: "${drillTest.title}" (ID: ${drillTest.id}, Qs: ${drillTest.total_questions}, Marks: ${drillTest.total_marks})`);

    // 7. Verify anti-leak audit on starting the drill test
    console.log('--- Step 7: Starting drill test & verifying anti-leak audit ---');
    const startDrillRes = await request(`/api/tests/${drillTest.id}/start`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${student.token}` }
    });
    assert.strictEqual(startDrillRes.status, 201);
    const drillQuestions = startDrillRes.body.questions;
    assert.ok(drillQuestions.length === drillTest.total_questions);

    for (const q of drillQuestions) {
      assert.strictEqual(q.correct_answer, undefined, 'LEAK DETECTED: correct_answer exposed in drill test');
      assert.strictEqual(q.explanation, undefined, 'LEAK DETECTED: explanation exposed in drill test');
      assert.strictEqual(q.tolerance_min, undefined, 'LEAK DETECTED: tolerance_min exposed in drill test');
    }
    console.log('✓ Anti-leak audit passed on drill test! Zero answers or explanations exposed to student.');

    console.log('\n======================================================');
    console.log('🎉 ALL ADVANCED ANALYTICS & WEAK-AREA DRILL TESTS PASSED!');
    console.log('======================================================\n');
    process.exit(0);
  } finally {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await db.end();
  }
}

run().catch((err) => {
  console.error('Test failed with error:', err);
  process.exit(1);
});
