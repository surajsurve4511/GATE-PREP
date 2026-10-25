const express = require('express');
const router = express.Router();
const db = require('../db');
const { authMiddleware } = require('../middleware/auth');

router.use(authMiddleware);

/**
 * 1. GET /api/flashcards/decks
 * List all decks belonging to the student with total cards and cards due today.
 */
router.get(['/decks', '/'], async (req, res) => {
  try {
    const userId = req.user.id;
    const [rows] = await db.query(
      `SELECT d.*,
              COUNT(f.id)::int AS total_cards,
              COUNT(CASE WHEN f.next_review_date <= CURRENT_DATE THEN 1 END)::int AS cards_due_today
       FROM flashcard_decks d
       LEFT JOIN flashcards f ON f.deck_id = d.id AND f.user_id = d.user_id
       WHERE d.user_id = ?
       GROUP BY d.id
       ORDER BY d.created_at DESC`,
      [userId]
    );

    res.json(rows);
  } catch (err) {
    console.error('Error fetching flashcard decks:', err);
    res.status(500).json({ error: 'Failed to fetch flashcard decks' });
  }
});

/**
 * 2. POST /api/flashcards/decks
 * Create a new deck.
 */
router.post(['/decks', '/'], async (req, res) => {
  try {
    const userId = req.user.id;
    const { title, description = '', subject = 'General', color = 'blue' } = req.body;

    if (!title || typeof title !== 'string' || title.trim().length === 0) {
      return res.status(400).json({ error: 'Deck title is required' });
    }

    const [, rows] = await db.query(
      `INSERT INTO flashcard_decks (user_id, title, description, subject, color)
       VALUES (?, ?, ?, ?, ?)
       RETURNING *`,
      [userId, title.trim(), description.trim(), subject.trim(), color]
    );

    res.status(201).json(rows[0]);
  } catch (err) {
    console.error('Error creating flashcard deck:', err);
    res.status(500).json({ error: 'Failed to create flashcard deck' });
  }
});

/**
 * 3. DELETE /api/flashcards/decks/:id
 * Delete a deck and cascade all its cards.
 */
router.delete('/decks/:id', async (req, res) => {
  try {
    const userId = req.user.id;
    const deckId = parseInt(req.params.id, 10);
    if (isNaN(deckId)) return res.status(400).json({ error: 'Invalid deck ID' });

    const [deck] = await db.query(
      `SELECT id FROM flashcard_decks WHERE id = ? AND user_id = ?`,
      [deckId, userId]
    );
    if (deck.length === 0) return res.status(404).json({ error: 'Deck not found' });

    await db.query(`DELETE FROM flashcard_decks WHERE id = ? AND user_id = ?`, [deckId, userId]);
    res.json({ success: true, message: 'Deck deleted successfully' });
  } catch (err) {
    console.error('Error deleting flashcard deck:', err);
    res.status(500).json({ error: 'Failed to delete flashcard deck' });
  }
});

/**
 * 4. GET /api/flashcards/decks/:id/cards
 * List all cards in a deck.
 */
router.get('/decks/:id/cards', async (req, res) => {
  try {
    const userId = req.user.id;
    const deckId = parseInt(req.params.id, 10);
    if (isNaN(deckId)) return res.status(400).json({ error: 'Invalid deck ID' });

    const [cards] = await db.query(
      `SELECT * FROM flashcards WHERE deck_id = ? AND user_id = ? ORDER BY id ASC`,
      [deckId, userId]
    );

    res.json(cards);
  } catch (err) {
    console.error('Error fetching cards for deck:', err);
    res.status(500).json({ error: 'Failed to fetch cards' });
  }
});

/**
 * 5. POST /api/flashcards
 * Create a new flashcard.
 */
