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
  const email = `flash_${ts}@gateprep.test`;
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
  console.log('=== Running Phase 5.6 Backend Test: Flashcards & Active Recall Engine ===\n');

  await initDB();

  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const port = server.address().port;
  baseUrl = `http://127.0.0.1:${port}`;
  console.log(`Started ephemeral test server on ${baseUrl}`);

  try {
    // 1. Setup Student A & Student B
    console.log('--- Step 1: Setting up test students ---');
    const studentA = await createTestStudent('Flashcard Pro');
    const studentB = await createTestStudent('Intruder Student');
    console.log(`✓ Student A: ${studentA.user.id}, Student B: ${studentB.user.id}`);

    // 2. Unauthenticated check
    console.log('--- Step 2: Unauthenticated access control ---');
    const unauthRes = await request('/api/flashcards/decks');
    assert.strictEqual(unauthRes.status, 401);
    console.log('✓ Unauthenticated request rejected with 401');

    // 3. Create Deck
    console.log('--- Step 3: Student A creates deck ---');
    const createDeckRes = await request('/api/flashcards/decks', {
      method: 'POST',
      headers: { Authorization: `Bearer ${studentA.token}` },
      body: JSON.stringify({
        title: 'Linear Algebra Theorems & Formulas',
        description: 'Eigenvalues, SVD, and Rank-Nullity',
        subject: 'GATE DA',
        color: 'violet'
      })
    });
    assert.strictEqual(createDeckRes.status, 201);
    const deck = createDeckRes.body;
    assert.ok(deck.id);
    assert.strictEqual(deck.title, 'Linear Algebra Theorems & Formulas');
    console.log(`✓ Deck created: "${deck.title}" (ID: ${deck.id})`);

    // 4. Create 3 Flashcards in Deck
    console.log('--- Step 4: Adding flashcards to deck ---');
    const cardData = [
      {
        deck_id: deck.id,
        front: 'What is the sum of eigenvalues of matrix A equal to?',
        back: 'The Trace of matrix A: \\sum \\lambda_i = \\text{Tr}(A)',
        hint: 'Diagonal sum'
      },
      {
        deck_id: deck.id,
        front: 'What is the Rank-Nullity Theorem?',
        back: '\\text{Rank}(T) + \\text{Nullity}(T) = \\dim(V)',
        hint: 'Dimension theorem'
      },
      {
        deck_id: deck.id,
        front: 'For an m x n matrix A, what are the dimensions of U, \\Sigma, and V^T in SVD?',
        back: 'U is m x m orthogonal, \\Sigma is m x n diagonal, V is n x n orthogonal.',
        hint: 'Singular values'
      }
    ];

    const createdCards = [];
    for (const c of cardData) {
      const cardRes = await request('/api/flashcards/cards', {
        method: 'POST',
        headers: { Authorization: `Bearer ${studentA.token}` },
        body: JSON.stringify(c)
      });
      assert.strictEqual(cardRes.status, 201);
      createdCards.push(cardRes.body);
    }
    console.log(`✓ Added ${createdCards.length} flashcards to deck ${deck.id}`);

    // 5. Verify Deck counts (total_cards, cards_due_today)
    console.log('--- Step 5: Verifying deck stats in catalog ---');
    const deckListRes = await request('/api/flashcards/decks', {
      headers: { Authorization: `Bearer ${studentA.token}` }
    });
    assert.strictEqual(deckListRes.status, 200);
    const foundDeck = deckListRes.body.find(d => d.id === deck.id);
    assert.ok(foundDeck);
    assert.strictEqual(foundDeck.total_cards, 3);
    assert.strictEqual(foundDeck.cards_due_today, 3);
    console.log(`✓ Deck stats verified: total_cards = ${foundDeck.total_cards}, due_today = ${foundDeck.cards_due_today}`);

    // 6. Fetch Review Session
    console.log('--- Step 6: Fetching due review cards ---');
    const reviewRes = await request(`/api/flashcards/decks/${deck.id}/review`, {
      headers: { Authorization: `Bearer ${studentA.token}` }
    });
    assert.strictEqual(reviewRes.status, 200);
    assert.strictEqual(reviewRes.body.length, 3);
    console.log(`✓ Review session returned ${reviewRes.body.length} cards`);

    // 7. Test SM-2 Grading
    console.log('--- Step 7: Testing SM-2 grading intervals ---');

    // Card 0: Grade 'again'
    const gradeAgainRes = await request(`/api/flashcards/cards/${createdCards[0].id}/grade`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${studentA.token}` },
      body: JSON.stringify({ grade: 'again' })
    });
    assert.strictEqual(gradeAgainRes.status, 200);
    assert.strictEqual(gradeAgainRes.body.interval_days, 1);
    assert.strictEqual(gradeAgainRes.body.xp_awarded, 15);
    console.log(`✓ Card 1 graded 'again' -> interval: ${gradeAgainRes.body.interval_days}d, XP awarded: +${gradeAgainRes.body.xp_awarded}`);

    // Card 1: Grade 'good'
    const gradeGoodRes = await request(`/api/flashcards/cards/${createdCards[1].id}/grade`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${studentA.token}` },
      body: JSON.stringify({ grade: 'good' })
    });
    assert.strictEqual(gradeGoodRes.status, 200);
    assert.strictEqual(gradeGoodRes.body.interval_days, 1);
    assert.strictEqual(gradeGoodRes.body.xp_awarded, 15);
    console.log(`✓ Card 2 graded 'good' -> interval: ${gradeGoodRes.body.interval_days}d, repetitions: ${gradeGoodRes.body.card.repetitions}`);

    // Card 2: Grade 'easy'
    const gradeEasyRes = await request(`/api/flashcards/cards/${createdCards[2].id}/grade`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${studentA.token}` },
      body: JSON.stringify({ grade: 'easy' })
    });
    assert.strictEqual(gradeEasyRes.status, 200);
    assert.strictEqual(gradeEasyRes.body.interval_days, 3);
    assert.ok(Number(gradeEasyRes.body.card.ease_factor) > 2.5);
    console.log(`✓ Card 3 graded 'easy' -> interval: ${gradeEasyRes.body.interval_days}d, ease_factor: ${gradeEasyRes.body.card.ease_factor}`);

    // 8. Multi-Tenant Privacy Isolation Check (Student B cannot access Student A's deck)
    console.log('--- Step 8: Multi-tenant security check (Student B accessing Student A deck) ---');
    const crossDeckRes = await request(`/api/flashcards/decks/${deck.id}/cards`, {
      headers: { Authorization: `Bearer ${studentB.token}` }
    });
    assert.strictEqual(crossDeckRes.status, 200);
    assert.strictEqual(crossDeckRes.body.length, 0, "Student B must not see Student A's cards");

    const crossGradeRes = await request(`/api/flashcards/cards/${createdCards[0].id}/grade`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${studentB.token}` },
      body: JSON.stringify({ grade: 'good' })
    });
    assert.strictEqual(crossGradeRes.status, 404, "Student B must get 404 attempting to grade Student A's card");
    console.log('✓ Multi-tenant security verified: Student B cannot read or grade Student A cards');

    // 9. Card Editing and Deletion
    console.log('--- Step 9: Testing card edit and delete ---');
    const updateRes = await request(`/api/flashcards/cards/${createdCards[0].id}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${studentA.token}` },
      body: JSON.stringify({ hint: 'Sum of the diagonal elements of A' })
    });
    assert.strictEqual(updateRes.status, 200);
    assert.strictEqual(updateRes.body.hint, 'Sum of the diagonal elements of A');
    console.log('✓ Card updated successfully');

    const deleteCardRes = await request(`/api/flashcards/cards/${createdCards[0].id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${studentA.token}` }
    });
    assert.strictEqual(deleteCardRes.status, 200);
    console.log('✓ Card deleted successfully');

    // 10. Deck Deletion with cascade
    console.log('--- Step 10: Testing deck deletion ---');
    const deleteDeckRes = await request(`/api/flashcards/decks/${deck.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${studentA.token}` }
    });
    assert.strictEqual(deleteDeckRes.status, 200);
    console.log('✓ Deck deleted successfully (cascaded remaining cards)');

    console.log('\n======================================================');
    console.log('🎉 ALL FLASHCARDS & ACTIVE RECALL ACCEPTANCE TESTS PASSED!');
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
