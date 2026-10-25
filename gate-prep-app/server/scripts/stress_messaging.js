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

function generateCustomToken(payload) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '24h' });
}

function generateExpiredToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, name: user.name, role: user.role },
    JWT_SECRET,
    { expiresIn: '-1h' }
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
async function createTestUser(role, namePrefix = 'StressUser') {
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

function check(label, condition, extraInfo = '') {
  totalChecks++;
  if (condition) {
    passedChecks++;
    console.log(`  ✓ [CHECK ${totalChecks}] ${label}`);
  } else {
    console.error(`  ❌ [FAIL ${totalChecks}] ${label} ${extraInfo}`);
    throw new Error(`Assertion failed: ${label} ${extraInfo}`);
  }
}

async function runStressTests() {
  console.log('================================================================');
  console.log('   CHALLENGER 1: DIRECT MESSAGING & POLLING EMPIRICAL STRESS');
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
    console.log(`Started ephemeral test server on ${baseUrl}`);
  } else {
    console.log(`Using existing server at ${baseUrl}`);
  }

  try {
    // ========================================================================
    // SUITE 1: MULTI-TENANT ISOLATION UNDER ATTACK
    // ========================================================================
    console.log('\n--- SUITE 1: Multi-Tenant Isolation & Privacy Under Attack ---');

    console.log('1.1 Creating two isolated pairs: (Student1, Mentor1) and (Student2, Mentor2)...');
    const pair1Student = await createTestUser('STUDENT', 'StudentOne');
    const pair1Mentor = await createTestUser('MENTOR', 'MentorOne');
    await linkStudentAndMentor(pair1Mentor.user.id, pair1Student.user.id);

    const pair2Student = await createTestUser('STUDENT', 'StudentTwo');
    const pair2Mentor = await createTestUser('MENTOR', 'MentorTwo');
    await linkStudentAndMentor(pair2Mentor.user.id, pair2Student.user.id);

    check('Pair 1 successfully provisioned & linked in DB', pair1Student.user.id && pair1Mentor.user.id);
    check('Pair 2 successfully provisioned & linked in DB', pair2Student.user.id && pair2Mentor.user.id);

    console.log('1.2 Sending confidential messages in Pair 1...');
    const secretContent1 = `CONFIDENTIAL_PAIR1_${Date.now()}_Alpha`;
    const sendRes1 = await fetch(`${baseUrl}/api/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${pair1Mentor.token}`
      },
      body: JSON.stringify({
        receiver_id: pair1Student.user.id,
        content: secretContent1
      })
    });
    const sendData1 = await sendRes1.json();
    check('Mentor 1 sent message to Student 1 (201 Created)', sendRes1.status === 201);
    const msg1Id = sendData1.id;

    console.log('1.3 Sending confidential messages in Pair 2...');
    const secretContent2 = `CONFIDENTIAL_PAIR2_${Date.now()}_Beta`;
    const sendRes2 = await fetch(`${baseUrl}/api/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${pair2Mentor.token}`
      },
      body: JSON.stringify({
        receiver_id: pair2Student.user.id,
        content: secretContent2
      })
    });
    const sendData2 = await sendRes2.json();
    check('Mentor 2 sent message to Student 2 (201 Created)', sendRes2.status === 201);
    const msg2Id = sendData2.id;

    console.log('1.4 Attack: Student 2 queries general messages GET /api/messages...');
    const s2GetRes = await fetch(`${baseUrl}/api/messages`, {
      headers: { 'Authorization': `Bearer ${pair2Student.token}` }
    });
    check('Student 2 GET /api/messages returns 200', s2GetRes.status === 200);
    const s2Msgs = await s2GetRes.json();
    const leakedMsg1InS2 = s2Msgs.find(m => m.content === secretContent1 || m.id === msg1Id);
    check('CRITICAL: Student 2 CANNOT see Pair 1 message in general messages list', leakedMsg1InS2 === undefined);
    const hasOwnMsg2 = s2Msgs.some(m => m.id === msg2Id);
    check('Student 2 sees their own message from Mentor 2', hasOwnMsg2);

    console.log('1.5 Attack: Student 2 queries messages targeting Pair 1 partner_id...');
    const s2PartnerLeakRes = await fetch(`${baseUrl}/api/messages?partner_id=${pair1Mentor.user.id}`, {
      headers: { 'Authorization': `Bearer ${pair2Student.token}` }
    });
    const s2PartnerLeakMsgs = await s2PartnerLeakRes.json();
    check('CRITICAL: Student 2 querying partner_id=Mentor1 returns empty array (zero data leak)', Array.isArray(s2PartnerLeakMsgs) && s2PartnerLeakMsgs.length === 0);

    const s2Student1LeakRes = await fetch(`${baseUrl}/api/messages?partner_id=${pair1Student.user.id}`, {
      headers: { 'Authorization': `Bearer ${pair2Student.token}` }
    });
    const s2Student1LeakMsgs = await s2Student1LeakRes.json();
    check('CRITICAL: Student 2 querying partner_id=Student1 returns empty array', Array.isArray(s2Student1LeakMsgs) && s2Student1LeakMsgs.length === 0);

    console.log('1.6 Attack: Student 2 attempts to mark Pair 1 message as read...');
    const s2MarkReadRes = await fetch(`${baseUrl}/api/messages/${msg1Id}/read`, {
      method: 'PATCH',
      headers: { 'Authorization': `Bearer ${pair2Student.token}` }
    });
    check('CRITICAL: Unauthorized user cannot mark third-party message as read (returns 404)', s2MarkReadRes.status === 404);

    const [msg1DbCheck] = await db.query('SELECT is_read FROM messages WHERE id = ?', [msg1Id]);
    check('Message 1 is_read in DB remains FALSE after unauthorized mark-read attempt', msg1DbCheck[0].is_read === false);

    console.log('1.7 Attack: Mentor 1 (the sender) attempts to mark their own sent message as read...');
    const m1MarkOwnRes = await fetch(`${baseUrl}/api/messages/${msg1Id}/read`, {
      method: 'PATCH',
      headers: { 'Authorization': `Bearer ${pair1Mentor.token}` }
    });
    check('Sender cannot mark own sent message as read (returns 404)', m1MarkOwnRes.status === 404);

    console.log('1.8 Attack: Student 2 attempts to batch mark Pair 1 messages as read via /mark-read...');
    const s2BatchReadRes = await fetch(`${baseUrl}/api/messages/mark-read`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${pair2Student.token}`
      },
      body: JSON.stringify({ sender_id: pair1Mentor.user.id })
    });
    const s2BatchData = await s2BatchReadRes.json();
    check('Batch mark-read for unauthorized sender affects 0 rows', s2BatchData.count === 0);

    const [msg1DbCheck2] = await db.query('SELECT is_read FROM messages WHERE id = ?', [msg1Id]);
    check('Message 1 is_read in DB remains strictly FALSE', msg1DbCheck2[0].is_read === false);

    console.log('1.9 Attack: Student 2 queries conversations list GET /api/messages/conversations...');
    const s2ConvRes = await fetch(`${baseUrl}/api/messages/conversations`, {
      headers: { 'Authorization': `Bearer ${pair2Student.token}` }
    });
    const s2Convs = await s2ConvRes.json();
    const hasPair1InConvs = s2Convs.some(c => c.partner_id === pair1Mentor.user.id || c.partner_id === pair1Student.user.id);
    check('CRITICAL: Pair 1 contacts completely absent from Student 2 conversations list', !hasPair1InConvs);

    console.log('1.10 Attack: Unread count isolation...');
    const s2UnreadRes = await fetch(`${baseUrl}/api/messages/unread-count`, {
      headers: { 'Authorization': `Bearer ${pair2Student.token}` }
    });
    const s2UnreadData = await s2UnreadRes.json();
    check('Student 2 unread count reflects only messages sent to Student 2 (count === 1)', s2UnreadData.unread_count === 1);


    // ========================================================================
    // SUITE 2: RAPID BURST DISPATCH & CHRONOLOGICAL MONOTONICITY
    // ========================================================================
    console.log('\n--- SUITE 2: Rapid Burst Dispatch & Chronological Monotonicity ---');

    const BURST_COUNT = 25;
    console.log(`2.1 Sending ${BURST_COUNT} messages concurrently from Mentor 1 to Student 1...`);
    const burstPromises = [];
    for (let i = 1; i <= BURST_COUNT; i++) {
      burstPromises.push(
        fetch(`${baseUrl}/api/messages`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${pair1Mentor.token}`
          },
          body: JSON.stringify({
            receiver_id: pair1Student.user.id,
            content: `BURST_MESSAGE_SEQ_${String(i).padStart(3, '0')}_${Date.now()}`
          })
        }).then(async res => ({ status: res.status, data: await res.json() }))
      );
    }

    const burstResults = await Promise.all(burstPromises);
    const successfulBursts = burstResults.filter(r => r.status === 201);
    check(`All ${BURST_COUNT} concurrent messages returned 201 Created`, successfulBursts.length === BURST_COUNT);

    const burstIds = successfulBursts.map(r => r.data.id);
    const uniqueBurstIds = new Set(burstIds);
    check(`All ${BURST_COUNT} messages received distinct unique primary keys`, uniqueBurstIds.size === BURST_COUNT);

    console.log('2.2 Verifying database persistence of burst messages...');
    const [dbBurstRows] = await db.query(
      'SELECT id, sender_id, receiver_id, content, created_at FROM messages WHERE sender_id = ? AND receiver_id = ? AND content LIKE ? ORDER BY id ASC',
      [pair1Mentor.user.id, pair1Student.user.id, 'BURST_MESSAGE_SEQ_%']
    );
    check(`Database stored all ${BURST_COUNT} burst messages`, dbBurstRows.length === BURST_COUNT);

    console.log('2.3 Fetching messages via polling endpoint GET /api/messages?partner_id=... to verify order...');
    const polledRes = await fetch(`${baseUrl}/api/messages?partner_id=${pair1Mentor.user.id}&limit=100`, {
      headers: { 'Authorization': `Bearer ${pair1Student.token}` }
    });
    check('Polled conversation returns 200', polledRes.status === 200);
    const polledMsgs = await polledRes.json();

    const burstPolled = polledMsgs.filter(m => m.content.startsWith('BURST_MESSAGE_SEQ_'));
    check(`Polled list contains all ${BURST_COUNT} burst messages`, burstPolled.length === BURST_COUNT);

    console.log('2.4 Verifying strict chronological order returned by API...');
    let isMonotonic = true;
    let monotonicFailure = '';
    for (let i = 1; i < burstPolled.length; i++) {
      const prev = burstPolled[i - 1];
      const curr = burstPolled[i];
      const prevDate = new Date(prev.created_at).getTime();
      const currDate = new Date(curr.created_at).getTime();

      // If current timestamp in ms is strictly earlier than previous, that's an invalid sort order
      if (currDate < prevDate) {
        isMonotonic = false;
        monotonicFailure = `Timestamp inversion: msg ${curr.id} (${curr.created_at}) < msg ${prev.id} (${prev.created_at})`;
        break;
      }
    }
    check('Messages maintain chronological order (no backward timestamp inversions)', isMonotonic, monotonicFailure);

    console.log('2.5 Rapid sequential dispatch (10 messages in rapid loop) to verify sequential ordering...');
    const seqMessages = [];
    for (let i = 1; i <= 10; i++) {
      const res = await fetch(`${baseUrl}/api/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${pair1Mentor.token}`
        },
        body: JSON.stringify({
          receiver_id: pair1Student.user.id,
          content: `RAPID_SEQ_${String(i).padStart(2, '0')}`
        })
      });
      const data = await res.json();
      seqMessages.push(data);
    }
    check('All 10 rapid sequential messages sent successfully', seqMessages.length === 10);

    let isStrictlySequential = true;
    for (let i = 1; i < seqMessages.length; i++) {
      if (seqMessages[i].id <= seqMessages[i - 1].id) {
        isStrictlySequential = false;
        break;
      }
    }
    check('Rapid sequential messages have strictly increasing IDs', isStrictlySequential);


    // ========================================================================
    // SUITE 3: POLLING PARAMETERS, PAGINATION & INCREMENTAL SYNC
    // ========================================================================
    console.log('\n--- SUITE 3: Polling Mechanics, Filters, Pagination, & State Transitions ---');

    // Fetch refreshed complete list after all Suite 2 messages
    const allPolledRes = await fetch(`${baseUrl}/api/messages?partner_id=${pair1Mentor.user.id}&limit=100`, {
      headers: { 'Authorization': `Bearer ${pair1Student.token}` }
    });
    const allPolledMsgs = await allPolledRes.json();

    console.log('3.1 Verifying alias parameters (partner_id, other_user_id, contact_id, recipient_id, receiver_id)...');
    const aliasParams = ['partner_id', 'other_user_id', 'contact_id', 'recipient_id', 'receiver_id'];
    for (const alias of aliasParams) {
      const aliasRes = await fetch(`${baseUrl}/api/messages?${alias}=${pair1Mentor.user.id}&limit=100`, {
        headers: { 'Authorization': `Bearer ${pair1Student.token}` }
      });
      check(`Query with ?${alias}=... returns 200`, aliasRes.status === 200);
      const aliasMsgs = await aliasRes.json();
      check(`Query with ?${alias}=... returns exact message count (${allPolledMsgs.length})`, aliasMsgs.length === allPolledMsgs.length);
    }

    console.log('3.2 Incremental polling using after_id...');
    const midIndex = Math.floor(allPolledMsgs.length / 2);
    const midMsg = allPolledMsgs[midIndex];
    const afterIdRes = await fetch(`${baseUrl}/api/messages?partner_id=${pair1Mentor.user.id}&after_id=${midMsg.id}`, {
      headers: { 'Authorization': `Bearer ${pair1Student.token}` }
    });
    check('Polling with after_id returns 200', afterIdRes.status === 200);
    const afterIdMsgs = await afterIdRes.json();
    const expectedAfterCount = allPolledMsgs.length - (midIndex + 1);
    check(`Polling with after_id=${midMsg.id} returns only subsequent messages (${expectedAfterCount})`, afterIdMsgs.length === expectedAfterCount);
    check('All returned after_id messages have ID strictly greater than filter', afterIdMsgs.every(m => m.id > midMsg.id));

    console.log('3.3 Incremental polling when already caught up (idle poll)...');
    const latestMsg = seqMessages[seqMessages.length - 1];
    const idlePollRes = await fetch(`${baseUrl}/api/messages?partner_id=${pair1Mentor.user.id}&after_id=${latestMsg.id}`, {
      headers: { 'Authorization': `Bearer ${pair1Student.token}` }
    });
    check('Idle polling with latest after_id returns 200', idlePollRes.status === 200);
    const idlePollMsgs = await idlePollRes.json();
    check('Idle polling returns empty array [] (zero wasted payload)', Array.isArray(idlePollMsgs) && idlePollMsgs.length === 0);

    console.log('3.4 Incremental polling using after / since timestamp...');
    const sinceTimestamp = new Date(new Date(midMsg.created_at).getTime() - 1000).toISOString();
    const sinceRes = await fetch(`${baseUrl}/api/messages?partner_id=${pair1Mentor.user.id}&since=${encodeURIComponent(sinceTimestamp)}`, {
      headers: { 'Authorization': `Bearer ${pair1Student.token}` }
    });
    check('Polling with ?since=... returns 200', sinceRes.status === 200);
    const sinceMsgs = await sinceRes.json();
    check('Polling with ?since=... returns messages created after timestamp', sinceMsgs.length > 0 && sinceMsgs.every(m => new Date(m.created_at) >= new Date(sinceTimestamp)));

    console.log('3.5 Pagination with limit parameter...');
    const limit5Res = await fetch(`${baseUrl}/api/messages?partner_id=${pair1Mentor.user.id}&limit=5`, {
      headers: { 'Authorization': `Bearer ${pair1Student.token}` }
    });
    check('Polling with limit=5 returns 200', limit5Res.status === 200);
    const limit5Msgs = await limit5Res.json();
    check('Limit=5 returns exactly 5 messages', limit5Msgs.length === 5);

    const limit0Res = await fetch(`${baseUrl}/api/messages?partner_id=${pair1Mentor.user.id}&limit=0`, {
      headers: { 'Authorization': `Bearer ${pair1Student.token}` }
    });
    check('Polling with limit=0 safely defaults (no crash)', limit0Res.status === 200);

    const limitInvalidRes = await fetch(`${baseUrl}/api/messages?partner_id=${pair1Mentor.user.id}&limit=invalid`, {
      headers: { 'Authorization': `Bearer ${pair1Student.token}` }
    });
    check('Polling with limit=invalid safely defaults to fallback limit (no crash)', limitInvalidRes.status === 200);

    console.log('3.6 Unread counter state transitions...');
    const unreadBeforeRes = await fetch(`${baseUrl}/api/messages/unread-count`, {
      headers: { 'Authorization': `Bearer ${pair1Student.token}` }
    });
    const unreadBeforeData = await unreadBeforeRes.json();
    const expectedUnread = 1 + BURST_COUNT + seqMessages.length; // 1 initial message + BURST_COUNT + sequential messages
    check(`Student 1 has expected unread count (${expectedUnread})`, unreadBeforeData.unread_count === expectedUnread);

    console.log('3.7 Marking single message as read via PATCH /api/messages/:id/read...');
    const targetToRead = burstPolled[0];
    const markSingleRes = await fetch(`${baseUrl}/api/messages/${targetToRead.id}/read`, {
      method: 'PATCH',
      headers: { 'Authorization': `Bearer ${pair1Student.token}` }
    });
    check('Mark single read returns 200', markSingleRes.status === 200);
    const markSingleData = await markSingleRes.json();
    check('Mark single read response has success: true', markSingleData.success === true);
    check('Mark single read response returns is_read: true', markSingleData.message.is_read === true);

    const unreadAfterSingleRes = await fetch(`${baseUrl}/api/messages/unread-count`, {
      headers: { 'Authorization': `Bearer ${pair1Student.token}` }
    });
    const unreadAfterSingleData = await unreadAfterSingleRes.json();
    check('Unread count correctly decremented by 1', unreadAfterSingleData.unread_count === expectedUnread - 1);

    console.log('3.8 Marking entire conversation as read via POST /api/messages/mark-read...');
    const markConvRes = await fetch(`${baseUrl}/api/messages/mark-read`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${pair1Student.token}`
      },
      body: JSON.stringify({ sender_id: pair1Mentor.user.id })
    });
    check('Mark conversation read returns 200', markConvRes.status === 200);
    const markConvData = await markConvRes.json();
    check(`Mark conversation affected remaining unread rows (${expectedUnread - 1})`, markConvData.count === expectedUnread - 1);

    const unreadFinalRes = await fetch(`${baseUrl}/api/messages/unread-count`, {
      headers: { 'Authorization': `Bearer ${pair1Student.token}` }
    });
    const unreadFinalData = await unreadFinalRes.json();
    check('Unread count reached 0 after full conversation mark-read', unreadFinalData.unread_count === 0);


    // ========================================================================
    // SUITE 4: EDGE CASES, BOUNDARY CONDITIONS & SECURITY HARDENING
    // ========================================================================
    console.log('\n--- SUITE 4: Edge Cases, Input Boundaries & Security Hardening ---');

    console.log('4.1 Edge Case: Empty content string ""...');
    const emptyContentRes = await fetch(`${baseUrl}/api/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${pair1Student.token}`
      },
      body: JSON.stringify({ receiver_id: pair1Mentor.user.id, content: '' })
    });
    check('Empty content returns 400 Bad Request', emptyContentRes.status === 400);

    console.log('4.2 Edge Case: Whitespace-only content "     "...');
    const wsContentRes = await fetch(`${baseUrl}/api/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${pair1Student.token}`
      },
      body: JSON.stringify({ receiver_id: pair1Mentor.user.id, content: '     ' })
    });
    check('Whitespace-only content returns 400 Bad Request', wsContentRes.status === 400);

    console.log('4.3 Edge Case: Tabs & newlines only content "\\t\\n  \\r\\n"...');
    const tabsContentRes = await fetch(`${baseUrl}/api/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${pair1Student.token}`
      },
      body: JSON.stringify({ receiver_id: pair1Mentor.user.id, content: '\t\n  \r\n' })
    });
    check('Tabs & newlines content returns 400 Bad Request', tabsContentRes.status === 400);

    console.log('4.4 Edge Case: Non-string content (numbers, arrays, booleans)...');
    const numContentRes = await fetch(`${baseUrl}/api/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${pair1Student.token}`
      },
      body: JSON.stringify({ receiver_id: pair1Mentor.user.id, content: 12345 })
    });
    check('Numeric content returns 400 Bad Request', numContentRes.status === 400);

    const arrContentRes = await fetch(`${baseUrl}/api/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${pair1Student.token}`
      },
      body: JSON.stringify({ receiver_id: pair1Mentor.user.id, content: ['hello', 'world'] })
    });
    check('Array content returns 400 Bad Request', arrContentRes.status === 400);

    console.log('4.5 Edge Case: Missing receiver_id...');
    const noRecvRes = await fetch(`${baseUrl}/api/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${pair1Student.token}`
      },
      body: JSON.stringify({ content: 'Hello there' })
    });
    check('Missing receiver_id returns 400 Bad Request', noRecvRes.status === 400);

    console.log('4.6 Edge Case: Non-existent receiver UUID...');
    const fakeUuid = '00000000-0000-0000-0000-000000000000';
    const fakeRecvRes = await fetch(`${baseUrl}/api/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${pair1Student.token}`
      },
      body: JSON.stringify({ receiver_id: fakeUuid, content: 'Hello ghost' })
    });
    check('Non-existent receiver UUID returns 404 Not Found', fakeRecvRes.status === 404);

    console.log('4.7 Edge Case: Malformed receiver ID string (not a UUID)...');
    const malformedRecvRes = await fetch(`${baseUrl}/api/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${pair1Student.token}`
      },
      body: JSON.stringify({ receiver_id: 'not-a-valid-uuid', content: 'Testing malformed UUID' })
    });
    check('Malformed receiver UUID handled safely with 400/404/500 (server survives)', [400, 404, 500].includes(malformedRecvRes.status));

    console.log('4.8 Edge Case: Huge unicode payload (5,000+ chars, emojis, CJK, symbols)...');
    const largeUnicodeText = '🔥 Rocket 🚀 🎯 GATE Nexus 2026! 日本語テスト 🎓 '.repeat(100);
    const largePayloadRes = await fetch(`${baseUrl}/api/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${pair1Student.token}`
      },
      body: JSON.stringify({ receiver_id: pair1Mentor.user.id, content: largeUnicodeText })
    });
    check('Large unicode payload returns 201 Created', largePayloadRes.status === 201);
    const largePayloadData = await largePayloadRes.json();
    check('Stored large payload content matches exactly in length & value', largePayloadData.content === largeUnicodeText.trim());

    console.log('4.9 Security: XSS & HTML injection payload preservation...');
    const xssPayload = '<script>alert("XSS")</script><img src="x" onerror="stealCookie()" /><b onmouseover="evil()">Bold</b>';
    const xssRes = await fetch(`${baseUrl}/api/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${pair1Student.token}`
      },
      body: JSON.stringify({ receiver_id: pair1Mentor.user.id, content: xssPayload })
    });
    check('XSS payload returns 201 Created', xssRes.status === 201);
    const xssData = await xssRes.json();
    check('XSS string stored verbatim without code injection', xssData.content === xssPayload);

    console.log('4.10 Security: SQL injection attack payloads...');
    const sqliContent = "'; DROP TABLE messages; SELECT * FROM users WHERE '1'='1";
    const sqliRes = await fetch(`${baseUrl}/api/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${pair1Student.token}`
      },
      body: JSON.stringify({ receiver_id: pair1Mentor.user.id, content: sqliContent })
    });
    check('SQLi content string stored as safe string literal (201 Created)', sqliRes.status === 201);

    const [tableSurvives] = await db.query("SELECT COUNT(*) FROM messages");
    check('Messages table intact and unharmed after SQLi attempt', parseInt(tableSurvives[0].count, 10) > 0);

    const sqliQueryRes = await fetch(`${baseUrl}/api/messages?partner_id=${encodeURIComponent("1' OR '1'='1")}`, {
      headers: { 'Authorization': `Bearer ${pair1Student.token}` }
    });
    check('SQLi in partner_id query param safely handled (does not leak other users)', [200, 400, 500].includes(sqliQueryRes.status));
    if (sqliQueryRes.status === 200) {
      const sqliMsgs = await sqliQueryRes.json();
      check('SQLi query does not leak messages from Pair 2', !sqliMsgs.some(m => m.content === secretContent2));
    }

    console.log('4.11 Authentication: Missing, invalid, and expired tokens...');
    const noAuthRes = await fetch(`${baseUrl}/api/messages`);
    check('Missing Authorization header returns 401 Unauthorized', noAuthRes.status === 401);

    const badAuthRes = await fetch(`${baseUrl}/api/messages`, {
      headers: { 'Authorization': 'Bearer totally.invalid.signature' }
    });
    check('Invalid JWT token returns 401 Unauthorized', badAuthRes.status === 401);

    const expiredToken = generateExpiredToken(pair1Student.user);
    const expiredRes = await fetch(`${baseUrl}/api/messages`, {
      headers: { 'Authorization': `Bearer ${expiredToken}` }
    });
    check('Expired JWT token returns 401 Unauthorized', expiredRes.status === 401);

    console.log('4.12 Role verification: User with invalid or arbitrary role in token...');
    const invalidRoleToken = generateCustomToken({
      id: pair1Student.user.id,
      email: pair1Student.user.email,
      name: pair1Student.user.name,
      role: 'ATTACKER_OVERRIDE'
    });
    const invRoleRes = await fetch(`${baseUrl}/api/messages`, {
      headers: { 'Authorization': `Bearer ${invalidRoleToken}` }
    });
    check('Token with arbitrary role authenticates through basic auth, returns 200', invRoleRes.status === 200);

    console.log('4.13 Boundary: Non-existent message ID on mark-read...');
    const nonExistentMarkRead = await fetch(`${baseUrl}/api/messages/999999999/read`, {
      method: 'PATCH',
      headers: { 'Authorization': `Bearer ${pair1Student.token}` }
    });
    check('Non-existent message ID on mark-read returns 404 Not Found', nonExistentMarkRead.status === 404);

    console.log('4.14 Boundary: Malformed message ID on mark-read...');
    const malformedMarkRead = await fetch(`${baseUrl}/api/messages/not-an-id/read`, {
      method: 'PATCH',
      headers: { 'Authorization': `Bearer ${pair1Student.token}` }
    });
    check('Malformed message ID on mark-read returns 404 or 500 without crashing', [404, 500].includes(malformedMarkRead.status));


    // ========================================================================
    // SUITE 5: BIDIRECTIONAL MESSAGING SYMMETRY (STUDENT <-> MENTOR)
    // ========================================================================
    console.log('\n--- SUITE 5: Bidirectional Messaging Symmetry (Student <-> Mentor) ---');

    console.log('5.1 Creating fresh pair for conversational turn-taking dialogue...');
    const freshStudent = await createTestUser('STUDENT', 'BidiStudent');
    const freshMentor = await createTestUser('MENTOR', 'BidiMentor');
    await linkStudentAndMentor(freshMentor.user.id, freshStudent.user.id);

    // Dialogue turns
    const dialogueTurns = [
      { sender: freshStudent, receiver: freshMentor, text: 'Turn 1: Hi mentor, I completed the Linear Algebra PYQ set.' },
      { sender: freshMentor, receiver: freshStudent, text: 'Turn 2: Excellent work! How did you find eigenvalues & eigenvectors?' },
      { sender: freshStudent, receiver: freshMentor, text: 'Turn 3: Understood Cayley-Hamilton, but need practice on diagonalizable matrices.' },
      { sender: freshMentor, receiver: freshStudent, text: 'Turn 4: I will assign you 3 targeted problems on diagonalizability.' },
      { sender: freshStudent, receiver: freshMentor, text: 'Turn 5: Thank you mentor! Looking forward to them.' },
      { sender: freshMentor, receiver: freshStudent, text: 'Turn 6: Problems assigned. Ping me if you encounter any doubts.' }
    ];

    const turnMessageIds = [];
    for (let i = 0; i < dialogueTurns.length; i++) {
      const turn = dialogueTurns[i];
      const res = await fetch(`${baseUrl}/api/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${turn.sender.token}`
        },
        body: JSON.stringify({
          receiver_id: turn.receiver.user.id,
          content: turn.text
        })
      });
      check(`Turn ${i + 1} (${turn.sender.user.role} -> ${turn.receiver.user.role}) dispatched (201 Created)`, res.status === 201);
      const data = await res.json();
      turnMessageIds.push(data.id);
    }

    console.log('5.2 Symmetrical conversation view from Student perspective...');
    const studentConvRes = await fetch(`${baseUrl}/api/messages?partner_id=${freshMentor.user.id}`, {
      headers: { 'Authorization': `Bearer ${freshStudent.token}` }
    });
    check('Student conversation view returns 200', studentConvRes.status === 200);
    const studentConv = await studentConvRes.json();
    check(`Student view contains all ${dialogueTurns.length} turns`, studentConv.length === dialogueTurns.length);

    console.log('5.3 Symmetrical conversation view from Mentor perspective...');
    const mentorConvRes = await fetch(`${baseUrl}/api/messages?partner_id=${freshStudent.user.id}`, {
      headers: { 'Authorization': `Bearer ${freshMentor.token}` }
    });
    check('Mentor conversation view returns 200', mentorConvRes.status === 200);
    const mentorConv = await mentorConvRes.json();
    check(`Mentor view contains all ${dialogueTurns.length} turns`, mentorConv.length === dialogueTurns.length);

    console.log('5.4 Verifying content parity and speaker role tagging between both views...');
    let viewsIdentical = true;
    for (let i = 0; i < dialogueTurns.length; i++) {
      const sItem = studentConv[i];
      const mItem = mentorConv[i];
      if (sItem.id !== mItem.id || sItem.content !== mItem.content || sItem.sender_id !== mItem.sender_id) {
        viewsIdentical = false;
        break;
      }
    }
    check('Student and Mentor views have 100% identical message ordering & content', viewsIdentical);

    console.log('5.5 Verifying conversation summary in GET /api/messages/conversations...');
    const sConversationsRes = await fetch(`${baseUrl}/api/messages/conversations`, {
      headers: { 'Authorization': `Bearer ${freshStudent.token}` }
    });
    const sConversations = await sConversationsRes.json();
    const mentorEntry = sConversations.find(c => c.partner_id === freshMentor.user.id);
    check('Student conversations summary contains Mentor entry', mentorEntry !== undefined);
    check('Mentor entry displays last message from Turn 6', mentorEntry.last_message === dialogueTurns[5].text);
    check('Student unread count for mentor reflects unread messages received (3 turns)', mentorEntry.unread_count === 3);

    const mConversationsRes = await fetch(`${baseUrl}/api/messages/conversations`, {
      headers: { 'Authorization': `Bearer ${freshMentor.token}` }
    });
    const mConversations = await mConversationsRes.json();
    const studentEntry = mConversations.find(c => c.partner_id === freshStudent.user.id);
    check('Mentor conversations summary contains Student entry', studentEntry !== undefined);
    check('Student entry displays last message from Turn 6', studentEntry.last_message === dialogueTurns[5].text);
    check('Mentor unread count for student reflects unread messages received (3 turns)', studentEntry.unread_count === 3);

    console.log('5.6 Verifying reciprocal read receipts...');
    // Student marks mentor's messages read
    const sMarkRes = await fetch(`${baseUrl}/api/messages/mark-read`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${freshStudent.token}`
      },
      body: JSON.stringify({ sender_id: freshMentor.user.id })
    });
    const sMarkData = await sMarkRes.json();
    check('Student marked all 3 messages from Mentor as read', sMarkData.count === 3);

    // Mentor's unread count should still be 3 (mentor hasn't marked student's messages as read yet)
    const mUnreadRes = await fetch(`${baseUrl}/api/messages/unread-count`, {
      headers: { 'Authorization': `Bearer ${freshMentor.token}` }
    });
    const mUnreadData = await mUnreadRes.json();
    check('Mentor unread count is independent and still 3', mUnreadData.unread_count === 3);

    // Mentor now marks student's messages as read
    const mMarkRes = await fetch(`${baseUrl}/api/messages/mark-read`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${freshMentor.token}`
      },
      body: JSON.stringify({ sender_id: freshStudent.user.id })
    });
    const mMarkData = await mMarkRes.json();
    check('Mentor marked all 3 messages from Student as read', mMarkData.count === 3);

    const mUnreadFinalRes = await fetch(`${baseUrl}/api/messages/unread-count`, {
      headers: { 'Authorization': `Bearer ${freshMentor.token}` }
    });
    const mUnreadFinalData = await mUnreadFinalRes.json();
    check('Mentor unread count is now 0', mUnreadFinalData.unread_count === 0);

    // ========================================================================
    // SUITE 6: IN-APP NOTIFICATION INTEGRATION HOOK
    // ========================================================================
    console.log('\n--- SUITE 6: In-App Notification Hook Verification ---');
    console.log('6.1 Checking that sending a message automatically created a NEW_MESSAGE user_notification...');
    const [notifRows] = await db.query(
      "SELECT * FROM user_notifications WHERE user_id = ? AND type = 'NEW_MESSAGE' ORDER BY id DESC LIMIT 5",
      [freshStudent.user.id]
    );
    check('Automatic in-app notification generated for receiver in user_notifications table', notifRows.length > 0);
    const latestNotif = notifRows[0];
    check('Notification type is NEW_MESSAGE', latestNotif.type === 'NEW_MESSAGE');
    check('Notification link is /messages', latestNotif.link === '/messages');
    check('Notification is_read defaults to false', latestNotif.is_read === false);

    // ========================================================================
    // SUMMARY REPORT
    // ========================================================================
    console.log('\n================================================================');
    console.log(`🎉 ALL STRESS TESTS COMPLETED! Passed ${passedChecks} / ${totalChecks} checks.`);
    console.log('================================================================');

    if (server) server.close();
    await db.end();
    process.exit(0);
  } catch (err) {
    console.error('\n❌ STRESS TEST FAILED WITH EXCEPTION:', err);
    if (server) server.close();
    try { await db.end(); } catch (e) {}
    process.exit(1);
  }
}

runStressTests();