router.post('/cards', async (req, res) => {
  try {
    const userId = req.user.id;
    const { deck_id, front, back, hint = '' } = req.body;

    const deckId = parseInt(deck_id, 10);
    if (isNaN(deckId)) return res.status(400).json({ error: 'Valid deck_id is required' });
    if (!front || typeof front !== 'string' || front.trim().length === 0) {
      return res.status(400).json({ error: 'Front question/prompt is required' });
    }
    if (!back || typeof back !== 'string' || back.trim().length === 0) {
      return res.status(400).json({ error: 'Back solution/answer is required' });
    }

    // Verify deck ownership
    const [deck] = await db.query(
      `SELECT id FROM flashcard_decks WHERE id = ? AND user_id = ?`,
      [deckId, userId]
    );
    if (deck.length === 0) return res.status(404).json({ error: 'Deck not found' });

    const [, rows] = await db.query(
      `INSERT INTO flashcards (user_id, deck_id, front, back, hint, next_review_date)
       VALUES (?, ?, ?, ?, ?, CURRENT_DATE)
       RETURNING *`,
      [userId, deckId, front.trim(), back.trim(), (hint || '').trim()]
    );

    res.status(201).json(rows[0]);
  } catch (err) {
    console.error('Error creating flashcard:', err);
    res.status(500).json({ error: 'Failed to create flashcard' });
  }
});

/**
 * 5b. POST /api/flashcards/decks/:id/cards/batch
 * Bulk insert multiple cards into a deck.
 */
router.post('/decks/:id/cards/batch', async (req, res) => {
  try {
    const userId = req.user.id;
    const deckId = parseInt(req.params.id, 10);
    const { cards } = req.body;

    if (isNaN(deckId)) return res.status(400).json({ error: 'Invalid deck ID' });
    if (!Array.isArray(cards) || cards.length === 0) {
      return res.status(400).json({ error: 'Array of cards is required' });
    }

    // Verify deck ownership
    const [deck] = await db.query(
      `SELECT id, title FROM flashcard_decks WHERE id = ? AND user_id = ?`,
      [deckId, userId]
    );
    if (deck.length === 0) return res.status(404).json({ error: 'Deck not found' });

    const inserted = [];
    for (const c of cards) {
      if (c && c.front && c.back && c.front.trim() && c.back.trim()) {
        const [, rows] = await db.query(
          `INSERT INTO flashcards (user_id, deck_id, front, back, hint, next_review_date)
           VALUES (?, ?, ?, ?, ?, CURRENT_DATE)
           RETURNING *`,
          [userId, deckId, c.front.trim(), c.back.trim(), (c.hint || '').trim()]
        );
        if (rows && rows[0]) inserted.push(rows[0]);
      }
    }

    // Award +25 XP for active deck curation
    if (inserted.length > 0) {
      await db.query(
        `INSERT INTO study_xp (user_id, xp_earned, source, notes)
         VALUES (?, 25, 'FLASHCARD_BATCH', ?)`,
        [userId, `Added ${inserted.length} cards to deck "${deck[0].title}"`]
      );
    }

    res.status(201).json({
      success: true,
      count: inserted.length,
      cards: inserted,
      xp_awarded: inserted.length > 0 ? 25 : 0
    });
  } catch (err) {
    console.error('Error batch inserting cards:', err);
    res.status(500).json({ error: 'Failed to batch insert flashcards' });
  }
});

/**
 * 5c. POST /api/flashcards/generate-from-note
 * Auto-extract active recall flashcards from a note (AI or offline heuristic fallback).
 */
