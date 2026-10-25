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
  const studentEmail = `student_msg_${ts}@gateprep.test`;
  const studentPassword = 'password123';
  const studentName = `Student Msg ${ts}`;

  const mentorEmail = `mentor_msg_${ts}@gateprep.test`;
  const mentorPassword = 'password123';
  const mentorName = `Mentor Msg ${ts}`;

  // Try standard API flow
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
  console.log('=== Running Phase 4 Backend Test: Direct Messaging ===');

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

    // Verify DB linkage in mentor_assignments
    const [links] = await db.query(
      'SELECT * FROM mentor_assignments WHERE mentor_id = ? AND student_id = ?',
      [mentor.id, student.id]
    );
    assert.ok(links.length >= 1, 'mentor_assignments row not found in DB');
    console.log('✓ DB verified: mentor_assignments linkage active');

    // 2. Mentor sends message to student via POST /api/messages
    console.log('2. Mentor sending message to student via POST /api/messages...');
    const mentorMsgText = 'Hello Student, please review Chapter 4 algorithms.';
    const sendRes = await fetch(`${baseUrl}/api/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${mentorToken}`
      },
      body: JSON.stringify({
        receiver_id: student.id,
        content: mentorMsgText
      })
    });

    const sendData = await sendRes.json();
    assert.strictEqual(sendRes.status, 201, `Failed to send message: ${JSON.stringify(sendData)}`);
    const sentMsg = (sendData.message && typeof sendData.message === 'object') ? sendData.message : sendData;
    assert.ok(sentMsg.id, 'Missing message ID in response');
    assert.strictEqual(sentMsg.sender_id, mentor.id, 'Mismatched sender_id');
    assert.strictEqual(sentMsg.receiver_id, student.id, 'Mismatched receiver_id');
    assert.strictEqual(sentMsg.content, mentorMsgText, 'Mismatched content');
    assert.strictEqual(sentMsg.is_read, false, 'Expected is_read to be false');
    console.log(`✓ Mentor sent message ID ${sentMsg.id}`);

    // 3. Direct DB verification of messages table
    console.log('3. Verifying message in messages database table...');
    const [msgDbRows] = await db.query(
      'SELECT * FROM messages WHERE sender_id = ? AND receiver_id = ?',
      [mentor.id, student.id]
    );
    assert.ok(msgDbRows.length >= 1, 'Message row not found in messages table');
    const dbMsg = msgDbRows.find((m) => m.id === sentMsg.id);
    assert.ok(dbMsg, 'Specific message row not found in DB');
    assert.strictEqual(dbMsg.content, mentorMsgText);
    assert.strictEqual(dbMsg.is_read, false);
    console.log('✓ Message row confirmed in DB');

    // 4. Student fetches messages via GET /api/messages
    console.log('4. Student fetching messages via GET /api/messages...');
    const getRes = await fetch(`${baseUrl}/api/messages`, {
      headers: {
        'Authorization': `Bearer ${studentToken}`
      }
    });

    assert.strictEqual(getRes.status, 200, `Expected 200 OK from GET /api/messages, got ${getRes.status}`);
    const getData = await getRes.json();
    const msgs = Array.isArray(getData) ? getData : getData.messages;
    assert.ok(Array.isArray(msgs), 'Expected messages to be an array');
    const foundMsg = msgs.find((m) => m.id === sentMsg.id);
    assert.ok(foundMsg, 'Student did not retrieve mentor message');
    assert.strictEqual(foundMsg.content, mentorMsgText);
    console.log('✓ Student successfully retrieved mentor message via GET /api/messages');

    // 5. Student fetches messages with partner_id filter
    console.log('5. Student fetching messages with ?partner_id filter...');
    const filteredRes = await fetch(`${baseUrl}/api/messages?partner_id=${mentor.id}`, {
      headers: {
        'Authorization': `Bearer ${studentToken}`
      }
    });
    assert.strictEqual(filteredRes.status, 200);
    const filteredData = await filteredRes.json();
    const filteredMsgs = Array.isArray(filteredData) ? filteredData : filteredData.messages;
    assert.ok(filteredMsgs.some((m) => m.id === sentMsg.id));
    console.log('✓ Partner filter verified');

    // 6. Student replies to mentor via POST /api/messages
    console.log('6. Student replying to mentor via POST /api/messages...');
    const studentReplyText = 'Understood Mentor! Working on it now.';
    const replyRes = await fetch(`${baseUrl}/api/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${studentToken}`
      },
      body: JSON.stringify({
        receiver_id: mentor.id,
        content: studentReplyText
      })
    });

    const replyData = await replyRes.json();
    assert.strictEqual(replyRes.status, 201, `Failed to reply: ${JSON.stringify(replyData)}`);
    const repliedMsg = (replyData.message && typeof replyData.message === 'object') ? replyData.message : replyData;
    assert.strictEqual(repliedMsg.sender_id, student.id);
    assert.strictEqual(repliedMsg.receiver_id, mentor.id);
    assert.strictEqual(repliedMsg.content, studentReplyText);
    console.log(`✓ Student reply sent: ID ${repliedMsg.id}`);

    // 7. Mentor queries conversation and sees both messages chronologically
    console.log('7. Mentor fetching full conversation...');
    const mentorGetRes = await fetch(`${baseUrl}/api/messages?partner_id=${student.id}`, {
      headers: {
        'Authorization': `Bearer ${mentorToken}`
      }
    });
    assert.strictEqual(mentorGetRes.status, 200);
    const mentorGetData = await mentorGetRes.json();
    const conversation = Array.isArray(mentorGetData) ? mentorGetData : mentorGetData.messages;
    assert.ok(conversation.length >= 2, 'Expected at least 2 messages in conversation');
    assert.ok(conversation.some((m) => m.id === sentMsg.id));
    assert.ok(conversation.some((m) => m.id === repliedMsg.id));
    console.log('✓ Full two-way conversation retrieved');

    // 8. Student marks mentor message as read via PATCH /api/messages/:id/read
    console.log('8. Student marking mentor message as read...');
    const markReadRes = await fetch(`${baseUrl}/api/messages/${sentMsg.id}/read`, {
      method: 'PATCH',
      headers: {
        'Authorization': `Bearer ${studentToken}`
      }
    });
    assert.strictEqual(markReadRes.status, 200);
    const markReadData = await markReadRes.json();
    assert.strictEqual(markReadData.success, true);
    assert.strictEqual(markReadData.message.is_read, true);

    const [dbReadCheck] = await db.query('SELECT is_read FROM messages WHERE id = ?', [sentMsg.id]);
    assert.strictEqual(dbReadCheck[0].is_read, true, 'Message is_read not updated to true in DB');
    console.log('✓ Message marked as read in API and DB');

    // 9. Check conversations list
    console.log('9. Checking GET /api/messages/conversations for student and mentor...');
    const convRes = await fetch(`${baseUrl}/api/messages/conversations`, {
      headers: {
        'Authorization': `Bearer ${studentToken}`
      }
    });
    assert.strictEqual(convRes.status, 200);
    const convData = await convRes.json();
    assert.ok(Array.isArray(convData), 'Conversations response is not an array');
    const mentorContact = convData.find((c) => c.contact_id === mentor.id || c.partner_id === mentor.id);
    assert.ok(mentorContact, 'Mentor contact not found in conversations');
    console.log('✓ Conversations endpoint verified');

    // 10. Security and validation checks
    console.log('10. Security and validation edge case checks...');
    // Unauthenticated request
    const unauthRes = await fetch(`${baseUrl}/api/messages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ receiver_id: mentor.id, content: 'Unauthorized test' })
    });
    assert.strictEqual(unauthRes.status, 401, 'Expected 401 for unauthenticated request');

    // Empty content
    const emptyRes = await fetch(`${baseUrl}/api/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${studentToken}`
      },
      body: JSON.stringify({ receiver_id: mentor.id, content: '   ' })
    });
    assert.strictEqual(emptyRes.status, 400, 'Expected 400 for empty content');

    // Missing receiver_id
    const noReceiverRes = await fetch(`${baseUrl}/api/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${studentToken}`
      },
      body: JSON.stringify({ content: 'No recipient' })
    });
    assert.strictEqual(noReceiverRes.status, 400, 'Expected 400 for missing receiver_id');

    console.log('\n======================================================');
    console.log('🎉 ALL MESSAGING ACCEPTANCE CRITERIA TESTS PASSED!');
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
