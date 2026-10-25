import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import ReactMarkdown from 'react-markdown';
import {
  FileText,
  Plus,
  Search,
  Pin,
  Trash2,
  Tag,
  Save,
  Check,
  Download,
  BookOpen,
  Sparkles,
  Columns,
  Eye,
  Edit3,
  X,
  Code,
  Hash,
  List,
  Bold,
  Italic,
  Quote,
  CheckSquare,
  AlertCircle,
  Layers,
  Loader2
} from 'lucide-react';

const COLOR_MAP = {
  default: { bg: 'bg-slate-900', border: 'border-slate-800', badge: 'bg-slate-800 text-slate-300', accent: 'text-slate-400' },
  blue: { bg: 'bg-blue-950/40', border: 'border-blue-800/40', badge: 'bg-blue-900/60 text-blue-300', accent: 'text-blue-400' },
  emerald: { bg: 'bg-emerald-950/40', border: 'border-emerald-800/40', badge: 'bg-emerald-900/60 text-emerald-300', accent: 'text-emerald-400' },
  amber: { bg: 'bg-amber-950/40', border: 'border-amber-800/40', badge: 'bg-amber-900/60 text-amber-300', accent: 'text-amber-400' },
  purple: { bg: 'bg-purple-950/40', border: 'border-purple-800/40', badge: 'bg-purple-900/60 text-purple-300', accent: 'text-purple-400' },
  rose: { bg: 'bg-rose-950/40', border: 'border-rose-800/40', badge: 'bg-rose-900/60 text-rose-300', accent: 'text-rose-400' }
};

const SYLLABUS_TOPICS = {
  'GATE DA': [
    { id: 'DA1', label: 'DA1: Probability and Statistics' },
    { id: 'DA2', label: 'DA2: Linear Algebra' },
    { id: 'DA3', label: 'DA3: Calculus and Optimization' },
    { id: 'DA4', label: 'DA4: Programming, DS and Algorithms' },
    { id: 'DA5', label: 'DA5: Database Management & Warehousing' },
    { id: 'DA6', label: 'DA6: Machine Learning' },
    { id: 'DA7', label: 'DA7: Artificial Intelligence' }
  ],
  'GATE CS': [
    { id: '1', label: 'CS1: Engineering Mathematics' },
    { id: '2', label: 'CS2: Digital Logic' },
    { id: '3', label: 'CS3: Computer Organization & Architecture' },
    { id: '4', label: 'CS4: Programming and Data Structures' },
    { id: '5', label: 'CS5: Algorithms' },
    { id: '6', label: 'CS6: Theory of Computation' },
    { id: '7', label: 'CS7: Compiler Design' },
    { id: '8', label: 'CS8: Operating System' },
    { id: '9', label: 'CS9: Databases' },
    { id: '10', label: 'CS10: Computer Networks' }
  ],
  'UPSC Prelims': [
    { id: 'GS1', label: 'GS1: Indian History & National Movement' },
    { id: 'GS2', label: 'GS2: Indian & World Geography' },
    { id: 'GS3', label: 'GS3: Indian Polity & Governance' },
    { id: 'GS4', label: 'GS4: Economic & Social Development' },
    { id: 'GS5', label: 'GS5: Environmental Ecology & Biodiversity' },
    { id: 'GS6', label: 'GS6: General Science & Tech' },
    { id: 'CSAT', label: 'CSAT: Aptitude & Reasoning' }
  ],
  'General': [
    { id: 'GEN_FORMULAS', label: 'Formula & Equation Bank' },
    { id: 'GEN_MISTAKES', label: 'PYQ Error & Mistake Log' },
    { id: 'GEN_STRATEGY', label: 'Exam Strategy & Time Allocation' }
  ]
};

