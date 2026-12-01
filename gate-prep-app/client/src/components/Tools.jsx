import React, { useState, useEffect} from 'react';
import { Pause, Play, RotateCcw, Square, FileText, History, Calendar, Clock, BarChart2, Plus, Maximize2, Minimize2, Settings, Tag, Trash2, Flame, Target, Keyboard, Brain, Sparkles, Award } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, ReferenceLine } from 'recharts';

const Card = ({ children, className = "" }) => (
  <div className={`bg-slate-900 border border-slate-800 rounded-xl shadow-lg p-6 ${className}`}>
    {children}
  </div>
);

// SVG Circular Progress Ring
const CircularProgress = ({ timeLeft, totalTime, isStopwatch, isActive, timerMode }) => {
  const size = 280;
  const strokeWidth = 10;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  let progress;
  if (isStopwatch) {
    // Stopwatch: fill up over 60 minutes max
    progress = Math.min(timeLeft / 3600, 1);
  } else {
    progress = totalTime > 0 ? (totalTime - timeLeft) / totalTime : 0;
  }
  const offset = circumference - progress * circumference;

  const colorMap = {
    focus: { stroke: '#10b981', glow: '#10b98140' },
    short: { stroke: '#3b82f6', glow: '#3b82f640' },
    long: { stroke: '#8b5cf6', glow: '#8b5cf640' },
    stopwatch: { stroke: '#f59e0b', glow: '#f59e0b40' },
  };
  const color = colorMap[timerMode] || colorMap.focus;

  return (
    <svg width={size} height={size} className="transform -rotate-90">
      {/* Background circle */}
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        strokeWidth={strokeWidth}
        fill="none"
        stroke="#1e293b"
      />
      {/* Progress circle */}
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        strokeWidth={strokeWidth}
        fill="none"
        stroke={color.stroke}
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        style={{
          transition: 'stroke-dashoffset 0.5s ease',
          filter: isActive ? `drop-shadow(0 0 8px ${color.glow})` : 'none'
        }}
      />
    </svg>
  );
};

