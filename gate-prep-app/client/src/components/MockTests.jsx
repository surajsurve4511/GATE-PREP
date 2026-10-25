import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Clock, CheckCircle2, XCircle, AlertCircle, Bookmark, ChevronRight,
  ChevronLeft, RotateCcw, BarChart3, Award, FileText, CheckSquare,
  HelpCircle, ArrowLeft, Play, Sparkles, Filter, PieChart, TrendingUp,
  SlidersHorizontal, Check, RefreshCw, X, ShieldAlert, Zap
} from 'lucide-react';

// GATE Question Statuses
const STATUS = {
  NOT_VISITED: 'NOT_VISITED',
  NOT_ANSWERED: 'NOT_ANSWERED',
  ANSWERED: 'ANSWERED',
  MARKED_FOR_REVIEW: 'MARKED_FOR_REVIEW',
  ANSWERED_MARKED_FOR_REVIEW: 'ANSWERED_MARKED_FOR_REVIEW'
};

const STATUS_CONFIG = {
  ANSWERED: {
    label: 'Answered',
    bg: 'bg-emerald-600',
    text: 'text-white',
    border: 'border-emerald-500',
    indicator: 'bg-emerald-500'
  },
  NOT_ANSWERED: {
    label: 'Not Answered',
    bg: 'bg-red-600',
    text: 'text-white',
    border: 'border-red-500',
    indicator: 'bg-red-500'
  },
  NOT_VISITED: {
    label: 'Not Visited',
    bg: 'bg-slate-800',
    text: 'text-slate-300',
    border: 'border-slate-700',
    indicator: 'bg-slate-700'
  },
  MARKED_FOR_REVIEW: {
    label: 'Marked for Review',
    bg: 'bg-purple-600',
    text: 'text-white',
    border: 'border-purple-500',
    indicator: 'bg-purple-500'
  },
  ANSWERED_MARKED_FOR_REVIEW: {
    label: 'Answered & Marked for Review',
    bg: 'bg-purple-600',
    text: 'text-white',
    border: 'border-purple-500',
    badge: 'bg-emerald-400',
    indicator: 'bg-purple-500'
  }
};