router.post('/generate-from-note', async (req, res) => {
  try {
    const userId = req.user.id;
    const { note_id, deck_id, save_immediately = false } = req.body;

    const noteId = parseInt(note_id, 10);
    if (isNaN(noteId)) return res.status(400).json({ error: 'Valid note_id is required' });

    // Fetch note and verify ownership
    const [noteRows] = await db.query(
      `SELECT id, title, content, tags FROM notes WHERE id = ? AND user_id = ?`,
      [noteId, userId]
    );
    if (noteRows.length === 0) return res.status(404).json({ error: 'Note not found' });

    const note = noteRows[0];
    const generatedCards = await extractFlashcardsFromText(note.title, note.content || '');

    if (save_immediately && deck_id) {
      const deckId = parseInt(deck_id, 10);
      const [deck] = await db.query(
        `SELECT id, title FROM flashcard_decks WHERE id = ? AND user_id = ?`,
        [deckId, userId]
      );
      if (deck.length === 0) return res.status(404).json({ error: 'Target deck not found' });

      const inserted = [];
      for (const c of generatedCards) {
        const [, rows] = await db.query(
          `INSERT INTO flashcards (user_id, deck_id, front, back, hint, next_review_date)
           VALUES (?, ?, ?, ?, ?, CURRENT_DATE)
           RETURNING *`,
          [userId, deckId, c.front, c.back, c.hint]
        );
        if (rows && rows[0]) inserted.push(rows[0]);
      }

      if (inserted.length > 0) {
        await db.query(
          `INSERT INTO study_xp (user_id, xp_earned, source, notes)
           VALUES (?, 25, 'FLASHCARD_NOTE_EXTRACT', ?)`,
          [userId, `Generated ${inserted.length} cards from note "${note.title}"`]
        );
      }

      return res.status(201).json({
        success: true,
        saved: true,
        deck_id: deckId,
        count: inserted.length,
        flashcards: inserted,
        xp_awarded: inserted.length > 0 ? 25 : 0
      });
    }

    res.json({
      success: true,
      saved: false,
      note_id: note.id,
      note_title: note.title,
      flashcards: generatedCards
    });
  } catch (err) {
    console.error('Error generating flashcards from note:', err);
    res.status(500).json({ error: 'Failed to generate flashcards from note' });
  }
});

/**
 * 6. PUT /api/flashcards/cards/:id
 * Edit flashcard.
 */
router.put('/cards/:id', async (req, res) => {
  try {
    const userId = req.user.id;
    const cardId = parseInt(req.params.id, 10);
    if (isNaN(cardId)) return res.status(400).json({ error: 'Invalid card ID' });

    const { front, back, hint } = req.body;
    const [card] = await db.query(
      `SELECT id FROM flashcards WHERE id = ? AND user_id = ?`,
      [cardId, userId]
    );
    if (card.length === 0) return res.status(404).json({ error: 'Card not found' });

    const [, rows] = await db.query(
      `UPDATE flashcards
       SET front = COALESCE(?, front),
           back = COALESCE(?, back),
           hint = COALESCE(?, hint)
       WHERE id = ? AND user_id = ?
       RETURNING *`,
      [front ? front.trim() : null, back ? back.trim() : null, hint !== undefined ? hint.trim() : null, cardId, userId]
    );

    res.json(rows[0]);
  } catch (err) {
    console.error('Error updating flashcard:', err);
    res.status(500).json({ error: 'Failed to update flashcard' });
  }
});

/**
 * 7. DELETE /api/flashcards/cards/:id
 * Delete flashcard.
 */
router.delete('/cards/:id', async (req, res) => {
  try {
    const userId = req.user.id;
    const cardId = parseInt(req.params.id, 10);
    if (isNaN(cardId)) return res.status(400).json({ error: 'Invalid card ID' });

    const [card] = await db.query(
      `SELECT id FROM flashcards WHERE id = ? AND user_id = ?`,
      [cardId, userId]
    );
    if (card.length === 0) return res.status(404).json({ error: 'Card not found' });

    await db.query(`DELETE FROM flashcards WHERE id = ? AND user_id = ?`, [cardId, userId]);
    res.json({ success: true, message: 'Card deleted successfully' });
  } catch (err) {
    console.error('Error deleting flashcard:', err);
    res.status(500).json({ error: 'Failed to delete flashcard' });
  }
});

/**
 * 8. GET /api/flashcards/decks/:id/review
 * Retrieve cards due for review today in a deck (or all decks if :id === 'all')
 */
