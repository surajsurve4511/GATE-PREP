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
  let data;
  try {
    data = await res.json();
  } catch (e) {
    data = null;
  }
  return { status: res.status, ok: res.ok, body: data };
};

const registerUser = async (name) => {
  const email = `student_group_${Date.now()}_${Math.floor(Math.random() * 10000)}@gateprep.test`;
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
  console.log('=== Running Phase 5.3 Backend Test: Study Groups & Peer Collaboration ===');

  await initDB();

  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const port = server.address().port;
  baseUrl = `http://127.0.0.1:${port}`;
  console.log(`Started ephemeral test server on ${baseUrl}`);

  try {
    // 1. Create test users: Alice, Bob, and Charlie
    console.log('--- Step 1: Setting up test students ---');
    const alice = await registerUser('Alice Student');
    const bob = await registerUser('Bob Student');
    const charlie = await registerUser('Charlie Student');
    console.log(`✓ Alice: ${alice.user.id}, Bob: ${bob.user.id}, Charlie: ${charlie.user.id}`);

    // 2. Unauthenticated check
    console.log('--- Step 2: Unauthenticated access control ---');
    const unauthRes = await request('/api/groups');
    if (unauthRes.status !== 401) {
      throw new Error(`Expected 401 for unauthenticated request, got ${unauthRes.status}`);
    }
    console.log('✓ Unauthenticated request rejected with 401');

    // 3. Alice creates a study group
    console.log('--- Step 3: Alice creates private study group ---');
    const groupPayload = {
      name: 'GATE DA 2025 Warriors',
      description: 'Peer group for daily problem solving and mock discussion.',
      exam_target: 'GATE DA',
      weekly_goal_hours: 25.0,
      is_private: true
    };

    const createRes = await request('/api/groups', {
      method: 'POST',
      headers: { Authorization: `Bearer ${alice.token}` },
      body: JSON.stringify(groupPayload)
    });

    if (createRes.status !== 201 || !createRes.body.id || !createRes.body.invite_code) {
      throw new Error(`Failed to create study group: ${JSON.stringify(createRes.body)}`);
    }

    const group = createRes.body;
    console.log(`✓ Group created: "${group.name}" (ID: ${group.id}, Invite Code: ${group.invite_code}, Role: ${group.member_role})`);

    // 4. Bob joins via invite code
    console.log('--- Step 4: Bob joins group using invite code ---');
    const joinRes = await request('/api/groups/join', {
      method: 'POST',
      headers: { Authorization: `Bearer ${bob.token}` },
      body: JSON.stringify({ invite_code: group.invite_code })
    });

    if (joinRes.status !== 200 || joinRes.body.member_count !== 2) {
      throw new Error(`Bob failed to join group: ${JSON.stringify(joinRes.body)}`);
    }
    console.log(`✓ Bob joined successfully. Group member count is now ${joinRes.body.member_count}`);

    // 5. Duplicate join prevention
    console.log('--- Step 5: Testing duplicate join prevention ---');
    const dupJoinRes = await request('/api/groups/join', {
      method: 'POST',
      headers: { Authorization: `Bearer ${bob.token}` },
      body: JSON.stringify({ invite_code: group.invite_code })
    });

    if (dupJoinRes.status !== 400) {
      throw new Error(`Expected 400 for duplicate join, got ${dupJoinRes.status}`);
    }
    console.log('✓ Duplicate join attempt correctly blocked with 400');

    // 6. Seed study sessions for Alice (4 hours = 14400s) and Bob (6 hours = 21600s)
    console.log('--- Step 6: Seeding study sessions & XP for members ---');
    const now = new Date();
    await db.query(
      `INSERT INTO study_sessions (user_id, start_time, end_time, duration, mode, session_label)
       VALUES (?, ?, ?, 14400, 'focus', 'Linear Algebra Study')`,
      [alice.user.id, now, now]
    );

    await db.query(
      `INSERT INTO study_sessions (user_id, start_time, end_time, duration, mode, session_label)
       VALUES (?, ?, ?, 21600, 'focus', 'Probability Full Paper')`,
      [bob.user.id, now, now]
    );

    await db.query(`INSERT INTO study_xp (user_id, xp_earned, source) VALUES (?, 150, 'Session completed')`, [alice.user.id]);
    await db.query(`INSERT INTO study_xp (user_id, xp_earned, source) VALUES (?, 280, 'Session completed')`, [bob.user.id]);
    console.log('✓ Seeded: Alice (4.0h, 150 XP), Bob (6.0h, 280 XP)');

    // 7. Verify group progress endpoint
    console.log('--- Step 7: Verifying group progress calculation ---');
    const groupDetails = await request(`/api/groups/${group.id}`, {
      headers: { Authorization: `Bearer ${alice.token}` }
    });

    if (groupDetails.status !== 200) {
      throw new Error(`Failed to fetch group details: ${JSON.stringify(groupDetails.body)}`);
    }

    if (groupDetails.body.weekly_logged_hours !== 10.0) {
      throw new Error(`Expected 10.0 weekly hours (4h + 6h), got ${groupDetails.body.weekly_logged_hours}`);
    }

    if (groupDetails.body.goal_progress_percent !== 40) {
      throw new Error(`Expected 40% goal progress (10h / 25h), got ${groupDetails.body.goal_progress_percent}%`);
    }
    console.log(`✓ Group progress verified: 10.0h / 25.0h = 40% target achieved`);

    // 8. Verify Leaderboard Ranking (Bob #1, Alice #2)
    console.log('--- Step 8: Verifying Leaderboard Rankings ---');
    const leaderboardRes = await request(`/api/groups/${group.id}/leaderboard`, {
      headers: { Authorization: `Bearer ${bob.token}` }
    });

    if (leaderboardRes.status !== 200 || !Array.isArray(leaderboardRes.body)) {
      throw new Error(`Failed to fetch leaderboard: ${JSON.stringify(leaderboardRes.body)}`);
    }

    const leaderboard = leaderboardRes.body;
    if (leaderboard.length !== 2) {
      throw new Error(`Expected 2 leaderboard members, got ${leaderboard.length}`);
    }

    if (leaderboard[0].user_id !== bob.user.id || leaderboard[0].rank !== 1 || leaderboard[0].weekly_hours !== 6.0) {
      throw new Error(`Expected Bob to be rank 1 with 6.0h, got ${JSON.stringify(leaderboard[0])}`);
    }

    if (leaderboard[1].user_id !== alice.user.id || leaderboard[1].rank !== 2 || leaderboard[1].weekly_hours !== 4.0) {
      throw new Error(`Expected Alice to be rank 2 with 4.0h, got ${JSON.stringify(leaderboard[1])}`);
    }
    console.log(`✓ Leaderboard ranking verified: 🥇 Bob (6.0h, 280 XP), 🥈 Alice (4.0h, 150 XP)`);

    // 9. Verify Activity Feed
    console.log('--- Step 9: Verifying Activity Feed ---');
    const feedRes = await request(`/api/groups/${group.id}/feed`, {
      headers: { Authorization: `Bearer ${alice.token}` }
    });

    if (feedRes.status !== 200 || !Array.isArray(feedRes.body) || feedRes.body.length < 2) {
      throw new Error(`Activity feed verification failed: ${JSON.stringify(feedRes.body)}`);
    }
    console.log(`✓ Activity feed verified (${feedRes.body.length} activities logged)`);

    // 10. Multi-tenant Privacy Check: Charlie (non-member) accessing private group
    console.log('--- Step 10: Multi-tenant Privacy Check for Non-Member ---');
    const charlieDetails = await request(`/api/groups/${group.id}`, {
      headers: { Authorization: `Bearer ${charlie.token}` }
    });
    if (charlieDetails.status !== 403) {
      throw new Error(`Expected 403 for non-member accessing private group details, got ${charlieDetails.status}`);
    }

    const charlieLeaderboard = await request(`/api/groups/${group.id}/leaderboard`, {
      headers: { Authorization: `Bearer ${charlie.token}` }
    });
    if (charlieLeaderboard.status !== 403) {
      throw new Error(`Expected 403 for non-member accessing private leaderboard, got ${charlieLeaderboard.status}`);
    }
    console.log('✓ Multi-tenant privacy verified: Non-member Charlie blocked with 403');

    // 11. Bob leaves group
    console.log('--- Step 11: Bob leaves group ---');
    const leaveRes = await request(`/api/groups/${group.id}/leave`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${bob.token}` }
    });

    if (leaveRes.status !== 200 || !leaveRes.body.success) {
      throw new Error(`Leave group failed: ${JSON.stringify(leaveRes.body)}`);
    }

    const updatedGroup = await request(`/api/groups/${group.id}`, {
      headers: { Authorization: `Bearer ${alice.token}` }
    });
    if (updatedGroup.body.member_count !== 1) {
      throw new Error(`Expected member count 1 after Bob left, got ${updatedGroup.body.member_count}`);
    }
    console.log('✓ Bob successfully left the group. Member count correctly decremented to 1');

    console.log('\n======================================================');
    console.log('🎉 ALL STUDY GROUPS & COLLABORATION TESTS PASSED!');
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
