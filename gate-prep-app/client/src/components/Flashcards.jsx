import React, { useState, useEffect, useCallback } from 'react';
import {
  Layers, Plus, Trash2, Edit3, RotateCcw, Check, Sparkles,
  ArrowLeft, ArrowRight, BookOpen, AlertCircle, RefreshCw, X,
  HelpCircle, Award, CheckCircle2, ChevronRight
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';

export default function Flashcards() {
  const [view, setView] = useState('decks'); // 'decks' | 'player' | 'manager'
  const [decks, setDecks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDeck, setSelectedDeck] = useState(null);

  // Deck Creation Modal
  const [showDeckModal, setShowDeckModal] = useState(false);
  const [deckForm, setDeckForm] = useState({ title: '', description: '', subject: 'GATE DA', color: 'blue' });
  const [deckSubmitting, setDeckSubmitting] = useState(false);

  // Card Creation / Edit Modal
  const [showCardModal, setShowCardModal] = useState(false);
  const [cardForm, setCardForm] = useState({ front: '', back: '', hint: '' });
  const [editingCardId, setEditingCardId] = useState(null);
  const [cardSubmitting, setCardSubmitting] = useState(false);

  // Deck Cards Manager State
  const [deckCards, setDeckCards] = useState([]);
  const [deckCardsLoading, setDeckCardsLoading] = useState(false);

  // Active Review Player State
  const [reviewCards, setReviewCards] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [sessionCompleted, setSessionCompleted] = useState(false);
  const [sessionXp, setSessionXp] = useState(0);
  const [grading, setGrading] = useState(false);

  // Note Import State
  const [showNoteImportModal, setShowNoteImportModal] = useState(false);
  const [availableNotes, setAvailableNotes] = useState([]);
  const [selectedImportNoteId, setSelectedImportNoteId] = useState('');
  const [noteExtracting, setNoteExtracting] = useState(false);
  const [extractedCandidates, setExtractedCandidates] = useState([]);
  const [savingExtracted, setSavingExtracted] = useState(false);

  const openNoteImport = async () => {
    setShowNoteImportModal(true);
    setExtractedCandidates([]);
    try {
      const res = await fetch('/api/notes');
      if (res.ok) {
        const data = await res.json();
        setAvailableNotes(Array.isArray(data) ? data : []);
        if (data.length > 0) {
          setSelectedImportNoteId(String(data[0].id));
        }
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleExtractFromSelectedNote = async () => {
    if (!selectedImportNoteId) return;
    setNoteExtracting(true);
    try {
      const res = await fetch('/api/flashcards/generate-from-note', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ note_id: selectedImportNoteId, save_immediately: false })
      });
      if (res.ok) {
        const data = await res.json();
        setExtractedCandidates(data.flashcards || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setNoteExtracting(false);
    }
  };

  const handleSaveImportedCards = async () => {
    if (!selectedDeck || extractedCandidates.length === 0) return;
    setSavingExtracted(true);
    try {
      const res = await fetch(`/api/flashcards/decks/${selectedDeck.id}/cards/batch`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cards: extractedCandidates })
      });
      if (res.ok) {
        setShowNoteImportModal(false);
        setExtractedCandidates([]);
        fetchDeckCards(selectedDeck.id);
        fetchDecks();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setSavingExtracted(false);
    }
  };

  // Fetch all decks
  const fetchDecks = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/flashcards/decks');
      if (!res.ok) throw new Error('Failed to load flashcard decks');
      const data = await res.json();
      setDecks(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDecks();
  }, [fetchDecks]);

  // Create Deck
  const handleCreateDeck = async (e) => {
    e.preventDefault();
    if (!deckForm.title.trim()) return;
    try {
      setDeckSubmitting(true);
      const res = await fetch('/api/flashcards/decks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(deckForm)
      });
      if (!res.ok) throw new Error('Failed to create deck');
      setDeckForm({ title: '', description: '', subject: 'GATE DA', color: 'blue' });
      setShowDeckModal(false);
      await fetchDecks();
    } catch (err) {
      alert(err.message);
    } finally {
      setDeckSubmitting(false);
    }
  };

  // Delete Deck
  const handleDeleteDeck = async (deckId, title) => {
    if (!window.confirm(`Are you sure you want to delete deck "${title}" and all its flashcards?`)) return;
    try {
      const res = await fetch(`/api/flashcards/decks/${deckId}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete deck');
      await fetchDecks();
      if (selectedDeck?.id === deckId) setView('decks');
    } catch (err) {
      alert(err.message);
    }
  };

  // Open Deck Manager (list and edit cards)
  const openDeckManager = async (deck) => {
    setSelectedDeck(deck);
    setView('manager');
    try {
      setDeckCardsLoading(true);
      const res = await fetch(`/api/flashcards/decks/${deck.id}/cards`);
      if (!res.ok) throw new Error('Failed to load cards');
      const data = await res.json();
      setDeckCards(Array.isArray(data) ? data : []);
    } catch (err) {
      alert(err.message);
    } finally {
      setDeckCardsLoading(false);
    }
  };

  // Save Card (Create or Edit)
  const handleSaveCard = async (e) => {
    e.preventDefault();
    if (!cardForm.front.trim() || !cardForm.back.trim()) return;
    try {
      setCardSubmitting(true);
      if (editingCardId) {
        // Edit existing card
        const res = await fetch(`/api/flashcards/cards/${editingCardId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(cardForm)
        });
        if (!res.ok) throw new Error('Failed to update card');
      } else {
        // Create new card
        const res = await fetch('/api/flashcards/cards', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...cardForm, deck_id: selectedDeck.id })
        });
        if (!res.ok) throw new Error('Failed to create card');
      }
      setShowCardModal(false);
      setEditingCardId(null);
      setCardForm({ front: '', back: '', hint: '' });
      await openDeckManager(selectedDeck);
      await fetchDecks();
    } catch (err) {
      alert(err.message);
    } finally {
      setCardSubmitting(false);
    }
  };

  // Delete Card
  const handleDeleteCard = async (cardId) => {
    if (!window.confirm('Delete this flashcard?')) return;
    try {
      const res = await fetch(`/api/flashcards/cards/${cardId}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete card');
      await openDeckManager(selectedDeck);
      await fetchDecks();
    } catch (err) {
      alert(err.message);
    }
  };

  // Start Review Session
  const startReviewSession = async (deckId = 'all') => {
    try {
      setLoading(true);
      const res = await fetch(`/api/flashcards/decks/${deckId}/review`);
      if (!res.ok) throw new Error('Failed to start review session');
      const cards = await res.json();
      if (!Array.isArray(cards) || cards.length === 0) {
        alert('🎉 No cards due for review in this deck right now! Great job staying caught up.');
        return;
      }
      setReviewCards(cards);
      setCurrentIndex(0);
      setIsFlipped(false);
      setShowHint(false);
      setSessionCompleted(false);
      setSessionXp(0);
      setView('player');
    } catch (err) {
      alert(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Grade Card in Review Player
  const handleGradeCard = async (grade) => {
    const card = reviewCards[currentIndex];
    if (!card) return;
    try {
      setGrading(true);
      const res = await fetch(`/api/flashcards/cards/${card.id}/grade`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ grade })
      });
      if (!res.ok) throw new Error('Failed to grade card');
      const data = await res.json();
      setSessionXp(prev => prev + (data.xp_awarded || 15));

      if (currentIndex + 1 < reviewCards.length) {
        setCurrentIndex(prev => prev + 1);
        setIsFlipped(false);
        setShowHint(false);
      } else {
        setSessionCompleted(true);
        await fetchDecks();
      }
    } catch (err) {
      alert(err.message);
    } finally {
      setGrading(false);
    }
  };

  // Keyboard shortcut listener for active recall player
  useEffect(() => {
    if (view !== 'player' || sessionCompleted) return;

    const handleKeyDown = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

      if (e.code === 'Space') {
        e.preventDefault();
        setIsFlipped(prev => !prev);
      } else if (isFlipped && !grading) {
        if (e.key === '1') handleGradeCard('again');
        else if (e.key === '2') handleGradeCard('hard');
        else if (e.key === '3') handleGradeCard('good');
        else if (e.key === '4') handleGradeCard('easy');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [view, isFlipped, grading, sessionCompleted, currentIndex, reviewCards]);

  const currentCard = reviewCards[currentIndex];

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12 animate-in fade-in duration-300">
      
      {/* ─── HEADER / BREADCRUMB ─────────────────────────────── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">
            <span className="cursor-pointer hover:text-white" onClick={() => setView('decks')}>Flashcard Decks</span>
            {view !== 'decks' && selectedDeck && (
              <>
                <ChevronRight size={14} />
                <span className="text-blue-400">{selectedDeck.title}</span>
              </>
            )}
            {view === 'player' && (
              <>
                <ChevronRight size={14} />
                <span className="text-emerald-400">Recall Review</span>
              </>
            )}
          </div>
          <h1 className="text-2xl font-black text-white tracking-tight flex items-center gap-3">
            <span className="p-2 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20">
              <Layers size={24} />
            </span>
            Active Recall & Spaced Repetition Decks
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Anki-style SM-2 flashcard drills for GATE formulas, theorems, and definitions.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {view !== 'decks' && (
            <button
              onClick={() => { setView('decks'); fetchDecks(); }}
              className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-slate-900 border border-slate-800 text-slate-300 hover:text-white flex items-center gap-1.5"
            >
              <ArrowLeft size={14} /> All Decks
            </button>
          )}
          {view === 'decks' && (
            <>
              <button
                onClick={() => startReviewSession('all')}
                className="px-4 py-2 rounded-lg text-xs font-bold bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white shadow-lg shadow-emerald-900/30 flex items-center gap-2"
              >
                <Sparkles size={16} /> Review All Due Cards
              </button>
              <button
                onClick={() => setShowDeckModal(true)}
                className="px-4 py-2 rounded-lg text-xs font-bold bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-900/30 flex items-center gap-2"
              >
                <Plus size={16} /> Create Deck
              </button>
            </>
          )}
          {view === 'manager' && (
            <>
              <button
                onClick={openNoteImport}
                className="px-3.5 py-2 rounded-lg text-xs font-bold bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center gap-1.5 transition-colors"
                title="Extract flashcards from any study note"
              >
                <Sparkles size={15} /> Import from Notes
              </button>
              <button
                onClick={() => {
                  setEditingCardId(null);
                  setCardForm({ front: '', back: '', hint: '' });
                  setShowCardModal(true);
                }}
                className="px-4 py-2 rounded-lg text-xs font-bold bg-blue-600 hover:bg-blue-500 text-white shadow-md flex items-center gap-2"
              >
                <Plus size={16} /> Add Card
              </button>
              <button
                onClick={() => startReviewSession(selectedDeck.id)}
                className="px-4 py-2 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white shadow-md flex items-center gap-2"
              >
                <RotateCcw size={16} /> Review Deck
              </button>
            </>
          )}
        </div>
      </div>

      {/* ─── VIEW 1: DECKS CATALOG ─────────────────────────────── */}
      {view === 'decks' && (
        <div className="space-y-6">
          {loading ? (
            <div className="text-center py-20 text-slate-400 flex items-center justify-center gap-3">
              <RefreshCw className="animate-spin text-blue-400" size={20} /> Loading decks...
            </div>
          ) : decks.length === 0 ? (
            <div className="text-center py-16 bg-slate-900/50 border border-slate-800 rounded-2xl p-8 space-y-4">
              <BookOpen className="mx-auto text-slate-600" size={48} />
              <h3 className="text-lg font-bold text-slate-200">No Flashcard Decks Yet</h3>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                Create a deck to start organizing formula sheets, definition cards, and core theorem drills with spaced repetition.
              </p>
              <button
                onClick={() => setShowDeckModal(true)}
                className="px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold inline-flex items-center gap-2"
              >
                <Plus size={16} /> Create Your First Deck
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {decks.map((deck) => {
                const dueCount = deck.cards_due_today || 0;
                return (
                  <div
                    key={deck.id}
                    className="bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-2xl p-5 shadow-lg flex flex-col justify-between transition-all group hover:-translate-y-0.5"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-slate-800 text-blue-300 border border-slate-700">
                          {deck.subject || 'GATE'}
                        </span>
                        {dueCount > 0 ? (
                          <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30 animate-pulse flex items-center gap-1">
                            <RotateCcw size={10} /> {dueCount} due today
                          </span>
                        ) : (
                          <span className="text-[10px] font-medium text-emerald-400 flex items-center gap-1">
                            <Check size={12} /> Caught up
                          </span>
                        )}
                      </div>

                      <div>
                        <h3 className="text-base font-bold text-white group-hover:text-blue-400 transition-colors">
                          {deck.title}
                        </h3>
                        {deck.description && (
                          <p className="text-xs text-slate-400 mt-1 line-clamp-2">
                            {deck.description}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="pt-5 border-t border-slate-800/80 mt-5 flex items-center justify-between">
                      <div className="text-xs font-mono text-slate-400">
                        <strong className="text-white text-sm">{deck.total_cards || 0}</strong> cards
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => openDeckManager(deck)}
                          className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-colors"
                        >
                          Manage
                        </button>
                        <button
                          onClick={() => startReviewSession(deck.id)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors shadow-sm ${
                            dueCount > 0
                              ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                              : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                          }`}
                        >
                          Review
                        </button>
                        <button
                          onClick={() => handleDeleteDeck(deck.id, deck.title)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-red-400 hover:bg-slate-800 transition-colors"
                          title="Delete deck"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ─── VIEW 2: ACTIVE 3D CARD FLIP PLAYER ───────────────── */}
      {view === 'player' && (
        <div className="max-w-2xl mx-auto space-y-6">
          {sessionCompleted ? (
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 text-center space-y-5 shadow-2xl animate-in zoom-in-95">
              <div className="w-16 h-16 rounded-2xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center mx-auto">
                <Award size={36} />
              </div>
              <div className="space-y-1">
                <h2 className="text-2xl font-black text-white">Review Session Complete!</h2>
                <p className="text-xs text-slate-400">
                  You reviewed {reviewCards.length} flashcards with SM-2 spaced interval calibration.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 inline-block font-mono">
                <span className="text-xs text-slate-400 uppercase tracking-wider block">XP Earned</span>
                <span className="text-2xl font-black text-amber-400">+{sessionXp} XP</span>
              </div>

              <div>
                <button
                  onClick={() => { setView('decks'); fetchDecks(); }}
                  className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow-lg shadow-blue-900/30"
                >
                  Return to Decks
                </button>
              </div>
            </div>
          ) : currentCard ? (
            <div className="space-y-5">
              {/* Progress Bar & Header */}
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span className="font-mono">
                  Card {currentIndex + 1} of {reviewCards.length}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-300 font-mono text-[10px]">
                  {currentCard.deck_title}
                </span>
              </div>
              <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                <div
                  className="bg-blue-500 h-full rounded-full transition-all duration-300"
                  style={{ width: `${((currentIndex + 1) / reviewCards.length) * 100}%` }}
                />
              </div>

              {/* 3D Flip Card Container */}
              <div
                onClick={() => setIsFlipped(prev => !prev)}
                className="cursor-pointer min-h-[300px] bg-slate-900 border-2 border-slate-800 hover:border-slate-700 rounded-3xl p-8 flex flex-col justify-between shadow-2xl relative select-none transition-all group"
              >
                <div className="flex items-center justify-between text-xs text-slate-500 font-mono">
                  <span className="uppercase tracking-wider font-bold">
                    {isFlipped ? '💡 Back / Solution' : '❓ Front / Question'}
                  </span>
                  <span className="text-[11px] text-slate-400 group-hover:text-blue-400 transition-colors">
                    Click or press Space to {isFlipped ? 'view prompt' : 'reveal'}
                  </span>
                </div>

                <div className="py-8 text-center text-slate-100 text-base md:text-lg leading-relaxed flex items-center justify-center flex-1">
                  {!isFlipped ? (
                    <div className="prose prose-invert max-w-none text-white font-medium">
                      <ReactMarkdown remarkPlugins={[remarkMath]} rehypePlugins={[rehypeKatex]}>
                        {currentCard.front}
                      </ReactMarkdown>
                    </div>
                  ) : (
                    <div className="prose prose-invert max-w-none text-emerald-300 font-medium">
                      <ReactMarkdown remarkPlugins={[remarkMath]} rehypePlugins={[rehypeKatex]}>
                        {currentCard.back}
                      </ReactMarkdown>
                    </div>
                  )}
                </div>

                {/* Hint Toggle */}
                {currentCard.hint && !isFlipped && (
                  <div className="pt-4 border-t border-slate-800/80 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); setShowHint(prev => !prev); }}
                      className="text-xs text-amber-400 hover:text-amber-300 flex items-center gap-1.5"
                    >
                      <HelpCircle size={14} /> {showHint ? 'Hide Hint' : 'Show Hint'}
                    </button>
                    {showHint && (
                      <span className="text-xs text-slate-400 italic">
                        {currentCard.hint}
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* SM-2 Grade Buttons */}
              <div className="space-y-2">
                <div className="text-center text-[11px] text-slate-500 font-mono">
                  {isFlipped ? 'How well did you recall this answer? (Press 1 - 4)' : 'Press Spacebar to flip card'}
                </div>

                {isFlipped && (
                  <div className="grid grid-cols-4 gap-2.5">
                    <button
                      onClick={() => handleGradeCard('again')}
                      disabled={grading}
                      className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 hover:bg-red-500 hover:text-white transition-all text-center flex flex-col items-center justify-center group"
                    >
                      <span className="text-xs font-bold">[1] Again</span>
                      <span className="text-[10px] text-red-400/80 group-hover:text-white/80 font-mono mt-0.5">1d</span>
                    </button>
                    <button
                      onClick={() => handleGradeCard('hard')}
                      disabled={grading}
                      className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 hover:bg-amber-500 hover:text-white transition-all text-center flex flex-col items-center justify-center group"
                    >
                      <span className="text-xs font-bold">[2] Hard</span>
                      <span className="text-[10px] text-amber-400/80 group-hover:text-white/80 font-mono mt-0.5">2d</span>
                    </button>
                    <button
                      onClick={() => handleGradeCard('good')}
                      disabled={grading}
                      className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 hover:bg-emerald-500 hover:text-white transition-all text-center flex flex-col items-center justify-center group"
                    >
                      <span className="text-xs font-bold">[3] Good</span>
                      <span className="text-[10px] text-emerald-400/80 group-hover:text-white/80 font-mono mt-0.5">4d+</span>
                    </button>
                    <button
                      onClick={() => handleGradeCard('easy')}
                      disabled={grading}
                      className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/30 text-blue-300 hover:bg-blue-500 hover:text-white transition-all text-center flex flex-col items-center justify-center group"
                    >
                      <span className="text-xs font-bold">[4] Easy</span>
                      <span className="text-[10px] text-blue-400/80 group-hover:text-white/80 font-mono mt-0.5">7d+</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          ) : null}
        </div>
      )}

      {/* ─── VIEW 3: DECK CARDS MANAGER ───────────────────────── */}
      {view === 'manager' && selectedDeck && (
        <div className="space-y-6">
          <div className="flex items-center justify-between bg-slate-900 border border-slate-800 rounded-2xl p-6">
            <div>
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                {selectedDeck.title}
                <span className="text-xs font-normal text-slate-400">({deckCards.length} cards)</span>
              </h2>
              {selectedDeck.description && (
                <p className="text-xs text-slate-400 mt-1">{selectedDeck.description}</p>
              )}
            </div>
            <button
              onClick={() => {
                setEditingCardId(null);
                setCardForm({ front: '', back: '', hint: '' });
                setShowCardModal(true);
              }}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold flex items-center gap-2"
            >
              <Plus size={16} /> Add Card
            </button>
          </div>

          {deckCardsLoading ? (
            <div className="py-12 text-center text-slate-400 flex items-center justify-center gap-2">
              <RefreshCw className="animate-spin text-blue-400" size={18} /> Loading cards...
            </div>
          ) : deckCards.length === 0 ? (
            <div className="py-12 text-center text-slate-500 bg-slate-900/40 border border-slate-800 rounded-2xl p-6">
              No cards in this deck yet. Click "Add Card" to create your first flashcard!
            </div>
          ) : (
            <div className="space-y-3">
              {deckCards.map((c, idx) => (
                <div
                  key={c.id}
                  className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-500 font-mono">#{idx + 1}</span>
                      <span className="text-sm font-semibold text-white truncate block">{c.front}</span>
                    </div>
                    <div className="text-xs text-emerald-400/90 truncate font-mono">
                      ↳ {c.back}
                    </div>
                  </div>

                  <div className="flex items-center gap-3 self-end sm:self-auto flex-shrink-0">
                    <span className="text-[10px] text-slate-500 font-mono">
                      Interval: {c.interval_days || 0}d
                    </span>
                    <button
                      onClick={() => {
                        setEditingCardId(c.id);
                        setCardForm({ front: c.front, back: c.back, hint: c.hint || '' });
                        setShowCardModal(true);
                      }}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
                    >
                      <Edit3 size={14} />
                    </button>
                    <button
                      onClick={() => handleDeleteCard(c.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-slate-800"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ─── MODAL: CREATE DECK ───────────────────────────────── */}
      {showDeckModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Layers size={18} className="text-blue-400" /> Create Flashcard Deck
              </h3>
              <button onClick={() => setShowDeckModal(false)} className="text-slate-400 hover:text-white">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateDeck} className="space-y-4 text-xs">
              <div>
                <label className="text-slate-300 font-semibold block mb-1">Deck Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Linear Algebra Key Theorems"
                  value={deckForm.title}
                  onChange={(e) => setDeckForm({ ...deckForm, title: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="text-slate-300 font-semibold block mb-1">Subject / Stream</label>
                <select
                  value={deckForm.subject}
                  onChange={(e) => setDeckForm({ ...deckForm, subject: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-blue-500"
                >
                  <option value="GATE DA">GATE DA (Data Science & AI)</option>
                  <option value="GATE CS">GATE CS (Computer Science)</option>
                  <option value="UPSC">UPSC Prelims</option>
                  <option value="Engineering Maths">Engineering Mathematics</option>
                  <option value="General">General</option>
                </select>
              </div>

              <div>
                <label className="text-slate-300 font-semibold block mb-1">Description (Optional)</label>
                <textarea
                  rows={2}
                  placeholder="Notes on scope or formulas covered..."
                  value={deckForm.description}
                  onChange={(e) => setDeckForm({ ...deckForm, description: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowDeckModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={deckSubmitting}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold disabled:opacity-50"
                >
                  {deckSubmitting ? 'Creating...' : 'Create Deck'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─── MODAL: CREATE / EDIT CARD ────────────────────────── */}
      {showCardModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Edit3 size={18} className="text-blue-400" /> {editingCardId ? 'Edit Flashcard' : 'Add Flashcard'}
              </h3>
              <button onClick={() => setShowCardModal(false)} className="text-slate-400 hover:text-white">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveCard} className="space-y-4 text-xs">
              <div>
                <label className="text-slate-300 font-semibold block mb-1">
                  Front (Question / Prompt) * <span className="text-slate-500 font-normal">Supports LaTeX equations</span>
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder="e.g. State Bayes' Theorem for events A and B"
                  value={cardForm.front}
                  onChange={(e) => setCardForm({ ...cardForm, front: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-white focus:outline-none focus:border-blue-500 font-mono text-xs"
                />
              </div>

              <div>
                <label className="text-slate-300 font-semibold block mb-1">
                  Back (Solution / Answer) * <span className="text-slate-500 font-normal">Supports LaTeX equations</span>
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder="e.g. P(A|B) = [P(B|A) * P(A)] / P(B)"
                  value={cardForm.back}
                  onChange={(e) => setCardForm({ ...cardForm, back: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-white focus:outline-none focus:border-blue-500 font-mono text-xs"
                />
              </div>

              <div>
                <label className="text-slate-300 font-semibold block mb-1">Hint (Optional)</label>
                <input
                  type="text"
                  placeholder="Brief memory trigger..."
                  value={cardForm.hint}
                  onChange={(e) => setCardForm({ ...cardForm, hint: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCardModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={cardSubmitting}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold disabled:opacity-50"
                >
                  {cardSubmitting ? 'Saving...' : 'Save Card'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─── MODAL: IMPORT FROM NOTES ───────────────────────── */}
      {showNoteImportModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-xl w-full p-6 shadow-2xl space-y-4 max-h-[85vh] flex flex-col animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
                  <Sparkles size={18} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">Import from Study Notes</h3>
                  <p className="text-xs text-slate-400">Extract flashcards into "{selectedDeck?.title}"</p>
                </div>
              </div>
              <button onClick={() => setShowNoteImportModal(false)} className="text-slate-400 hover:text-white">
                <X size={18} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-4 py-1 text-xs">
              <div className="space-y-1.5">
                <label className="text-slate-300 font-semibold block">Select Source Note</label>
                {availableNotes.length === 0 ? (
                  <p className="text-slate-500 text-xs py-2">No study notes available. Create notes first.</p>
                ) : (
                  <div className="flex gap-2">
                    <select
                      value={selectedImportNoteId}
                      onChange={(e) => setSelectedImportNoteId(e.target.value)}
                      className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-500 text-xs"
                    >
                      {availableNotes.map((n) => (
                        <option key={n.id} value={n.id}>
                          📝 {n.title} ({n.subject || 'General'})
                        </option>
                      ))}
                    </select>
                    <button
                      onClick={handleExtractFromSelectedNote}
                      disabled={noteExtracting || !selectedImportNoteId}
                      className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold disabled:opacity-50 flex items-center gap-1.5 shrink-0"
                    >
                      {noteExtracting ? <RefreshCw size={13} className="animate-spin" /> : <Sparkles size={13} />}
                      <span>Extract</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Extracted Candidates Preview */}
              {extractedCandidates.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-slate-800">
                  <div className="flex items-center justify-between text-slate-400 font-semibold">
                    <span>Extracted Cards Preview ({extractedCandidates.length})</span>
                    <span className="text-amber-400 text-[11px] font-mono">+25 XP upon import</span>
                  </div>
                  <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                    {extractedCandidates.map((c, i) => (
                      <div key={i} className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1 relative group">
                        <button
                          onClick={() => setExtractedCandidates(prev => prev.filter((_, idx) => idx !== i))}
                          className="absolute top-2 right-2 text-slate-500 hover:text-red-400 p-1"
                        >
                          <Trash2 size={12} />
                        </button>
                        <div className="font-semibold text-white pr-6 text-xs">{c.front}</div>
                        <div className="text-slate-400 font-mono text-[11px] whitespace-pre-wrap">{c.back}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-slate-800 flex justify-end gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setShowNoteImportModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold"
              >
                Close
              </button>
              {extractedCandidates.length > 0 && (
                <button
                  type="button"
                  onClick={handleSaveImportedCards}
                  disabled={savingExtracted}
                  className="px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold disabled:opacity-50 flex items-center gap-2"
                >
                  {savingExtracted ? 'Importing...' : `Add ${extractedCandidates.length} Cards to Deck`}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