router.get('/decks/:id/review', async (req, res) => {
  try {
    const userId = req.user.id;
    const deckParam = req.params.id;

    let sql = `
      SELECT f.*, d.title AS deck_title, d.subject AS deck_subject
      FROM flashcards f
      JOIN flashcard_decks d ON f.deck_id = d.id
      WHERE f.user_id = ? AND f.next_review_date <= CURRENT_DATE
    `;
    const params = [userId];

    if (deckParam !== 'all') {
      const deckId = parseInt(deckParam, 10);
      if (isNaN(deckId)) return res.status(400).json({ error: 'Invalid deck ID' });
      sql += ` AND f.deck_id = ?`;
      params.push(deckId);
    }

    sql += ` ORDER BY f.next_review_date ASC, f.id ASC LIMIT 50`;

    const [rows] = await db.query(sql, params);
    res.json(rows);
  } catch (err) {
    console.error('Error fetching due flashcards:', err);
    res.status(500).json({ error: 'Failed to fetch review cards' });
  }
});

/**
 * 9. POST /api/flashcards/cards/:id/grade
 * Process SM-2 spaced repetition response:
 * Grades: 'again', 'hard', 'good', 'easy'
 */
router.post('/cards/:id/grade', async (req, res) => {
  try {
    const userId = req.user.id;
    const cardId = parseInt(req.params.id, 10);
    if (isNaN(cardId)) return res.status(400).json({ error: 'Invalid card ID' });

    const { grade } = req.body;
    if (!['again', 'hard', 'good', 'easy'].includes(grade)) {
      return res.status(400).json({ error: "Invalid grade. Must be 'again', 'hard', 'good', or 'easy'" });
    }

    const [cards] = await db.query(
      `SELECT * FROM flashcards WHERE id = ? AND user_id = ?`,
      [cardId, userId]
    );
    if (cards.length === 0) return res.status(404).json({ error: 'Card not found' });

    const card = cards[0];
    let ease = Number(card.ease_factor || 2.5);
    let interval = Number(card.interval_days || 0);
    let reps = Number(card.repetitions || 0);

    // SM-2 / Leitner Algorithm implementation
    if (grade === 'again') {
      reps = 0;
      interval = 1;
      ease = Math.max(1.3, ease - 0.2);
    } else if (grade === 'hard') {
      reps += 1;
      interval = Math.max(1, Math.round(interval * 1.2)) || 2;
      ease = Math.max(1.3, ease - 0.15);
    } else if (grade === 'good') {
      reps += 1;
      if (reps === 1) interval = 1;
      else if (reps === 2) interval = 3;
      else interval = Math.round(interval * ease) || 6;
    } else if (grade === 'easy') {
      reps += 1;
      if (reps === 1) interval = 3;
      else if (reps === 2) interval = 7;
      else interval = Math.round(interval * ease * 1.3) || 12;
      ease += 0.15;
    }

    // Next review date
    const nextDate = new Date();
    nextDate.setDate(nextDate.getDate() + interval);
    const nextDateStr = nextDate.toISOString().split('T')[0];

    const [, updated] = await db.query(
      `UPDATE flashcards
       SET ease_factor = ?,
           interval_days = ?,
           repetitions = ?,
           next_review_date = ?,
           last_reviewed_at = CURRENT_TIMESTAMP
       WHERE id = ? AND user_id = ?
       RETURNING *`,
      [Math.round(ease * 100) / 100, interval, reps, nextDateStr, cardId, userId]
    );

    // Award +15 Study XP for completing active recall card
    await db.query(
      `INSERT INTO study_xp (user_id, xp_earned, source, notes)
       VALUES (?, 15, 'FLASHCARD_REVIEW', ?)`,
      [userId, `Active recall flashcard #${cardId} graded as ${grade}`]
    );

    res.json({
      success: true,
      card: updated[0],
      xp_awarded: 15,
      interval_days: interval,
      next_review_date: nextDateStr
    });
  } catch (err) {
    console.error('Error grading flashcard:', err);
    res.status(500).json({ error: 'Failed to grade flashcard' });
  }
});

/**
 * Intelligent Extraction Engine (Hybrid AI + Deterministic Offline Rule Extractor)
 */
