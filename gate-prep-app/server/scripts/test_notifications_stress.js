const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const http = require('http');
const assert = require('assert');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const db = require('../db');

// Set test environment so server doesn't auto-bind to fixed port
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
    const req = http.get(url, () => resolve(true));
    req.on('error', () => resolve(false));
    req.setTimeout(500, () => {
      req.destroy();
      resolve(false);
    });
  });
}

let userCounter = 0;
async function createTestUser(role, namePrefix = 'TestUser') {
  userCounter++;
  const ts = Date.now() + '_' + userCounter + '_' + Math.floor(Math.random() * 100000);
  const email = `${role.toLowerCase()}_${ts}@gateprep.stress`;
  const name = `${namePrefix} ${ts}`;
  const passwordHash = await bcrypt.hash('password123', 8);

  const [, rows] = await db.query(
    'INSERT INTO users (email, password_hash, name, role) VALUES (?, ?, ?, ?) RETURNING id, email, name, role',
    [email, passwordHash, name, role]
  );
  const user = rows[0];
  const token = generateToken(user);
  return { user, token };
}

async function linkStudentAndMentor(mentorId, studentId) {
  await db.query(
    'INSERT INTO mentor_assignments (mentor_id, student_id) VALUES (?, ?) ON CONFLICT (mentor_id, student_id) DO NOTHING',
    [mentorId, studentId]
  );
}

let passedChecks = 0;
let totalChecks = 0;

function check(desc, condition, details = '') {
  totalChecks++;
  if (!condition) {
    console.error(`  ❌ FAILED: ${desc} ${details}`);
    throw new Error(`Assertion failed: ${desc} ${details}`);
  }
  passedChecks++;
  console.log(`  ✓ PASSED: ${desc}`);
}

