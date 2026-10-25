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

const registerUser = async (name, role = 'STUDENT') => {
  const email = `student_notes_${Date.now()}_${Math.floor(Math.random() * 10000)}@gateprep.test`;
  const password = 'Password123!';
  const res = await request('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ email, password, name, role }),
  });
  if (!res.ok) {
    throw new Error(`Registration failed: ${JSON.stringify(res.body)}`);
  }
  return { token: res.body.accessToken, user: res.body.user };
};

async function run() {
  console.log('=== Running Phase 5.2 Backend Test: Notes & Knowledge Base ===');

  await initDB();

  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const port = server.address().port;
  baseUrl = `http://127.0.0.1:${port}`;
  console.log(`Started ephemeral test server on ${baseUrl}`);

  try {
    // 1. Create two test students for multi-tenant isolation testing
    console.log('--- Step 1: Setting up test students ---');
    const studentA = await registerUser('Alice Student');
    const studentB = await registerUser('Bob Student');
    console.log(`✓ Student A: ${studentA.user.id}, Student B: ${studentB.user.id}`);

    // 2. Unauthenticated access check
    console.log('--- Step 2: Unauthenticated access control ---');
    const unauthRes = await request('/api/notes');
    if (unauthRes.status !== 401) {
      throw new Error(`Expected 401 for unauthenticated request, got ${unauthRes.status}`);
    }
    console.log('✓ Unauthenticated request correctly rejected with 401');

    // 3. Create notes for Student A
    console.log('--- Step 3: Creating notes with topics, tags, and LaTeX markdown ---');
    const note1Payload = {
      title: 'Eigenvalues & Diagonalization Quick Cheatsheet',
      content: '# Eigenvalues\nFor matrix $A$, characteristic equation is $\\det(A - \\lambda I) = 0$.\n\n- Symmetric matrices have real eigenvalues.\n- Trace = sum of eigenvalues.',
      subject: 'GATE DA',
      topic_id: 'DA2',
      tags: ['LinearAlgebra', 'Formulas', 'HighWeightage'],
      is_pinned: true,
      color: 'indigo',
    };

    const createRes1 = await request('/api/notes', {
      method: 'POST',
      headers: { Authorization: `Bearer ${studentA.token}` },
      body: JSON.stringify(note1Payload),
    });
    if (createRes1.status !== 201 || !createRes1.body.id) {
      throw new Error(`Failed to create note 1: ${JSON.stringify(createRes1.body)}`);
    }
    const note1Id = createRes1.body.id;
    console.log(`✓ Note 1 created: ID ${note1Id} (Pinned: ${createRes1.body.is_pinned})`);

    const note2Payload = {
      title: 'Bayes Theorem & Conditional Expectation Notes',
      content: 'Bayes Formula:\n$$P(A|B) = \\frac{P(B|A) P(A)}{P(B)}$$\nRemember total probability theorem for denominator.',
      subject: 'GATE DA',
      topic_id: 'DA1',
      tags: ['Probability', 'Formulas'],
      is_pinned: false,
      color: 'emerald',
    };
    const createRes2 = await request('/api/notes', {
      method: 'POST',
      headers: { Authorization: `Bearer ${studentA.token}` },
      body: JSON.stringify(note2Payload),
    });
    const note2Id = createRes2.body.id;
    console.log(`✓ Note 2 created: ID ${note2Id}`);

    const note3Payload = {
      title: 'Compiler Liveness Analysis & Gen-Kill sets',
      content: 'Dataflow equations:\nIN[B] = USE[B] U (OUT[B] - DEF[B])\nBackward analysis.',
      subject: 'GATE CS',
      topic_id: '7',
      tags: ['Compiler', 'Algorithms'],
      is_pinned: false,
      color: 'blue',
    };
    const createRes3 = await request('/api/notes', {
      method: 'POST',
      headers: { Authorization: `Bearer ${studentA.token}` },
      body: JSON.stringify(note3Payload),
    });
    const note3Id = createRes3.body.id;
    console.log(`✓ Note 3 created: ID ${note3Id}`);

    // 4. Listing notes and checking ordering (pinned first)
    console.log('--- Step 4: Listing notes & verifying pinned sorting ---');
    const listRes = await request('/api/notes', {
      headers: { Authorization: `Bearer ${studentA.token}` },
    });
    if (listRes.status !== 200 || !Array.isArray(listRes.body)) {
      throw new Error(`Failed to list notes: ${JSON.stringify(listRes.body)}`);
    }
    if (listRes.body.length !== 3) {
      throw new Error(`Expected 3 notes, found ${listRes.body.length}`);
    }
    if (!listRes.body[0].is_pinned || listRes.body[0].id !== note1Id) {
      throw new Error('Expected pinned Note 1 to be the first item in the list');
    }
    console.log(`✓ Retrieved ${listRes.body.length} notes, verified pinned note is first`);

    // 5. Filtering and Search
    console.log('--- Step 5: Testing topic filter, tag filter, and search ---');
    // By subject
    const subjectRes = await request('/api/notes?subject=GATE%20CS', {
      headers: { Authorization: `Bearer ${studentA.token}` },
    });
    if (subjectRes.body.length !== 1 || subjectRes.body[0].id !== note3Id) {
      throw new Error(`Subject filter failed: expected note 3, got ${JSON.stringify(subjectRes.body)}`);
    }
    console.log('✓ Subject filter verified (GATE CS returned 1 note)');

    // By topic_id
    const topicRes = await request('/api/notes?topic_id=DA1', {
      headers: { Authorization: `Bearer ${studentA.token}` },
    });
    if (topicRes.body.length !== 1 || topicRes.body[0].id !== note2Id) {
      throw new Error(`Topic filter failed: expected note 2, got ${JSON.stringify(topicRes.body)}`);
    }
    console.log('✓ Topic filter verified (topic DA1 returned 1 note)');

    // By tag
    const tagRes = await request('/api/notes?tag=Formulas', {
      headers: { Authorization: `Bearer ${studentA.token}` },
    });
    if (tagRes.body.length !== 2) {
      throw new Error(`Tag filter failed: expected 2 notes with Formulas tag, got ${tagRes.body.length}`);
    }
    console.log('✓ Tag filter verified (tag "Formulas" returned 2 notes)');

    // By search term (search in title or content)
    const searchRes = await request('/api/notes?search=characteristic', {
      headers: { Authorization: `Bearer ${studentA.token}` },
    });
    if (searchRes.body.length !== 1 || searchRes.body[0].id !== note1Id) {
      throw new Error(`Search filter failed: expected note 1 matching "characteristic", got ${searchRes.body.length}`);
    }
    console.log('✓ Full-text search verified (matched inside markdown content)');

    // 6. Topics summary endpoint
    console.log('--- Step 6: Testing /api/notes/topics/summary ---');
    const summaryRes = await request('/api/notes/topics/summary', {
      headers: { Authorization: `Bearer ${studentA.token}` },
    });
    if (!Array.isArray(summaryRes.body) || summaryRes.body.length < 3) {
      throw new Error(`Topic summary failed: ${JSON.stringify(summaryRes.body)}`);
    }
    console.log(`✓ Topic summary verified: ${JSON.stringify(summaryRes.body)}`);

    // 7. Update Note
    console.log('--- Step 7: Updating note content and pin state ---');
    const updateRes = await request(`/api/notes/${note2Id}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${studentA.token}` },
      body: JSON.stringify({
        title: 'Bayes Theorem, Expectation & Variance (Updated)',
        is_pinned: true,
        tags: ['Probability', 'Formulas', 'Mastered'],
      }),
    });
    if (updateRes.status !== 200 || !updateRes.body.is_pinned || updateRes.body.title !== 'Bayes Theorem, Expectation & Variance (Updated)') {
      throw new Error(`Note update failed: ${JSON.stringify(updateRes.body)}`);
    }
    console.log('✓ Note 2 updated: pinned state changed to true and title updated');

    // 8. Multi-tenant privacy & access control
    console.log('--- Step 8: Multi-tenant security check (Student B accessing Student A notes) ---');
    const crossFetchRes = await request(`/api/notes/${note1Id}`, {
      headers: { Authorization: `Bearer ${studentB.token}` },
    });
    if (crossFetchRes.status !== 403) {
      throw new Error(`Expected 403 on cross-user note read, got ${crossFetchRes.status}`);
    }

    const crossUpdateRes = await request(`/api/notes/${note1Id}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${studentB.token}` },
      body: JSON.stringify({ title: 'Hacked by Bob' }),
    });
    if (crossUpdateRes.status !== 403) {
      throw new Error(`Expected 403 on cross-user note update, got ${crossUpdateRes.status}`);
    }

    const crossDeleteRes = await request(`/api/notes/${note1Id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${studentB.token}` },
    });
    if (crossDeleteRes.status !== 403) {
      throw new Error(`Expected 403 on cross-user note delete, got ${crossDeleteRes.status}`);
    }

    const studentBList = await request('/api/notes', {
      headers: { Authorization: `Bearer ${studentB.token}` },
    });
    if (studentBList.body.length !== 0) {
      throw new Error(`Student B should see 0 notes, but saw ${studentBList.body.length}`);
    }
    console.log('✓ Cross-user security verified: Student B cannot read, update, delete, or list Student A notes');

    // 9. Delete Note
    console.log('--- Step 9: Deleting note ---');
    const deleteRes = await request(`/api/notes/${note3Id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${studentA.token}` },
    });
    if (deleteRes.status !== 200 || !deleteRes.body.success) {
      throw new Error(`Delete failed: ${JSON.stringify(deleteRes.body)}`);
    }

    const verifyDel = await request(`/api/notes/${note3Id}`, {
      headers: { Authorization: `Bearer ${studentA.token}` },
    });
    if (verifyDel.status !== 404) {
      throw new Error(`Expected 404 for deleted note, got ${verifyDel.status}`);
    }
    console.log(`✓ Note ${note3Id} successfully deleted`);

    console.log('\n======================================================');
    console.log('🎉 ALL NOTES & KNOWLEDGE BASE ACCEPTANCE TESTS PASSED!');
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