async function extractFlashcardsFromText(title, content) {
  // 1. If GEMINI_API_KEY is available, attempt AI extraction with JSON schema
  if (process.env.GEMINI_API_KEY) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${process.env.GEMINI_API_KEY}`;
      const prompt = `Analyze this study note and extract 4 to 8 high-yield active recall flashcard pairs for GATE exam revision.
Note Title: "${title}"
Note Content:
"""
${content.slice(0, 4000)}
"""

Return ONLY a valid JSON array of objects matching:
[
  {
    "front": "Clear question or recall prompt with Markdown/LaTeX if formulas are involved",
    "back": "Accurate, concise explanation or formula derivation",
    "hint": "Brief memory clue or keyword"
  }
]`;

      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: "application/json" }
        })
      });

      if (response.ok) {
        const data = await response.json();
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) {
          const parsed = JSON.parse(text);
          if (Array.isArray(parsed) && parsed.length > 0) {
            const validCards = parsed.map(c => ({
              front: String(c.front || '').trim(),
              back: String(c.back || '').trim(),
              hint: String(c.hint || '').trim()
            })).filter(c => c.front && c.back);

            if (validCards.length > 0) return validCards;
          }
        }
      }
    } catch (e) {
      console.warn("AI generation fallback to heuristic:", e.message);
    }
  }

  // 2. Heuristic / Algorithmic Extraction (Offline, Instant & Guaranteed)
  const cards = [];
  const lines = content.split('\n');

  // Definition patterns: **Term**: Definition or **Term** - Definition
  const defRegex = /\*\*([^*]+)\*\*[:\-—]\s*(.+)/;
  for (const line of lines) {
    const match = line.match(defRegex);
    if (match) {
      const term = match[1].trim();
      const def = match[2].trim();
      if (term.length > 1 && def.length > 3) {
        cards.push({
          front: `What is the definition or formula for **${term}**?`,
          back: def,
          hint: `Relates to ${title || 'this topic'}`
        });
      }
    }
  }

  // Sections / Headings with bullet points
  let currentHeader = null;
  let currentBullets = [];

  for (const line of lines) {
    const headerMatch = line.match(/^#{1,4}\s+(.+)/);
    if (headerMatch) {
      if (currentHeader && currentBullets.length > 0) {
        cards.push({
          front: `Explain the key properties or points of **${currentHeader}**.`,
          back: currentBullets.join('\n'),
          hint: `${currentBullets.length} key point${currentBullets.length > 1 ? 's' : ''}`
        });
      }
      currentHeader = headerMatch[1].trim();
      currentBullets = [];
    } else if (line.trim().startsWith('- ') || line.trim().startsWith('* ') || /^\d+\.\s+/.test(line.trim())) {
      if (currentHeader) {
        currentBullets.push(line.trim());
      }
    }
  }
  if (currentHeader && currentBullets.length > 0) {
    cards.push({
      front: `Explain the key properties or points of **${currentHeader}**.`,
      back: currentBullets.join('\n'),
      hint: `${currentBullets.length} key point${currentBullets.length > 1 ? 's' : ''}`
    });
  }

  // Math formula blocks: $$ ... $$
  const mathBlockRegex = /\$\$([\s\S]*?)\$\$/g;
  let mathMatch;
  let mathIdx = 1;
  while ((mathMatch = mathBlockRegex.exec(content)) !== null) {
    const mathContent = mathMatch[1].trim();
    if (mathContent.length > 3 && !cards.some(c => c.back.includes(mathContent))) {
      cards.push({
        front: `State the formula or equation for **${title} (Part ${mathIdx})**:`,
        back: `$$${mathContent}$$`,
        hint: `Mathematical formulation`
      });
      mathIdx++;
    }
  }

  // Fallback if note had unstructured paragraphs
  if (cards.length === 0) {
    const paragraphs = content
      .split(/\n\s*\n/)
      .map(p => p.trim())
      .filter(p => p.length > 20 && !p.startsWith('#'));
    
    if (paragraphs.length > 0) {
      cards.push({
        front: `Summarize the core concept of **${title}**:`,
        back: paragraphs[0],
        hint: `Core concept from notes`
      });
    }
    if (paragraphs.length > 1) {
      cards.push({
        front: `What additional details are noted for **${title}**?`,
        back: paragraphs.slice(1, 3).join('\n\n'),
        hint: `Supporting details`
      });
    }
  }

  return cards;
}

module.exports = router;