export default function MockTests() {
  const [view, setView] = useState('catalog'); // 'catalog' | 'exam' | 'scorecard' | 'analytics'
  const [tests, setTests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedStream, setSelectedStream] = useState('ALL');
  
  // Custom Quiz Drawer State
  const [showCustomModal, setShowCustomModal] = useState(false);
  const [customForm, setCustomForm] = useState({
    title: 'Custom Practice Quiz',
    stream: 'GATE DA',
    subject: 'All Subjects',
    count: 10,
    difficulty: 'All'
  });
  const [customLoading, setCustomLoading] = useState(false);

  // Exam Player State
  const [activeTest, setActiveTest] = useState(null);
  const [attemptId, setAttemptId] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState({}); // { [qId]: user_answer }
  const [statuses, setStatuses] = useState({}); // { [qId]: STATUS }
  const [timeSpent, setTimeSpent] = useState({}); // { [qId]: seconds }
  const [secondsRemaining, setSecondsRemaining] = useState(0);
  const [totalSeconds, setTotalSeconds] = useState(0);
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Scorecard / Review State
  const [scorecard, setScorecard] = useState(null);
  const [solutionFilter, setSolutionFilter] = useState('ALL'); // 'ALL' | 'CORRECT' | 'INCORRECT' | 'UNATTEMPTED'
  
  // Analytics State
  const [analyticsData, setAnalyticsData] = useState(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);

  // Timer Ref
  const timerRef = useRef(null);

  // Fetch Test Catalog
  const fetchTests = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch('/api/tests');
      if (!res.ok) throw new Error('Failed to load tests');
      const data = await res.json();
      setTests(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Fetch tests error:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTests();
  }, [fetchTests]);

  // Fetch Analytics
  const fetchAnalytics = async () => {
    try {
      setAnalyticsLoading(true);
      const res = await fetch('/api/tests/analytics');
      if (res.ok) {
        const data = await res.json();
        setAnalyticsData(data);
      }
    } catch (err) {
      console.error('Analytics error:', err);
    } finally {
      setAnalyticsLoading(false);
    }
  };

  // Start Test Attempt
  const handleStartTest = async (testId) => {
    try {
      setLoading(true);
      const res = await fetch(`/api/tests/${testId}/start`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      if (!res.ok) throw new Error('Failed to start test');
      const data = await res.json();

      setActiveTest(data.test);
      setAttemptId(data.attempt_id);
      setQuestions(data.questions || []);
      setCurrentIndex(0);

      // Initialize statuses
      const initStatuses = {};
      const initAnswers = {};
      const initTimes = {};
      data.questions.forEach((q, idx) => {
        initStatuses[q.id] = idx === 0 ? STATUS.NOT_ANSWERED : STATUS.NOT_VISITED;
        initAnswers[q.id] = q.question_type === 'MSQ' ? [] : '';
        initTimes[q.id] = 0;
      });
      setStatuses(initStatuses);
      setAnswers(initAnswers);
      setTimeSpent(initTimes);

      const durationSecs = (data.test.duration_minutes || 60) * 60;
      setSecondsRemaining(durationSecs);
      setTotalSeconds(durationSecs);
      setView('exam');
    } catch (err) {
      alert('Error starting test: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  // Create Custom Quiz
  const handleCreateCustom = async () => {
    try {
      setCustomLoading(true);
      const res = await fetch('/api/tests/custom', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(customForm)
      });
      if (!res.ok) throw new Error('Failed to create custom quiz');
      const newTest = await res.json();
      setShowCustomModal(false);
      await fetchTests();
      handleStartTest(newTest.id);
    } catch (err) {
      alert('Error creating quiz: ' + err.message);
    } finally {
      setCustomLoading(false);
    }
  };

  // 1-Click Weak Area Drill
  const [drillLoading, setDrillLoading] = useState(false);
  const handleStartWeakAreaDrill = async (count = 10) => {
    try {
      setDrillLoading(true);
      const res = await fetch('/api/tests/drill/weak-areas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ count, stream: selectedStream === 'ALL' ? 'GATE DA' : selectedStream })
      });
      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Failed to generate weak-area drill');
      }
      const data = await res.json();
      await fetchTests();
      handleStartTest(data.test.id);
    } catch (err) {
      alert('Error generating drill: ' + err.message);
    } finally {
      setDrillLoading(false);
    }
  };

  // Timer Countdown in Exam
  useEffect(() => {
    if (view !== 'exam') {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }

    timerRef.current = setInterval(() => {
      setSecondsRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(timerRef.current);
          handleAutoSubmit();
          return 0;
        }
        return prev - 1;
      });

      // Track time on current question
      if (questions[currentIndex]) {
        const currentQId = questions[currentIndex].id;
        setTimeSpent((prev) => ({
          ...prev,
          [currentQId]: (prev[currentQId] || 0) + 1
        }));
      }
    }, 1000);

    return () => clearInterval(timerRef.current);
  }, [view, currentIndex, questions]);

  // Exam Player Question Navigation & State Handling
  const currentQ = questions[currentIndex];

  const navigateToQuestion = (targetIdx) => {
    if (targetIdx === currentIndex || targetIdx < 0 || targetIdx >= questions.length) return;

    // Update current question status if it was NOT_VISITED
    const currentQId = currentQ?.id;
    if (currentQId && statuses[currentQId] === STATUS.NOT_VISITED) {
      setStatuses((prev) => ({ ...prev, [currentQId]: STATUS.NOT_ANSWERED }));
    }

    // Set target question to NOT_ANSWERED if previously NOT_VISITED
    const targetQId = questions[targetIdx]?.id;
    if (targetQId && statuses[targetQId] === STATUS.NOT_VISITED) {
      setStatuses((prev) => ({ ...prev, [targetQId]: STATUS.NOT_ANSWERED }));
    }

    setCurrentIndex(targetIdx);
  };

  const handleSaveAndNext = () => {
    if (!currentQ) return;
    const currentAns = answers[currentQ.id];
    const hasAnswer = currentAns !== undefined && currentAns !== null && (Array.isArray(currentAns) ? currentAns.length > 0 : String(currentAns).trim() !== '');

    setStatuses((prev) => ({
      ...prev,
      [currentQ.id]: hasAnswer ? STATUS.ANSWERED : STATUS.NOT_ANSWERED
    }));

    if (currentIndex < questions.length - 1) {
      navigateToQuestion(currentIndex + 1);
    }
  };

  const handleClearResponse = () => {
    if (!currentQ) return;
    setAnswers((prev) => ({
      ...prev,
      [currentQ.id]: currentQ.question_type === 'MSQ' ? [] : ''
    }));
    setStatuses((prev) => ({
      ...prev,
      [currentQ.id]: STATUS.NOT_ANSWERED
    }));
  };

  const handleMarkForReviewAndNext = () => {
    if (!currentQ) return;
    const currentAns = answers[currentQ.id];
    const hasAnswer = currentAns !== undefined && currentAns !== null && (Array.isArray(currentAns) ? currentAns.length > 0 : String(currentAns).trim() !== '');

    setStatuses((prev) => ({
      ...prev,
      [currentQ.id]: hasAnswer ? STATUS.ANSWERED_MARKED_FOR_REVIEW : STATUS.MARKED_FOR_REVIEW
    }));

    if (currentIndex < questions.length - 1) {
      navigateToQuestion(currentIndex + 1);
    }
  };

  // Submit Test
  const handleSubmitExam = async () => {
    try {
      setSubmitting(true);
      const timeTakenSec = totalSeconds - secondsRemaining;
      
      const payloadAnswers = questions.map((q) => {
        let val = answers[q.id];
        let selectedOption = null;
        if (Array.isArray(val)) {
          selectedOption = val;
        } else if (val !== undefined && val !== null && String(val).trim() !== '') {
          selectedOption = q.question_type === 'NAT' ? (isNaN(Number(val)) ? val : Number(val)) : String(val);
        }
        return {
          question_id: q.id,
          selected_option: selectedOption,
          user_answer: Array.isArray(val) ? val.sort().join(',') : (val !== undefined && val !== null ? String(val) : ''),
          status: statuses[q.id] || STATUS.NOT_VISITED,
          time_spent_seconds: timeSpent[q.id] || 0
        };
      });

      const res = await fetch(`/api/tests/attempts/${attemptId}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          time_taken_seconds: timeTakenSec,
          duration_seconds: timeTakenSec,
          answers: payloadAnswers
        })
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || 'Submission failed');
      }

      // Fetch the full review & solutions so report card is completely generated
      const revRes = await fetch(`/api/tests/attempts/${attemptId}/review`);
      if (revRes.ok) {
        const revData = await revRes.json();
        setScorecard(revData);
      } else {
        const submitData = await res.json();
        setScorecard(submitData);
      }

      setShowSubmitModal(false);
      setView('scorecard');
      fetchTests(); // Refresh catalog scores
    } catch (err) {
      alert('Error submitting test: ' + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleAutoSubmit = () => {
    alert('Time has expired! Submitting your test automatically.');
    handleSubmitExam();
  };

  // View Past Attempt Review
  const handleViewReview = async (attId) => {
    try {
      setLoading(true);
      const res = await fetch(`/api/tests/attempts/${attId}/review`);
      if (!res.ok) throw new Error('Failed to load review');
      const data = await res.json();
      setScorecard(data);
      setView('scorecard');
    } catch (err) {
      alert('Error loading review: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  // Format Time Helper
  const formatTime = (secs) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  // Status counts for Exam Palette & Submit Modal
  const statusCounts = Object.values(statuses).reduce((acc, st) => {
    acc[st] = (acc[st] || 0) + 1;
    return acc;
  }, {});

  // Filtered Catalog
  const filteredTests = tests.filter((t) => {
    if (selectedStream === 'ALL') return true;
    return t.stream === selectedStream || t.category === selectedStream;
  });

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* ─── TOP HEADER / TABS ─────────────────────────────────── */}
      {view !== 'exam' && (
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-5">
          <div>
            <h1 className="text-3xl font-black text-white tracking-tight flex items-center gap-3">
              <span className="p-2.5 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-500/20">
                <CheckSquare size={24} />
              </span>
              GATE & UPSC CBT Mock Test Series
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Authentic Computer-Based Test simulation with GATE scoring (MCQ -0.33, MSQ all-or-nothing, NAT range)
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => { setView('catalog'); fetchTests(); }}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
                view === 'catalog'
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
                  : 'bg-slate-900 border border-slate-800 text-slate-300 hover:bg-slate-800'
              }`}
            >
              Test Catalog
            </button>
            <button
              onClick={() => { setView('analytics'); fetchAnalytics(); }}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all flex items-center gap-1.5 ${
                view === 'analytics'
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
                  : 'bg-slate-900 border border-slate-800 text-slate-300 hover:bg-slate-800'
              }`}
            >
              <TrendingUp size={16} /> Analytics
            </button>
            <button
              onClick={() => handleStartWeakAreaDrill(10)}
              disabled={drillLoading}
              className="px-4 py-2 rounded-lg text-sm font-semibold bg-gradient-to-r from-rose-600 to-amber-600 text-white shadow-md shadow-rose-500/20 hover:brightness-110 flex items-center gap-1.5 active:scale-95 disabled:opacity-50"
              title="Auto-generates a drill from questions you previously missed or weak topics"
            >
              <Sparkles size={16} className={drillLoading ? "animate-spin" : ""} />
              {drillLoading ? "Generating Drill..." : "⚡ Weak-Area Drill"}
            </button>
            <button
              onClick={() => setShowCustomModal(true)}
              className="px-4 py-2 rounded-lg text-sm font-semibold bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-500/20 hover:brightness-110 flex items-center gap-1.5"
            >
              <Zap size={16} /> Custom Quiz
            </button>
          </div>
        </div>
      )}

      {/* ─── VIEW 1: TEST CATALOG ──────────────────────────────── */}
      {view === 'catalog' && (
        <div className="space-y-6">
          {/* Weak-Area Drill Quick Card */}
          <div className="p-4 rounded-2xl bg-gradient-to-r from-rose-950/40 via-slate-900 to-amber-950/40 border border-rose-500/30 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400">
                <Sparkles className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  Targeted Weak-Area Drill Engine
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30 uppercase">
                    Adaptive
                  </span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Automatically extracts questions you missed or left unattempted in past full mocks for targeted recall.
                </p>
              </div>
            </div>
            <button
              onClick={() => handleStartWeakAreaDrill(10)}
              disabled={drillLoading}
              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-500 hover:to-amber-500 text-white font-bold text-xs flex items-center gap-2 shadow-lg shadow-rose-900/40 transition-all self-start sm:self-auto active:scale-95 disabled:opacity-50"
            >
              <Sparkles className={`w-4 h-4 ${drillLoading ? 'animate-spin' : ''}`} />
              <span>{drillLoading ? 'Assembling Drill...' : 'Start 10-Q Weak Area Drill'}</span>
            </button>
          </div>

          {/* Quick Metrics Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Available Mocks</span>
              <div className="text-2xl font-bold text-white mt-1">{tests.length}</div>
            </div>
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">GATE DA Full Mocks</span>
              <div className="text-2xl font-bold text-violet-400 mt-1">
                {tests.filter((t) => t.stream === 'GATE DA').length}
              </div>
            </div>
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">GATE CS Tests</span>
              <div className="text-2xl font-bold text-emerald-400 mt-1">
                {tests.filter((t) => t.stream === 'GATE CS').length}
              </div>
            </div>
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Custom Quizzes Taken</span>
              <div className="text-2xl font-bold text-amber-400 mt-1">
                {tests.filter((t) => t.category === 'CUSTOM' && t.attempt_count > 0).length}
              </div>
            </div>
          </div>

          {/* Filter Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2">
            {['ALL', 'GATE DA', 'GATE CS', 'CUSTOM'].map((stream) => (
              <button
                key={stream}
                onClick={() => setSelectedStream(stream)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider transition-all ${
                  selectedStream === stream
                    ? 'bg-blue-500 text-white'
                    : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
                }`}
              >
                {stream === 'ALL' ? 'All Tests' : stream}
              </button>
            ))}
          </div>

          {/* Test Cards Grid */}
          {loading ? (
            <div className="text-center py-20 text-slate-400 flex items-center justify-center gap-3">
              <RefreshCw className="animate-spin" size={20} /> Loading test catalog...
            </div>
          ) : filteredTests.length === 0 ? (
            <div className="text-center py-16 bg-slate-900/50 border border-slate-800 rounded-2xl">
              <FileText className="mx-auto text-slate-600 mb-3" size={40} />
              <h3 className="text-lg font-bold text-slate-300">No mock tests found</h3>
              <p className="text-sm text-slate-500 mt-1">Generate a custom quiz to start practicing instantly!</p>
              <button
                onClick={() => setShowCustomModal(true)}
                className="mt-4 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-sm font-semibold inline-flex items-center gap-2"
              >
                <Zap size={16} /> Create Custom Quiz
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredTests.map((test) => (
                <div
                  key={test.id}
                  className="bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-2xl p-5 flex flex-col justify-between transition-all hover:shadow-xl group"
                >
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <span className={`px-2.5 py-1 rounded-md text-[10px] font-black uppercase tracking-wider ${
                        test.stream === 'GATE DA' ? 'bg-violet-500/10 text-violet-400 border border-violet-500/20' :
                        test.stream === 'GATE CS' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                        'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                      }`}>
                        {test.stream || 'GENERAL'}
                      </span>
                      <span className="text-xs text-slate-500 font-medium capitalize">
                        {test.difficulty || 'Medium'}
                      </span>
                    </div>

                    <h3 className="text-lg font-bold text-white group-hover:text-blue-400 transition-colors line-clamp-1">
                      {test.title}
                    </h3>
                    <p className="text-xs text-slate-400 mt-1.5 line-clamp-2 leading-relaxed">
                      {test.description || 'Comprehensive exam-pattern practice test.'}
                    </p>

                    <div className="grid grid-cols-3 gap-2 mt-4 pt-4 border-t border-slate-800 text-center">
                      <div>
                        <div className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Duration</div>
                        <div className="text-xs font-bold text-slate-300 mt-0.5">{test.duration_minutes}m</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Questions</div>
                        <div className="text-xs font-bold text-slate-300 mt-0.5">{test.total_questions || 10} Qs</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Marks</div>
                        <div className="text-xs font-bold text-slate-300 mt-0.5">{test.total_marks || 10} M</div>
                      </div>
                    </div>

                    {test.best_score !== null && test.best_score !== undefined && (
                      <div className="mt-3 py-1.5 px-3 bg-slate-950/60 rounded-lg flex items-center justify-between text-xs border border-slate-800/80">
                        <span className="text-slate-400">Your Best Score:</span>
                        <span className="font-bold text-emerald-400">{test.best_score} / {test.total_marks}</span>
                      </div>
                    )}
                  </div>

                  <div className="mt-5 flex gap-2">
                    <button
                      onClick={() => handleStartTest(test.id)}
                      className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-sm font-bold shadow-md shadow-blue-600/20 flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
                    >
                      <Play size={15} /> Start Exam
                    </button>
                    {test.last_attempt_id && (
                      <button
                        onClick={() => handleViewReview(test.last_attempt_id)}
                        className="px-3.5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold border border-slate-700"
                        title="View Solutions"
                      >
                        Solutions
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ─── VIEW 2: AUTHENTIC GATE CBT EXAM PLAYER ────────────── */}
      {view === 'exam' && currentQ && (
        <div className="space-y-4 select-none">
          {/* Exam Header */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-col md:flex-row items-center justify-between gap-4 shadow-xl">
            <div className="flex items-center gap-3">
              <span className="px-3 py-1 rounded-md bg-blue-500/10 text-blue-400 border border-blue-500/20 text-xs font-black uppercase">
                {activeTest?.stream}
              </span>
              <div>
                <h2 className="text-base font-black text-white line-clamp-1">{activeTest?.title}</h2>
                <div className="text-xs text-slate-400">Computer Based Test (CBT) Interface</div>
              </div>
            </div>

            {/* Countdown Timer with Alert */}
            <div className="flex items-center gap-4">
              <div className={`flex items-center gap-2 px-4 py-2 rounded-xl border font-mono text-lg font-black transition-all ${
                secondsRemaining < 300
                  ? 'bg-red-500/20 text-red-400 border-red-500/40 animate-pulse'
                  : 'bg-slate-950 text-emerald-400 border-slate-800 shadow-inner'
              }`}>
                <Clock size={18} />
                <span>{formatTime(secondsRemaining)}</span>
              </div>

              <button
                onClick={() => setShowSubmitModal(true)}
                className="px-5 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-xs uppercase tracking-wider shadow-lg shadow-red-600/20 transition-all active:scale-95"
              >
                Submit Exam
              </button>
            </div>
          </div>

          {/* Main Exam Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 items-start">
            {/* Left: Question Area (3 Cols) */}
            <div className="lg:col-span-3 bg-slate-900 border border-slate-800 rounded-2xl flex flex-col min-h-[580px] shadow-xl overflow-hidden">
              {/* Question Header Bar */}
              <div className="px-6 py-3.5 bg-slate-950/80 border-b border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="text-sm font-black text-white">
                    Question {currentIndex + 1} of {questions.length}
                  </span>
                  <span className={`px-2 py-0.5 rounded text-[11px] font-black uppercase ${
                    currentQ.question_type === 'MCQ' ? 'bg-blue-500/10 text-blue-400 border border-blue-500/30' :
                    currentQ.question_type === 'MSQ' ? 'bg-purple-500/10 text-purple-400 border border-purple-500/30' :
                    'bg-amber-500/10 text-amber-400 border border-amber-500/30'
                  }`}>
                    {currentQ.question_type}
                  </span>
                  <span className="text-xs text-slate-400">
                    Subject: <strong className="text-slate-300">{currentQ.subject || 'General'}</strong>
                  </span>
                </div>

                <div className="text-xs flex items-center gap-2 font-mono">
                  <span className="text-emerald-400 font-bold">+{currentQ.marks || 1}</span>
                  <span className="text-slate-500">|</span>
                  <span className="text-red-400 font-bold">
                    -{currentQ.question_type === 'MCQ' ? (currentQ.negative_marks || 0.33) : 0}
                  </span>
                </div>
              </div>

              {/* Question Content */}
              <div className="p-6 flex-1 space-y-6 overflow-y-auto">
                <div className="text-base text-slate-100 font-medium leading-relaxed whitespace-pre-line">
                  {currentQ.question_text}
                </div>

                {/* Question Inputs by Type */}
                <div className="pt-2">
                  {/* TYPE A: MCQ (Radio buttons) */}
                  {currentQ.question_type === 'MCQ' && (
                    <div className="space-y-3">
                      {(currentQ.options || []).map((opt, oIdx) => {
                        const optKey = typeof opt === 'object' && opt !== null ? (opt.id || opt.key || String.fromCharCode(65 + oIdx)) : String.fromCharCode(65 + oIdx);
                        const optText = typeof opt === 'object' && opt !== null ? (opt.text ?? opt.value ?? opt.label ?? '') : String(opt);
                        const isSelected = answers[currentQ.id] === optKey;

                        return (
                          <div
                            key={optKey}
                            onClick={() => setAnswers({ ...answers, [currentQ.id]: optKey })}
                            className={`p-3.5 rounded-xl border flex items-center gap-3.5 cursor-pointer transition-all ${
                              isSelected
                                ? 'bg-blue-600/15 border-blue-500 text-white shadow-md shadow-blue-500/5'
                                : 'bg-slate-950/60 border-slate-800 text-slate-300 hover:border-slate-700 hover:bg-slate-950'
                            }`}
                          >
                            <div className={`w-6 h-6 rounded-full border flex items-center justify-center font-bold text-xs ${
                              isSelected ? 'border-blue-400 bg-blue-600 text-white' : 'border-slate-700 bg-slate-900 text-slate-400'
                            }`}>
                              {optKey}
                            </div>
                            <span className="text-sm font-medium leading-normal flex-1">{optText}</span>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* TYPE B: MSQ (Multiple Select Checkboxes) */}
                  {currentQ.question_type === 'MSQ' && (
                    <div className="space-y-3">
                      <div className="text-xs text-purple-400 font-bold uppercase tracking-wider mb-2">
                        ★ Select one or more options (no partial marks)
                      </div>
                      {(currentQ.options || []).map((opt, oIdx) => {
                        const optKey = typeof opt === 'object' && opt !== null ? (opt.id || opt.key || String.fromCharCode(65 + oIdx)) : String.fromCharCode(65 + oIdx);
                        const optText = typeof opt === 'object' && opt !== null ? (opt.text ?? opt.value ?? opt.label ?? '') : String(opt);
                        const currentArr = Array.isArray(answers[currentQ.id]) ? answers[currentQ.id] : [];
                        const isSelected = currentArr.includes(optKey);

                        const toggleMsq = () => {
                          const nextArr = isSelected
                            ? currentArr.filter((k) => k !== optKey)
                            : [...currentArr, optKey];
                          setAnswers({ ...answers, [currentQ.id]: nextArr });
                        };

                        return (
                          <div
                            key={optKey}
                            onClick={toggleMsq}
                            className={`p-3.5 rounded-xl border flex items-center gap-3.5 cursor-pointer transition-all ${
                              isSelected
                                ? 'bg-purple-600/15 border-purple-500 text-white shadow-md shadow-purple-500/5'
                                : 'bg-slate-950/60 border-slate-800 text-slate-300 hover:border-slate-700 hover:bg-slate-950'
                            }`}
                          >
                            <div className={`w-6 h-6 rounded-md border flex items-center justify-center font-bold text-xs ${
                              isSelected ? 'border-purple-400 bg-purple-600 text-white' : 'border-slate-700 bg-slate-900 text-slate-400'
                            }`}>
                              {isSelected ? <Check size={14} /> : optKey}
                            </div>
                            <span className="text-sm font-medium leading-normal flex-1">{optText}</span>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* TYPE C: NAT (Numerical Keypad Input) */}
                  {currentQ.question_type === 'NAT' && (
                    <div className="space-y-4 max-w-sm">
                      <div className="text-xs text-amber-400 font-bold uppercase tracking-wider">
                        ★ Numerical Answer Type (Use Virtual Keypad or Keyboard)
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={answers[currentQ.id] || ''}
                          onChange={(e) => setAnswers({ ...answers, [currentQ.id]: e.target.value })}
                          placeholder="Enter numerical value"
                          className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-lg font-mono text-white text-center focus:outline-none focus:border-amber-500"
                        />
                      </div>

                      {/* Virtual Keypad */}
                      <div className="grid grid-cols-3 gap-2 pt-2 bg-slate-950 p-3 rounded-xl border border-slate-800 font-mono">
                        {['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', '-'].map((key) => (
                          <button
                            key={key}
                            type="button"
                            onClick={() => {
                              const curr = String(answers[currentQ.id] || '');
                              setAnswers({ ...answers, [currentQ.id]: curr + key });
                            }}
                            className="p-3 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-lg border border-slate-800 text-sm active:scale-95"
                          >
                            {key}
                          </button>
                        ))}
                        <button
                          type="button"
                          onClick={() => {
                            const curr = String(answers[currentQ.id] || '');
                            setAnswers({ ...answers, [currentQ.id]: curr.slice(0, -1) });
                          }}
                          className="p-3 bg-slate-800 hover:bg-slate-700 text-amber-400 font-bold rounded-lg col-span-1 text-xs"
                        >
                          BKSP
                        </button>
                        <button
                          type="button"
                          onClick={() => setAnswers({ ...answers, [currentQ.id]: '' })}
                          className="p-3 bg-slate-800 hover:bg-slate-700 text-red-400 font-bold rounded-lg col-span-2 text-xs"
                        >
                          CLEAR
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Bottom Action Bar */}
              <div className="p-4 bg-slate-950/80 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleMarkForReviewAndNext}
                    className="px-4 py-2.5 rounded-xl bg-purple-600/10 hover:bg-purple-600/20 text-purple-400 border border-purple-500/30 text-xs font-bold uppercase tracking-wider transition-all"
                  >
                    Mark for Review & Next
                  </button>
                  <button
                    onClick={handleClearResponse}
                    className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold uppercase tracking-wider border border-slate-700 transition-all"
                  >
                    Clear Response
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    disabled={currentIndex === 0}
                    onClick={() => navigateToQuestion(currentIndex - 1)}
                    className="px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 disabled:opacity-40 text-xs font-bold"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <button
                    onClick={handleSaveAndNext}
                    className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold uppercase tracking-wider shadow-md shadow-emerald-600/20 transition-all active:scale-95"
                  >
                    Save & Next
                  </button>
                </div>
              </div>
            </div>

            {/* Right: Question Palette (1 Col) */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-xl space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 border-b border-slate-800 pb-2">
                Question Palette
              </h3>

              {/* Palette Legend */}
              <div className="space-y-1.5 text-[11px]">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-slate-300">
                    <span className="w-3.5 h-3.5 rounded bg-emerald-600 border border-emerald-500 inline-block" /> Answered
                  </span>
                  <span className="font-bold text-white font-mono">{statusCounts[STATUS.ANSWERED] || 0}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-slate-300">
                    <span className="w-3.5 h-3.5 rounded bg-red-600 border border-red-500 inline-block" /> Not Answered
                  </span>
                  <span className="font-bold text-white font-mono">{statusCounts[STATUS.NOT_ANSWERED] || 0}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-slate-300">
                    <span className="w-3.5 h-3.5 rounded bg-slate-800 border border-slate-700 inline-block" /> Not Visited
                  </span>
                  <span className="font-bold text-white font-mono">{statusCounts[STATUS.NOT_VISITED] || 0}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-slate-300">
                    <span className="w-3.5 h-3.5 rounded bg-purple-600 border border-purple-500 inline-block" /> Marked for Review
                  </span>
                  <span className="font-bold text-white font-mono">{statusCounts[STATUS.MARKED_FOR_REVIEW] || 0}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-slate-300">
                    <span className="w-3.5 h-3.5 rounded bg-purple-600 border border-purple-500 relative inline-block">
                      <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-emerald-400" />
                    </span> Answered & Marked
                  </span>
                  <span className="font-bold text-white font-mono">{statusCounts[STATUS.ANSWERED_MARKED_FOR_REVIEW] || 0}</span>
                </div>
              </div>

              {/* Question Buttons Matrix */}
              <div className="border-t border-slate-800 pt-3">
                <div className="grid grid-cols-5 gap-2 max-h-[360px] overflow-y-auto pr-1">
                  {questions.map((q, idx) => {
                    const st = statuses[q.id] || STATUS.NOT_VISITED;
                    const cfg = STATUS_CONFIG[st];
                    const isCurrent = idx === currentIndex;

                    return (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() => navigateToQuestion(idx)}
                        className={`h-9 rounded-lg font-mono font-bold text-xs flex items-center justify-center relative transition-all border ${
                          cfg.bg
                        } ${cfg.text} ${cfg.border} ${
                          isCurrent ? 'ring-2 ring-blue-400 scale-105 z-10' : 'hover:opacity-90'
                        }`}
                      >
                        {idx + 1}
                        {st === STATUS.ANSWERED_MARKED_FOR_REVIEW && (
                          <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-emerald-400" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Exam Submit Confirmation Modal */}
          {showSubmitModal && (
            <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-5 animate-in fade-in zoom-in-95">
                <div className="text-center">
                  <div className="w-12 h-12 rounded-full bg-blue-500/10 text-blue-400 flex items-center justify-center mx-auto mb-3">
                    <Award size={26} />
                  </div>
                  <h3 className="text-xl font-bold text-white">Submit Exam Confirmation</h3>
                  <p className="text-xs text-slate-400 mt-1">Review your summary before final submission.</p>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs bg-slate-950 p-4 rounded-xl border border-slate-800">
                  <div className="flex justify-between p-1.5">
                    <span className="text-slate-400">Answered:</span>
                    <strong className="text-emerald-400 font-mono">
                      {(statusCounts[STATUS.ANSWERED] || 0) + (statusCounts[STATUS.ANSWERED_MARKED_FOR_REVIEW] || 0)}
                    </strong>
                  </div>
                  <div className="flex justify-between p-1.5">
                    <span className="text-slate-400">Not Answered:</span>
                    <strong className="text-red-400 font-mono">{statusCounts[STATUS.NOT_ANSWERED] || 0}</strong>
                  </div>
                  <div className="flex justify-between p-1.5">
                    <span className="text-slate-400">Marked for Review:</span>
                    <strong className="text-purple-400 font-mono">{statusCounts[STATUS.MARKED_FOR_REVIEW] || 0}</strong>
                  </div>
                  <div className="flex justify-between p-1.5">
                    <span className="text-slate-400">Not Visited:</span>
                    <strong className="text-slate-500 font-mono">{statusCounts[STATUS.NOT_VISITED] || 0}</strong>
                  </div>
                </div>

                <div className="flex gap-3">
                  <button
                    disabled={submitting}
                    onClick={() => setShowSubmitModal(false)}
                    className="flex-1 py-2.5 rounded-xl bg-slate-800 text-slate-300 font-bold text-xs uppercase"
                  >
                    Resume Exam
                  </button>
                  <button
                    disabled={submitting}
                    onClick={handleSubmitExam}
                    className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs uppercase shadow-lg shadow-emerald-600/20"
                  >
                    {submitting ? 'Submitting...' : 'Yes, Submit'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ─── VIEW 3: SCORECARD & DETAILED SOLUTIONS ────────────── */}
      {view === 'scorecard' && scorecard && (
        <div className="space-y-6">
          <button
            onClick={() => { setView('catalog'); setScorecard(null); }}
            className="flex items-center gap-2 text-sm text-slate-400 hover:text-white transition-colors"
          >
            <ArrowLeft size={16} /> Back to Test Catalog
          </button>

          {/* Top Score Summary Banner */}
          <div className="bg-gradient-to-r from-blue-900/40 via-indigo-900/30 to-slate-900 border border-blue-500/30 rounded-2xl p-6 shadow-xl">
            <div className="flex flex-col md:flex-row items-center justify-between gap-6">
              <div>
                <span className="px-3 py-1 rounded-md bg-blue-500/20 text-blue-300 text-xs font-bold uppercase tracking-wider">
                  Test Performance Report
                </span>
                <h2 className="text-2xl font-black text-white mt-2">
                  {scorecard.test?.title || scorecard.attempt?.test_title || 'Exam Scorecard'}
                </h2>
                <p className="text-xs text-slate-300 mt-1">
                  Completed in {Math.round((scorecard.attempt?.time_taken_seconds || scorecard.duration_seconds || 0) / 60)} minutes
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 w-full md:w-auto">
                <div className="bg-slate-950/80 border border-slate-800 p-3.5 rounded-xl text-center">
                  <div className="text-[10px] text-slate-400 uppercase font-bold">Total Score</div>
                  <div className="text-2xl font-black text-emerald-400 font-mono mt-0.5">
                    {scorecard.attempt?.score ?? scorecard.score ?? 0}{' '}
                    <span className="text-xs text-slate-500 font-normal">
                      / {scorecard.test?.total_marks ?? scorecard.total_marks ?? scorecard.attempt?.total_marks ?? 0}
                    </span>
                  </div>
                </div>
                <div className="bg-slate-950/80 border border-slate-800 p-3.5 rounded-xl text-center">
                  <div className="text-[10px] text-slate-400 uppercase font-bold">Accuracy</div>
                  <div className="text-2xl font-black text-blue-400 font-mono mt-0.5">
                    {scorecard.attempt?.accuracy_percent ?? scorecard.attempt?.accuracy ?? scorecard.accuracy ?? 0}%
                  </div>
                </div>
                <div className="bg-slate-950/80 border border-slate-800 p-3.5 rounded-xl text-center">
                  <div className="text-[10px] text-slate-400 uppercase font-bold">Correct / Total</div>
                  <div className="text-2xl font-black text-purple-400 font-mono mt-0.5">
                    {(scorecard.answers || scorecard.questions || []).filter((a) => a.is_correct).length} /{' '}
                    {(scorecard.answers || scorecard.questions || []).length || scorecard.attempt?.total_questions || 0}
                  </div>
                </div>
                <div className="bg-slate-950/80 border border-slate-800 p-3.5 rounded-xl text-center">
                  <div className="text-[10px] text-slate-400 uppercase font-bold">Negative Deducted</div>
                  <div className="text-2xl font-black text-red-400 font-mono mt-0.5">
                    -{Math.abs(scorecard.negative_deducted ?? scorecard.attempt?.negative_marks ?? scorecard.negative_marks ?? 0).toFixed(2)}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Topic Performance Diagnostics */}
          {scorecard.topic_breakdown && (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg space-y-4">
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
                <TrendingUp size={16} className="text-blue-400" /> Topic Performance Diagnostics
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {(Array.isArray(scorecard.topic_breakdown)
                  ? scorecard.topic_breakdown
                  : Object.entries(scorecard.topic_breakdown).map(([k, v]) => ({ topic: v.topic || k, ...v }))
                ).map((data, idx) => {
                  const topicName = data.topic || `Topic ${idx + 1}`;
                  const acc = Math.round(data.accuracy || 0);
                  const isStrong = acc >= 70;
                  const isWeak = acc < 50;

                  return (
                    <div key={topicName} className="p-3.5 bg-slate-950 rounded-xl border border-slate-800/80 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-white line-clamp-1">{topicName}</span>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                          isStrong ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30' :
                          isWeak ? 'bg-red-500/10 text-red-400 border border-red-500/30' :
                          'bg-amber-500/10 text-amber-400 border border-amber-500/30'
                        }`}>
                          {isStrong ? 'Strong' : isWeak ? 'Weak' : 'Moderate'}
                        </span>
                      </div>
                      <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${isStrong ? 'bg-emerald-500' : isWeak ? 'bg-red-500' : 'bg-amber-500'}`}
                          style={{ width: `${acc}%` }}
                        />
                      </div>
                      <div className="flex justify-between text-[11px] text-slate-400 font-mono">
                        <span>{data.correct || 0}/{data.total || data.total_questions || data.attempted || 0} Correct</span>
                        <span>{acc}%</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Question-by-Question Solution Review */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">Question Solutions & Explanations</h3>

              {/* Solution Filters */}
              <div className="flex gap-1.5 bg-slate-900 p-1 rounded-xl border border-slate-800 text-xs">
                {['ALL', 'CORRECT', 'INCORRECT', 'UNATTEMPTED'].map((flt) => (
                  <button
                    key={flt}
                    onClick={() => setSolutionFilter(flt)}
                    className={`px-3 py-1 rounded-lg font-bold transition-all ${
                      solutionFilter === flt ? 'bg-blue-600 text-white shadow' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {flt}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              {(scorecard.answers || scorecard.questions || [])
                .filter((ans) => {
                  const hasUserAns = ans.user_answer !== undefined && ans.user_answer !== null && String(ans.user_answer).trim() !== '';
                  if (solutionFilter === 'CORRECT') return ans.is_correct;
                  if (solutionFilter === 'INCORRECT') return !ans.is_correct && hasUserAns;
                  if (solutionFilter === 'UNATTEMPTED') return !hasUserAns;
                  return true;
                })
                .map((ans, idx) => (
                  <div
                    key={ans.question_id || ans.id || idx}
                    className={`bg-slate-900 border rounded-2xl p-5 shadow-lg space-y-4 ${
                      ans.is_correct
                        ? 'border-emerald-500/30'
                        : ans.user_answer && String(ans.user_answer).trim() !== ''
                        ? 'border-red-500/30'
                        : 'border-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
                      <div className="flex items-center gap-2.5">
                        <span className="font-bold text-white text-sm">Question {idx + 1}</span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-800 text-slate-300">
                          {ans.question_type || ans.type || 'MCQ'}
                        </span>
                        <span className="text-xs text-slate-400">
                          {ans.topic && `(${ans.topic})`}
                        </span>
                      </div>

                      <div className="flex items-center gap-3">
                        <span className="text-xs font-mono font-bold">
                          {ans.is_correct ? (
                            <span className="text-emerald-400">+{ans.marks_awarded ?? ans.marks ?? 1} Marks</span>
                          ) : ans.user_answer && String(ans.user_answer).trim() !== '' ? (
                            <span className="text-red-400">-{Math.abs(ans.marks_awarded ?? ans.negative_marks ?? 0)} Marks</span>
                          ) : (
                            <span className="text-slate-500">0 Marks</span>
                          )}
                        </span>
                      </div>
                    </div>

                    <div className="text-sm text-slate-200 leading-relaxed whitespace-pre-line">
                      {ans.question_text}
                    </div>

                    {/* Options list if available */}
                    {Array.isArray(ans.options) && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                        {ans.options.map((opt, oIdx) => {
                          const optKey = typeof opt === 'object' && opt !== null ? (opt.id || opt.key || String.fromCharCode(65 + oIdx)) : String.fromCharCode(65 + oIdx);
                          const optText = typeof opt === 'object' && opt !== null ? (opt.text ?? opt.value ?? opt.label ?? '') : String(opt);
                          
                          const correctTokens = Array.isArray(ans.correct_answer)
                            ? ans.correct_answer.map(String)
                            : String(ans.correct_answer ?? '').split(',').map((s) => s.trim());
                          const isCorrectPick = correctTokens.includes(optKey);

                          const userTokens = Array.isArray(ans.user_answer)
                            ? ans.user_answer.map(String)
                            : String(ans.user_answer ?? '').split(',').map((s) => s.trim());
                          const isUserPick = userTokens.includes(optKey);

                          return (
                            <div
                              key={optKey}
                              className={`p-2.5 rounded-lg border flex items-center gap-2 ${
                                isCorrectPick
                                  ? 'bg-emerald-500/10 border-emerald-500 text-emerald-300 font-semibold'
                                  : isUserPick
                                  ? 'bg-red-500/10 border-red-500 text-red-300 font-semibold'
                                  : 'bg-slate-950/40 border-slate-800 text-slate-400'
                              }`}
                            >
                              <span className="font-mono font-bold">({optKey})</span>
                              <span>{optText}</span>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Answers Summary */}
                    <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 text-xs grid grid-cols-1 sm:grid-cols-2 gap-2 font-mono">
                      <div>
                        <span className="text-slate-400">Your Answer: </span>
                        <strong className={ans.is_correct ? 'text-emerald-400' : ans.user_answer ? 'text-red-400' : 'text-slate-400'}>
                          {Array.isArray(ans.user_answer)
                            ? ans.user_answer.join(', ')
                            : (ans.user_answer !== undefined && ans.user_answer !== null && String(ans.user_answer).trim() !== ''
                                ? String(ans.user_answer)
                                : '(Unattempted)')}
                        </strong>
                      </div>
                      <div>
                        <span className="text-slate-400">Correct Answer: </span>
                        <strong className="text-emerald-400">
                          {Array.isArray(ans.correct_answer)
                            ? ans.correct_answer.join(', ')
                            : String(ans.correct_answer ?? '')}
                        </strong>
                      </div>
                    </div>

                    {/* Explanation */}
                    {ans.explanation && (
                      <div className="p-3.5 bg-blue-500/5 rounded-xl border border-blue-500/20 text-xs text-slate-300 space-y-1">
                        <strong className="text-blue-400 uppercase tracking-wider block text-[10px]">
                          Explanation:
                        </strong>
                        <p className="leading-relaxed">{ans.explanation}</p>
                      </div>
                    )}
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* ─── VIEW 4: AGGREGATED ANALYTICS ──────────────────────── */}
      {view === 'analytics' && (
        <div className="space-y-6">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-800 pb-5">
              <div>
                <h2 className="text-xl font-bold text-white flex items-center gap-2">
                  <TrendingUp className="text-blue-400" /> Overall Test Series Diagnostics
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  Topic mastery, score trajectories, and adaptive drill recommendations.
                </p>
              </div>

              <button
                onClick={() => handleStartWeakAreaDrill(10)}
                disabled={drillLoading}
                className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-500 hover:to-amber-500 text-white font-bold text-xs flex items-center gap-2 shadow-lg shadow-rose-900/30 transition-all active:scale-95 disabled:opacity-50 self-start sm:self-auto"
              >
                <Sparkles className={`w-4 h-4 ${drillLoading ? 'animate-spin' : ''}`} />
                <span>{drillLoading ? 'Generating Drill...' : '⚡ Launch 1-Click Weak Area Drill'}</span>
              </button>
            </div>

            {analyticsLoading ? (
              <div className="py-12 text-center text-slate-400 flex items-center justify-center gap-2">
                <RefreshCw className="w-5 h-5 animate-spin text-blue-400" />
                <span>Calculating syllabus diagnostics...</span>
              </div>
            ) : !analyticsData || analyticsData.total_attempts === 0 ? (
              <div className="py-12 text-center text-slate-500">
                No mock test attempts recorded yet. Take tests to generate performance diagnostics!
              </div>
            ) : (
              <div className="space-y-6">
                {/* KPI Metrics Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 text-center">
                    <div className="text-xs text-slate-400">Total Attempts</div>
                    <div className="text-2xl font-black text-white font-mono mt-1">
                      {analyticsData.total_attempts}
                    </div>
                  </div>
                  <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 text-center">
                    <div className="text-xs text-slate-400">Average Score</div>
                    <div className="text-2xl font-black text-emerald-400 font-mono mt-1">
                      {analyticsData.avg_score}
                    </div>
                  </div>
                  <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 text-center">
                    <div className="text-xs text-slate-400">Overall Accuracy</div>
                    <div className="text-2xl font-black text-blue-400 font-mono mt-1">
                      {analyticsData.avg_accuracy}%
                    </div>
                  </div>
                  <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 text-center">
                    <div className="text-xs text-slate-400">Missed / Flagged Qs</div>
                    <div className="text-2xl font-black text-rose-400 font-mono mt-1">
                      {analyticsData.missed_questions_count || 0}
                    </div>
                  </div>
                </div>

                {/* Weak Area Alert Banner if any weak topics exist */}
                {Array.isArray(analyticsData.weak_topics) && analyticsData.weak_topics.length > 0 && (
                  <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div className="space-y-1">
                      <div className="font-bold text-xs flex items-center gap-1.5 uppercase tracking-wider text-rose-400">
                        <AlertCircle className="w-4 h-4" /> Attention Required ({analyticsData.weak_topics.length} Weak Topics)
                      </div>
                      <p className="text-xs text-slate-300">
                        You're currently averaging &lt;50% accuracy on: <strong className="text-white">{analyticsData.weak_topics.map(t => t.topic).join(', ')}</strong>.
                      </p>
                    </div>
                    <button
                      onClick={() => handleStartWeakAreaDrill(10)}
                      disabled={drillLoading}
                      className="px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold text-xs transition-colors self-start sm:self-auto flex items-center gap-1.5"
                    >
                      <Sparkles className="w-3.5 h-3.5" /> Drill Now
                    </button>
                  </div>
                )}

                {/* Topic Mastery Heatmap Cards */}
                {analyticsData.topic_breakdown && analyticsData.topic_breakdown.length > 0 && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-bold text-slate-300 uppercase tracking-wider">
                        Topic Mastery & Accuracy Heatmap
                      </h3>
                      <div className="flex items-center gap-3 text-[11px]">
                        <span className="flex items-center gap-1.5 text-emerald-400">
                          <span className="w-2 h-2 rounded-full bg-emerald-500"></span> Strong (≥70%)
                        </span>
                        <span className="flex items-center gap-1.5 text-amber-400">
                          <span className="w-2 h-2 rounded-full bg-amber-500"></span> Moderate (50-69%)
                        </span>
                        <span className="flex items-center gap-1.5 text-rose-400">
                          <span className="w-2 h-2 rounded-full bg-rose-500"></span> Weak (&lt;50%)
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {analyticsData.topic_breakdown.map((item) => {
                        const statusColor = item.status === 'STRONG'
                          ? 'border-emerald-500/40 text-emerald-400 bg-emerald-500'
                          : item.status === 'WEAK'
                          ? 'border-rose-500/40 text-rose-400 bg-rose-500'
                          : 'border-amber-500/40 text-amber-400 bg-amber-500';

                        return (
                          <div key={item.topic} className="p-4 bg-slate-950 rounded-xl border border-slate-800 space-y-2.5">
                            <div className="flex justify-between items-center text-xs">
                              <div>
                                <span className="text-[10px] uppercase font-bold text-slate-500 block">{item.subject}</span>
                                <span className="font-bold text-white text-sm">{item.topic}</span>
                              </div>
                              <div className="text-right">
                                <span className="font-mono font-bold text-sm block text-white">{item.accuracy}%</span>
                                <span className="text-[10px] text-slate-400 font-mono">
                                  {item.correct}/{item.attempted} correct
                                </span>
                              </div>
                            </div>
                            <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                              <div
                                className={`${statusColor.split(' ').pop()} h-full rounded-full transition-all duration-500`}
                                style={{ width: `${Math.max(5, item.accuracy)}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Score Trend History Timeline */}
                {Array.isArray(analyticsData.trend) && analyticsData.trend.length > 0 && (
                  <div className="space-y-3 pt-2">
                    <h3 className="text-sm font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                      <TrendingUp className="w-4 h-4 text-emerald-400" />
                      Score Progression & Attempt Trajectory
                    </h3>
                    <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 overflow-x-auto">
                      <div className="flex items-end gap-6 min-w-max pb-2 pt-4">
                        {analyticsData.trend.map((att, i) => {
                          const scoreRatio = att.total_marks > 0 ? Math.max(0, Math.min(100, (att.score / att.total_marks) * 100)) : 0;
                          return (
                            <div key={att.attempt_id} className="flex flex-col items-center gap-2 text-center group">
                              <span className="text-xs font-mono font-bold text-emerald-400 group-hover:scale-110 transition-transform">
                                {att.score}m
                              </span>
                              <div className="w-12 bg-slate-800 rounded-t-lg flex items-end h-32 p-1 overflow-hidden">
                                <div
                                  className="w-full bg-gradient-to-t from-blue-600 to-emerald-500 rounded-t transition-all duration-500"
                                  style={{ height: `${Math.max(8, scoreRatio)}%` }}
                                />
                              </div>
                              <span className="text-[10px] font-mono text-slate-400 truncate max-w-[80px]" title={att.test_title}>
                                #{att.attempt_id}
                              </span>
                              <span className="text-[9px] text-slate-500 font-mono">
                                {new Date(att.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ─── MODAL: CREATE CUSTOM QUIZ ─────────────────────────── */}
      {showCustomModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-5 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Zap size={20} className="text-emerald-400" /> Generate On-Demand Practice Quiz
              </h3>
              <button
                onClick={() => setShowCustomModal(false)}
                className="text-slate-400 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <label className="text-slate-400 font-semibold block mb-1">Quiz Title</label>
                <input
                  type="text"
                  value={customForm.title}
                  onChange={(e) => setCustomForm({ ...customForm, title: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-blue-500 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 font-semibold block mb-1">Stream</label>
                  <select
                    value={customForm.stream}
                    onChange={(e) => setCustomForm({ ...customForm, stream: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-blue-500"
                  >
                    <option value="GATE DA">GATE DA</option>
                    <option value="GATE CS">GATE CS</option>
                  </select>
                </div>
                <div>
                  <label className="text-slate-400 font-semibold block mb-1">Question Count</label>
                  <select
                    value={customForm.count}
                    onChange={(e) => setCustomForm({ ...customForm, count: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-blue-500"
                  >
                    <option value={5}>5 Questions (10m)</option>
                    <option value={10}>10 Questions (20m)</option>
                    <option value={15}>15 Questions (30m)</option>
                    <option value={20}>20 Questions (45m)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-slate-400 font-semibold block mb-1">Subject Focus</label>
                <select
                  value={customForm.subject}
                  onChange={(e) => setCustomForm({ ...customForm, subject: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-blue-500"
                >
                  <option value="All Subjects">All Subjects</option>
                  <option value="Linear Algebra">Linear Algebra</option>
                  <option value="Probability & Statistics">Probability & Statistics</option>
                  <option value="Machine Learning">Machine Learning</option>
                  <option value="Artificial Intelligence">Artificial Intelligence</option>
                  <option value="Python & Data Structures">Python & Data Structures</option>
                </select>
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowCustomModal(false)}
                className="flex-1 py-2.5 rounded-xl bg-slate-800 text-slate-300 font-bold text-xs uppercase"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={customLoading}
                onClick={handleCreateCustom}
                className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:brightness-110 text-white font-bold text-xs uppercase shadow-lg shadow-emerald-500/20"
              >
                {customLoading ? 'Generating...' : 'Start Practice'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
