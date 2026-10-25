const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const http = require('http');
const assert = require('assert');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const db = require('../db');

// Set test environment
process.env.NODE_ENV = 'test';
const app = require('../index');

const JWT_SECRET = process.env.JWT_SECRET || 'gate-nexus-dev-secret-change-in-production';

function generateToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, name: user.name, role: user.role },
    JWT_SECRET,
    { expiresIn: '24h' }
  );
}

async function checkUrl(url) {
  return new Promise((resolve) => {
    const req = http.get(url, (res) => {
      resolve(res.statusCode !== 404);
    });
    req.on('error', () => resolve(false));
    req.setTimeout(500, () => {
      req.destroy();
      resolve(false);
    });
  });
}

async function createTestStudent(prefix = 'cbt') {
  const ts = Date.now() + Math.floor(Math.random() * 10000);
  const email = `student_${prefix}_${ts}@gateprep.test`;
  const password = 'password123';
  const name = `Student ${prefix.toUpperCase()} ${ts}`;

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
  console.log('=== Running Phase 5.1 Backend Test: Mock Test Engine (GATE CBT) ===\n');

  if (app.dbReady) {
    await app.dbReady;
  }

  let server = null;
  let baseUrl = 'http://127.0.0.1:5000';

  // Check if existing server supports /api/tests; otherwise launch ephemeral server
  const canUseExisting = await checkUrl(`${baseUrl}/api/tests`);
  if (!canUseExisting) {
    server = app.listen(0);
    const port = server.address().port;
    baseUrl = `http://127.0.0.1:${port}`;
    console.log(`Started ephemeral test server on ${baseUrl}`);
  } else {
    console.log(`Using existing server at ${baseUrl}`);
  }

  try {
    // ----------------------------------------------------
    // SETUP: Create authenticated test student
    // ----------------------------------------------------
    console.log('--- Step 0: Setting up test student ---');
    const { user: student, token: studentToken } = await createTestStudent('cbt');
    console.log(`✓ Created test student: ${student.name} (${student.id})\n`);

    // ----------------------------------------------------
    // TEST 1: GET /api/tests (Catalog of tests)
    // ----------------------------------------------------
    console.log('--- Step 1: Testing GET /api/tests (Catalog & User Stats) ---');
    const catalogRes = await fetch(`${baseUrl}/api/tests`, {
      headers: {
        'Authorization': `Bearer ${studentToken}`
      }
    });
    assert.strictEqual(catalogRes.status, 200, `Expected 200, got ${catalogRes.status}`);
    const catalog = await catalogRes.json();
    assert.ok(Array.isArray(catalog), 'Tests catalog response must be an array');
    assert.ok(catalog.length >= 3, `Expected at least 3 seeded tests, found ${catalog.length}`);

    // Verify first seeded test structure
    const test1 = catalog.find((t) => t.title.includes('GATE DA 2025 Full Mock Exam 1'));
    assert.ok(test1, 'Seeded test "GATE DA 2025 Full Mock Exam 1" not found in catalog');
    assert.strictEqual(test1.total_questions, 17, `Expected 17 questions in DA Mock, got ${test1.total_questions}`);
    assert.strictEqual(test1.duration, 180, `Expected 180 duration minutes, got ${test1.duration}`);
    assert.strictEqual(test1.duration_minutes, 180, 'Expected duration_minutes alias');
    assert.strictEqual(test1.category, 'FULL_MOCK', 'Expected category FULL_MOCK');
    assert.strictEqual(test1.user_best_score, null, 'user_best_score must be null before any attempt');
    assert.strictEqual(test1.attempt_count, 0, 'attempt_count must be 0 before any attempt');
    console.log(`✓ Catalog verified: ${catalog.length} tests listed; DA Full Mock Exam 1 present (17 Qs, 180m)\n`);

    // ----------------------------------------------------
    // TEST 2: POST /api/tests/custom (On-Demand Custom Quiz)
    // ----------------------------------------------------
    console.log('--- Step 2: Testing POST /api/tests/custom (Custom Quiz Generator) ---');
    const customQuizRes = await fetch(`${baseUrl}/api/tests/custom`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${studentToken}`
      },
      body: JSON.stringify({
        subject: 'Linear Algebra',
        difficulty: 'MEDIUM',
        question_count: 3,
        title: 'Custom Linear Algebra Diagnostic Quiz'
      })
    });
    assert.strictEqual(customQuizRes.status, 201, `Expected 201, got ${customQuizRes.status}`);
    const customQuiz = await customQuizRes.json();
    assert.ok(customQuiz.id, 'Custom quiz missing id');
    assert.strictEqual(customQuiz.title, 'Custom Linear Algebra Diagnostic Quiz');
    assert.strictEqual(customQuiz.category, 'CUSTOM_QUIZ');
    assert.strictEqual(customQuiz.is_custom, true);
    assert.ok(customQuiz.total_questions >= 1, 'Custom quiz should have at least 1 question');
    assert.ok(customQuiz.total_marks > 0, 'Custom quiz should have total marks > 0');
    assert.ok(customQuiz.duration > 0, 'Custom quiz should have positive duration');

    // Confirm in DB
    const [dbCustomRows] = await db.query('SELECT * FROM mock_tests WHERE id = ?', [customQuiz.id]);
    assert.strictEqual(dbCustomRows.length, 1, 'Custom quiz not found in database table mock_tests');
    assert.strictEqual(dbCustomRows[0].is_custom, true, 'mock_tests.is_custom must be true in DB');
    console.log(`✓ Custom quiz successfully generated (ID: ${customQuiz.id}, Questions: ${customQuiz.total_questions}, Marks: ${customQuiz.total_marks})\n`);

    // ----------------------------------------------------
    // TEST 3: POST /api/tests/:id/start & ANTI-LEAK AUDIT
    // ----------------------------------------------------
    console.log('--- Step 3: Testing POST /api/tests/:id/start & Anti-Leak Verification ---');
    const startRes = await fetch(`${baseUrl}/api/tests/${test1.id}/start`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${studentToken}`
      }
    });
    assert.strictEqual(startRes.status, 201, `Expected 201, got ${startRes.status}`);
    const startPayload = await startRes.json();
    assert.ok(startPayload.attempt_id, 'Missing attempt_id in start response');
    const attemptId = startPayload.attempt_id;
    assert.ok(startPayload.test, 'Missing test metadata in start response');
    assert.ok(Array.isArray(startPayload.questions), 'questions must be an array');
    assert.strictEqual(startPayload.questions.length, 17, `Expected 17 questions, got ${startPayload.questions.length}`);

    // Verify Attempt in DB
    const [attemptInDb] = await db.query('SELECT * FROM test_attempts WHERE id = ?', [attemptId]);
    assert.strictEqual(attemptInDb.length, 1, 'Attempt record not found in test_attempts');
    assert.strictEqual(attemptInDb[0].status, 'in_progress', 'Attempt status must be in_progress');
    assert.strictEqual(attemptInDb[0].user_id, student.id, 'Attempt user_id mismatch');

    // STRICT ANTI-LEAK AUDIT
    console.log('  -> Auditing all questions for zero sensitive data leakage...');
    for (const q of startPayload.questions) {
      assert.strictEqual(q.correct_answer, undefined, `SECURITY LEAK: Question ${q.id} leaked correct_answer!`);
      assert.strictEqual(q.explanation, undefined, `SECURITY LEAK: Question ${q.id} leaked explanation!`);
      assert.strictEqual(q.tolerance_min, undefined, `SECURITY LEAK: Question ${q.id} leaked tolerance_min!`);
      assert.strictEqual(q.tolerance_max, undefined, `SECURITY LEAK: Question ${q.id} leaked tolerance_max!`);
      assert.strictEqual(q.numerical_min, undefined, `SECURITY LEAK: Question ${q.id} leaked numerical_min!`);
      assert.strictEqual(q.numerical_max, undefined, `SECURITY LEAK: Question ${q.id} leaked numerical_max!`);
      assert.strictEqual(q.numerical_tolerance, undefined, `SECURITY LEAK: Question ${q.id} leaked numerical_tolerance!`);

      if (Array.isArray(q.options)) {
        for (const opt of q.options) {
          assert.strictEqual(opt.is_correct, undefined, `SECURITY LEAK: Option ${opt.id} in Q${q.id} leaked is_correct!`);
        }
      }

      // Check essential question presentation properties exist
      assert.ok(q.id, 'Question missing id');
      assert.ok(q.question_text, 'Question missing question_text');
      assert.ok(['MCQ', 'MSQ', 'NAT'].includes(q.question_type), `Invalid question_type: ${q.question_type}`);
      assert.ok(typeof q.marks === 'number', 'marks must be a number');
      assert.ok(typeof q.negative_marks === 'number', 'negative_marks must be a number');
    }
    console.log(`✓ Anti-leak audit passed: Zero answers, explanations, or tolerance bounds leaked across all 17 questions.\n`);

    // ----------------------------------------------------
    // TEST 4: POST /api/tests/attempts/:id/submit & ALL 6 SCORING SCENARIOS
    // ----------------------------------------------------
    console.log('--- Step 4: Testing POST /api/tests/attempts/:id/submit (All 6 Scoring Rules) ---');
    /**
     * Test Questions Map from Seed data for DA Mock (Test 1):
     * Q1:  MCQ, marks 1.0, negative 0.33, correct: 'A'
     *      -> SCENARIO 1: MCQ Correct -> Selected 'A' (+1.0)
     * Q5:  MCQ, marks 1.0, negative 0.33, correct: 'A'
     *      -> SCENARIO 2: MCQ Incorrect -> Selected 'B' (-0.33)
     * Q3:  MSQ, marks 1.0, negative 0.00, correct: ['A', 'D']
     *      -> SCENARIO 3: MSQ All Correct -> Selected ['A', 'D'] (+1.0)
     * Q11: MSQ, marks 1.0, negative 0.00, correct: ['A', 'B', 'D']
     *      -> SCENARIO 4: MSQ Partially Correct -> Selected ['A', 'B'] (0.0 marks, 0 negative marks)
     * Q4:  NAT, marks 1.0, negative 0.00, correct: 3, tolerance: [3.0, 3.0]
     *      -> SCENARIO 5: NAT In Range -> Selected 3.0 (+1.0)
     * Q2:  NAT, marks 2.0, negative 0.00, correct: 8, tolerance: [8.0, 8.0]
     *      -> SCENARIO 6: NAT Out of Range -> Selected 99.0 (0.0 marks, 0 negative marks)
     *
     * Remaining 11 questions: UNATTEMPTED -> (0.0 marks, 0 negative marks)
     *
     * Expected Results:
     * - Attempted: 6
     * - Correct: 3 (Q1, Q3, Q4)
     * - Incorrect: 3 (Q5, Q11, Q2)
     * - Unattempted: 11
     * - Positive Marks: 1.0 + 1.0 + 1.0 = 3.00
     * - Negative Marks: 0.33
     * - Net Score: 3.00 - 0.33 = 2.67
     * - Accuracy: (3 / 6) * 100 = 50.00%
     */
    const submitPayload = {
      duration_seconds: 140,
      answers: [
        { question_id: 1, selected_option: 'A', status: 'ANSWERED', time_spent_seconds: 25 },
        { question_id: 5, selected_option: 'B', status: 'ANSWERED', time_spent_seconds: 30 },
        { question_id: 3, selected_option: ['A', 'D'], status: 'ANSWERED', time_spent_seconds: 35 },
        { question_id: 11, selected_option: ['A', 'B'], status: 'ANSWERED', time_spent_seconds: 20 },
        { question_id: 4, selected_option: 3.0, status: 'ANSWERED', time_spent_seconds: 15 },
        { question_id: 2, selected_option: 99.0, status: 'ANSWERED', time_spent_seconds: 15 }
      ]
    };

    const submitRes = await fetch(`${baseUrl}/api/tests/attempts/${attemptId}/submit`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${studentToken}`
      },
      body: JSON.stringify(submitPayload)
    });
    assert.strictEqual(submitRes.status, 200, `Expected 200, got ${submitRes.status}`);
    const scorecard = await submitRes.json();

    console.log('  -> Verifying Scorecard and Scoring Calculations:');
    console.log(`     Score: ${scorecard.score} (expected 2.67)`);
    console.log(`     Positive Marks: ${scorecard.positive_marks} (expected 3.00)`);
    console.log(`     Negative Marks: ${scorecard.negative_marks} (expected 0.33)`);
    console.log(`     Accuracy: ${scorecard.accuracy}% (expected 50.00%)`);
    console.log(`     Attempted: ${scorecard.attempted_count}, Correct: ${scorecard.correct_count}, Incorrect: ${scorecard.incorrect_count}, Unattempted: ${scorecard.unattempted_count}`);

    assert.strictEqual(scorecard.score, 2.67, 'Net score calculation mismatch (expected 2.67)');
    assert.strictEqual(scorecard.positive_marks, 3.0, 'Positive marks calculation mismatch (expected 3.00)');
    assert.strictEqual(scorecard.negative_marks, 0.33, 'Negative marks calculation mismatch (expected 0.33)');
    assert.strictEqual(scorecard.accuracy, 50.0, 'Accuracy calculation mismatch (expected 50.00%)');
    assert.strictEqual(scorecard.attempted_count, 6, 'Attempted count mismatch (expected 6)');
    assert.strictEqual(scorecard.correct_count, 3, 'Correct count mismatch (expected 3)');
    assert.strictEqual(scorecard.incorrect_count, 3, 'Incorrect count mismatch (expected 3)');
    assert.strictEqual(scorecard.unattempted_count, 11, 'Unattempted count mismatch (expected 11)');
    assert.strictEqual(scorecard.duration_seconds, 140, 'Duration seconds mismatch');
    assert.strictEqual(scorecard.status, 'completed', 'Attempt status must be completed');

    // Verify individual answer rows in test_answers table
    const [answerRows] = await db.query(
      'SELECT question_id, is_correct, is_attempted, marks_awarded FROM test_answers WHERE attempt_id = ?',
      [attemptId]
    );
    assert.strictEqual(answerRows.length, 17, `Expected 17 answer rows in test_answers, found ${answerRows.length}`);
    const ansMap = new Map(answerRows.map((a) => [a.question_id, a]));

    // Check Scenario 1: MCQ Correct (+1.0)
    const a1 = ansMap.get(1);
    assert.strictEqual(a1.is_correct, true, 'Q1 (MCQ correct) must be marked correct');
    assert.strictEqual(Number(a1.marks_awarded), 1.0, 'Q1 must award +1.0');

    // Check Scenario 2: MCQ Incorrect (-0.33)
    const a5 = ansMap.get(5);
    assert.strictEqual(a5.is_correct, false, 'Q5 (MCQ incorrect) must be marked incorrect');
    assert.strictEqual(Number(a5.marks_awarded), -0.33, 'Q5 must deduct -0.33');

    // Check Scenario 3: MSQ All-Correct (+1.0)
    const a3 = ansMap.get(3);
    assert.strictEqual(a3.is_correct, true, 'Q3 (MSQ all-correct) must be marked correct');
    assert.strictEqual(Number(a3.marks_awarded), 1.0, 'Q3 must award +1.0');

    // Check Scenario 4: MSQ Partially Correct (0.0 marks, 0 negative)
    const a11 = ansMap.get(11);
    assert.strictEqual(a11.is_correct, false, 'Q11 (MSQ partial) must be marked incorrect');
    assert.strictEqual(Number(a11.marks_awarded), 0.0, 'Q11 must award 0.0 marks without negative deduction');

    // Check Scenario 5: NAT In-Range (+1.0)
    const a4 = ansMap.get(4);
    assert.strictEqual(a4.is_correct, true, 'Q4 (NAT in-range) must be marked correct');
    assert.strictEqual(Number(a4.marks_awarded), 1.0, 'Q4 must award +1.0');

    // Check Scenario 6: NAT Out-of-Range (0.0 marks, 0 negative)
    const a2 = ansMap.get(2);
    assert.strictEqual(a2.is_correct, false, 'Q2 (NAT out-of-range) must be marked incorrect');
    assert.strictEqual(Number(a2.marks_awarded), 0.0, 'Q2 must award 0.0 marks without negative deduction');

    console.log('✓ All 6 GATE scoring scenarios verified with 100% mathematical precision!\n');

    // ----------------------------------------------------
    // TEST 5: GET /api/tests/attempts/:id/review (Full Review & Solutions)
    // ----------------------------------------------------
    console.log('--- Step 5: Testing GET /api/tests/attempts/:id/review (Solutions & Breakdown) ---');
    const reviewRes = await fetch(`${baseUrl}/api/tests/attempts/${attemptId}/review`, {
      headers: {
        'Authorization': `Bearer ${studentToken}`
      }
    });
    assert.strictEqual(reviewRes.status, 200, `Expected 200, got ${reviewRes.status}`);
    const reviewData = await reviewRes.json();

    assert.ok(reviewData.attempt, 'Missing attempt in review response');
    assert.strictEqual(reviewData.attempt.score, 2.67, 'Attempt score mismatch in review');
    assert.strictEqual(reviewData.attempt.status, 'completed', 'Attempt status must be completed');
    assert.ok(Array.isArray(reviewData.questions), 'questions must be an array');
    assert.strictEqual(reviewData.questions.length, 17, 'All 17 questions must be returned in review');

    // Verify solutions, student choices, and explanations are present in review
    const rq1 = reviewData.questions.find((q) => q.id === 1);
    assert.strictEqual(rq1.selected_option, 'A', 'Q1 student choice mismatch in review');
    assert.strictEqual(rq1.correct_answer, 'A', 'Q1 correct answer missing or mismatch');
    assert.ok(rq1.explanation && rq1.explanation.length > 5, 'Q1 explanation missing or too short');
    assert.strictEqual(rq1.is_correct, true, 'Q1 is_correct mismatch');
    assert.strictEqual(rq1.marks_awarded, 1.0, 'Q1 marks_awarded mismatch');

    const rq5 = reviewData.questions.find((q) => q.id === 5);
    assert.strictEqual(rq5.selected_option, 'B', 'Q5 student choice mismatch in review');
    assert.strictEqual(rq5.correct_answer, 'A', 'Q5 correct answer mismatch');
    assert.strictEqual(rq5.is_correct, false, 'Q5 is_correct mismatch');
    assert.strictEqual(rq5.marks_awarded, -0.33, 'Q5 marks_awarded mismatch');

    const rq3 = reviewData.questions.find((q) => q.id === 3);
    assert.deepStrictEqual(rq3.selected_option, ['A', 'D'], 'Q3 student choice mismatch');
    assert.deepStrictEqual(rq3.correct_answer, ['A', 'D'], 'Q3 correct answer mismatch');
    assert.strictEqual(rq3.is_correct, true);

    const rq4 = reviewData.questions.find((q) => q.id === 4);
    assert.strictEqual(Number(rq4.selected_option), 3.0);
    assert.strictEqual(Number(rq4.correct_answer), 3);
    assert.strictEqual(rq4.is_correct, true);

    assert.ok(Array.isArray(reviewData.topic_breakdown), 'topic_breakdown must be an array');
    assert.ok(reviewData.topic_breakdown.length > 0, 'topic_breakdown should not be empty');
    console.log(`✓ Review verified: Complete solutions, explanations, and topic breakdown present (${reviewData.topic_breakdown.length} topics)\n`);

    // ----------------------------------------------------
    // TEST 6: GET /api/tests/analytics (Topic-wise & Strong/Weak Areas)
    // ----------------------------------------------------
    console.log('--- Step 6: Testing GET /api/tests/analytics (Performance Analytics) ---');
    const analyticsRes = await fetch(`${baseUrl}/api/tests/analytics`, {
      headers: {
        'Authorization': `Bearer ${studentToken}`
      }
    });
    assert.strictEqual(analyticsRes.status, 200, `Expected 200, got ${analyticsRes.status}`);
    const analytics = await analyticsRes.json();

    assert.ok(analytics.overall, 'Missing overall in analytics');
    assert.strictEqual(analytics.overall.attempts_count, 1, 'Expected 1 completed attempt in analytics');
    assert.strictEqual(analytics.overall.avg_score, 2.67, 'avg_score mismatch');
    assert.strictEqual(analytics.overall.avg_accuracy, 50.0, 'avg_accuracy mismatch');
    assert.strictEqual(analytics.overall.total_questions_attempted, 6, 'total_questions_attempted mismatch');
    assert.strictEqual(analytics.overall.total_correct, 3, 'total_correct mismatch');

    assert.ok(Array.isArray(analytics.topic_breakdown), 'topic_breakdown must be an array');
    assert.ok(Array.isArray(analytics.strong_topics), 'strong_topics must be an array');
    assert.ok(Array.isArray(analytics.weak_topics), 'weak_topics must be an array');

    // Confirm topics are categorized properly
    for (const t of analytics.topic_breakdown) {
      assert.ok(['STRONG', 'WEAK', 'MODERATE'].includes(t.status), `Invalid topic status: ${t.status}`);
      if (t.status === 'STRONG' && t.attempted > 0) {
        assert.ok(t.accuracy >= 70, `STRONG topic accuracy must be >= 70, got ${t.accuracy}`);
      }
      if (t.status === 'WEAK' && t.attempted > 0) {
        assert.ok(t.accuracy < 50, `WEAK topic accuracy must be < 50, got ${t.accuracy}`);
      }
    }
    console.log(`✓ Analytics verified: Overall accuracy 50%, strong topics: ${analytics.strong_topics.length}, weak topics: ${analytics.weak_topics.length}\n`);

    // ----------------------------------------------------
    // TEST 7: Catalog user_best_score and attempt_count check
    // ----------------------------------------------------
    console.log('--- Step 7: Verifying user_best_score and attempt_count in Catalog ---');
    const updatedCatalogRes = await fetch(`${baseUrl}/api/tests`, {
      headers: { 'Authorization': `Bearer ${studentToken}` }
    });
    const updatedCatalog = await updatedCatalogRes.json();
    const updatedTest1 = updatedCatalog.find((t) => t.id === test1.id);
    assert.strictEqual(updatedTest1.user_best_score, 2.67, 'user_best_score must update to 2.67 after attempt');
    assert.strictEqual(updatedTest1.attempt_count, 1, 'attempt_count must update to 1 after attempt');
    console.log(`✓ Catalog reflects student best score (${updatedTest1.user_best_score}) and attempt count (${updatedTest1.attempt_count})\n`);

    // ----------------------------------------------------
    // TEST 8: Security & Edge Case Tests
    // ----------------------------------------------------
    console.log('--- Step 8: Security, Validation & Edge Cases ---');

    // 8.1 Unauthenticated requests must return 401
    const unauthStart = await fetch(`${baseUrl}/api/tests/${test1.id}/start`, { method: 'POST' });
    assert.strictEqual(unauthStart.status, 401, 'Unauthenticated /start should return 401');

    const unauthSubmit = await fetch(`${baseUrl}/api/tests/attempts/${attemptId}/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ answers: [] })
    });
    assert.strictEqual(unauthSubmit.status, 401, 'Unauthenticated /submit should return 401');

    // 8.2 Non-existent test / attempt returns 404
    const notFoundStart = await fetch(`${baseUrl}/api/tests/999999/start`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${studentToken}` }
    });
    assert.strictEqual(notFoundStart.status, 404, 'Non-existent test /start should return 404');

    const notFoundReview = await fetch(`${baseUrl}/api/tests/attempts/999999/review`, {
      headers: { 'Authorization': `Bearer ${studentToken}` }
    });
    assert.strictEqual(notFoundReview.status, 404, 'Non-existent attempt /review should return 404');

    // 8.3 Cross-student unauthorized review access returns 403
    const { user: student2, token: student2Token } = await createTestStudent('other');
    const unauthorizedReview = await fetch(`${baseUrl}/api/tests/attempts/${attemptId}/review`, {
      headers: { 'Authorization': `Bearer ${student2Token}` }
    });
    assert.strictEqual(unauthorizedReview.status, 403, 'Accessing another student attempt review should return 403');

    console.log('✓ Security checks passed: 401 unauthenticated, 404 not found, 403 cross-user forbidden.\n');

    console.log('================================================================');
    console.log('🎉 ALL MOCK TEST ENGINE ACCEPTANCE CRITERIA TESTS PASSED! 🎉');
    console.log('================================================================');

    if (server) server.close();
    await db.end();
    process.exit(0);
  } catch (err) {
    console.error('\n❌ Mock Test Engine Test Failed with Error:', err);
    if (server) server.close();
    try { await db.end(); } catch (e) {}
    process.exit(1);
  }
}

run();
