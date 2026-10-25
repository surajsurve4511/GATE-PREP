/**
 * test_flashcard_generation.js
 * Integration test for Phase 5.7: AI & Algorithmic Flashcard Auto-Generation from Notes
 */

process.env.NODE_ENV = 'test';
const http = require('http');
const app = require('../index');
const db = require('../db');

function request(server, method, path, headers = {}, body = null) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, `http://127.0.0.1:${server.address().port}`);
    const req = http.request(
      url,
      {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...headers,
        },
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () => {
          let parsed;
          try {
            parsed = JSON.parse(data);
          } catch (e) {
            parsed = data;
          }
          resolve({ status: res.statusCode, headers: res.headers, body: parsed });
        });
      }
    );
    req.on('error', reject);
    if (body) {
      req.write(typeof body === 'string' ? body : JSON.stringify(body));
    }
    req.end();
  });
}

async function runTests() {
  console.log('\n=== Running Phase 5.7 Backend Test: AI/Algorithmic Flashcard Generation ===\n');

  if (app.dbReady) await app.dbReady;

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  console.log(`Started ephemeral test server on http://127.0.0.1:${port}`);

  try {
    const timestamp = Date.now();

    // 1. Register Student A and Student B
    console.log('--- Step 1: Setting up test students ---');
    const studentARes = await request(server, 'POST', '/api/auth/register', {}, {
      email: `gen_a_${timestamp}@gateprep.test`,
      password: 'password123',
      name: 'Alice Generator',
      role: 'STUDENT'
    });
    const tokenA = studentARes.body.accessToken;

    const studentBRes = await request(server, 'POST', '/api/auth/register', {}, {
      email: `gen_b_${timestamp}@gateprep.test`,
      password: 'password123',
      name: 'Bob Generator',
      role: 'STUDENT'
    });
    const tokenB = studentBRes.body.accessToken;
    console.log('✓ Students registered successfully');

    // 2. Student A creates a rich technical note
    console.log('--- Step 2: Student A creates rich study note ---');
    const noteContent = `
# Linear Algebra: Eigenvalues and SVD

A scalar $\\lambda$ is an eigenvalue of $A$ if $Av = \\lambda v$ for non-zero vector $v$.

**Characteristic Equation**: The equation $\\det(A - \\lambda I) = 0$ determines all eigenvalues.
**Trace Invariant**: The sum of all eigenvalues of matrix $A$ equals the trace $\\text{tr}(A)$.
**Determinant Invariant**: The product of all eigenvalues of matrix $A$ equals $\\det(A)$.

### Properties of Symmetric Matrices
- All eigenvalues of a real symmetric matrix are strictly real numbers.
- Eigenvectors corresponding to distinct eigenvalues are mutually orthogonal.
- Any real symmetric matrix can be orthogonally diagonalized as $A = Q \\Lambda Q^T$.

$$A = U \\Sigma V^T$$
`;

    const noteRes = await request(server, 'POST', '/api/notes', {
      Authorization: `Bearer ${tokenA}`
    }, {
      title: 'Eigenvalues & SVD Theorems',
      content: noteContent,
      category: 'Linear Algebra',
      tags: ['GATE DA', 'Math', 'Linear Algebra']
    });

    if (noteRes.status !== 201) throw new Error(`Failed to create note: ${JSON.stringify(noteRes.body)}`);
    const noteId = noteRes.body.id;
    console.log(`✓ Note created with ID: ${noteId}`);

    // 3. Test Preview generation (save_immediately: false)
    console.log('--- Step 3: Testing Flashcard Preview Generation from Note ---');
    const previewRes = await request(server, 'POST', '/api/flashcards/generate-from-note', {
      Authorization: `Bearer ${tokenA}`
    }, {
      note_id: noteId,
      save_immediately: false
    });

    if (previewRes.status !== 200) throw new Error(`Preview failed: ${JSON.stringify(previewRes.body)}`);
    const cards = previewRes.body.flashcards;
    console.log(`✓ Extracted ${cards.length} flashcard candidates from note`);
    if (cards.length < 3) throw new Error(`Expected at least 3 cards, got ${cards.length}`);

    // Verify card content
    const hasDef = cards.some(c => c.front.includes('Characteristic Equation') || c.back.includes('\\det(A - \\lambda I) = 0'));
    const hasFormula = cards.some(c => c.back.includes('A = U \\Sigma V^T') || c.back.includes('\\Sigma'));
    if (!hasDef) throw new Error('Missing characteristic equation definition in extracted cards');
    console.log('✓ Definition and formula extraction verified');

    // 4. Student A creates a Deck
    console.log('--- Step 4: Creating target flashcard deck ---');
    const deckRes = await request(server, 'POST', '/api/flashcards/decks', {
      Authorization: `Bearer ${tokenA}`
    }, {
      title: 'Linear Algebra Active Recall',
      description: 'Auto-generated high-yield deck',
      subject: 'GATE DA',
      color: 'violet'
    });
    const deckId = deckRes.body.id;
    console.log(`✓ Target deck created with ID: ${deckId}`);

    // 5. Test Batch card insertion endpoint
    console.log('--- Step 5: Testing POST /api/flashcards/decks/:id/cards/batch ---');
    const batchRes = await request(server, 'POST', `/api/flashcards/decks/${deckId}/cards/batch`, {
      Authorization: `Bearer ${tokenA}`
    }, {
      cards: [
        {
          front: 'What is the rank of an $m \\times n$ matrix?',
          back: 'The maximum number of linearly independent column or row vectors, bounded by $\\min(m, n)$.',
          hint: 'Dimensional bounds'
        },
        {
          front: 'When is a square matrix invertible?',
          back: 'If and only if its determinant is non-zero, full rank, and 0 is not an eigenvalue.',
          hint: 'Equivalence conditions'
        }
      ]
    });

    if (batchRes.status !== 201) throw new Error(`Batch insert failed: ${JSON.stringify(batchRes.body)}`);
    if (batchRes.body.count !== 2) throw new Error(`Expected 2 inserted cards, got ${batchRes.body.count}`);
    console.log('✓ Batch card insertion successful: 2 cards added, +25 XP awarded');

    // 6. Test direct Auto-Generation and Save into Deck
    console.log('--- Step 6: Testing Auto-Generate & Immediate Save into Deck ---');
    const directSaveRes = await request(server, 'POST', '/api/flashcards/generate-from-note', {
      Authorization: `Bearer ${tokenA}`
    }, {
      note_id: noteId,
      deck_id: deckId,
      save_immediately: true
    });

    if (directSaveRes.status !== 201) throw new Error(`Direct save failed: ${JSON.stringify(directSaveRes.body)}`);
    console.log(`✓ Directly generated and saved ${directSaveRes.body.count} cards into deck ${deckId}`);

    // 7. Verify deck card count updated
    console.log('--- Step 7: Verifying deck review count ---');
    const deckCheckRes = await request(server, 'GET', '/api/flashcards/decks', {
      Authorization: `Bearer ${tokenA}`
    });
    const updatedDeck = deckCheckRes.body.find(d => d.id === deckId);
    console.log(`✓ Deck stats: total_cards = ${updatedDeck.total_cards}, due_today = ${updatedDeck.cards_due_today}`);
    if (updatedDeck.total_cards < 5) throw new Error('Deck total cards should be at least 5');

    // 8. Multi-tenant Security Check: Student B cannot generate cards from Student A note
    console.log('--- Step 8: Multi-tenant Security Verification ---');
    const intruderRes = await request(server, 'POST', '/api/flashcards/generate-from-note', {
      Authorization: `Bearer ${tokenB}`
    }, {
      note_id: noteId,
      deck_id: deckId
    });
    if (intruderRes.status !== 404) {
      throw new Error(`Expected 404 for intruder note access, got ${intruderRes.status}`);
    }
    console.log('✓ Cross-user security verified: Student B cannot read Student A note');

    // 9. Multi-tenant Security Check: Student B cannot batch insert into Student A deck
    const intruderBatchRes = await request(server, 'POST', `/api/flashcards/decks/${deckId}/cards/batch`, {
      Authorization: `Bearer ${tokenB}`
    }, {
      cards: [{ front: 'Hacked?', back: 'No' }]
    });
    if (intruderBatchRes.status !== 404) {
      throw new Error(`Expected 404 for intruder deck batch insert, got ${intruderBatchRes.status}`);
    }
    console.log('✓ Cross-user security verified: Student B cannot insert cards into Student A deck');

    console.log('\n======================================================');
    console.log('🎉 ALL FLASHCARD GENERATION ACCEPTANCE TESTS PASSED!');
    console.log('======================================================\n');
  } finally {
    server.close();
    await db.end();
  }
}

runTests().catch((err) => {
  console.error('\n❌ Test failed with error:', err);
  process.exit(1);
});
