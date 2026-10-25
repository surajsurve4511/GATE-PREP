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

function generateToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, name: user.name, role: user.role },
    JWT_SECRET,
    { expiresIn: '24h' }
  );
}

async function setupStudentAndMentor(baseUrl) {
  const ts = Date.now();
  const studentEmail = `student_notif_${ts}@gateprep.test`;
  const studentPassword = 'password123';
  const studentName = `Student Notif ${ts}`;

  const mentorEmail = `mentor_notif_${ts}@gateprep.test`;
  const mentorPassword = 'password123';
  const mentorName = `Mentor Notif ${ts}`;

  try {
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
      const sData = await regRes.json();
      const student = sData.user;
      const studentToken = sData.accessToken;

      const invRes = await fetch(`${baseUrl}/api/auth/invite`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${studentToken}`
        },
        body: JSON.stringify({ role_for: 'MENTOR' })
      });
      const invData = await invRes.json();

      const redRes = await fetch(`${baseUrl}/api/auth/redeem-invite`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: mentorEmail,
          password: mentorPassword,
          name: mentorName,
          code: invData.code
        })
      });
      const mData = await redRes.json();
      const mentor = mData.user;
      const mentorToken = mData.accessToken;

      return { student, studentToken, mentor, mentorToken };
    }
  } catch (err) {
    console.log('HTTP setup encountered error; falling back to direct DB setup...');
  }

  // Fallback to direct DB setup if rate-limited
  console.log('Registration rate-limited or unavailable; falling back to direct DB setup...');
  const hash = await bcrypt.hash(studentPassword, 10);
  const [, sRows] = await db.query(
    'INSERT INTO users (email, password_hash, name, role) VALUES (?, ?, ?, ?) RETURNING id, email, name, role',
    [studentEmail, hash, studentName, 'STUDENT']
  );
  const student = sRows[0];
  const studentToken = generateToken(student);

  const [, mRows] = await db.query(
    'INSERT INTO users (email, password_hash, name, role) VALUES (?, ?, ?, ?) RETURNING id, email, name, role',
    [mentorEmail, hash, mentorName, 'MENTOR']
  );
  const mentor = mRows[0];
  const mentorToken = generateToken(mentor);

  await db.query(
    'INSERT INTO mentor_assignments (mentor_id, student_id) VALUES (?, ?) ON CONFLICT (mentor_id, student_id) DO NOTHING',
    [mentor.id, student.id]
  );

  return { student, studentToken, mentor, mentorToken };
}

async function run() {
  console.log('=== Running Phase 4 Backend Test: Notifications ===');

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
    // 1. Setup linked student and mentor
    console.log('1. Setting up linked student and mentor...');
    const { student, studentToken, mentor, mentorToken } = await setupStudentAndMentor(baseUrl);
    console.log(`✓ Linked Student (${student.id}) and Mentor (${mentor.id})`);

    // 2. Mentor creates task via POST /api/mentor/tasks
    console.log('2. Mentor creating task via POST /api/mentor/tasks...');
    const taskTitle = 'Complete Algorithms Practice Set 2';
    const taskRes = await fetch(`${baseUrl}/api/mentor/tasks`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${mentorToken}`
      },
      body: JSON.stringify({
        student_id: student.id,
        title: taskTitle,
        description: 'Solve all problems on Dynamic Programming and Graphs',
        due_date: '2026-10-20',
        priority: 'high'
      })
    });

    const taskData = await taskRes.json();
    assert.strictEqual(taskRes.status, 201, `Failed to create mentor task: ${JSON.stringify(taskData)}`);
    assert.strictEqual(taskData.title, taskTitle);
    assert.strictEqual(taskData.student_id, student.id);
    assert.strictEqual(taskData.mentor_id, mentor.id);
    console.log(`✓ Mentor created task ID ${taskData.id}`);

    // 3. Direct DB assertion in user_notifications table
    console.log('3. Asserting automatic notification insertion in user_notifications DB table...');
    const [notifRows] = await db.query(
      'SELECT * FROM user_notifications WHERE user_id = ? ORDER BY created_at DESC',
      [student.id]
    );
    assert.ok(notifRows.length >= 1, 'No row inserted into user_notifications for student');
    const latestNotif = notifRows[0];
    assert.strictEqual(latestNotif.user_id, student.id, 'Mismatched user_id on notification');
    assert.strictEqual(latestNotif.type, 'TASK_ASSIGNED', 'Mismatched notification type');
    assert.strictEqual(latestNotif.is_read, false, 'Expected is_read to be false');
    assert.ok(
      latestNotif.title.includes('Task') || latestNotif.message.includes(taskTitle),
      'Notification title/message does not reference the assigned task'
    );
    console.log(`✓ DB verified: user_notifications ID ${latestNotif.id} created for student`);

    // 4. Student fetches notification via GET /api/notifications
    console.log('4. Student fetching notifications via GET /api/notifications...');
    const getRes = await fetch(`${baseUrl}/api/notifications`, {
      headers: {
        'Authorization': `Bearer ${studentToken}`
      }
    });
    assert.strictEqual(getRes.status, 200, `Expected 200 OK from GET /api/notifications, got ${getRes.status}`);
    const getData = await getRes.json();
    const notifs = Array.isArray(getData) ? getData : getData.notifications;
    assert.ok(Array.isArray(notifs), 'Notifications is not an array');
    const foundNotif = notifs.find((n) => n.id === latestNotif.id);
    assert.ok(foundNotif, 'Student did not retrieve the task notification via API');
    console.log('✓ Student successfully retrieved task notification via GET /api/notifications');

    // 5. Check GET /api/notifications/unread-count
    console.log('5. Checking GET /api/notifications/unread-count...');
    const countRes = await fetch(`${baseUrl}/api/notifications/unread-count`, {
      headers: {
        'Authorization': `Bearer ${studentToken}`
      }
    });
    assert.strictEqual(countRes.status, 200);
    const countData = await countRes.json();
    assert.ok(typeof countData.unread_count === 'number', 'unread_count is not a number');
    assert.ok(countData.unread_count >= 1, `Expected unread_count >= 1, got ${countData.unread_count}`);
    console.log(`✓ Unread count verified: ${countData.unread_count}`);

    // 6. Student marks notification as read via PATCH /api/notifications/:id/read
    console.log('6. Student marking notification as read...');
    const patchRes = await fetch(`${baseUrl}/api/notifications/${latestNotif.id}/read`, {
      method: 'PATCH',
      headers: {
        'Authorization': `Bearer ${studentToken}`
      }
    });
    assert.strictEqual(patchRes.status, 200);
    const patchData = await patchRes.json();
    assert.strictEqual(patchData.success, true);

    const [dbReadCheck] = await db.query(
      'SELECT is_read FROM user_notifications WHERE id = ?',
      [latestNotif.id]
    );
    assert.strictEqual(dbReadCheck[0].is_read, true, 'Notification is_read was not updated to true in DB');
    console.log('✓ Notification successfully marked as read in API and DB');

    // 7. Verify mark all read endpoint (PATCH /api/notifications/read-all)
    console.log('7. Testing mark all read endpoint...');
    const markAllRes = await fetch(`${baseUrl}/api/notifications/read-all`, {
      method: 'PATCH',
      headers: {
        'Authorization': `Bearer ${studentToken}`
      }
    });
    assert.strictEqual(markAllRes.status, 200);
    const markAllData = await markAllRes.json();
    assert.strictEqual(markAllData.success, true);
    console.log('✓ Mark-all-read endpoint verified');

    // 8. Isolation & Security checks
    console.log('8. Verifying notification privacy isolation between mentor and student...');
    const mentorNotifRes = await fetch(`${baseUrl}/api/notifications`, {
      headers: {
        'Authorization': `Bearer ${mentorToken}`
      }
    });
    assert.strictEqual(mentorNotifRes.status, 200);
    const mentorNotifData = await mentorNotifRes.json();
    const mentorList = Array.isArray(mentorNotifData) ? mentorNotifData : mentorNotifData.notifications;
    assert.ok(!mentorList.some((n) => n.id === latestNotif.id), 'Student notification leaked into mentor list');
    console.log('✓ Student notification is private and not visible to mentor');

    // Unauthenticated access
    const unauthRes = await fetch(`${baseUrl}/api/notifications`);
    assert.strictEqual(unauthRes.status, 401, 'Unauthenticated request did not return 401');

    // Non-existent notification mark read
    const notFoundRes = await fetch(`${baseUrl}/api/notifications/99999999/read`, {
      method: 'PATCH',
      headers: {
        'Authorization': `Bearer ${studentToken}`
      }
    });
    assert.strictEqual(notFoundRes.status, 404, 'Non-existent notification did not return 404');

    console.log('\n======================================================');
    console.log('🎉 ALL NOTIFICATIONS ACCEPTANCE CRITERIA TESTS PASSED!');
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