export default function Notes() {
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedNoteId, setSelectedNoteId] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSubjectFilter, setSelectedSubjectFilter] = useState('ALL');
  const [selectedTagFilter, setSelectedTagFilter] = useState('');
  const [onlyPinned, setOnlyPinned] = useState(false);
  const [viewMode, setViewMode] = useState('split'); // 'split' | 'edit' | 'preview'
  const [saveStatus, setSaveStatus] = useState('saved'); // 'saved' | 'saving' | 'dirty'
  const [newTagInput, setNewTagInput] = useState('');
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [noteToDelete, setNoteToDelete] = useState(null);

  // Form State for active editing note
  const [activeNote, setActiveNote] = useState({
    id: null,
    title: '',
    content: '',
    subject: 'GATE DA',
    topic_id: 'DA1',
    tags: [],
    is_pinned: false,
    color: 'default'
  });

  // Flashcard Generation State
  const [showGenModal, setShowGenModal] = useState(false);
  const [genLoading, setGenLoading] = useState(false);
  const [generatedCards, setGeneratedCards] = useState([]);
  const [decks, setDecks] = useState([]);
  const [selectedDeckOption, setSelectedDeckOption] = useState('new');
  const [newDeckTitle, setNewDeckTitle] = useState('');
  const [savingCards, setSavingCards] = useState(false);
  const [genSuccessMsg, setGenSuccessMsg] = useState('');

  const autosaveTimerRef = useRef(null);

  const handleOpenFlashcardGen = async () => {
    if (!activeNote || !activeNote.id) return;
    setShowGenModal(true);
    setGenLoading(true);
    setGeneratedCards([]);
    setGenSuccessMsg('');
    setNewDeckTitle(`${activeNote.title || 'Note'} Flashcards`);

    try {
      const deckRes = await fetch('/api/flashcards/decks');
      if (deckRes.ok) {
        const deckData = await deckRes.json();
        setDecks(deckData);
        if (deckData.length > 0) {
          setSelectedDeckOption(String(deckData[0].id));
        } else {
          setSelectedDeckOption('new');
        }
      }

      const genRes = await fetch('/api/flashcards/generate-from-note', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ note_id: activeNote.id, save_immediately: false })
      });

      if (genRes.ok) {
        const data = await genRes.json();
        setGeneratedCards(data.flashcards || []);
      }
    } catch (e) {
      console.error('Error generating flashcards:', e);
    } finally {
      setGenLoading(false);
    }
  };

  const handleSaveGeneratedCards = async () => {
    if (generatedCards.length === 0) return;
    setSavingCards(true);
    try {
      let targetDeckId = selectedDeckOption;
      if (selectedDeckOption === 'new') {
        const createDeckRes = await fetch('/api/flashcards/decks', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: newDeckTitle.trim() || `${activeNote.title} Deck`,
            description: `Auto-generated from note "${activeNote.title}"`,
            subject: activeNote.subject || 'GATE DA',
            color: activeNote.color === 'default' ? 'blue' : activeNote.color
          })
        });
        if (!createDeckRes.ok) throw new Error('Failed to create new deck');
        const newDeck = await createDeckRes.json();
        targetDeckId = newDeck.id;
      }

      const batchRes = await fetch(`/api/flashcards/decks/${targetDeckId}/cards/batch`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cards: generatedCards })
      });

      if (batchRes.ok) {
        const resData = await batchRes.json();
        setGenSuccessMsg(`🎉 Successfully added ${resData.count} flashcards (+25 XP awarded)!`);
        setTimeout(() => {
          setShowGenModal(false);
          setGenSuccessMsg('');
        }, 1800);
      }
    } catch (e) {
      console.error('Failed to save flashcards:', e);
    } finally {
      setSavingCards(false);
    }
  };

  // Fetch notes from server
  const fetchNotes = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/notes');
      if (res.ok) {
        const data = await res.json();
        setNotes(data);
        if (data.length > 0 && selectedNoteId === null) {
          selectNote(data[0]);
        }
      }
    } catch (err) {
      console.error('Failed to load notes:', err);
    } finally {
      setLoading(false);
    }
  }, [selectedNoteId]);

  useEffect(() => {
    fetchNotes();
  }, [fetchNotes]);

  const selectNote = (note) => {
    if (autosaveTimerRef.current) {
      clearTimeout(autosaveTimerRef.current);
    }
    setSelectedNoteId(note.id);
    setActiveNote({
      id: note.id,
      title: note.title || '',
      content: note.content || '',
      subject: note.subject || 'GATE DA',
      topic_id: note.topic_id || 'DA1',
      tags: Array.isArray(note.tags) ? note.tags : [],
      is_pinned: !!note.is_pinned,
      color: note.color || 'default'
    });
    setSaveStatus('saved');
  };

  // Trigger Debounced Autosave
  const triggerAutosave = (updatedNote) => {
    setSaveStatus('dirty');
    if (autosaveTimerRef.current) {
      clearTimeout(autosaveTimerRef.current);
    }
    autosaveTimerRef.current = setTimeout(async () => {
      if (!updatedNote.id) return;
      setSaveStatus('saving');
      try {
        const res = await fetch(`/api/notes/${updatedNote.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(updatedNote)
        });
        if (res.ok) {
          const saved = await res.json();
          setNotes((prev) => prev.map((n) => (n.id === saved.id ? saved : n)));
          setSaveStatus('saved');
        } else {
          setSaveStatus('dirty');
        }
      } catch (err) {
        console.error('Autosave error:', err);
        setSaveStatus('dirty');
      }
    }, 800);
  };

  const handleFieldChange = (field, value) => {
    setActiveNote((prev) => {
      const updated = { ...prev, [field]: value };
      // If subject changed, adjust default topic_id
      if (field === 'subject' && SYLLABUS_TOPICS[value]?.length > 0) {
        updated.topic_id = SYLLABUS_TOPICS[value][0].id;
      }
      triggerAutosave(updated);
      return updated;
    });
  };

  // Create New Note
  const handleCreateNote = async (template = null) => {
    let initialTitle = 'Untitled Note';
    let initialContent = '';
    let initialSubject = 'GATE DA';
    let initialTopic = 'DA1';
    let initialTags = [];

    if (template === 'formulas') {
      initialTitle = 'Key Formulas & Theorems Cheatsheet';
      initialContent = `# Key Formulas & Theorems\n\n## 1. Primary Definitions\n- **Definition 1**:\n$$\\sum_{i=1}^{n} X_i = \\mu$$\n\n## 2. Common Identities\n- Identity A: \n- Identity B: \n\n## 3. High-Weightage Shortcuts\n- [ ] Memorize matrix inversion shortcut for $2\\times2$\n- [ ] Eigenvalues sum equal to matrix trace`;
      initialTags = ['Formulas', 'QuickReview'];
    } else if (template === 'mistakes') {
      initialTitle = 'PYQ Mistake Analysis & Fixes';
      initialContent = `# PYQ Mistake Analysis\n\n### Problem Context\n- **Exam Year**: GATE 2024\n- **Question Type**: NAT\n\n### Why I Got It Wrong\n- Misread condition on non-negative vs positive.\n- Forgot boundary check at $x = 0$.\n\n### Correct Resolution Steps\n1. Always verify endpoint conditions.\n2. Write out assumptions explicitly.`;
      initialTags = ['Mistakes', 'PYQs'];
    }

    try {
      const res = await fetch('/api/notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: initialTitle,
          content: initialContent,
          subject: initialSubject,
          topic_id: initialTopic,
          tags: initialTags,
          is_pinned: false,
          color: 'default'
        })
      });

      if (res.ok) {
        const created = await res.json();
        setNotes((prev) => [created, ...prev]);
        selectNote(created);
      }
    } catch (err) {
      console.error('Failed to create note:', err);
    }
  };

  // Delete Note
  const confirmDelete = async () => {
    if (!noteToDelete) return;
    try {
      const res = await fetch(`/api/notes/${noteToDelete.id}`, { method: 'DELETE' });
      if (res.ok) {
        const remaining = notes.filter((n) => n.id !== noteToDelete.id);
        setNotes(remaining);
        if (selectedNoteId === noteToDelete.id) {
          if (remaining.length > 0) {
            selectNote(remaining[0]);
          } else {
            setSelectedNoteId(null);
            setActiveNote({ id: null, title: '', content: '', subject: 'GATE DA', topic_id: '', tags: [], is_pinned: false, color: 'default' });
          }
        }
      }
    } catch (err) {
      console.error('Delete note failed:', err);
    } finally {
      setShowDeleteModal(false);
      setNoteToDelete(null);
    }
  };

  // Toggle Pin on Note Card
  const togglePin = async (e, note) => {
    e.stopPropagation();
    const newPinned = !note.is_pinned;
    try {
      const res = await fetch(`/api/notes/${note.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_pinned: newPinned })
      });
      if (res.ok) {
        const updated = await res.json();
        setNotes((prev) =>
          prev
            .map((n) => (n.id === updated.id ? updated : n))
            .sort((a, b) => (b.is_pinned ? 1 : 0) - (a.is_pinned ? 1 : 0))
        );
        if (selectedNoteId === note.id) {
          setActiveNote((prev) => ({ ...prev, is_pinned: newPinned }));
        }
      }
    } catch (err) {
      console.error('Pin toggle failed:', err);
    }
  };

  // Tag Handling
  const addTag = (e) => {
    if (e.key === 'Enter' && newTagInput.trim()) {
      e.preventDefault();
      const tagClean = newTagInput.trim().replace(/^#/, '');
      if (!activeNote.tags.includes(tagClean)) {
        const updatedTags = [...activeNote.tags, tagClean];
        handleFieldChange('tags', updatedTags);
      }
      setNewTagInput('');
    }
  };

  const removeTag = (tagToRemove) => {
    const updatedTags = activeNote.tags.filter((t) => t !== tagToRemove);
    handleFieldChange('tags', updatedTags);
  };

  // Quick Markdown Toolbar Helper
  const insertFormatting = (prefix, suffix = '') => {
    const textarea = document.getElementById('note-textarea-editor');
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const text = activeNote.content || '';
    const selectedText = text.substring(start, end) || 'text';
    const replacement = `${prefix}${selectedText}${suffix}`;

    const newContent = text.substring(0, start) + replacement + text.substring(end);
    handleFieldChange('content', newContent);

    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + prefix.length, start + prefix.length + selectedText.length);
    }, 0);
  };

  // Export current note
  const exportCurrentNote = () => {
    if (!activeNote.id) return;
    const element = document.createElement('a');
    const file = new Blob([activeNote.content], { type: 'text/markdown' });
    element.href = URL.createObjectURL(file);
    element.download = `${activeNote.title.replace(/[^a-zA-Z0-9_-]/g, '_') || 'note'}.md`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  // Filter Notes List
  const filteredNotes = useMemo(() => {
    return notes.filter((n) => {
      if (selectedSubjectFilter !== 'ALL' && n.subject !== selectedSubjectFilter) {
        return false;
      }
      if (onlyPinned && !n.is_pinned) {
        return false;
      }
      if (selectedTagFilter && (!Array.isArray(n.tags) || !n.tags.includes(selectedTagFilter))) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const inTitle = (n.title || '').toLowerCase().includes(q);
        const inContent = (n.content || '').toLowerCase().includes(q);
        if (!inTitle && !inContent) return false;
      }
      return true;
    });
  }, [notes, selectedSubjectFilter, onlyPinned, selectedTagFilter, searchQuery]);

  // Aggregate All Unique Tags
  const allUniqueTags = useMemo(() => {
    const tagSet = new Set();
    notes.forEach((n) => {
      if (Array.isArray(n.tags)) {
        n.tags.forEach((t) => tagSet.add(t));
      }
    });
    return Array.from(tagSet);
  }, [notes]);

  return (
    <div className="flex flex-col h-[calc(100vh-5rem)] md:h-[calc(100vh-3rem)] text-slate-100 overflow-hidden">
      {/* Top Banner / Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-violet-500/10 border border-violet-500/20 flex items-center justify-center text-violet-400">
            <BookOpen size={20} />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
              Study Notes & Knowledge Base
              <span className="text-xs px-2 py-0.5 rounded-full bg-violet-500/10 text-violet-400 border border-violet-500/20 font-medium">
                Phase 5.2
              </span>
            </h1>
            <p className="text-xs text-slate-400">
              {notes.length} note{notes.length === 1 ? '' : 's'} across GATE & UPSC topics
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => handleCreateNote()}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white font-semibold text-xs transition-all shadow-lg shadow-violet-500/20"
          >
            <Plus size={16} />
            <span>New Note</span>
          </button>
          <div className="relative group">
            <button
              onClick={() => handleCreateNote('formulas')}
              className="flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium transition-colors border border-slate-700"
              title="Create Cheatsheet template"
            >
              <Sparkles size={14} className="text-amber-400" />
              <span>Formulas</span>
            </button>
          </div>
          <button
            onClick={() => handleCreateNote('mistakes')}
            className="flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium transition-colors border border-slate-700"
            title="Create PYQ error log template"
          >
            <AlertCircle size={14} className="text-red-400" />
            <span>Mistake Log</span>
          </button>
        </div>
      </div>

      {/* Main Workspace: Left Note Navigator + Right Editor */}
      <div className="flex flex-1 overflow-hidden pt-3 gap-3">
        {/* Left Sidebar: Note List & Filters */}
        <div className="w-full md:w-80 lg:w-96 flex flex-col bg-slate-900/60 border border-slate-800/80 rounded-2xl overflow-hidden shrink-0">
          {/* Search & Subject Tabs */}
          <div className="p-3 border-b border-slate-800 space-y-2.5">
            <div className="relative">
              <Search size={15} className="absolute left-3 top-2.5 text-slate-500" />
              <input
                type="text"
                placeholder="Search notes or content..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 bg-slate-850 border border-slate-700/80 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-violet-500 transition-colors"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-2.5 text-slate-400 hover:text-white"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            {/* Subject Filters */}
            <div className="flex gap-1 overflow-x-auto pb-1 text-xs no-scrollbar">
              {['ALL', 'GATE DA', 'GATE CS', 'UPSC Prelims', 'General'].map((sub) => (
                <button
                  key={sub}
                  onClick={() => setSelectedSubjectFilter(sub)}
                  className={`px-2.5 py-1 rounded-lg font-medium whitespace-nowrap transition-colors ${
                    selectedSubjectFilter === sub
                      ? 'bg-violet-600 text-white'
                      : 'bg-slate-800/70 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {sub}
                </button>
              ))}
            </div>

            {/* Quick Filters: Pinned & Tags */}
            <div className="flex items-center justify-between text-xs pt-1">
              <button
                onClick={() => setOnlyPinned(!onlyPinned)}
                className={`flex items-center gap-1 px-2 py-0.5 rounded-md border transition-colors ${
                  onlyPinned
                    ? 'bg-amber-500/10 border-amber-500/30 text-amber-400'
                    : 'border-slate-800 text-slate-500 hover:text-slate-400'
                }`}
              >
                <Pin size={11} className={onlyPinned ? 'fill-amber-400' : ''} />
                <span>Pinned only</span>
              </button>

              {selectedTagFilter && (
                <button
                  onClick={() => setSelectedTagFilter('')}
                  className="flex items-center gap-1 text-[11px] text-violet-400 hover:text-violet-300"
                >
                  <span>#{selectedTagFilter}</span>
                  <X size={12} />
                </button>
              )}
            </div>

            {/* Tags Cloud if any */}
            {allUniqueTags.length > 0 && !selectedTagFilter && (
              <div className="flex flex-wrap gap-1 max-h-12 overflow-y-auto no-scrollbar pt-1">
                {allUniqueTags.slice(0, 6).map((t) => (
                  <button
                    key={t}
                    onClick={() => setSelectedTagFilter(t)}
                    className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 hover:text-violet-300 hover:bg-slate-750 transition-colors"
                  >
                    #{t}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Note Cards List */}
          <div className="flex-1 overflow-y-auto p-2 space-y-2">
            {loading ? (
              <div className="flex items-center justify-center py-12 text-slate-500 text-xs">
                Loading notes...
              </div>
            ) : filteredNotes.length === 0 ? (
              <div className="text-center py-12 px-4">
                <FileText size={32} className="mx-auto text-slate-600 mb-2" />
                <p className="text-xs text-slate-400 font-medium">No notes match filters</p>
                <p className="text-[11px] text-slate-500 mt-1">Create one or adjust your search.</p>
              </div>
            ) : (
              filteredNotes.map((note) => {
                const isSelected = selectedNoteId === note.id;
                const colorConfig = COLOR_MAP[note.color] || COLOR_MAP.default;

                return (
                  <div
                    key={note.id}
                    onClick={() => selectNote(note)}
                    className={`group relative p-3 rounded-xl border cursor-pointer transition-all ${
                      isSelected
                        ? 'bg-slate-800/90 border-violet-500 shadow-md ring-1 ring-violet-500/30'
                        : `${colorConfig.bg} ${colorConfig.border} hover:border-slate-700`
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3
                        className={`text-xs font-bold line-clamp-1 ${
                          isSelected ? 'text-white' : 'text-slate-200'
                        }`}
                      >
                        {note.title || 'Untitled Note'}
                      </h3>
                      <button
                        onClick={(e) => togglePin(e, note)}
                        className={`shrink-0 p-1 rounded-md transition-colors ${
                          note.is_pinned
                            ? 'text-amber-400'
                            : 'text-slate-600 group-hover:text-slate-400 hover:bg-slate-800'
                        }`}
                        title={note.is_pinned ? 'Unpin' : 'Pin to top'}
                      >
                        <Pin size={13} className={note.is_pinned ? 'fill-amber-400' : ''} />
                      </button>
                    </div>

                    <p className="text-[11px] text-slate-400 line-clamp-2 mt-1 font-sans">
                      {note.content ? note.content.replace(/[#*`$]/g, '') : 'No additional text...'}
                    </p>

                    <div className="flex flex-wrap items-center gap-1.5 mt-2.5">
                      {note.subject && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-mono">
                          {note.subject}
                        </span>
                      )}
                      {note.topic_id && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-violet-950/70 text-violet-300 font-mono">
                          {note.topic_id}
                        </span>
                      )}
                      {Array.isArray(note.tags) &&
                        note.tags.slice(0, 2).map((tg) => (
                          <span
                            key={tg}
                            className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800/80 text-slate-400 font-sans"
                          >
                            #{tg}
                          </span>
                        ))}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Editor & Preview Panel */}
        <div className="flex-1 flex flex-col bg-slate-900/60 border border-slate-800/80 rounded-2xl overflow-hidden">
          {selectedNoteId ? (
            <>
              {/* Note Header & Metadata Bar */}
              <div className="p-3 border-b border-slate-800 space-y-3 shrink-0 bg-slate-950/30">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <input
                    type="text"
                    value={activeNote.title}
                    onChange={(e) => handleFieldChange('title', e.target.value)}
                    placeholder="Note Title..."
                    className="flex-1 min-w-[200px] text-base font-bold bg-transparent border-none text-white focus:outline-none placeholder-slate-600"
                  />

                  {/* Actions & Status */}
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-[11px] flex items-center gap-1 font-mono ${
                        saveStatus === 'saved'
                          ? 'text-emerald-400'
                          : saveStatus === 'saving'
                          ? 'text-amber-400'
                          : 'text-slate-500'
                      }`}
                    >
                      {saveStatus === 'saved' && <Check size={12} />}
                      {saveStatus === 'saving' && 'Saving...'}
                      {saveStatus === 'saved' && 'Saved'}
                      {saveStatus === 'dirty' && 'Unsaved changes'}
                    </span>

                    {/* View Modes */}
                    <div className="flex items-center p-0.5 bg-slate-800 rounded-lg border border-slate-700/80">
                      <button
                        onClick={() => setViewMode('edit')}
                        className={`p-1.5 rounded-md text-xs transition-colors ${
                          viewMode === 'edit' ? 'bg-violet-600 text-white' : 'text-slate-400 hover:text-slate-200'
                        }`}
                        title="Edit Mode"
                      >
                        <Edit3 size={14} />
                      </button>
                      <button
                        onClick={() => setViewMode('split')}
                        className={`p-1.5 rounded-md text-xs transition-colors ${
                          viewMode === 'split' ? 'bg-violet-600 text-white' : 'text-slate-400 hover:text-slate-200'
                        }`}
                        title="Split Live Preview"
                      >
                        <Columns size={14} />
                      </button>
                      <button
                        onClick={() => setViewMode('preview')}
                        className={`p-1.5 rounded-md text-xs transition-colors ${
                          viewMode === 'preview' ? 'bg-violet-600 text-white' : 'text-slate-400 hover:text-slate-200'
                        }`}
                        title="Rendered Markdown Preview"
                      >
                        <Eye size={14} />
                      </button>
                    </div>

                    <button
                      onClick={handleOpenFlashcardGen}
                      className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30 text-xs font-semibold transition-all shadow-sm"
                      title="Auto-generate Active Recall Flashcards from this note"
                    >
                      <Layers size={14} />
                      <span className="hidden sm:inline">Flashcards</span>
                    </button>

                    <button
                      onClick={exportCurrentNote}
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
                      title="Download as Markdown (.md)"
                    >
                      <Download size={14} />
                    </button>

                    <button
                      onClick={() => {
                        setNoteToDelete(activeNote);
                        setShowDeleteModal(true);
                      }}
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-red-500/20 text-slate-400 hover:text-red-400 transition-colors"
                      title="Delete Note"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                {/* Subject, Topic, Color & Tags Row */}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {/* Subject selector */}
                  <select
                    value={activeNote.subject}
                    onChange={(e) => handleFieldChange('subject', e.target.value)}
                    className="px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700 text-xs text-white focus:outline-none focus:border-violet-500"
                  >
                    <option value="GATE DA">GATE DA</option>
                    <option value="GATE CS">GATE CS</option>
                    <option value="UPSC Prelims">UPSC Prelims</option>
                    <option value="General">General / Strategy</option>
                  </select>

                  {/* Topic Selector */}
                  <select
                    value={activeNote.topic_id || ''}
                    onChange={(e) => handleFieldChange('topic_id', e.target.value)}
                    className="px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700 text-xs text-slate-300 focus:outline-none focus:border-violet-500 max-w-[200px]"
                  >
                    <option value="">No Topic Linked</option>
                    {(SYLLABUS_TOPICS[activeNote.subject] || []).map((top) => (
                      <option key={top.id} value={top.id}>
                        {top.label}
                      </option>
                    ))}
                  </select>

                  {/* Color Selector */}
                  <div className="flex items-center gap-1 pl-2">
                    {Object.keys(COLOR_MAP).map((cKey) => (
                      <button
                        key={cKey}
                        onClick={() => handleFieldChange('color', cKey)}
                        className={`w-4 h-4 rounded-full border transition-all ${
                          cKey === 'default'
                            ? 'bg-slate-700 border-slate-500'
                            : cKey === 'blue'
                            ? 'bg-blue-500 border-blue-400'
                            : cKey === 'emerald'
                            ? 'bg-emerald-500 border-emerald-400'
                            : cKey === 'amber'
                            ? 'bg-amber-500 border-amber-400'
                            : cKey === 'purple'
                            ? 'bg-purple-500 border-purple-400'
                            : 'bg-rose-500 border-rose-400'
                        } ${activeNote.color === cKey ? 'ring-2 ring-white scale-110' : 'opacity-70 hover:opacity-100'}`}
                        title={cKey}
                      />
                    ))}
                  </div>

                  {/* Pin Toggle */}
                  <button
                    onClick={() => handleFieldChange('is_pinned', !activeNote.is_pinned)}
                    className={`flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs font-medium ml-auto transition-colors ${
                      activeNote.is_pinned
                        ? 'bg-amber-500/10 border-amber-500/40 text-amber-400'
                        : 'border-slate-800 text-slate-400 hover:bg-slate-800'
                    }`}
                  >
                    <Pin size={12} className={activeNote.is_pinned ? 'fill-amber-400' : ''} />
                    <span>{activeNote.is_pinned ? 'Pinned' : 'Pin'}</span>
                  </button>
                </div>

                {/* Tags input bar */}
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <Tag size={13} className="text-slate-500 mr-1" />
                  {activeNote.tags.map((tg) => (
                    <span
                      key={tg}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 text-[11px] font-sans border border-slate-700"
                    >
                      #{tg}
                      <button onClick={() => removeTag(tg)} className="hover:text-red-400">
                        <X size={10} />
                      </button>
                    </span>
                  ))}
                  <input
                    type="text"
                    placeholder="Add tag + Enter..."
                    value={newTagInput}
                    onChange={(e) => setNewTagInput(e.target.value)}
                    onKeyDown={addTag}
                    className="bg-transparent border-none text-[11px] text-slate-300 placeholder-slate-600 focus:outline-none w-28"
                  />
                </div>
              </div>

              {/* Markdown Toolbar (visible in Edit & Split modes) */}
              {viewMode !== 'preview' && (
                <div className="flex items-center gap-1 px-3 py-1.5 border-b border-slate-800 bg-slate-900/40 overflow-x-auto no-scrollbar">
                  <button
                    onClick={() => insertFormatting('# ')}
                    className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white text-xs font-bold"
                    title="Heading 1"
                  >
                    H1
                  </button>
                  <button
                    onClick={() => insertFormatting('## ')}
                    className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white text-xs font-bold"
                    title="Heading 2"
                  >
                    H2
                  </button>
                  <div className="w-[1px] h-3.5 bg-slate-800 mx-1" />
                  <button
                    onClick={() => insertFormatting('**', '**')}
                    className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white"
                    title="Bold"
                  >
                    <Bold size={13} />
                  </button>
                  <button
                    onClick={() => insertFormatting('*', '*')}
                    className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white"
                    title="Italic"
                  >
                    <Italic size={13} />
                  </button>
                  <button
                    onClick={() => insertFormatting('- ')}
                    className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white"
                    title="Bullet List"
                  >
                    <List size={13} />
                  </button>
                  <button
                    onClick={() => insertFormatting('- [ ] ')}
                    className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white"
                    title="Task Checklist"
                  >
                    <CheckSquare size={13} />
                  </button>
                  <div className="w-[1px] h-3.5 bg-slate-800 mx-1" />
                  <button
                    onClick={() => insertFormatting('`', '`')}
                    className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white"
                    title="Inline Code"
                  >
                    <Code size={13} />
                  </button>
                  <button
                    onClick={() => insertFormatting('$$\n', '\n$$')}
                    className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white font-mono text-xs"
                    title="LaTeX Formula Block ($$...$$)"
                  >
                    fx
                  </button>
                  <button
                    onClick={() => insertFormatting('> ')}
                    className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white"
                    title="Quote"
                  >
                    <Quote size={13} />
                  </button>
                </div>
              )}

              {/* Editor / Live Preview Body */}
              <div className="flex-1 flex overflow-hidden">
                {/* Editor textarea */}
                {(viewMode === 'edit' || viewMode === 'split') && (
                  <div className={`flex-1 p-4 overflow-y-auto ${viewMode === 'split' ? 'border-r border-slate-800' : ''}`}>
                    <textarea
                      id="note-textarea-editor"
                      value={activeNote.content}
                      onChange={(e) => handleFieldChange('content', e.target.value)}
                      placeholder="Write your study notes using Markdown and LaTeX formulas... (e.g. $$E = mc^2$$)"
                      className="w-full h-full min-h-[300px] bg-transparent text-slate-200 placeholder-slate-600 font-mono text-xs sm:text-sm leading-relaxed resize-none focus:outline-none"
                    />
                  </div>
                )}

                {/* Rendered Markdown Preview */}
                {(viewMode === 'preview' || viewMode === 'split') && (
                  <div className="flex-1 p-6 overflow-y-auto bg-slate-950/20 prose prose-invert prose-sm max-w-none">
                    {activeNote.content ? (
                      <ReactMarkdown
                        components={{
                          h1: ({ ...props }) => <h1 className="text-xl font-bold text-white border-b border-slate-800 pb-2 mb-3" {...props} />,
                          h2: ({ ...props }) => <h2 className="text-base font-bold text-violet-300 mt-4 mb-2" {...props} />,
                          h3: ({ ...props }) => <h3 className="text-sm font-semibold text-slate-200 mt-3 mb-1" {...props} />,
                          p: ({ ...props }) => <p className="text-xs sm:text-sm text-slate-300 leading-relaxed mb-3" {...props} />,
                          ul: ({ ...props }) => <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm text-slate-300 mb-3" {...props} />,
                          ol: ({ ...props }) => <ol className="list-decimal pl-5 space-y-1 text-xs sm:text-sm text-slate-300 mb-3" {...props} />,
                          li: ({ ...props }) => <li className="text-xs sm:text-sm text-slate-300" {...props} />,
                          code: ({ inline, ...props }) =>
                            inline ? (
                              <code className="px-1.5 py-0.5 rounded bg-slate-800 text-violet-300 font-mono text-xs" {...props} />
                            ) : (
                              <pre className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono text-slate-200 overflow-x-auto my-2" {...props} />
                            ),
                          blockquote: ({ ...props }) => (
                            <blockquote className="border-l-4 border-violet-500 pl-3 italic text-slate-400 my-2" {...props} />
                          ),
                          table: ({ ...props }) => (
                            <div className="overflow-x-auto my-3">
                              <table className="min-w-full divide-y divide-slate-800 text-xs text-left" {...props} />
                            </div>
                          ),
                          th: ({ ...props }) => <th className="px-3 py-2 bg-slate-800 text-white font-semibold" {...props} />,
                          td: ({ ...props }) => <td className="px-3 py-2 border-t border-slate-800/80 text-slate-300" {...props} />
                        }}
                      >
                        {activeNote.content}
                      </ReactMarkdown>
                    ) : (
                      <div className="flex flex-col items-center justify-center h-full text-slate-500 text-xs">
                        <Edit3 size={24} className="mb-2 opacity-50" />
                        <p>Live Markdown Preview will appear here as you type.</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
              <div className="w-16 h-16 rounded-2xl bg-violet-500/10 border border-violet-500/20 flex items-center justify-center text-violet-400 mb-4">
                <BookOpen size={28} />
              </div>
              <h2 className="text-lg font-bold text-white mb-1">Your Personal Knowledge Base</h2>
              <p className="text-xs text-slate-400 max-w-sm mb-6">
                Create structured notes, formula sheets, and error logs directly linked to GATE and UPSC subjects.
              </p>
              <div className="flex flex-wrap gap-2 justify-center">
                <button
                  onClick={() => handleCreateNote()}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold shadow-lg shadow-violet-500/20 transition-all"
                >
                  <Plus size={15} />
                  <span>Blank Note</span>
                </button>
                <button
                  onClick={() => handleCreateNote('formulas')}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium border border-slate-700 transition-colors"
                >
                  <Sparkles size={14} className="text-amber-400" />
                  <span>Formula Cheatsheet</span>
                </button>
                <button
                  onClick={() => handleCreateNote('mistakes')}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium border border-slate-700 transition-colors"
                >
                  <AlertCircle size={14} className="text-red-400" />
                  <span>PYQ Mistake Log</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 max-w-sm w-full shadow-2xl text-center">
            <div className="w-12 h-12 rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center mx-auto mb-4 text-red-400">
              <Trash2 size={24} />
            </div>
            <h3 className="text-base font-bold text-white mb-1">Delete this note?</h3>
            <p className="text-xs text-slate-400 mb-5">
              "{noteToDelete?.title || 'Untitled'}" will be permanently removed.
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setShowDeleteModal(false)}
                className="flex-1 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                className="flex-1 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-semibold transition-colors shadow-lg shadow-red-500/20"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Flashcard Auto-Generation Modal */}
      {showGenModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 max-w-2xl w-full max-h-[85vh] flex flex-col shadow-2xl">
            {/* Modal Header */}
            <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-800">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
                  <Layers size={20} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    Flashcard Generator
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 font-semibold">
                      AI + Active Recall
                    </span>
                  </h3>
                  <p className="text-xs text-slate-400 line-clamp-1">
                    Extracted from: "{activeNote?.title || 'Current Note'}"
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowGenModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto py-4 space-y-4">
              {genLoading ? (
                <div className="py-16 text-center">
                  <Loader2 size={32} className="animate-spin text-amber-400 mx-auto mb-3" />
                  <p className="text-sm font-semibold text-white">Analyzing Note Structure...</p>
                  <p className="text-xs text-slate-400 mt-1">
                    Extracting mathematical formulas, definitions, and key revision theorems.
                  </p>
                </div>
              ) : genSuccessMsg ? (
                <div className="py-12 text-center bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-6">
                  <div className="text-3xl mb-2">🎉</div>
                  <h4 className="text-base font-bold text-emerald-400 mb-1">{genSuccessMsg}</h4>
                  <p className="text-xs text-slate-400">Your deck is ready for active recall review!</p>
                </div>
              ) : generatedCards.length === 0 ? (
                <div className="py-12 text-center text-slate-400">
                  <AlertCircle size={32} className="mx-auto text-amber-500/60 mb-2" />
                  <p className="text-sm font-semibold text-white">No flashcard patterns found</p>
                  <p className="text-xs text-slate-400 max-w-sm mx-auto mt-1">
                    Add definitions like <span className="text-slate-300 font-mono">**Concept**: Description</span> or LaTeX equations like <span className="text-slate-300 font-mono">$$formula$$</span> to your note.
                  </p>
                </div>
              ) : (
                <>
                  {/* Deck Target Selector */}
                  <div className="p-3.5 bg-slate-950/60 rounded-xl border border-slate-800 space-y-2">
                    <label className="text-xs font-semibold text-slate-300 flex items-center justify-between">
                      <span>Target Flashcard Deck</span>
                      <span className="text-[11px] text-amber-400 font-mono">
                        {generatedCards.length} cards extracted
                      </span>
                    </label>
                    <select
                      value={selectedDeckOption}
                      onChange={(e) => setSelectedDeckOption(e.target.value)}
                      className="w-full bg-slate-800 border border-slate-700 text-white rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-amber-500"
                    >
                      <option value="new">➕ Create New Deck from this Note</option>
                      {decks.map((d) => (
                        <option key={d.id} value={d.id}>
                          📚 {d.title} ({d.total_cards || 0} cards)
                        </option>
                      ))}
                    </select>

                    {selectedDeckOption === 'new' && (
                      <input
                        type="text"
                        value={newDeckTitle}
                        onChange={(e) => setNewDeckTitle(e.target.value)}
                        placeholder="New Deck Title..."
                        className="w-full bg-slate-800/80 border border-slate-700 text-white rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:border-amber-500"
                      />
                    )}
                  </div>

                  {/* Card Previews */}
                  <div className="space-y-2.5">
                    <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider px-1">
                      Preview Generated Cards
                    </div>
                    {generatedCards.map((c, idx) => (
                      <div
                        key={idx}
                        className="p-3 rounded-xl bg-slate-800/60 border border-slate-700/60 relative group"
                      >
                        <button
                          onClick={() => setGeneratedCards(prev => prev.filter((_, i) => i !== idx))}
                          className="absolute top-2.5 right-2.5 p-1 rounded-md text-slate-500 hover:text-red-400 hover:bg-slate-700/60 transition-colors"
                          title="Remove this card"
                        >
                          <Trash2 size={13} />
                        </button>
                        <div className="text-[11px] font-bold text-amber-400 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                          <span>Card {idx + 1}</span>
                          {c.hint && (
                            <span className="text-[10px] text-slate-500 lowercase font-normal italic">
                              · hint: {c.hint}
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-white font-medium mb-1.5 pr-6 font-sans">
                          {c.front}
                        </div>
                        <div className="text-xs text-slate-300 bg-slate-900/80 p-2 rounded-lg border border-slate-800/80 font-mono whitespace-pre-wrap">
                          {c.back}
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* Modal Footer */}
            <div className="pt-4 border-t border-slate-800 flex items-center justify-end gap-2 shrink-0">
              <button
                onClick={() => setShowGenModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium transition-colors"
              >
                Close
              </button>
              {generatedCards.length > 0 && !genSuccessMsg && (
                <button
                  onClick={handleSaveGeneratedCards}
                  disabled={savingCards}
                  className="flex items-center gap-2 px-5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white text-xs font-bold transition-all shadow-lg shadow-amber-500/20 disabled:opacity-60"
                >
                  {savingCards ? <Loader2 size={14} className="animate-spin" /> : <Layers size={14} />}
                  <span>Save {generatedCards.length} Cards (+25 XP)</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