// Background timer indicator dot
const TimerDot = ({ mode, isActive, timeLeft, formatTime, onClick, isVisible }) => {
  const colors = {
    focus: 'bg-emerald-500',
    short: 'bg-blue-500',
    long: 'bg-purple-500',
    stopwatch: 'bg-amber-500',
  };
  const labels = { focus: 'F', short: 'S', long: 'L', stopwatch: 'SW' };

  if (!isActive && isVisible) return null; // Don't show the currently visible one if not active

  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium transition-all ${isVisible
          ? 'bg-slate-700 text-white ring-1 ring-slate-600'
          : isActive
            ? `${colors[mode].replace('bg-', 'bg-')}/20 text-white animate-pulse`
            : 'bg-slate-800/50 text-slate-500 hover:text-slate-300'
        }`}
      title={`${mode} — ${formatTime(timeLeft)}`}
    >
      {isActive && <span className={`w-2 h-2 rounded-full ${colors[mode]}`} />}
      <span>{labels[mode]}</span>
      {isActive && <span className="font-mono text-[10px]">{formatTime(timeLeft)}</span>}
    </button>
  );
};

const Tools = ({
  timers, timerActive, setTimerActive, timeLeft, timerMode, resetTimer, stopTimer, switchTimerMode,
  notes, setNotes, formatTime,
  sessionLabel, setSessionLabel, customDurations, setCustomDurations, lastUpdated,
  pomodoroCount, dailyGoalMinutes, setDailyGoalMinutes, studyStreak,
  refreshXp, xpData, todayXp
}) => {
  const [analysis, setAnalysis] = useState({ daily: 0, weekly: 0, monthly: 0, total: 0 });
  const [history, setHistory] = useState([]);
  const [historyPage, setHistoryPage] = useState(1);
  const [historyTotal, setHistoryTotal] = useState(0);
  const [historyTotalPages, setHistoryTotalPages] = useState(1);
  const [chartData, setChartData] = useState([]);
  const [chartView, setChartView] = useState('daily');
  const [showManualEntry, setShowManualEntry] = useState(false);
  const [manualSession, setManualSession] = useState({ duration: 30, notes: '', date: new Date().toISOString().split('T')[0] });
  const [focusMode, setFocusMode] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  // Focus Journal Modal
  const [journalOpen, setJournalOpen] = useState(false);
  const [journalData, setJournalData] = useState({ focus: 3, energy: 'medium', learned: '', mood: 'neutral' });
  const [lastXpEarned, setLastXpEarned] = useState(0);

  // Enhanced stop: award XP + open journal
  const handleEnhancedStop = async () => {
    const elapsed = timerMode === 'stopwatch' ? timeLeft : (customDurations[timerMode] * 60) - timeLeft;
    const minutes = Math.floor(elapsed / 60);
    stopTimer();
    if (minutes >= 1 && (timerMode === 'focus' || timerMode === 'stopwatch')) {
      const xp = Math.max(5, Math.min(50, minutes));
      try {
        await fetch('/api/xp/add', { method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ xp_earned: xp, source: 'session', notes: sessionLabel || `${minutes}min session` }) });
        setLastXpEarned(xp);
        if (refreshXp) refreshXp();
      } catch (e) { console.error(e); }
      if (minutes >= 5) setJournalOpen(true);
    }
  };

  const submitJournal = async () => {
    try {
      await fetch('/api/journal', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ focus_rating: journalData.focus, energy_level: journalData.energy, what_learned: journalData.learned, mood: journalData.mood }) });
      if (refreshXp) refreshXp();
    } catch (e) { console.error(e); }
    setJournalOpen(false);
    setJournalData({ focus: 3, energy: 'medium', learned: '', mood: 'neutral' });
  };

  useEffect(() => {
    fetchAnalysis();
    fetchHistory();
    fetchChartData();
  }, [timerActive, chartView, lastUpdated]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e) => {
      // Don't trigger shortcuts when typing in inputs
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

      if (e.code === 'Space') {
        e.preventDefault();
        setTimerActive(!timerActive);
      } else if (e.code === 'KeyR' && !e.ctrlKey) {
        e.preventDefault();
        resetTimer(timerMode);
      } else if (e.code === 'Escape' && focusMode) {
        setFocusMode(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [timerActive, timerMode, focusMode, setTimerActive, resetTimer]);

  const fetchAnalysis = async () => {
    try {
      const res = await fetch('/api/sessions/analysis');
      if (!res.ok) throw new Error('Failed to fetch analysis');
      const data = await res.json();
      setAnalysis(data);
    } catch (err) {
      console.error("Analysis fetch error:", err);
    }
  };

  const fetchHistory = async (page = 1, append = false) => {
    try {
      const res = await fetch(`/api/sessions/history?page=${page}`);
      if (!res.ok) throw new Error('Failed to fetch history');
      const data = await res.json();
      const sessions = Array.isArray(data.sessions) ? data.sessions : (Array.isArray(data) ? data : []);
      setHistory(prev => append ? [...prev, ...sessions] : sessions);
      setHistoryPage(data.page || page);
      setHistoryTotal(data.total || sessions.length);
      setHistoryTotalPages(data.totalPages || 1);
    } catch (err) {
      console.error("History fetch error:", err);
      if (!append) setHistory([]);
    }
  };

  const fetchChartData = async () => {
    try {
      const res = await fetch(`/api/sessions/chart?view=${chartView}`);
      if (!res.ok) throw new Error('Failed to fetch chart data');
      const data = await res.json();
      setChartData(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Chart fetch error:", err);
      setChartData([]);
    }
  };

  const handleManualSubmit = async (e) => {
    e.preventDefault();
    try {
      await fetch('/api/sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          duration: manualSession.duration * 60,
          mode: 'manual',
          notes: manualSession.notes,
          date: manualSession.date
        })
      });
      setShowManualEntry(false);
      fetchAnalysis();
      fetchHistory();
      fetchChartData();
    } catch (err) { console.error(err); }
  };

  const handleDeleteSession = async (id) => {
    if (!window.confirm("Are you sure you want to delete this session?")) return;
    try {
      await fetch(`/api/sessions/${id}`, { method: 'DELETE' });
      fetchAnalysis();
      fetchHistory();
      fetchChartData();
    } catch (err) { console.error(err); }
  };

  const formatDuration = (seconds) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    if (h > 0) return `${h}h ${m}m`;
    return `${m}m`;
  };

  const totalSeconds = timerMode === 'stopwatch' ? 0 : customDurations[timerMode] * 60;
  const dailyProgressPercent = analysis.daily ? Math.min(100, Math.round((analysis.daily / 60) / dailyGoalMinutes * 100)) : 0;

  return (
    <div className="space-y-8 animate-in fade-in">
      {/* Header with Focus Mode + Keyboard Hints */}
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-3 flex-wrap">
          {/* XP Badge */}
          {xpData && (
            <div className="flex items-center gap-2 px-3 py-1.5 bg-amber-500/5 border border-amber-500/20 rounded-full">
              <Award size={14} className="text-amber-400" />
              <span className="text-sm font-bold text-amber-400">Lv.{xpData.level}</span>
              <span className="text-xs text-slate-500">{xpData.total_xp} XP</span>
              {todayXp > 0 && <span className="text-[10px] text-emerald-400">+{todayXp}</span>}
            </div>
          )}
          {/* Study Streak Badge */}
          {studyStreak > 0 && (
            <div className="flex items-center gap-1.5 px-3 py-1.5 bg-orange-500/10 border border-orange-500/30 rounded-full">
              <Flame size={16} className="text-orange-400" />
              <span className="text-sm font-bold text-orange-400">{studyStreak}</span>
              <span className="text-xs text-orange-400/60">day streak</span>
            </div>
          )}
          {/* Pomodoro Counter */}
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 rounded-full">
            <Target size={14} className="text-emerald-400" />
            <span className="text-xs text-slate-400">Pomodoro #{pomodoroCount + 1}</span>
          </div>
          {/* Last XP earned flash */}
          {lastXpEarned > 0 && (
            <div className="flex items-center gap-1 px-2 py-1 bg-emerald-500/20 border border-emerald-500/30 rounded-full animate-bounce">
              <Sparkles size={12} className="text-emerald-400" />
              <span className="text-xs font-bold text-emerald-400">+{lastXpEarned} XP</span>
            </div>
          )}
        </div>
        <div className="flex items-center gap-2">
          <div className="hidden md:flex items-center gap-1 text-[10px] text-slate-600 bg-slate-900 px-2 py-1 rounded border border-slate-800">
            <Keyboard size={10} />
            <span>Space</span>=play <span>R</span>=reset
          </div>
          <button
            onClick={() => setFocusMode(!focusMode)}
            className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all ${focusMode
                ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/20'
                : 'bg-slate-800 text-slate-400 hover:text-white'
              }`}
          >
            {focusMode ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
            {focusMode ? 'Exit Focus' : 'Focus Mode'}
          </button>
        </div>
      </div>

      {/* Background Timer Status Bar */}
      <div className="flex items-center gap-2 flex-wrap">
        <span className="text-[10px] text-slate-600 uppercase tracking-wider mr-1">Timers:</span>
        {['focus', 'short', 'long', 'stopwatch'].map(mode => (
          <TimerDot
            key={mode}
            mode={mode}
            isActive={timers[mode].isActive}
            timeLeft={timers[mode].timeLeft}
            formatTime={formatTime}
            onClick={() => switchTimerMode(mode)}
            isVisible={mode === timerMode}
          />
        ))}
      </div>

      <div className={`grid grid-cols-1 ${focusMode ? 'lg:grid-cols-1 max-w-2xl mx-auto' : 'lg:grid-cols-2'} gap-8 transition-all duration-500`}>
        {/* Main Timer Card */}
        <Card className="flex flex-col items-center justify-center py-10 text-center relative">
          {/* Settings Button */}
          <div className="absolute top-4 left-4">
            <button onClick={() => setShowSettings(!showSettings)} className="text-slate-500 hover:text-white transition-colors" title="Timer Settings">
              <Settings size={20} />
            </button>
          </div>

          {/* Total Focus & Daily Goal */}
          <div className="absolute top-4 right-4 flex flex-col items-end gap-2">
            <div>
              <div className="text-xs text-slate-500 uppercase tracking-wider mb-0.5">Total Focus</div>
              <div className="text-lg font-bold text-emerald-400 flex items-center gap-1">
                <History size={14} /> {formatDuration(analysis.total)}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500 uppercase tracking-wider mb-0.5">Daily Goal</div>
              <div className="flex items-center gap-2">
                <div className="w-20 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-blue-500 to-emerald-400 rounded-full transition-all duration-500"
                    style={{ width: `${dailyProgressPercent}%` }}
                  />
                </div>
                <span className="text-[10px] text-slate-400 font-mono">{dailyProgressPercent}%</span>
              </div>
            </div>
          </div>

          {/* Session Label Input */}
          <div className="mb-4 w-full max-w-xs relative">
            <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500">
              <Tag size={14} />
            </div>
            <input
              type="text"
              placeholder="What are you focusing on?"
              className="w-full bg-slate-950 border border-slate-800 rounded-full py-2 pl-9 pr-4 text-sm text-white focus:outline-none focus:border-emerald-500 transition-colors text-center"
              value={sessionLabel}
              onChange={(e) => setSessionLabel(e.target.value)}
              disabled={timerActive}
            />
          </div>

          {/* Active Session Label */}
          {timerActive && sessionLabel && (
            <div className="text-xs text-slate-400 mb-2 animate-pulse">
              Focusing on: <span className="text-white font-medium">{sessionLabel}</span>
            </div>
          )}

          {/* SVG Circular Progress Timer */}
          <div className="mb-6 relative">
            <CircularProgress
              timeLeft={timeLeft}
              totalTime={totalSeconds}
              isStopwatch={timerMode === 'stopwatch'}
              isActive={timerActive}
              timerMode={timerMode}
            />
            {/* Timer text overlay */}
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <div className="text-6xl font-mono font-bold text-white tracking-wider">
                {timerMode === 'stopwatch' && timeLeft >= 3600
                  ? `${Math.floor(timeLeft / 3600)}:${String(Math.floor((timeLeft % 3600) / 60)).padStart(2, '0')}:${String(timeLeft % 60).padStart(2, '0')}`
                  : formatTime(timeLeft)
                }
              </div>
              <div className="text-xs text-slate-500 uppercase tracking-widest mt-2">
                {timerMode === 'stopwatch' ? 'Stopwatch' : timerMode === 'focus' ? 'Focus' : timerMode === 'short' ? 'Short Break' : 'Long Break'}
              </div>
            </div>
          </div>

          {/* Timer Mode Switcher & Settings */}
          {showSettings ? (
            <div className="mb-6 bg-slate-950 p-4 rounded-lg border border-slate-800 animate-in fade-in w-full max-w-sm">
              <h4 className="text-xs font-semibold text-slate-500 uppercase mb-3">Timer Settings</h4>
              <div className="grid grid-cols-3 gap-3 mb-3">
                <div>
                  <label className="text-[10px] text-emerald-400 block mb-1">Focus (min)</label>
                  <input type="number" min="1" value={customDurations.focus} onChange={(e) => setCustomDurations({ ...customDurations, focus: parseInt(e.target.value) || 1 })} className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1 text-center text-sm text-white" />
                </div>
                <div>
                  <label className="text-[10px] text-blue-400 block mb-1">Short (min)</label>
                  <input type="number" min="1" value={customDurations.short} onChange={(e) => setCustomDurations({ ...customDurations, short: parseInt(e.target.value) || 1 })} className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1 text-center text-sm text-white" />
                </div>
                <div>
                  <label className="text-[10px] text-purple-400 block mb-1">Long (min)</label>
                  <input type="number" min="1" value={customDurations.long} onChange={(e) => setCustomDurations({ ...customDurations, long: parseInt(e.target.value) || 1 })} className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1 text-center text-sm text-white" />
                </div>
              </div>
              <div className="mb-3">
                <label className="text-[10px] text-blue-400 block mb-1">Daily Goal (minutes)</label>
                <input type="number" min="30" step="30" value={dailyGoalMinutes} onChange={(e) => setDailyGoalMinutes(parseInt(e.target.value) || 240)} className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1 text-center text-sm text-white" />
              </div>
              <button onClick={() => { setShowSettings(false); resetTimer(timerMode); }} className="w-full py-1.5 bg-slate-800 hover:bg-slate-700 text-xs text-white rounded transition-colors">Save & Reset Timer</button>
            </div>
          ) : (
            <div className="flex flex-wrap justify-center gap-3 mb-6">
              <button onClick={() => switchTimerMode('focus')} className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${timerMode === 'focus' ? 'bg-emerald-500/20 text-emerald-400 ring-1 ring-emerald-500/50' : 'text-slate-500 hover:text-white'}`}>
                Focus ({customDurations.focus}m)
              </button>
              <button onClick={() => switchTimerMode('short')} className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${timerMode === 'short' ? 'bg-blue-500/20 text-blue-400 ring-1 ring-blue-500/50' : 'text-slate-500 hover:text-white'}`}>
                Short ({customDurations.short}m)
              </button>
              <button onClick={() => switchTimerMode('long')} className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${timerMode === 'long' ? 'bg-purple-500/20 text-purple-400 ring-1 ring-purple-500/50' : 'text-slate-500 hover:text-white'}`}>
                Long ({customDurations.long}m)
              </button>
              <button onClick={() => switchTimerMode('stopwatch')} className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${timerMode === 'stopwatch' ? 'bg-amber-500/20 text-amber-400 ring-1 ring-amber-500/50' : 'text-slate-500 hover:text-white'}`}>
                Stopwatch
              </button>
            </div>
          )}

          {/* Play / Stop / Reset Controls */}
          <div className="flex gap-4">
            <button
              onClick={() => setTimerActive(!timerActive)}
              className={`w-16 h-16 rounded-full flex items-center justify-center transition-all shadow-lg ${timerActive
                  ? 'bg-slate-200 text-slate-900 hover:bg-white shadow-white/10'
                  : 'bg-white text-slate-900 hover:bg-slate-200 shadow-white/10'
                }`}
            >
              {timerActive ? <Pause size={28} fill="currentColor" /> : <Play size={28} fill="currentColor" className="ml-1" />}
            </button>
            <button
              onClick={handleEnhancedStop}
              className="w-16 h-16 rounded-full bg-red-500/20 text-red-500 flex items-center justify-center hover:bg-red-500/30 transition-colors border border-red-500/50"
              title="Stop, Save & Earn XP"
            >
              <Square size={24} fill="currentColor" />
            </button>
            <button
              onClick={() => resetTimer(timerMode)}
              className="w-16 h-16 rounded-full bg-slate-800 text-white flex items-center justify-center hover:bg-slate-700 transition-colors"
              title="Reset"
            >
              <RotateCcw size={24} />
            </button>
          </div>
        </Card>

        {/* Scratchpad - Hide in Focus Mode */}
        <div className={`flex flex-col h-full ${focusMode ? 'hidden' : ''}`}>
          <div className="bg-slate-900 border border-slate-800 rounded-t-xl p-4 flex justify-between items-center">
            <h3 className="font-semibold text-white flex items-center gap-2">
              <FileText size={18} /> Scratchpad
            </h3>
            <span className="text-xs text-slate-500">Auto-saving enabled</span>
          </div>
          <textarea
            className="flex-1 w-full bg-slate-950 border-x border-b border-slate-800 p-6 text-slate-300 font-mono focus:outline-none resize-none rounded-b-xl min-h-[300px]"
            placeholder="// Type your quick formulas, concepts or thoughts here..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>
      </div>

      {/* Analysis Section - Hide in Focus Mode */}
      {!focusMode && (
        <>
          {/* Daily Goal Progress Card */}
          <Card className="bg-gradient-to-r from-slate-900 to-slate-900/50 border-slate-800">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                <Target className="text-blue-400" size={20} /> Today's Study Goal
              </h3>
              <span className="text-2xl font-bold text-white">{dailyProgressPercent}%</span>
            </div>
            <div className="w-full bg-slate-800 rounded-full h-3 overflow-hidden mb-2">
              <div
                className={`h-full rounded-full transition-all duration-700 ${dailyProgressPercent >= 100
                    ? 'bg-gradient-to-r from-emerald-500 to-emerald-400'
                    : 'bg-gradient-to-r from-blue-600 to-emerald-500'
                  }`}
                style={{ width: `${dailyProgressPercent}%` }}
              />
            </div>
            <div className="flex justify-between text-xs text-slate-500">
              <span>{formatDuration(analysis.daily)} studied today</span>
              <span>Goal: {Math.floor(dailyGoalMinutes / 60)}h {dailyGoalMinutes % 60}m</span>
            </div>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="bg-slate-900/50 border-slate-800">
              <div className="flex items-center gap-3 mb-2">
                <div className="p-2 bg-blue-500/10 rounded-lg text-blue-400"><Clock size={20} /></div>
                <span className="text-slate-400 text-sm font-medium">Today</span>
              </div>
              <div className="text-2xl font-bold text-white">{formatDuration(analysis.daily)}</div>
            </Card>
            <Card className="bg-slate-900/50 border-slate-800">
              <div className="flex items-center gap-3 mb-2">
                <div className="p-2 bg-violet-500/10 rounded-lg text-violet-400"><Calendar size={20} /></div>
                <span className="text-slate-400 text-sm font-medium">This Week</span>
              </div>
              <div className="text-2xl font-bold text-white">{formatDuration(analysis.weekly)}</div>
            </Card>
            <Card className="bg-slate-900/50 border-slate-800">
              <div className="flex items-center gap-3 mb-2">
                <div className="p-2 bg-emerald-500/10 rounded-lg text-emerald-400"><History size={20} /></div>
                <span className="text-slate-400 text-sm font-medium">This Month</span>
              </div>
              <div className="text-2xl font-bold text-white">{formatDuration(analysis.monthly)}</div>
            </Card>
          </div>

          {/* Study Trend Chart */}
          <Card className="p-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between mb-6 gap-4">
              <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                <BarChart2 className="text-slate-400" size={20} /> Study Trend
              </h3>
              <div className="flex bg-slate-950 rounded-lg p-1 border border-slate-800">
                {['daily', 'weekly', 'monthly'].map((view) => (
                  <button
                    key={view}
                    onClick={() => setChartView(view)}
                    className={`px-4 py-1.5 rounded-md text-xs font-medium capitalize transition-all ${chartView === view
                        ? 'bg-slate-800 text-white shadow-sm'
                        : 'text-slate-500 hover:text-slate-300'
                      }`}
                  >
                    {view}
                  </button>
                ))}
              </div>
            </div>
            <div className="h-64 w-full min-h-[250px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={Array.isArray(chartData) ? chartData : []}>
                  <XAxis
                    dataKey="name"
                    stroke="#64748b"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    stroke="#64748b"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(value) => `${Math.abs(value)}m`}
                  />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '8px' }}
                    labelStyle={{ color: '#e2e8f0', fontWeight: 600, marginBottom: '4px' }}
                    itemStyle={{ color: '#94a3b8' }}
                    cursor={{ fill: '#1e293b' }}
                    formatter={(value) => [
                      `${Math.abs(value)} mins`,
                      value >= 0 ? 'Focus Time' : 'Break Time'
                    ]}
                  />
                  <ReferenceLine y={0} stroke="#334155" />
                  <Bar dataKey="minutes" radius={[4, 4, 0, 0]}>
                    {chartData.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={entry.minutes >= 0 ? '#10b981' : '#ef4444'}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          {/* Recent History */}
          <Card>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                <History className="text-slate-400" size={20} /> Recent Sessions
              </h3>
              <button
                onClick={() => setShowManualEntry(!showManualEntry)}
                className="text-xs bg-slate-800 hover:bg-slate-700 text-white px-3 py-1.5 rounded-lg flex items-center gap-1 transition-colors"
              >
                <Plus size={14} /> Add Session
              </button>
            </div>

            {showManualEntry && (
              <div className="mb-6 bg-slate-950 p-4 rounded-lg border border-slate-800 animate-in slide-in-from-top-2">
                <form onSubmit={handleManualSubmit} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs text-slate-500 mb-1">Date</label>
                      <input
                        type="date"
                        required
                        className="w-full bg-slate-900 border border-slate-800 rounded px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
                        value={manualSession.date}
                        onChange={e => setManualSession({ ...manualSession, date: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-500 mb-1">Duration (Minutes)</label>
                      <input
                        type="number"
                        required
                        min="1"
                        className="w-full bg-slate-900 border border-slate-800 rounded px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
                        value={manualSession.duration}
                        onChange={e => setManualSession({ ...manualSession, duration: parseInt(e.target.value) })}
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">Notes</label>
                    <input
                      type="text"
                      placeholder="What did you study?"
                      className="w-full bg-slate-900 border border-slate-800 rounded px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
                      value={manualSession.notes}
                      onChange={e => setManualSession({ ...manualSession, notes: e.target.value })}
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowManualEntry(false)}
                      className="px-3 py-1.5 text-xs text-slate-400 hover:text-white"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-3 py-1.5 text-xs bg-emerald-600 hover:bg-emerald-500 text-white rounded"
                    >
                      Save Session
                    </button>
                  </div>
                </form>
              </div>
            )}

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-slate-400">
                <thead className="text-xs uppercase bg-slate-950 text-slate-500">
                  <tr>
                    <th className="px-4 py-3 rounded-l-lg">Date</th>
                    <th className="px-4 py-3">Mode</th>
                    <th className="px-4 py-3">Label</th>
                    <th className="px-4 py-3">Duration</th>
                    <th className="px-4 py-3">Notes</th>
                    <th className="px-4 py-3 rounded-r-lg w-10"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {history.length === 0 && (
                    <tr>
                      <td colSpan="6" className="px-4 py-8 text-center text-slate-600">No sessions recorded yet.</td>
                    </tr>
                  )}
                  {history.map((session) => (
                    <tr key={session.id} className="hover:bg-slate-800/30 transition-colors group">
                      <td className="px-4 py-3 font-mono text-slate-300">
                        {new Date(session.start_time).toLocaleDateString()} <span className="text-slate-600">|</span> {new Date(session.start_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-1 rounded text-xs font-medium ${session.mode === 'focus' ? 'bg-emerald-500/10 text-emerald-400' :
                            session.mode === 'short' ? 'bg-blue-500/10 text-blue-400' :
                              session.mode === 'manual' ? 'bg-amber-500/10 text-amber-400' :
                                'bg-purple-500/10 text-purple-400'
                          }`}>
                          {session.mode.toUpperCase()}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-200 truncate max-w-[150px]" title={session.session_label || ''}>
                        {session.session_label || <span className="text-slate-600">—</span>}
                      </td>
                      <td className="px-4 py-3 font-medium text-white">{formatDuration(session.duration)}</td>
                      <td className="px-4 py-3 truncate max-w-[200px]">{session.notes}</td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => handleDeleteSession(session.id)}
                          className="text-slate-600 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100"
                          title="Delete Session"
                        >
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {historyPage < historyTotalPages && (
              <button
                onClick={() => fetchHistory(historyPage + 1, true)}
                className="w-full mt-3 py-2 text-xs text-slate-400 hover:text-white bg-slate-800/50 hover:bg-slate-800 rounded-lg transition-colors"
              >
                Load More ({historyTotal - history.length} remaining)
              </button>
            )}
          </Card>
        </>
      )}

      {/* Focus Journal Modal */}
      <FocusJournalModal open={journalOpen} onClose={() => setJournalOpen(false)}
        data={journalData} setData={setJournalData} onSubmit={submitJournal} />
    </div>
  );
};

// Focus Journal Modal (integrated)
const FocusJournalModal = ({ open, onClose, data, setData, onSubmit }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl w-full max-w-md p-6 space-y-4" onClick={e => e.stopPropagation()}>
        <h3 className="text-lg font-bold text-white flex items-center gap-2"><Brain className="w-5 h-5 text-violet-400" /> Session Reflection</h3>
        <p className="text-xs text-slate-400">Students who reflect retain 40% more. This takes 30 seconds.</p>
        <div>
          <label className="text-xs text-slate-400 block mb-2">How focused were you?</label>
          <div className="flex gap-2">
            {[1,2,3,4,5].map(n => (
              <button key={n} onClick={() => setData({...data, focus: n})}
                className={`flex-1 py-2 rounded-lg text-sm font-bold transition-all ${data.focus === n ? 'bg-violet-500 text-white' : 'bg-slate-800 text-slate-400 hover:bg-slate-700'}`}>{n}</button>
            ))}
          </div>
          <div className="flex justify-between text-[10px] text-slate-500 mt-1"><span>Distracted</span><span>Deep Flow</span></div>
        </div>
        <div>
          <label className="text-xs text-slate-400 block mb-2">Energy</label>
          <div className="flex gap-2">
            {['low','medium','high','peak'].map(e => (
              <button key={e} onClick={() => setData({...data, energy: e})}
                className={`flex-1 py-2 rounded-lg text-xs capitalize ${data.energy === e ? 'bg-cyan-500 text-white' : 'bg-slate-800 text-slate-400'}`}>{e}</button>
            ))}
          </div>
        </div>
        <textarea value={data.learned} onChange={e => setData({...data, learned: e.target.value})} placeholder="What did you learn / accomplish?"
          className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-violet-500 resize-none" rows={2} />
        <div>
          <label className="text-xs text-slate-400 block mb-2">Mood after session</label>
          <div className="flex gap-2">
            {[{v:'frustrated',e:'😤'},{v:'neutral',e:'😐'},{v:'focused',e:'🎯'},{v:'flow',e:'🌊'},{v:'satisfied',e:'😊'}].map(m => (
              <button key={m.v} onClick={() => setData({...data, mood: m.v})}
                className={`flex-1 py-2 rounded-lg text-xl transition-all ${data.mood === m.v ? 'bg-amber-500/20 scale-110' : 'opacity-40 hover:opacity-70'}`}>{m.e}</button>
            ))}
          </div>
        </div>
        <div className="flex gap-2">
          <button onClick={onClose} className="flex-1 py-2.5 rounded-xl text-sm text-slate-400 hover:text-white bg-slate-800">Skip</button>
          <button onClick={onSubmit}
            className="flex-1 bg-gradient-to-r from-violet-500 to-purple-600 text-white font-bold py-2.5 rounded-xl text-sm flex items-center justify-center gap-2">
            <Sparkles size={14} /> Log (+15 XP)
          </button>
        </div>
      </div>
    </div>
  );
};

export default Tools;
