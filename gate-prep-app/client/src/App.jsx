import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  Clock,
  BarChart3,
  BrainCircuit,
  Cpu,
  Library as LibraryIcon,
  Power,
  Menu,
  X,
  AlertCircle,
  CheckCircle,
  CalendarDays,
  GraduationCap,
  LogOut,
  Users,
  Target,
  ShieldCheck,
  MessageSquare,
  CheckSquare,
  BookText,
  Users2,
  Layers
} from 'lucide-react';

import Dashboard from './components/Dashboard';
import Syllabus from './components/Syllabus';
import Library from './components/Library';
import Tools from './components/Tools';
import AIModal from './components/AIModal';
import StudyPlanner from './components/StudyPlanner';
import UPSCSyllabus from './components/UPSCSyllabus';
import MindCoach from './components/MindCoach';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import AuthPages from './components/AuthPages';
import MentorDashboard from './components/MentorDashboard';
import StudentTasks from './components/StudentTasks';
import ParentDashboard from './components/ParentDashboard';
import NotificationBell from './components/NotificationBell';
import Messages from './components/Messages';
import MockTests from './components/MockTests';
import Notes from './components/Notes';
import StudyGroups from './components/StudyGroups';
import Flashcards from './components/Flashcards';

// ─── Error Boundary ─────────────────────────
class ErrorBoundary extends React.Component {
  constructor(props) { super(props); this.state = { hasError: false, error: null }; }
  static getDerivedStateFromError(error) { return { hasError: true, error }; }
  componentDidCatch(error, info) { console.error('ErrorBoundary caught:', error, info); }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-950 flex items-center justify-center p-8">
          <div className="bg-slate-900 border border-red-500/30 rounded-xl p-8 max-w-lg text-center">
            <div className="text-4xl mb-4">⚠️</div>
            <h2 className="text-xl font-bold text-white mb-2">Something went wrong</h2>
            <p className="text-slate-400 text-sm mb-4">{this.state.error?.message}</p>
            <button onClick={() => { this.setState({ hasError: false }); window.location.reload(); }}
              className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors">Reload App</button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

// Simple Toast Component
const Toast = ({ message, type, onClose }) => (
  <div className={`fixed bottom-4 right-4 px-4 py-3 rounded-lg shadow-lg flex items-center gap-2 animate-in slide-in-from-bottom-5 z-50 ${type === 'error' ? 'bg-red-500 text-white' : 'bg-emerald-500 text-white'
    }`}>
    {type === 'error' ? <AlertCircle size={18} /> : <CheckCircle size={18} />}
    <span className="font-medium text-sm">{message}</span>
    <button onClick={onClose} className="ml-2 opacity-80 hover:opacity-100"><X size={14} /></button>
  </div>
);

// --- Data: Syllabus Definitions with Weightage ---
const SYLLABUS_CS = [
  { id: 1, title: "Engineering Mathematics", weightage: "13-15 Marks", topics: ["Discrete Mathematics: Propositional and first order logic","Sets, relations, functions, partial orders and lattices","Monoids, Groups","Graphs: connectivity, matching, colouring","Combinatorics: counting, recurrence relations, generating functions","Linear Algebra: Matrices, determinants, system of linear equations","Eigenvalues and eigenvectors, LU decomposition","Calculus: Limits, continuity and differentiability","Maxima and minima, Mean value theorem, Integration","Probability: Random variables, Uniform, normal, exponential, Poisson, binomial","Mean, median, mode, standard deviation","Conditional probability and Bayes theorem"] },
  { id: 2, title: "Digital Logic", weightage: "5-6 Marks", topics: ["Boolean algebra","Combinational and sequential circuits","Minimization","Number representations and computer arithmetic (fixed and floating point)"] },
  { id: 3, title: "Computer Organization & Architecture", weightage: "8-9 Marks", topics: ["Machine instructions and addressing modes","ALU, data-path and control unit","Instruction pipelining, pipeline hazards","Memory hierarchy: cache, main memory and secondary storage","I/O interface (interrupt and DMA mode)"] },
  { id: 4, title: "Programming and Data Structures", weightage: "10-12 Marks", topics: ["Programming in C","Recursion","Arrays, stacks, queues","Linked lists","Trees, binary search trees, binary heaps","Graphs"] },
  { id: 5, title: "Algorithms", weightage: "6-8 Marks", topics: ["Searching, sorting, hashing","Asymptotic worst case time and space complexity","Greedy algorithms","Dynamic programming","Divide-and-conquer","Graph traversals","Minimum spanning trees","Shortest paths"] },
  { id: 6, title: "Theory of Computation", weightage: "7-8 Marks", topics: ["Regular expressions and finite automata","Context-free grammars and push-down automata","Regular and context-free languages, pumping lemma","Turing machines and undecidability"] },
  { id: 7, title: "Compiler Design", weightage: "3-4 Marks", topics: ["Lexical analysis, parsing, syntax-directed translation","Runtime environments","Intermediate code generation","Local optimization","Data flow analyses: constant propagation, liveness analysis"] },
  { id: 8, title: "Operating System", weightage: "8-10 Marks", topics: ["System calls, processes, threads","Inter-process communication, concurrency and synchronization","Deadlock","CPU and I/O scheduling","Memory management and virtual memory","File systems"] },
  { id: 9, title: "Databases", weightage: "7-8 Marks", topics: ["ER-model","Relational model: relational algebra, tuple calculus, SQL","Integrity constraints, normal forms","File organization, indexing (e.g., B and B+ trees)","Transactions and concurrency control"] },
  { id: 10, title: "Computer Networks", weightage: "7-8 Marks", topics: ["Concept of layering: OSI and TCP/IP Protocol Stacks","Data link layer: framing, error detection, MAC, Ethernet bridging","Routing protocols: shortest path, flooding, distance vector, link state","Fragmentation and IP addressing, IPv4, CIDR","Basics of IP support protocols (ARP, DHCP, ICMP), NAT","Transport layer: flow control, congestion control, UDP, TCP, sockets","Application layer: DNS, SMTP, HTTP, FTP, Email"] }
];

const SYLLABUS_DA = [
  { id: "DA1", title: "Probability and Statistics", weightage: "14-16 Marks", topics: ["Counting (permutation and combinations)","Probability axioms, Sample space, events","Independent/mutually exclusive events","Marginal, conditional and joint probability, Bayes Theorem","Conditional expectation and variance","Mean, median, mode, standard deviation, correlation, covariance","Random variables (Discrete & Continuous), PMF, PDF, CDF","Distributions: Uniform, Bernoulli, binomial, exponential, Poisson, normal, t-dist, chi-squared","Central limit theorem, confidence interval","z-test, t-test, chi-squared test"] },
  { id: "DA2", title: "Linear Algebra", weightage: "8-10 Marks", topics: ["Vector space, subspaces, linear dependence/independence","Matrices: projection, orthogonal, idempotent, partition","Quadratic forms","Systems of linear equations and solutions, Gaussian elimination","Eigenvalues and eigenvectors, determinant, rank, nullity","Projections, LU decomposition, Singular value decomposition (SVD)"] },
  { id: "DA3", title: "Calculus and Optimization", weightage: "8-12 Marks", topics: ["Functions of a single variable, limit, continuity, differentiability","Taylor series, maxima and minima","Optimization involving a single variable"] },
  { id: "DA4", title: "Programming, DS and Algorithms", weightage: "12-14 Marks", topics: ["Programming in Python","Basic data structures: stacks, queues, linked lists, trees, hash tables","Search algorithms: linear search and binary search","Basic sorting: selection, bubble, insertion","Divide and conquer: mergesort, quicksort","Introduction to graph theory","Basic graph algorithms: traversals and shortest path"] },
  { id: "DA5", title: "Database Management & Warehousing", weightage: "8-10 Marks", topics: ["ER-model, relational model: relational algebra, tuple calculus, SQL","Integrity constraints, normal form","File organization, indexing","Data types, transformation (normalization, discretization, sampling, compression)","Data warehouse modelling: schema for multidimensional data, concept hierarchies"] },
  { id: "DA6", title: "Machine Learning", weightage: "11-12 Marks", topics: ["Supervised Learning: regression (simple/multiple linear, ridge) and classification","Logistic regression, k-nearest neighbour, naive Bayes","Linear discriminant analysis, SVM, decision trees","Bias-variance trade-off, cross-validation (LOO, k-folds)","Multi-layer perceptron, feed-forward neural network","Unsupervised Learning: k-means/k-medoid, hierarchical clustering","Dimensionality reduction, PCA"] },
  { id: "DA7", title: "Artificial Intelligence", weightage: "6-11 Marks", topics: ["Search: informed, uninformed, adversarial","Logic: propositional, predicate","Reasoning under uncertainty: conditional independence representation","Exact inference through variable elimination","Approximate inference through sampling"] }
];

// --- API Integration ---
const callGemini = async (prompt, systemInstruction = "") => {
  try {
    const response = await fetch('/api/chat', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt, systemInstruction })
    });
    if (!response.ok) {
      if (response.status === 403) {
        let errJson = {};
        try { errJson = await response.json(); } catch (e) { console.error(e); }
        const err = new Error(errJson.error || "Access to AI Tutor has been blocked by your parent.");
        err.status = 403;
        err.code = errJson.code || 'PARENTAL_CONTROL_BLOCKED';
        throw err;
      }
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    const data = await response.json();
    return data.response || "No response from AI.";
  } catch (error) { console.error("AI Error:", error); throw error; }
};

