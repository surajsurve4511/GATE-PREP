process.env.NODE_ENV = 'test';
const http = require('http');
const db = require('../db');
const { initDB } = require('../db/init');
const app = require('../index');

let server;
let baseUrl;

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

const registerUser = async (name) => {
  const email = `student_cal_${Date.now()}_${Math.floor(Math.random() * 10000)}@gateprep.test`;
  const password = 'Password123!';
  const res = await request('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ email, password, name, role: 'STUDENT' }),
  });
  if (!res.ok) {
    throw new Error(`Registration failed: ${JSON.stringify(res.body)}`);
  }
  return { token: res.body.accessToken, user: res.body.user };
};

async function run() {
  console.log('=== Running Phase 5.4 Backend Test: Calendar Integration & iCal Live Sync ===');

  await initDB();

  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const port = server.address().port;
  baseUrl = `http://127.0.0.1:${port}`;
  console.log(`Started ephemeral test server on ${baseUrl}`);

  try {
    // 1. Setup Student
    console.log('--- Step 1: Setting up test student ---');
    const student = await registerUser('Calendar Student');
    console.log(`✓ Student registered: ${student.user.id}`);

    // 2. Unauthenticated check
    console.log('--- Step 2: Unauthenticated access control ---');
    const unauthRes = await request('/api/calendar/feed-url');
    if (unauthRes.status !== 401) {
      throw new Error(`Expected 401 for unauthenticated request, got ${unauthRes.status}`);
    }
    console.log('✓ Unauthenticated request rejected with 401');

    // 3. Get calendar feed URL & token
    console.log('--- Step 3: Getting calendar feed URL and token ---');
    const feedUrlRes = await request('/api/calendar/feed-url', {
      headers: { Authorization: `Bearer ${student.token}` }
    });

    if (feedUrlRes.status !== 200 || !feedUrlRes.body.token || !feedUrlRes.body.feed_url) {
      throw new Error(`Failed to get calendar feed URL: ${JSON.stringify(feedUrlRes.body)}`);
    }

    const { token: calToken, feed_url: feedUrl, download_url: downloadUrl } = feedUrlRes.body;
    console.log(`✓ Calendar token generated: ${calToken}`);
    console.log(`✓ Feed URL: ${feedUrl}`);

    // 4. Seed Mentor Task and Spaced Review for Student
    console.log('--- Step 4: Seeding task with deadline and spaced review ---');
    await db.query(
      `INSERT INTO mentor_tasks (student_id, title, description, due_date, priority, status)
       VALUES (?, 'Solve 50 Linear Algebra PYQs', 'Complete 2018-2024 questions', '2026-11-15', 'high', 'pending')`,
      [student.user.id]
    );

    await db.query(
      `INSERT INTO spaced_reviews (user_id, topic_id, topic_name, exam_type, completed_date, review_1_date, review_1_done)
       VALUES (?, 'la-eigen-01', 'Eigenvalues & SVD Decomposition', 'GATE', '2026-10-24', '2026-10-25', FALSE)`,
      [student.user.id]
    );
    console.log('✓ Seeded: Mentor Task (Due 2026-11-15) and Spaced Review (Due 2026-10-25)');

    // 5. Test Authenticated Download (.ics)
    console.log('--- Step 5: Testing authenticated .ics download ---');
    const dlRes = await request('/api/calendar/download.ics', {
      headers: { Authorization: `Bearer ${student.token}` }
    });

    if (dlRes.status !== 200 || !dlRes.headers.get('content-type')?.includes('text/calendar')) {
      throw new Error(`Download failed: status ${dlRes.status}, type: ${dlRes.headers.get('content-type')}`);
    }
    console.log('✓ Direct .ics download verified (Content-Type: text/calendar)');

    // 6. Test Public Live Feed (/api/calendar/feed/:token.ics) without Bearer auth
    console.log('--- Step 6: Testing public live subscription feed (RFC 5545 format) ---');
    const publicFeedRes = await request(`/api/calendar/feed/${calToken}.ics`);

    if (publicFeedRes.status !== 200) {
      throw new Error(`Public feed failed with status ${publicFeedRes.status}: ${publicFeedRes.body}`);
    }

    const icsText = publicFeedRes.body;

    // Validate RFC 5545 required structure
    if (!icsText.includes('BEGIN:VCALENDAR') || !icsText.includes('END:VCALENDAR')) {
      throw new Error('ICS missing BEGIN:VCALENDAR or END:VCALENDAR envelope');
    }
    if (!icsText.includes('VERSION:2.0')) {
      throw new Error('ICS missing VERSION:2.0');
    }
    if (!icsText.includes('PRODID:-//GATE Nexus//Study Suite//EN')) {
      throw new Error('ICS missing PRODID');
    }

    // Validate Recurring Timetable Slots
    if (!icsText.includes('RRULE:FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR')) {
      throw new Error('ICS missing weekday recurring timetable slots');
    }
    if (!icsText.includes('GATE DA: Theory & Concept Deep Dive')) {
      throw new Error('ICS missing morning theory study slot');
    }

    // Validate Exam Milestones
    if (!icsText.includes('TARGET: GATE DA & CS 2026 Examination')) {
      throw new Error('ICS missing official GATE 2026 milestone event');
    }
    if (!icsText.includes('TARGET: UPSC Civil Services Prelims 2026')) {
      throw new Error('ICS missing official UPSC milestone event');
    }

    // Validate Seeded Task & Review
    if (!icsText.includes('Solve 50 Linear Algebra PYQs')) {
      throw new Error('ICS missing mentor assigned task event');
    }
    if (!icsText.includes('Eigenvalues & SVD Decomposition')) {
      throw new Error('ICS missing spaced review event');
    }
    console.log('✓ RFC 5545 validation passed! All timetable slots, exam countdowns, mentor tasks, and spaced reviews verified.');

    // 7. Test Invalid Token
    console.log('--- Step 7: Testing invalid token behavior ---');
    const invalidRes = await request('/api/calendar/feed/non_existent_token_999.ics');
    if (invalidRes.status !== 404) {
      throw new Error(`Expected 404 for invalid calendar token, got ${invalidRes.status}`);
    }
    console.log('✓ Invalid token correctly returned 404 Not Found');

    // 8. Test Token Rotation
    console.log('--- Step 8: Testing token rotation & invalidation of old token ---');
    const rotateRes = await request('/api/calendar/reset-token', {
      method: 'POST',
      headers: { Authorization: `Bearer ${student.token}` }
    });

    if (rotateRes.status !== 200 || !rotateRes.body.token || rotateRes.body.token === calToken) {
      throw new Error(`Token rotation failed: ${JSON.stringify(rotateRes.body)}`);
    }

    const newToken = rotateRes.body.token;
    console.log(`✓ Token rotated to new value: ${newToken}`);

    // Verify old token is now dead
    const oldFeedCheck = await request(`/api/calendar/feed/${calToken}.ics`);
    if (oldFeedCheck.status !== 404) {
      throw new Error(`Old token should be revoked (404), got ${oldFeedCheck.status}`);
    }
    console.log('✓ Old token successfully revoked (returned 404)');

    // Verify new token works
    const newFeedCheck = await request(`/api/calendar/feed/${newToken}.ics`);
    if (newFeedCheck.status !== 200 || !newFeedCheck.body.includes('BEGIN:VCALENDAR')) {
      throw new Error(`New token failed to fetch calendar feed: status ${newFeedCheck.status}`);
    }
    console.log('✓ New token successfully active and serving calendar feed');

    console.log('\n======================================================');
    console.log('🎉 ALL CALENDAR INTEGRATION & LIVE SYNC TESTS PASSED!');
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