async function runAdversarialStressSuite() {
  console.log('================================================================');
  console.log('⚔️  CHALLENGER 2: ADVERSARIAL NOTIFICATIONS & TASK HOOK STRESS');
  console.log('================================================================');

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
    console.log(`[INIT] Started ephemeral test server on ${baseUrl}`);
  } else {
    console.log(`[INIT] Connected to existing server on ${baseUrl}`);
  }

  try {
    // -------------------------------------------------------------------------
    // SUITE 1: CONCURRENT & MULTIPLE TASK ASSIGNMENTS (1:1 EVENT HOOK)
    // -------------------------------------------------------------------------
    console.log('\n--- SUITE 1: Concurrent & Multiple Task Assignments (1:1 Event Hook) ---');
    const { user: student1, token: studentToken1 } = await createTestUser('STUDENT', 'ConcurrentStudent1');
    const { user: mentor1, token: mentorToken1 } = await createTestUser('MENTOR', 'ConcurrentMentor1');
    const { user: mentor2, token: mentorToken2 } = await createTestUser('MENTOR', 'ConcurrentMentor2');
    await linkStudentAndMentor(mentor1.id, student1.id);
    await linkStudentAndMentor(mentor2.id, student1.id);

    const CONCURRENT_TASKS_M1 = 12;
    console.log(`[S1] Launching ${CONCURRENT_TASKS_M1} concurrent task assignments from Mentor 1 to Student 1...`);
    const taskPromisesM1 = Array.from({ length: CONCURRENT_TASKS_M1 }).map((_, i) =>
      fetch(`${baseUrl}/api/mentor/tasks`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${mentorToken1}`
        },
        body: JSON.stringify({
          student_id: student1.id,
          title: `Concurrent Task Batch-1 #${i + 1}`,
          description: `Detailed task description for concurrent test #${i + 1}`,
          due_date: '2026-11-01',
          priority: i % 2 === 0 ? 'high' : 'normal'
        })
      }).then(async (res) => {
        const body = await res.json();
        return { status: res.status, body };
      })
    );

    const m1Results = await Promise.all(taskPromisesM1);
    check(
      `All ${CONCURRENT_TASKS_M1} concurrent tasks return 201 Created`,
      m1Results.every((r) => r.status === 201),
      JSON.stringify(m1Results.map((r) => r.status))
    );

    // Verify 1:1 notifications in DB
    const [dbNotifsM1] = await db.query(
      'SELECT * FROM user_notifications WHERE user_id = ? ORDER BY id ASC',
      [student1.id]
    );
    check(
      `Database has exact 1:1 notifications for Student 1 (expected ${CONCURRENT_TASKS_M1})`,
      dbNotifsM1.length === CONCURRENT_TASKS_M1,
      `Actual count: ${dbNotifsM1.length}`
    );

    // Verify task IDs and details integrity
    const createdTaskIdsM1 = new Set(m1Results.map((r) => r.body.id));
    const notifTaskIdsM1 = new Set(
      dbNotifsM1.map((n) => {
        const d = typeof n.details === 'string' ? JSON.parse(n.details) : n.details;
        return d.task_id;
      })
    );
    check(
      'Every created task ID is mapped 1:1 to a notification payload task_id',
      createdTaskIdsM1.size === CONCURRENT_TASKS_M1 &&
      [...createdTaskIdsM1].every((tid) => notifTaskIdsM1.has(tid))
    );

    // Multi-mentor concurrent barrage to the same student
    console.log('[S1] Launching simultaneous concurrent task creations from two distinct mentors...');
    const BARRAGE_PER_MENTOR = 6;
    const multiMentorPromises = [
      ...Array.from({ length: BARRAGE_PER_MENTOR }).map((_, i) =>
        fetch(`${baseUrl}/api/mentor/tasks`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${mentorToken1}` },
          body: JSON.stringify({
            student_id: student1.id,
            title: `Mentor1 Barrage #${i + 1}`,
            priority: 'urgent'
          })
        }).then(async (r) => ({ status: r.status, body: await r.json() }))
      ),
      ...Array.from({ length: BARRAGE_PER_MENTOR }).map((_, i) =>
        fetch(`${baseUrl}/api/mentor/tasks`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${mentorToken2}` },
          body: JSON.stringify({
            student_id: student1.id,
            title: `Mentor2 Barrage #${i + 1}`,
            priority: 'normal'
          })
        }).then(async (r) => ({ status: r.status, body: await r.json() }))
      )
    ];

    const multiResults = await Promise.all(multiMentorPromises);
    check(
      `All ${BARRAGE_PER_MENTOR * 2} multi-mentor concurrent task creations return 201`,
      multiResults.every((r) => r.status === 201)
    );

    const [totalNotifsM] = await db.query(
      'SELECT COUNT(*) as cnt FROM user_notifications WHERE user_id = ?',
      [student1.id]
    );
    const expectedTotal1 = CONCURRENT_TASKS_M1 + BARRAGE_PER_MENTOR * 2;
    check(
      `Student 1 now has exactly ${expectedTotal1} notifications in DB`,
      parseInt(totalNotifsM[0].cnt, 10) === expectedTotal1,
      `Actual: ${totalNotifsM[0].cnt}`
    );

    // -------------------------------------------------------------------------
    // SUITE 2: NOTIFICATION TENANT ISOLATION
    // -------------------------------------------------------------------------
    console.log('\n--- SUITE 2: Multi-Tenant Notification Isolation ---');
    const { user: studentA, token: studentTokenA } = await createTestUser('STUDENT', 'TenantStudentA');
    const { user: studentB, token: studentTokenB } = await createTestUser('STUDENT', 'TenantStudentB');
    const { user: mentorShared, token: mentorTokenShared } = await createTestUser('MENTOR', 'SharedMentor');
    await linkStudentAndMentor(mentorShared.id, studentA.id);
    await linkStudentAndMentor(mentorShared.id, studentB.id);

    // Assign 7 tasks to Student A and 5 tasks to Student B
    for (let i = 1; i <= 7; i++) {
      await fetch(`${baseUrl}/api/mentor/tasks`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${mentorTokenShared}` },
        body: JSON.stringify({ student_id: studentA.id, title: `Task for Student A #${i}` })
      });
    }
    for (let i = 1; i <= 5; i++) {
      await fetch(`${baseUrl}/api/mentor/tasks`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${mentorTokenShared}` },
        body: JSON.stringify({ student_id: studentB.id, title: `Task for Student B #${i}` })
      });
    }

    // Student A fetches notifications
    const getResA = await fetch(`${baseUrl}/api/notifications`, {
      headers: { 'Authorization': `Bearer ${studentTokenA}` }
    });
    const getDataA = await getResA.json();
    const notifsA = getDataA.notifications || getDataA;

    check('Student A receives 200 OK for GET /api/notifications', getResA.status === 200);
    check(`Student A sees exactly 7 notifications`, notifsA.length === 7, `Got ${notifsA.length}`);
    check(
      'All notifications in Student A list have user_id === studentA.id',
      notifsA.every((n) => n.user_id === studentA.id)
    );

    // Student B fetches notifications
    const getResB = await fetch(`${baseUrl}/api/notifications`, {
      headers: { 'Authorization': `Bearer ${studentTokenB}` }
    });
    const getDataB = await getResB.json();
    const notifsB = getDataB.notifications || getDataB;

    check('Student B receives 200 OK for GET /api/notifications', getResB.status === 200);
    check(`Student B sees exactly 5 notifications`, notifsB.length === 5, `Got ${notifsB.length}`);
    check(
      'All notifications in Student B list have user_id === studentB.id',
      notifsB.every((n) => n.user_id === studentB.id)
    );

    // Assert disjoint sets (Strict Tenant Isolation)
    const setAIds = new Set(notifsA.map((n) => n.id));
    const setBIds = new Set(notifsB.map((n) => n.id));
    const intersection = [...setAIds].filter((id) => setBIds.has(id));
    check(
      'Zero overlap between Student A and Student B notification IDs',
      intersection.length === 0,
      `Intersecting IDs: ${intersection.join(',')}`
    );

    // -------------------------------------------------------------------------
    // SUITE 3: IDOR PROTECTION (CROSS-TENANT TAMPERING TESTS)
    // -------------------------------------------------------------------------
    console.log('\n--- SUITE 3: IDOR Protection (Cross-Tenant Tampering Tests) ---');
    const targetNotifB = notifsB[0];
    const targetNotifA = notifsA[0];

    // Attack 1: Student A attempts to mark Student B's notification read
    console.log(`[S3] Attack 1: Student A attempting PATCH /api/notifications/${targetNotifB.id}/read...`);
    const idorPatchRes = await fetch(`${baseUrl}/api/notifications/${targetNotifB.id}/read`, {
      method: 'PATCH',
      headers: { 'Authorization': `Bearer ${studentTokenA}` }
    });
    check(
      'IDOR mark-read cross-tenant attempt returns 404 Not Found',
      idorPatchRes.status === 404,
      `Status was ${idorPatchRes.status}`
    );

    // Verify Student B's notification is STILL is_read = false in database
    const [checkDbB] = await db.query(
      'SELECT is_read FROM user_notifications WHERE id = ?',
      [targetNotifB.id]
    );
    check(
      "Student B's notification remains is_read = FALSE in DB after unauthorized attack",
      checkDbB[0].is_read === false
    );

    // Attack 2: Student B attempts to mark Student A's notification read
    console.log(`[S3] Attack 2: Student B attempting PATCH /api/notifications/${targetNotifA.id}/read...`);
    const idorPatchRes2 = await fetch(`${baseUrl}/api/notifications/${targetNotifA.id}/read`, {
      method: 'PATCH',
      headers: { 'Authorization': `Bearer ${studentTokenB}` }
    });
    check(
      'Reverse IDOR mark-read attempt returns 404 Not Found',
      idorPatchRes2.status === 404,
      `Status was ${idorPatchRes2.status}`
    );

    // Attack 3: Student A attempts to DELETE Student B's notification
    console.log(`[S3] Attack 3: Student A attempting DELETE /api/notifications/${targetNotifB.id}...`);
    const idorDeleteRes = await fetch(`${baseUrl}/api/notifications/${targetNotifB.id}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${studentTokenA}` }
    });
    check(
      'IDOR delete cross-tenant attempt returns 404 Not Found',
      idorDeleteRes.status === 404,
      `Status was ${idorDeleteRes.status}`
    );

    // Verify Student B's notification STILL exists in DB
    const [checkDbExist] = await db.query(
      'SELECT COUNT(*) as cnt FROM user_notifications WHERE id = ?',
      [targetNotifB.id]
    );
    check(
      "Student B's notification was NOT deleted from DB",
      parseInt(checkDbExist[0].cnt, 10) === 1
    );

    // -------------------------------------------------------------------------
    // SUITE 4: MARK-ALL-READ BOUNDARY & TENANT INTEGRITY
    // -------------------------------------------------------------------------
    console.log('\n--- SUITE 4: Mark-All-Read Scope & Tenant Integrity ---');
    // Student A calls mark-all-read
    console.log('[S4] Student A executing PATCH /api/notifications/read-all...');
    const markAllResA = await fetch(`${baseUrl}/api/notifications/read-all`, {
      method: 'PATCH',
      headers: { 'Authorization': `Bearer ${studentTokenA}` }
    });
    const markAllDataA = await markAllResA.json();
    check('Student A mark-all-read returns 200 OK', markAllResA.status === 200);
    check('Student A mark-all-read reports affected count === 7', markAllDataA.count === 7, `Reported ${markAllDataA.count}`);

    // Verify Student A unread count is now 0
    const countCheckA = await fetch(`${baseUrl}/api/notifications/unread-count`, {
      headers: { 'Authorization': `Bearer ${studentTokenA}` }
    });
    const countDataA = await countCheckA.json();
    check('Student A unread count is now 0', countDataA.unread_count === 0, `Got ${countDataA.unread_count}`);

    // CRITICAL: Verify Student B's unread notifications were NOT touched
    const countCheckB = await fetch(`${baseUrl}/api/notifications/unread-count`, {
      headers: { 'Authorization': `Bearer ${studentTokenB}` }
    });
    const countDataB = await countCheckB.json();
    check(
      "Student B's unread count remains exactly 5 after Student A marked all read",
      countDataB.unread_count === 5,
      `Got ${countDataB.unread_count}`
    );

    const [allDbB] = await db.query(
      'SELECT is_read FROM user_notifications WHERE user_id = ?',
      [studentB.id]
    );
    check(
      "All 5 of Student B's notifications in DB are STILL is_read = false",
      allDbB.every((n) => n.is_read === false)
    );

    // Repeated call to mark-all-read by Student A when already 0 unread
    const repeatMarkAllA = await fetch(`${baseUrl}/api/notifications/read-all`, {
      method: 'PATCH',
      headers: { 'Authorization': `Bearer ${studentTokenA}` }
    });
    const repeatDataA = await repeatMarkAllA.json();
    check('Idempotent repeated mark-all-read returns 200 OK with count === 0', repeatDataA.count === 0);

    // -------------------------------------------------------------------------
    // SUITE 5: UNREAD COUNT ARITHMETIC CONSISTENCY & QUERY PARAMS
    // -------------------------------------------------------------------------
    console.log('\n--- SUITE 5: Unread Count Arithmetic Consistency & Query Filters ---');
    const { user: studentC, token: studentTokenC } = await createTestUser('STUDENT', 'ArithStudentC');
    const { user: mentorC, token: mentorTokenC } = await createTestUser('MENTOR', 'ArithMentorC');
    await linkStudentAndMentor(mentorC.id, studentC.id);

    // Baseline: 0 unread
    const baseCount = await (await fetch(`${baseUrl}/api/notifications/unread-count`, {
      headers: { 'Authorization': `Bearer ${studentTokenC}` }
    })).json();
    check('Baseline unread count is 0', baseCount.unread_count === 0);

    // Step 1: Assign 8 tasks sequentially
    const createdTasksC = [];
    for (let i = 1; i <= 8; i++) {
      const tRes = await (await fetch(`${baseUrl}/api/mentor/tasks`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${mentorTokenC}` },
        body: JSON.stringify({ student_id: studentC.id, title: `Sequential Task #${i}` })
      })).json();
      createdTasksC.push(tRes);
    }

    const countAfter8 = await (await fetch(`${baseUrl}/api/notifications/unread-count`, {
      headers: { 'Authorization': `Bearer ${studentTokenC}` }
    })).json();
    check('Unread count after adding 8 tasks is exactly 8', countAfter8.unread_count === 8);

    // Step 2: Fetch notifications list and compare list unread_count property
    const listResC = await (await fetch(`${baseUrl}/api/notifications`, {
      headers: { 'Authorization': `Bearer ${studentTokenC}` }
    })).json();
    check('GET /api/notifications unread_count property matches endpoint count (8)', listResC.unread_count === 8);
    check('Total notifications returned equals 8', listResC.notifications.length === 8);

    // Step 3: Mark 1 notification read individually
    const firstNotifId = listResC.notifications[0].id;
    const mark1Res = await (await fetch(`${baseUrl}/api/notifications/${firstNotifId}/read`, {
      method: 'PATCH',
      headers: { 'Authorization': `Bearer ${studentTokenC}` }
    })).json();
    check('Marking 1st notification as read returns success: true', mark1Res.success === true);

    const countAfter1Read = await (await fetch(`${baseUrl}/api/notifications/unread-count`, {
      headers: { 'Authorization': `Bearer ${studentTokenC}` }
    })).json();
    check('Unread count decrements to 7 (8 - 1 = 7)', countAfter1Read.unread_count === 7);

    // Step 4: Re-read the SAME notification (idempotency check)
    const markSameRes = await (await fetch(`${baseUrl}/api/notifications/${firstNotifId}/read`, {
      method: 'PATCH',
      headers: { 'Authorization': `Bearer ${studentTokenC}` }
    })).json();
    check('Re-marking already read notification returns success: true', markSameRes.success === true);

    const countAfterSame = await (await fetch(`${baseUrl}/api/notifications/unread-count`, {
      headers: { 'Authorization': `Bearer ${studentTokenC}` }
    })).json();
    check('Unread count remains 7 after re-marking same notification', countAfterSame.unread_count === 7);

    // Step 5: Mark 2 more notifications read concurrently
    const secondNotifId = listResC.notifications[1].id;
    const thirdNotifId = listResC.notifications[2].id;
    await Promise.all([
      fetch(`${baseUrl}/api/notifications/${secondNotifId}/read`, {
        method: 'PATCH',
        headers: { 'Authorization': `Bearer ${studentTokenC}` }
      }),
      fetch(`${baseUrl}/api/notifications/${thirdNotifId}/read`, {
        method: 'PATCH',
        headers: { 'Authorization': `Bearer ${studentTokenC}` }
      })
    ]);

    const countAfter3Read = await (await fetch(`${baseUrl}/api/notifications/unread-count`, {
      headers: { 'Authorization': `Bearer ${studentTokenC}` }
    })).json();
    check('Unread count decrements to 5 (7 - 2 = 5)', countAfter3Read.unread_count === 5);

    // Step 6: Test filter query param: unread_only=true
    const unreadOnlyRes = await (await fetch(`${baseUrl}/api/notifications?unread_only=true`, {
      headers: { 'Authorization': `Bearer ${studentTokenC}` }
    })).json();
    check(
      'Query unread_only=true returns exactly 5 items',
      unreadOnlyRes.notifications.length === 5,
      `Got ${unreadOnlyRes.notifications.length}`
    );
    check(
      'Every item in unread_only=true has is_read === false',
      unreadOnlyRes.notifications.every((n) => n.is_read === false)
    );
    check('Response unread_count property remains 5', unreadOnlyRes.unread_count === 5);

    // Step 7: Delete 1 unread notification and verify unread count arithmetic
    const fourthNotifId = listResC.notifications[3].id;
    const delRes = await fetch(`${baseUrl}/api/notifications/${fourthNotifId}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${studentTokenC}` }
    });
    check('DELETE /api/notifications/:id returns 200 OK', delRes.status === 200);

    const countAfterDelete = await (await fetch(`${baseUrl}/api/notifications/unread-count`, {
      headers: { 'Authorization': `Bearer ${studentTokenC}` }
    })).json();
    check('Unread count decrements to 4 after deleting an unread notification (5 - 1 = 4)', countAfterDelete.unread_count === 4);

    // Step 8: Mark all remaining as read
    const finalMarkAll = await (await fetch(`${baseUrl}/api/notifications/read-all`, {
      method: 'PATCH',
      headers: { 'Authorization': `Bearer ${studentTokenC}` }
    })).json();
    check('Final mark-all-read affected count equals 4', finalMarkAll.count === 4, `Reported ${finalMarkAll.count}`);

    const countFinal = await (await fetch(`${baseUrl}/api/notifications/unread-count`, {
      headers: { 'Authorization': `Bearer ${studentTokenC}` }
    })).json();
    check('Unread count is now 0', countFinal.unread_count === 0);

    // Step 9: unread_only=true now returns empty array
    const emptyUnread = await (await fetch(`${baseUrl}/api/notifications?unread_only=true`, {
      headers: { 'Authorization': `Bearer ${studentTokenC}` }
    })).json();
    check('unread_only=true returns 0 notifications after all read', emptyUnread.notifications.length === 0);

    // -------------------------------------------------------------------------
    // SUITE 6: SECURITY BOUNDARIES, MALFORMED INPUTS & RBAC
    // -------------------------------------------------------------------------
    console.log('\n--- SUITE 6: Security Boundaries, Malformed Inputs & RBAC ---');

    // 1. Unauthenticated requests
    const noAuthGet = await fetch(`${baseUrl}/api/notifications`);
    check('Unauthenticated GET /api/notifications returns 401', noAuthGet.status === 401);

    const noAuthPatch = await fetch(`${baseUrl}/api/notifications/1/read`, { method: 'PATCH' });
    check('Unauthenticated PATCH /api/notifications/:id/read returns 401', noAuthPatch.status === 401);

    const noAuthAll = await fetch(`${baseUrl}/api/notifications/read-all`, { method: 'PATCH' });
    check('Unauthenticated PATCH /api/notifications/read-all returns 401', noAuthAll.status === 401);

    // 2. Student trying to call POST /api/mentor/tasks (RBAC protection)
    const studentAsMentor = await fetch(`${baseUrl}/api/mentor/tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${studentTokenC}` },
      body: JSON.stringify({ student_id: studentA.id, title: 'Unauthorized Task' })
    });
    check('Student forbidden from calling POST /api/mentor/tasks (403 Forbidden)', studentAsMentor.status === 403);

    // 3. Invalid non-existent notification ID
    const notFoundPatch = await fetch(`${baseUrl}/api/notifications/99999999/read`, {
      method: 'PATCH',
      headers: { 'Authorization': `Bearer ${studentTokenC}` }
    });
    check('Non-existent notification ID returns 404 Not Found', notFoundPatch.status === 404);

    // 4. Negative ID
    const negPatch = await fetch(`${baseUrl}/api/notifications/-99/read`, {
      method: 'PATCH',
      headers: { 'Authorization': `Bearer ${studentTokenC}` }
    });
    check('Negative notification ID returns 404 Not Found', negPatch.status === 404);

    // 5. Malicious / SQL injection string in ID parameter
    const sqliPatch = await fetch(`${baseUrl}/api/notifications/1%20OR%201=1/read`, {
      method: 'PATCH',
      headers: { 'Authorization': `Bearer ${studentTokenC}` }
    });
    check(
      'SQL injection string in notification ID is safely handled (404 or 500 without crashing/corrupting)',
      sqliPatch.status === 500 || sqliPatch.status === 404
    );

    // 6. Alias endpoint POST /api/notifications/mark-all-read responds 200 OK
    const aliasRes = await fetch(`${baseUrl}/api/notifications/mark-all-read`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${studentTokenC}` }
    });
    check('Alias endpoint POST /api/notifications/mark-all-read responds 200 OK', aliasRes.status === 200);

    // -------------------------------------------------------------------------
    // SUITE 7: ADVANCED EDGE CASES (PAGINATION, PAYLOAD FALLBACKS & FORMATS)
    // -------------------------------------------------------------------------
    console.log('\n--- SUITE 7: Advanced Edge Cases (Pagination, Payloads & Formats) ---');
    const { user: studentD, token: studentTokenD } = await createTestUser('STUDENT', 'AdvancedStudentD');
    const { user: mentorD, token: mentorTokenD } = await createTestUser('MENTOR', 'AdvancedMentorD');
    await linkStudentAndMentor(mentorD.id, studentD.id);

    // 1. Task with null/omitted fields
    const taskBare = await (await fetch(`${baseUrl}/api/mentor/tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${mentorTokenD}` },
      body: JSON.stringify({ student_id: studentD.id, title: '' })
    })).json();

    const [bareNotifRows] = await db.query(
      'SELECT * FROM user_notifications WHERE user_id = ? ORDER BY id DESC LIMIT 1',
      [studentD.id]
    );
    const bareNotif = bareNotifRows[0];
    const bareDetails = typeof bareNotif.details === 'string' ? JSON.parse(bareNotif.details) : bareNotif.details;
    check('Bare task notification has valid fallback message ("Untitled Task")', bareNotif.message.includes('Untitled Task'));
    check('Bare task notification details have fallback priority "normal"', bareDetails.priority === 'normal');
    check('Bare task notification details have null due_date', bareDetails.due_date === null);
    check('Bare task notification links to /student-tasks', bareNotif.link === '/student-tasks');

    // 2. Add 9 more tasks to student D to test pagination
    for (let i = 2; i <= 10; i++) {
      await fetch(`${baseUrl}/api/mentor/tasks`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${mentorTokenD}` },
        body: JSON.stringify({ student_id: studentD.id, title: `Pagination Task #${i}` })
      });
    }

    // Now Student D has 10 unread notifications.
    // Query with limit=3
    const pageRes = await (await fetch(`${baseUrl}/api/notifications?limit=3`, {
      headers: { 'Authorization': `Bearer ${studentTokenD}` }
    })).json();

    check('Pagination limit=3 returns exactly 3 notifications', pageRes.notifications.length === 3);
    check(
      'Pagination response unread_count remains 10 (global total across all pages)',
      pageRes.unread_count === 10,
      `Got ${pageRes.unread_count}`
    );

    // 3. Format: flat / array
    const flatRes = await (await fetch(`${baseUrl}/api/notifications?format=array&limit=4`, {
      headers: { 'Authorization': `Bearer ${studentTokenD}` }
    })).json();
    check('Format format=array returns a raw array directly', Array.isArray(flatRes) && flatRes.length === 4);

    const flatHeaderRes = await (await fetch(`${baseUrl}/api/notifications?limit=2`, {
      headers: {
        'Authorization': `Bearer ${studentTokenD}`,
        'x-return-array': 'true'
      }
    })).json();
    check('Header x-return-array returns raw array directly', Array.isArray(flatHeaderRes) && flatHeaderRes.length === 2);


    // -------------------------------------------------------------------------
    // SUMMARY REPORT
    // -------------------------------------------------------------------------
    console.log('\n================================================================');
    console.log(`🎉 ALL EMPIRICAL CHECKS COMPLETED: ${passedChecks}/${totalChecks} PASSED`);
    console.log('================================================================');

    if (server) server.close();
    await db.end();
    return { passedChecks, totalChecks, status: 'PASSED' };
  } catch (err) {
    console.error('\n❌ EMPIRICAL TEST SUITE FAILED:', err);
    if (server) server.close();
    try { await db.end(); } catch (e) {}
    throw err;
  }
}

runAdversarialStressSuite()
  .then(() => process.exit(0))
  .catch(() => process.exit(1));