// Request notification permission on load
if ('Notification' in window && Notification.permission === 'default') {
  Notification.requestPermission();
}

const playBeep = (label = '') => {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.connect(gain); gain.connect(ctx.destination);
    oscillator.frequency.value = 800; oscillator.type = 'sine'; gain.gain.value = 0.3;
    oscillator.start();
    setTimeout(() => { gain.gain.value = 0; }, 200);
    setTimeout(() => { gain.gain.value = 0.3; }, 350);
    setTimeout(() => { gain.gain.value = 0; }, 550);
    setTimeout(() => { gain.gain.value = 0.3; }, 700);
    setTimeout(() => { gain.gain.value = 0; oscillator.stop(); ctx.close(); }, 900);
  } catch (e) { /* Audio not supported */ }
  // Browser notification
  if ('Notification' in window && Notification.permission === 'granted') {
    new Notification('⏱️ GATE Nexus Timer', {
      body: label ? `"${label}" session complete!` : 'Timer complete! Time for a break.',
      icon: '/physics.png',
      tag: 'gate-timer',
    });
  }
};

function AppContent() {
  const { user, loading, isAuthenticated, logout } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-slate-400">Loading GATE Nexus...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <AuthPages />;
  }

  const getInitialTab = (role) => {
    if (role === 'MENTOR') return 'mentor-dashboard';
    if (role === 'PARENT') return 'parent-dashboard';
    return 'dashboard';
  };

  const [activeTab, setActiveTab] = useState(() => getInitialTab(user?.role));

  useEffect(() => {
    if (user?.role === 'PARENT' && (activeTab === 'dashboard' || activeTab === 'mentor-dashboard')) {
      setActiveTab('parent-dashboard');
    } else if (user?.role === 'MENTOR' && activeTab === 'dashboard') {
      setActiveTab('mentor-dashboard');
    }
  }, [user?.role]);
  const [checkedTopics, setCheckedTopics] = useState({});
  const [todos, setTodos] = useState([]);
  const [notes, setNotes] = useState('');
  const [library, setLibrary] = useState({ pyqs: {}, topicPyqs: {}, books: [] });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showShutdownModal, setShowShutdownModal] = useState(false);

  // AI State
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiContent, setAiContent] = useState({ title: '', body: '' });

  // ═══ UNIFIED MIND STATE (shared across all components) ═══
  const [xpData, setXpData] = useState({ total_xp: 0, level: 1, xp_in_level: 0, xp_for_next: 100, title: 'Beginner' });
  const [todayXp, setTodayXp] = useState(0);
  const [intentions, setIntentions] = useState(null);
  const [whatNow, setWhatNow] = useState(null);
  const [dueReviews, setDueReviews] = useState([]);
  const [achievements, setAchievements] = useState([]);

  const refreshXp = useCallback(async () => {
    try {
      const [xpRes, todayRes] = await Promise.all([fetch('/api/xp/total'), fetch('/api/xp/today')]);
      if (xpRes.ok) setXpData(await xpRes.json());
      if (todayRes.ok) { const d = await todayRes.json(); setTodayXp(d.today_xp); }
    } catch (e) { console.error(e); }
  }, []);

  const refreshIntentions = useCallback(async () => {
    try { const res = await fetch('/api/intentions/today'); if (res.ok) setIntentions(await res.json()); } catch (e) { console.error(e); }
  }, []);

  const refreshReviews = useCallback(async () => {
    try { const res = await fetch('/api/reviews/due'); if (res.ok) setDueReviews(await res.json()); } catch (e) { console.error(e); }
  }, []);

  // Timer State
  const [sessionLabel, setSessionLabel] = useState('');
  const [customDurations, setCustomDurations] = useState(() => {
    try { const saved = localStorage.getItem('gate_custom_durations'); return saved ? JSON.parse(saved) : { focus: 25, short: 5, long: 15 }; }
    catch { return { focus: 25, short: 5, long: 15 }; }
  });
  const [pomodoroCount, setPomodoroCount] = useState(0);
  const [dailyGoalMinutes, setDailyGoalMinutes] = useState(() => {
    try { return parseInt(localStorage.getItem('gate_daily_goal')) || 240; } catch { return 240; }
  });
  const [studyStreak, setStudyStreak] = useState(0);
  const [timers, setTimers] = useState({
    focus: { timeLeft: 25 * 60, isActive: false },
    short: { timeLeft: 5 * 60, isActive: false },
    long: { timeLeft: 15 * 60, isActive: false },
    stopwatch: { timeLeft: 0, isActive: false }
  });
  const [visibleMode, setVisibleMode] = useState('focus');
  const timersRef = useRef(timers);
  useEffect(() => { timersRef.current = timers; }, [timers]);

  // Toast State
  const [toast, setToast] = useState(null);
  const showToast = (message, type = 'success') => {
    setToast({ message, type }); setTimeout(() => setToast(null), 3000);
  };

  // Persist
  useEffect(() => { localStorage.setItem('gate_custom_durations', JSON.stringify(customDurations)); }, [customDurations]);
  useEffect(() => { localStorage.setItem('gate_daily_goal', String(dailyGoalMinutes)); }, [dailyGoalMinutes]);

  // ═══ UNIFIED INITIAL FETCH (one soul) ═══
  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [todoRes, progressRes, streakRes, xpRes, todayXpRes, intRes, whatRes, revRes, achRes] = await Promise.allSettled([
          fetch('/api/todos'), fetch('/api/syllabus/progress'), fetch('/api/sessions/streak'),
          fetch('/api/xp/total'), fetch('/api/xp/today'), fetch('/api/intentions/today'),
          fetch('/api/smart/whatnow'), fetch('/api/reviews/due'), fetch('/api/achievements')
        ]);
        if (todoRes.status === 'fulfilled' && todoRes.value.ok) setTodos(await todoRes.value.json());
        if (progressRes.status === 'fulfilled' && progressRes.value.ok) setCheckedTopics(await progressRes.value.json());
        if (streakRes.status === 'fulfilled' && streakRes.value.ok) { const d = await streakRes.value.json(); setStudyStreak(d.streak || 0); }
        if (xpRes.status === 'fulfilled' && xpRes.value.ok) setXpData(await xpRes.value.json());
        if (todayXpRes.status === 'fulfilled' && todayXpRes.value.ok) { const d = await todayXpRes.value.json(); setTodayXp(d.today_xp); }
        if (intRes.status === 'fulfilled' && intRes.value.ok) setIntentions(await intRes.value.json());
        if (whatRes.status === 'fulfilled' && whatRes.value.ok) setWhatNow(await whatRes.value.json());
        if (revRes.status === 'fulfilled' && revRes.value.ok) setDueReviews(await revRes.value.json());
        if (achRes.status === 'fulfilled' && achRes.value.ok) setAchievements(await achRes.value.json());
        const savedNotes = localStorage.getItem('gate_notes');
        if (savedNotes) setNotes(savedNotes);
      } catch (err) { console.error(err); }
    };
    fetchAll();
  }, []);

  useEffect(() => { localStorage.setItem('gate_notes', notes); }, [notes]);
  const [lastUpdated, setLastUpdated] = useState(Date.now());

  // Timer Engine
  useEffect(() => {
    const intervals = [];
    ['focus', 'short', 'long', 'stopwatch'].forEach(mode => {
      if (timers[mode].isActive) {
        const interval = setInterval(() => {
          setTimers(prev => {
            const current = prev[mode];
            if (mode === 'stopwatch') return { ...prev, [mode]: { ...current, timeLeft: current.timeLeft + 1 } };
            else if (current.timeLeft > 1) return { ...prev, [mode]: { ...current, timeLeft: current.timeLeft - 1 } };
            else { handleTimerCompletion(mode); return { ...prev, [mode]: { ...current, timeLeft: 0, isActive: false } }; }
          });
        }, 1000);
        intervals.push(interval);
      }
    });
    return () => intervals.forEach(clearInterval);
  }, [timers.focus.isActive, timers.short.isActive, timers.long.isActive, timers.stopwatch.isActive]);

  const handleTimerCompletion = useCallback((mode) => {
    playBeep(sessionLabel);
    const duration = customDurations[mode] * 60;
    const noteText = sessionLabel ? `${sessionLabel} (Completed)` : "Timer Completed";
    saveSession(duration, mode, sessionLabel, noteText);
    if (mode === 'focus') {
      const newCount = pomodoroCount + 1; setPomodoroCount(newCount);
      const nextMode = newCount % 4 === 0 ? 'long' : 'short';
      setVisibleMode(nextMode);
      setTimers(prev => ({ ...prev, [nextMode]: { timeLeft: customDurations[nextMode] * 60, isActive: true } }));
      showToast(`Focus done! Starting ${nextMode === 'long' ? 'long' : 'short'} break.`);
    } else if (mode === 'short' || mode === 'long') {
      setVisibleMode('focus');
      setTimers(prev => ({ ...prev, focus: { timeLeft: customDurations.focus * 60, isActive: false } }));
      showToast("Break over! Ready for next focus session.");
    }
  }, [customDurations, sessionLabel, pomodoroCount]);

  useEffect(() => {
    const current = timers[visibleMode];
    if (current.isActive) {
      const mins = Math.floor(current.timeLeft / 60); const secs = current.timeLeft % 60;
      document.title = `${mins}:${secs < 10 ? '0' : ''}${secs} – GATE Nexus`;
    } else { document.title = 'GATE Nexus – AI Study Suite'; }
  }, [timers, visibleMode]);

  const saveSession = useCallback((duration, mode, label, sessionNotes) => {
    fetch('/api/sessions', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ duration, mode: mode === 'stopwatch' ? 'focus' : mode, notes: sessionNotes, session_label: label })
    }).then(res => {
      if (!res.ok) return res.json().then(d => { throw new Error(d.error || 'Failed'); });
      setToast({ message: "Session saved!", type: 'success' });
      setTimeout(() => setToast(null), 3000);
      setLastUpdated(Date.now());
    }).catch(err => {
      console.error("Session save error:", err);
      setToast({ message: `Failed to save session: ${err.message}`, type: 'error' });
      setTimeout(() => setToast(null), 4000);
    });
  }, []);

  const toggleTopic = async (topicId) => {
    const wasChecked = checkedTopics[topicId];
    setCheckedTopics(prev => ({ ...prev, [topicId]: !prev[topicId] }));
    try {
      await fetch('/api/syllabus/toggle', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ topic_id: topicId }) });
      // Auto-schedule spaced review when completing a topic (not when unchecking)
      if (!wasChecked) {
        const topicName = topicId.split('-').slice(1).join('-');
        fetch('/api/reviews/schedule', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ topic_id: topicId, topic_name: topicName, exam_type: 'GATE' })
        }).then(() => refreshReviews()).catch(() => {});
      }
    }
    catch (err) { console.error(err); }
  };

  const calculateProgress = (syllabus) => {
    let total = 0, completed = 0;
    syllabus.forEach(s => s.topics.forEach(t => { total++; if (checkedTopics[`${s.id}-${t}`]) completed++; }));
    return total === 0 ? 0 : Math.round((completed / total) * 100);
  };

  const csProgress = useMemo(() => calculateProgress(SYLLABUS_CS), [checkedTopics]);
  const daProgress = useMemo(() => calculateProgress(SYLLABUS_DA), [checkedTopics]);

  const formatTime = (seconds) => { const m = Math.floor(seconds / 60); const s = seconds % 60; return `${m}:${s < 10 ? '0' : ''}${s}`; };

  const resetTimer = (mode) => {
    setTimers(prev => ({ ...prev, [mode]: { isActive: false, timeLeft: mode === 'stopwatch' ? 0 : customDurations[mode] * 60 } }));
  };

  const stopTimer = () => {
    const { timeLeft, isActive } = timers[visibleMode];
    setTimers(prev => ({ ...prev, [visibleMode]: { ...prev[visibleMode], isActive: false } }));
    let duration = 0;
    if (visibleMode === 'stopwatch') { duration = timeLeft; }
    else { const totalTime = customDurations[visibleMode] * 60; if (!isActive && timeLeft === totalTime) return; duration = totalTime - timeLeft; }
    if (duration > 60) {
      const noteText = sessionLabel ? `${sessionLabel} (${visibleMode === 'stopwatch' ? 'Stopwatch' : 'Stopped'})` : (visibleMode === 'stopwatch' ? "Stopwatch Session" : "Session Stopped");
      saveSession(duration, visibleMode, sessionLabel, noteText);
    } else { showToast("Session too short to save", "error"); }
    resetTimer(visibleMode);
  };

  const switchTimerMode = (newMode) => { setVisibleMode(newMode); };

  // AI Helper
  const handleExplainTopic = async (topic) => {
    setAiModalOpen(true);
    setAiLoading(true);
    setAiContent({ title: `Explaining: ${topic}`, body: '', isBlocked: false, code: null });
    try {
      const prompt = `Explain the concept '${topic}' for a GATE/UPSC exam aspirant. Structure: 1. Definition 2. Key Concept/Formula 3. Example. Keep under 200 words.`;
      const response = await callGemini(prompt, "You are an expert GATE & UPSC tutor.");
      setAiContent({ title: topic, body: response, isBlocked: false, code: null });
    } catch (error) {
      if (error.status === 403 || error.code === 'PARENTAL_CONTROL_BLOCKED') {
        setAiContent({
          title: 'Access Restricted',
          body: error.message || 'Access to AI Tutor has been blocked by your parent.',
          isBlocked: true,
          code: 'PARENTAL_CONTROL_BLOCKED'
        });
      } else {
        setAiContent({ title: 'Error', body: 'Failed to fetch explanation.', isBlocked: false, code: null });
      }
    } finally {
      setAiLoading(false);
    }
  };

  const handleShutdown = async () => {
    try {
      await fetch('/api/shutdown', { method: 'POST' });
      // Replace entire page with closing screen, then close window
      document.body.innerHTML = `<div style="height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;background:#020617;color:#94a3b8;font-family:sans-serif;gap:12px;"><div style="font-size:48px;">👋</div><h1 style="color:#e2e8f0;margin:0;font-size:24px;">See you soon!</h1><p style="color:#64748b;margin:0;">GATE Nexus has been shut down.</p></div>`;
      setTimeout(() => window.close(), 500);
    } catch (e) { console.error(e); }
  };

  const NavItem = ({ id, icon: Icon, label, color }) => (
    <button
      onClick={() => { setActiveTab(id); setMobileMenuOpen(false); }}
      className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 ${activeTab === id
        ? 'bg-slate-800 text-white shadow-md translate-x-1'
        : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'
        }`}
    >
      <Icon size={20} className={activeTab === id ? color : ''} />
      <span className="font-medium">{label}</span>
    </button>
  );

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 flex font-sans">
      <AIModal aiModalOpen={aiModalOpen} setAiModalOpen={setAiModalOpen} aiLoading={aiLoading} aiContent={aiContent} />
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      {/* Shutdown Confirmation Modal */}
      {showShutdownModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-[100] animate-in fade-in duration-200">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl p-8 max-w-sm w-full mx-4 shadow-2xl text-center">
            <div className="w-16 h-16 rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center mx-auto mb-5">
              <Power size={28} className="text-red-400" />
            </div>
            <h2 className="text-xl font-bold text-white mb-2">Shutdown GATE Nexus?</h2>
            <p className="text-sm text-slate-400 mb-6">This will stop all servers and close the application. Your progress is already saved.</p>
            <div className="flex gap-3">
              <button onClick={() => setShowShutdownModal(false)}
                className="flex-1 px-4 py-2.5 rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-700 transition-colors font-medium text-sm">
                Cancel
              </button>
              <button onClick={handleShutdown}
                className="flex-1 px-4 py-2.5 rounded-xl bg-red-500 text-white hover:bg-red-600 transition-colors font-medium text-sm">
                Shutdown
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sidebar */}
      <aside className="w-64 border-r border-slate-800 bg-slate-950 hidden md:flex flex-col p-4 fixed h-full z-10">
        <div className="flex items-center gap-2 px-4 mb-8">
          <div className="w-8 h-8 rounded-lg overflow-hidden border border-slate-700">
            <img src="/physics.png" alt="GATE Nexus logo" className="w-full h-full object-cover" />
          </div>
          <div>
            <h1 className="font-bold text-white tracking-tight">GATE Nexus</h1>
            <span className="text-[10px] uppercase tracking-widest text-slate-500">GATE + UPSC Suite</span>
          </div>
        </div>

        <nav className="space-y-1 flex-1 overflow-y-auto">
          {user?.role === 'MENTOR' ? (
            <>
              <NavItem id="mentor-dashboard" icon={Users} label="My Students" color="text-blue-400" />
              <NavItem id="messages" icon={MessageSquare} label="Messages" color="text-indigo-400" />
            </>
          ) : user?.role === 'PARENT' ? (
            <>
              <NavItem id="parent-dashboard" icon={ShieldCheck} label="Parent Dashboard" color="text-emerald-400" />
            </>
          ) : (
            <>
              <NavItem id="dashboard" icon={BarChart3} label="Dashboard" color="text-blue-400" />
              <NavItem id="student-tasks" icon={Target} label="My Tasks" color="text-red-400" />
              <NavItem id="messages" icon={MessageSquare} label="Messages" color="text-indigo-400" />

              <div className="pt-4 pb-2 px-4 text-xs font-semibold text-slate-600 uppercase tracking-wider">GATE DA</div>
              <NavItem id="syllabus-cs" icon={Cpu} label="CS Stream" color="text-emerald-400" />
              <NavItem id="syllabus-da" icon={BrainCircuit} label="DA Stream" color="text-violet-400" />

              <div className="pt-4 pb-2 px-4 text-xs font-semibold text-slate-600 uppercase tracking-wider">UPSC Prelims</div>
              <NavItem id="upsc-syllabus" icon={GraduationCap} label="UPSC Syllabus" color="text-amber-400" />

              <div className="pt-4 pb-2 px-4 text-xs font-semibold text-slate-600 uppercase tracking-wider">Study Plan</div>
              <NavItem id="planner" icon={CalendarDays} label="Study Planner" color="text-cyan-400" />

              <div className="pt-4 pb-2 px-4 text-xs font-semibold text-slate-600 uppercase tracking-wider">Resources</div>
              <NavItem id="library" icon={LibraryIcon} label="Library & PYQs" color="text-amber-400" />
              <NavItem id="notes" icon={BookText} label="Study Notes" color="text-violet-400" />
              <NavItem id="flashcards" icon={Layers} label="Flashcards" color="text-amber-400" />

              <div className="pt-4 pb-2 px-4 text-xs font-semibold text-slate-600 uppercase tracking-wider">Assessment</div>
              <NavItem id="mock-tests" icon={CheckSquare} label="Mock Tests" color="text-emerald-400" />

              <div className="pt-4 pb-2 px-4 text-xs font-semibold text-slate-600 uppercase tracking-wider">Collaboration</div>
              <NavItem id="study-groups" icon={Users2} label="Study Groups" color="text-cyan-400" />

              <div className="pt-4 pb-2 px-4 text-xs font-semibold text-slate-600 uppercase tracking-wider">Tools</div>
              <NavItem id="tools" icon={Clock} label="Timer" color="text-pink-400" />

              <div className="pt-4 pb-2 px-4 text-xs font-semibold text-slate-600 uppercase tracking-wider">Psychology</div>
              <NavItem id="mindcoach" icon={BrainCircuit} label="Mind Coach" color="text-violet-400" />
            </>
          )}
        </nav>

        <div className="px-4 py-4 border-t border-slate-800 space-y-3">
          {user?.role === 'PARENT' ? (
            <div className="flex items-center gap-2 p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-medium">
              <ShieldCheck size={16} />
              <span>Parent Mode Active</span>
            </div>
          ) : user?.role === 'MENTOR' ? null : (
            <>
              {/* XP Level in Sidebar */}
              <div className="flex items-center gap-2 p-2 rounded-lg bg-amber-500/5 border border-amber-500/10">
                <div className="w-7 h-7 rounded-md bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center text-xs font-black text-white">
                  {xpData.level}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-xs text-white font-medium">{xpData.title}</div>
                  <div className="w-full bg-slate-800 rounded-full h-1 mt-0.5 overflow-hidden">
                    <div className="h-1 rounded-full bg-amber-500" style={{ width: `${Math.min(100, (xpData.xp_in_level / xpData.xp_for_next) * 100)}%` }} />
                  </div>
                </div>
                <div className="text-[9px] text-slate-500">{xpData.total_xp}</div>
              </div>
              {dueReviews.length > 0 && (
                <button onClick={() => setActiveTab('dashboard')} className="w-full flex items-center gap-2 px-3 py-2 rounded-lg bg-orange-500/10 text-orange-400 hover:bg-orange-500/20 transition-colors text-xs font-medium">
                  🔄 {dueReviews.length} review{dueReviews.length > 1 ? 's' : ''} due
                </button>
              )}
            </>
          )}
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center text-sm font-bold text-white">
              {user?.name?.[0]?.toUpperCase() || 'S'}
            </div>
            <div className="text-sm">
              <div className="text-white font-medium">{user?.name || 'Student'}</div>
              <div className="text-xs text-slate-500">{user?.role || 'STUDENT'}</div>
            </div>
          </div>
          <a href="/api/export" download className="w-full flex items-center gap-2 px-3 py-2 rounded-lg bg-blue-500/10 text-blue-400 hover:bg-blue-500/20 transition-colors text-sm font-medium">
            📦 <span>Export Data</span>
          </a>
          <button onClick={() => setShowShutdownModal(true)} className="w-full flex items-center gap-2 px-3 py-2 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-colors text-sm font-medium">
            <Power size={16} /><span>Shutdown App</span>
          </button>
          <button onClick={logout} className="flex items-center gap-2 text-sm text-slate-400 hover:text-red-400 px-3 py-2 rounded-lg transition-colors w-full font-medium">
            <LogOut size={16} /><span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Header */}
      <div className="md:hidden fixed top-0 w-full bg-slate-950 border-b border-slate-800 z-20 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <img src="/physics.png" alt="GATE Nexus logo" className="w-6 h-6 rounded object-cover" />
          <span className="font-bold text-white">GATE Nexus</span>
        </div>
        <div className="flex items-center gap-2">
          <NotificationBell onNavigate={setActiveTab} />
          {user?.role === 'PARENT' ? (
            <div className="flex items-center gap-1 px-2.5 py-1 bg-emerald-500/10 border border-emerald-500/20 rounded-full">
              <ShieldCheck size={12} className="text-emerald-400" />
              <span className="text-[10px] font-bold text-emerald-400">Parent Mode</span>
            </div>
          ) : user?.role === 'MENTOR' ? null : (
            <>
              {/* Mobile XP + Streak badges */}
              <div className="flex items-center gap-1 px-2 py-1 bg-amber-500/10 rounded-full">
                <span className="text-[10px] font-bold text-amber-400">Lv.{xpData.level}</span>
              </div>
              {studyStreak > 0 && (
                <div className="flex items-center gap-1 px-2 py-1 bg-orange-500/10 rounded-full">
                  <span className="text-[10px]">🔥</span>
                  <span className="text-[10px] font-bold text-orange-400">{studyStreak}</span>
                </div>
              )}
              {dueReviews.length > 0 && (
                <div className="flex items-center gap-1 px-2 py-1 bg-red-500/10 rounded-full">
                  <span className="text-[10px] font-bold text-red-400">🔄{dueReviews.length}</span>
                </div>
              )}
            </>
          )}
          <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="text-slate-400 ml-1">
            {mobileMenuOpen ? <X /> : <Menu />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-0 top-14 bg-slate-950/95 z-20 p-4 overflow-y-auto">
          <nav className="space-y-1">
            {user?.role === 'MENTOR' ? (
              <>
                <NavItem id="mentor-dashboard" icon={Users} label="My Students" color="text-blue-400" />
                <NavItem id="messages" icon={MessageSquare} label="Messages" color="text-indigo-400" />
              </>
            ) : user?.role === 'PARENT' ? (
              <>
                <NavItem id="parent-dashboard" icon={ShieldCheck} label="Parent Dashboard" color="text-emerald-400" />
              </>
            ) : (
              <>
                <NavItem id="dashboard" icon={BarChart3} label="Dashboard" color="text-blue-400" />
                <NavItem id="student-tasks" icon={Target} label="My Tasks" color="text-red-400" />
                <NavItem id="messages" icon={MessageSquare} label="Messages" color="text-indigo-400" />
                <NavItem id="syllabus-cs" icon={Cpu} label="CS Stream" color="text-emerald-400" />
                <NavItem id="syllabus-da" icon={BrainCircuit} label="DA Stream" color="text-violet-400" />
                <NavItem id="upsc-syllabus" icon={GraduationCap} label="UPSC Syllabus" color="text-amber-400" />
                <NavItem id="planner" icon={CalendarDays} label="Study Planner" color="text-cyan-400" />
                <NavItem id="library" icon={LibraryIcon} label="Library & PYQs" color="text-amber-400" />
                <NavItem id="notes" icon={BookText} label="Study Notes" color="text-violet-400" />
                <NavItem id="flashcards" icon={Layers} label="Flashcards" color="text-amber-400" />
                <NavItem id="mock-tests" icon={CheckSquare} label="Mock Tests" color="text-emerald-400" />
                <NavItem id="study-groups" icon={Users2} label="Study Groups" color="text-cyan-400" />
                <NavItem id="tools" icon={Clock} label="Timer" color="text-pink-400" />
                <NavItem id="mindcoach" icon={BrainCircuit} label="Mind Coach" color="text-violet-400" />
              </>
            )}
          </nav>
        </div>
      )}

      {/* Main Content Container with Desktop Header */}
      <div className="flex-1 md:ml-64 flex flex-col min-h-screen">
        {/* Desktop Header */}
        <header className="hidden md:flex items-center justify-between px-8 py-3.5 border-b border-slate-800/80 bg-slate-950/80 backdrop-blur sticky top-0 z-20">
          <div className="flex items-center gap-3">
            <h1 className="text-lg font-bold text-white capitalize tracking-tight">
              {activeTab === 'student-tasks' ? 'Mentor Assignments' :
               activeTab === 'mentor-dashboard' ? 'Mentor Dashboard' :
               activeTab === 'parent-dashboard' ? 'Parental Controls' :
               activeTab === 'messages' ? 'Direct Messages' :
               activeTab === 'dashboard' ? 'Dashboard' :
               activeTab === 'library' ? 'Library & PYQs' :
               activeTab === 'notes' ? 'Study Notes & Knowledge Base' :
               activeTab === 'flashcards' ? 'Active Recall Flashcards' :
               activeTab === 'planner' ? 'Study Planner' :
               activeTab === 'tools' ? 'Timer & Focus' :
               activeTab === 'mock-tests' ? 'Mock Tests & GATE CBT' :
               activeTab === 'study-groups' ? 'Study Groups & Peer Circles' :
               activeTab === 'mindcoach' ? 'Mind Coach' :
               activeTab.replace('-', ' ')}
            </h1>
          </div>
          <div className="flex items-center gap-4">
            <NotificationBell onNavigate={setActiveTab} />
            <div className="h-4 w-px bg-slate-800" />
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-xs font-bold text-white uppercase ring-2 ring-blue-500/20">
                {user?.name?.[0] || 'U'}
              </div>
              <div className="text-left">
                <div className="text-xs font-semibold text-white leading-tight">{user?.name}</div>
                <div className="text-[10px] text-slate-400 capitalize">{user?.role?.toLowerCase()}</div>
              </div>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 p-4 md:p-8 pt-20 md:pt-6 overflow-y-auto">
          <div className="max-w-6xl mx-auto">
            {activeTab === 'parent-dashboard' && <ParentDashboard />}
            {activeTab === 'mentor-dashboard' && <MentorDashboard />}
            {activeTab === 'student-tasks' && <StudentTasks />}
            {activeTab === 'messages' && <Messages user={user} onNavigate={setActiveTab} />}
            {activeTab === 'mock-tests' && <MockTests />}
            {activeTab === 'notes' && <Notes />}
            {activeTab === 'flashcards' && <Flashcards />}
            {activeTab === 'study-groups' && <StudyGroups />}
            {activeTab === 'dashboard' && (
            <Dashboard csProgress={csProgress} daProgress={daProgress} todos={todos} setTodos={setTodos}
              setActiveTab={setActiveTab} studyStreak={studyStreak} dailyGoalMinutes={dailyGoalMinutes}
              setDailyGoalMinutes={setDailyGoalMinutes}
              xpData={xpData} todayXp={todayXp} intentions={intentions} setIntentions={setIntentions}
              whatNow={whatNow} dueReviews={dueReviews} achievements={achievements}
              refreshXp={refreshXp} refreshIntentions={refreshIntentions} refreshReviews={refreshReviews}
              onStart5Min={(mins) => {
                setCustomDurations(prev => ({ ...prev, focus: mins }));
                setTimers(prev => ({ ...prev, focus: { timeLeft: mins * 60, isActive: true } }));
                setVisibleMode('focus'); setSessionLabel('Just 5 Minutes'); setActiveTab('tools');
              }} />
          )}
          {activeTab === 'syllabus-cs' && (
            <Syllabus data={SYLLABUS_CS} title="CS" colorClass="text-emerald-400" checkedTopics={checkedTopics}
              toggleTopic={toggleTopic} handleExplainTopic={handleExplainTopic} progress={csProgress} />
          )}
          {activeTab === 'syllabus-da' && (
            <Syllabus data={SYLLABUS_DA} title="DA" colorClass="text-violet-400" checkedTopics={checkedTopics}
              toggleTopic={toggleTopic} handleExplainTopic={handleExplainTopic} progress={daProgress} />
          )}
          {activeTab === 'upsc-syllabus' && (
            <UPSCSyllabus handleExplainTopic={handleExplainTopic} />
          )}

          {activeTab === 'planner' && <StudyPlanner />}
          {activeTab === 'library' && (
            <Library library={library} setLibrary={setLibrary} SYLLABUS_CS={SYLLABUS_CS} SYLLABUS_DA={SYLLABUS_DA} />
          )}
          {activeTab === 'tools' && (
            <Tools timers={timers} timerActive={timers[visibleMode].isActive}
              setTimerActive={(val) => setTimers(prev => ({ ...prev, [visibleMode]: { ...prev[visibleMode], isActive: val } }))}
              timeLeft={timers[visibleMode].timeLeft} timerMode={visibleMode} resetTimer={resetTimer}
              stopTimer={stopTimer} switchTimerMode={switchTimerMode} notes={notes} setNotes={setNotes}
              formatTime={formatTime} sessionLabel={sessionLabel} setSessionLabel={setSessionLabel}
              customDurations={customDurations} setCustomDurations={setCustomDurations} lastUpdated={lastUpdated}
              pomodoroCount={pomodoroCount} dailyGoalMinutes={dailyGoalMinutes}
              setDailyGoalMinutes={setDailyGoalMinutes} studyStreak={studyStreak}
              refreshXp={refreshXp} xpData={xpData} todayXp={todayXp} />
          )}
          {activeTab === 'mindcoach' && (
            <MindCoach xpData={xpData} todayXp={todayXp} intentions={intentions} setIntentions={setIntentions}
              whatNow={whatNow} dueReviews={dueReviews} setDueReviews={setDueReviews} achievements={achievements}
              refreshXp={refreshXp} refreshIntentions={refreshIntentions} refreshReviews={refreshReviews}
              onStart5Min={(mins) => {
                setCustomDurations(prev => ({ ...prev, focus: mins }));
                setTimers(prev => ({ ...prev, focus: { timeLeft: mins * 60, isActive: true } }));
                setVisibleMode('focus'); setSessionLabel('Just 5 Minutes'); setActiveTab('tools');
              }} />
          )}
        </div>
      </main>
      </div>
    </div>
  );
}

// Wrap App with ErrorBoundary
const WrappedApp = () => (
  <ErrorBoundary>
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  </ErrorBoundary>
);

export default WrappedApp;
