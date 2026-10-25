import React, { useState, useEffect } from 'react';
import {
  BarChart3, Cpu, BrainCircuit, Clock, Zap, Target, Plus, Trash2,
  CheckSquare, Square, Flame, GraduationCap, CalendarDays, Heart,
  CheckCircle2, Circle, Timer, RotateCcw, Trophy, Sparkles,
  UserPlus, Copy
} from 'lucide-react';
import StudyHeatmap from './StudyHeatmap';

const ProgressBar = ({ value, max, color = "bg-blue-500" }) => (
  <div className="w-full bg-slate-800 rounded-full h-2.5 mb-1 overflow-hidden">
    <div className={`h-2.5 rounded-full transition-all duration-500 ease-out ${color}`} style={{ width: `${Math.min(100, (value / max) * 100)}%` }} />
  </div>
);

const Card = ({ children, className = "" }) => (
  <div className={`bg-slate-900 border border-slate-800 rounded-xl shadow-lg p-6 ${className}`}>{children}</div>
);

const Dashboard = ({
  csProgress, daProgress, todos, setTodos, setActiveTab, studyStreak,
  dailyGoalMinutes, setDailyGoalMinutes,
  // ═══ Unified Mind State (from App.jsx) ═══
  xpData, todayXp, intentions, setIntentions, whatNow, dueReviews,
  achievements, refreshXp, refreshIntentions, refreshReviews, onStart5Min
}) => {
  const [newTodo, setNewTodo] = useState("");
  const [analysisData, setAnalysisData] = useState({ daily: 0, weekly: 0, monthly: 0, total: 0 });
  const [playlistStats, setPlaylistStats] = useState([]);
  // Intention form state
  const [editingIntentions, setEditingIntentions] = useState(false);
  const [intForm, setIntForm] = useState({ intention_1: '', intention_2: '', intention_3: '' });

  useEffect(() => {
    fetch('/api/dashboard/data').then(r => r.json()).then(d => setPlaylistStats(d.playlists || [])).catch(() => {});
    fetch('/api/sessions/analysis').then(r => r.json()).then(setAnalysisData).catch(() => {});
  }, []);

  useEffect(() => {
    if (intentions) setIntForm({ intention_1: intentions.intention_1 || '', intention_2: intentions.intention_2 || '', intention_3: intentions.intention_3 || '' });
  }, [intentions]);

  // ─── Todo actions ─────────────────────────────
  const addTodo = async (e) => {
    e.preventDefault();
    if (!newTodo.trim()) return;
    try {
      const res = await fetch('/api/todos', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: newTodo }) });
      setTodos([await res.json(), ...todos]); setNewTodo("");
    } catch (err) { console.error(err); }
  };
  const toggleTodo = async (id) => {
    const todo = todos.find(t => t.id === id);
    await fetch(`/api/todos/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ is_done: !todo.is_done }) });
    setTodos(todos.map(t => t.id === id ? { ...t, is_done: !t.is_done } : t));
  };
  const deleteTodo = async (id) => {
    await fetch(`/api/todos/${id}`, { method: 'DELETE' });
    setTodos(todos.filter(t => t.id !== id));
  };

  // ─── Intention actions ────────────────────────
  const saveIntentions = async (e) => {
    e.preventDefault();
    await fetch('/api/intentions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(intForm) });
    await fetch('/api/xp/add', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ xp_earned: 10, source: 'daily_intention' }) });
    refreshIntentions(); refreshXp(); setEditingIntentions(false);
  };
  const toggleIntention = async (num) => {
    const res = await fetch('/api/intentions/toggle', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ field: `completed_${num}` }) });
    const data = await res.json();
    setIntentions(prev => ({ ...prev, [`completed_${num}`]: data.value }));
  };

  // ─── Review actions ───────────────────────────
  const completeReview = async (id, level) => {
    await fetch('/api/reviews/complete', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, review_level: level }) });
    refreshReviews(); refreshXp();
  };

  const gateDays = Math.max(0, Math.ceil((new Date('2027-02-15') - new Date()) / 86400000));
  const upscDays = Math.max(0, Math.ceil((new Date('2027-06-15') - new Date()) / 86400000));
  const formatHours = (s) => s ? `${(s / 3600).toFixed(1)}h` : '0h';
  const hour = new Date().getHours();
  const greeting = hour < 12 ? '🌅 Good morning, Suraj.' : hour < 17 ? '☀️ Good afternoon.' : '🌙 Good evening, Suraj.';

  // Phase detection — college months are May (4) and December (11)
  const month = new Date().getMonth();
  const isCollegeMonth = month === 4 || month === 11;
  const currentPhase = month === 4 ? '🎓 College Exams — Full Pause' : month === 3 ? 'Phase 1: Foundation' : month >= 5 && month <= 8 ? 'Phase 2: Core Build' : month >= 9 && month <= 10 ? 'Phase 3: Advanced' : month === 11 ? '🎓 College Exams — Full Pause' : month === 0 ? 'Phase 5: Mock Blitz' : 'Phase 6: Final Prep';

  // Smart nudge — college-month aware
  const nudges = isCollegeMonth
    ? ["🎓 No guilt. One good exam month > two mediocre study months.",
       "📰 Keep 30-min The Hindu daily. Do not break this habit — even now.",
       "⏳ The plan has buffer built in. 32 productive weeks is more than enough.",
       "💤 Focus on college exams. GATE & UPSC will be here when you return."]
    : hour < 12
    ? ["🧠 Your prefrontal cortex peaks in the first 2 hours after waking. Use it for GATE's hardest topics.",
       "📌 Today's compound interest: 1 hour now = 365 hours of expertise by next year."]
    : hour < 18
    ? ["🎯 Afternoon dip is real. Stick to practice problems — not new concepts.",
       "💡 You've survived the hardest part (starting). Keep going."]
    : ["🌙 You've earned your rest. A tired brain forgets faster than it learns.",
       "💤 Sleep consolidates memory. This rest is productive."];
  const [nudgeIdx] = useState(() => Math.floor(Math.random() * nudges.length));

  const today = new Date().toISOString().split('T')[0];
  const getNextDue = (r) => {
    if (r.review_1_date <= today && !r.review_1_done) return { level: '1', label: '24h review' };
    if (r.review_3_date <= today && !r.review_3_done) return { level: '3', label: '3-day' };
    if (r.review_7_date <= today && !r.review_7_done) return { level: '7', label: '1-week' };
    if (r.review_14_date <= today && !r.review_14_done) return { level: '14', label: '2-week' };
    if (r.review_30_date <= today && !r.review_30_done) return { level: '30', label: '1-month' };
    return null;
  };

  const xpPct = Math.min(100, (xpData.xp_in_level / xpData.xp_for_next) * 100);
  const unlockedCount = achievements.filter(a => a.unlocked_at).length;

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      {/* ─── Header + Greeting ─────────────────── */}
      <header>
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-3xl font-bold text-white tracking-tight">{greeting}</h1>
            <div className="flex items-center gap-3 mt-1 flex-wrap">
              <span className="text-slate-400 text-sm">GATE DA 2027 + UPSC Prelims 2027</span>
              {studyStreak > 0 && (
                <span className="flex items-center gap-1.5 px-2.5 py-0.5 bg-orange-500/10 border border-orange-500/30 rounded-full text-xs font-bold text-orange-400">
                  <Flame size={12} /> {studyStreak} day streak
                </span>
              )}
              <span className="flex items-center gap-1.5 px-2.5 py-0.5 bg-cyan-500/10 border border-cyan-500/30 rounded-full text-xs text-cyan-400">
                <CalendarDays size={12} /> {currentPhase}
              </span>
            </div>
          </div>
          {/* XP Badge */}
          <div className="flex items-center gap-3 px-4 py-2 rounded-xl border border-amber-500/20 bg-amber-500/5">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center text-lg font-black text-white">
              {xpData.level}
            </div>
            <div>
              <div className="text-white font-bold text-sm">{xpData.title}</div>
              <div className="w-24 bg-slate-800 rounded-full h-1.5 mt-1 overflow-hidden">
                <div className="h-1.5 rounded-full bg-gradient-to-r from-amber-500 to-orange-500 transition-all" style={{ width: `${xpPct}%` }} />
              </div>
              <div className="text-[9px] text-slate-500">{xpData.total_xp} XP {todayXp > 0 && <span className="text-emerald-400">+{todayXp} today</span>}</div>
            </div>
            {unlockedCount > 0 && (
              <div className="text-xs text-yellow-400 flex items-center gap-1"><Trophy size={14} /> {unlockedCount}</div>
            )}
          </div>
        </div>
      </header>

      {/* ─── "What Now?" + Smart Nudge ─────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {whatNow && (
          <div className={`lg:col-span-2 rounded-xl border p-5 ${
            whatNow.urgency === 'high' ? 'border-emerald-500/40 bg-gradient-to-br from-emerald-500/10 to-slate-900' :
            whatNow.urgency === 'rest' ? 'border-violet-500/30 bg-gradient-to-br from-violet-500/5 to-slate-900' :
            'border-blue-500/30 bg-gradient-to-br from-blue-500/5 to-slate-900'
          }`}>
            <div className="flex items-center gap-2 mb-1">
              <Zap className={`w-5 h-5 ${whatNow.urgency === 'high' ? 'text-emerald-400 animate-pulse' : whatNow.urgency === 'rest' ? 'text-violet-400' : 'text-blue-400'}`} />
              <span className="text-xs uppercase tracking-widest font-bold text-slate-400">Right Now</span>
              {dueReviews.length > 0 && (
                <span className="ml-auto text-[10px] px-2 py-0.5 rounded-full bg-orange-500/20 text-orange-400 border border-orange-500/20">
                  🔄 {dueReviews.length} review{dueReviews.length > 1 ? 's' : ''} due
                </span>
              )}
            </div>
            <h2 className="text-2xl font-bold text-white mt-1">{whatNow.block}</h2>
            <p className="text-slate-300 mt-1 text-sm">{whatNow.activity}</p>
            <div className="mt-3 px-3 py-2 rounded-lg bg-slate-950/50 border border-slate-800">
              <p className="text-xs text-slate-400 italic">💡 {whatNow.tip}</p>
            </div>
          </div>
        )}
        <div className="space-y-3">
          {/* Mind Coach Nudge */}
          <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
            <div className="flex items-start gap-2">
              <Heart className="w-4 h-4 text-pink-400 flex-shrink-0 mt-0.5" />
              <div>
                <div className="text-[10px] uppercase tracking-wider text-pink-400 font-bold mb-1">Mind Coach</div>
                <p className="text-sm text-slate-300">{nudges[nudgeIdx]}</p>
              </div>
            </div>
          </div>
          {/* Just 5 Min */}
          <button onClick={() => onStart5Min && onStart5Min(5)}
            className="group w-full overflow-hidden rounded-xl border border-emerald-500/30 bg-gradient-to-r from-emerald-500/10 to-cyan-500/10 p-4 transition-all hover:border-emerald-500/50 hover:shadow-lg hover:shadow-emerald-500/10 active:scale-[0.98] text-left">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-[10px] uppercase tracking-wider text-emerald-400 font-bold">⚡ Procrastination Buster</div>
                <h3 className="text-lg font-bold text-white">Just 5 Minutes</h3>
                <p className="text-[11px] text-slate-400">Starting is 10x harder than continuing.</p>
              </div>
              <Timer className="w-8 h-8 text-emerald-400 opacity-60 group-hover:animate-pulse" />
            </div>
          </button>
        </div>
      </div>

      {/* ─── Exam Countdowns ──────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Card className="border-l-4 border-l-violet-500">
          <div className="flex justify-between items-center mb-2"><h3 className="text-xs font-semibold text-slate-400">GATE DA</h3><Target className="text-violet-500 w-4 h-4" /></div>
          <div className="text-3xl font-bold text-white">{gateDays}</div>
          <p className="text-[10px] text-slate-500">days to Feb 2027</p>
        </Card>
        <Card className="border-l-4 border-l-amber-500">
          <div className="flex justify-between items-center mb-2"><h3 className="text-xs font-semibold text-slate-400">UPSC Prelims</h3><GraduationCap className="text-amber-500 w-4 h-4" /></div>
          <div className="text-3xl font-bold text-white">{upscDays}</div>
          <p className="text-[10px] text-slate-500">days to Jun 2027</p>
        </Card>
        <Card className="border-l-4 border-l-emerald-500">
          <div className="flex justify-between items-center mb-2"><h3 className="text-xs font-semibold text-slate-400">DA Progress</h3><BrainCircuit className="text-emerald-500 w-4 h-4" /></div>
          <div className="text-3xl font-bold text-white mb-1">{daProgress}%</div>
          <ProgressBar value={daProgress} max={100} color="bg-emerald-500" />
        </Card>
        <Card className="border-l-4 border-l-pink-500">
          <div className="flex justify-between items-center mb-2"><h3 className="text-xs font-semibold text-slate-400">Study Today</h3><Clock className="text-pink-500 w-4 h-4" /></div>
          <div className="text-3xl font-bold text-white">{formatHours(analysisData.daily)}</div>
          <ProgressBar value={analysisData.daily / 60} max={dailyGoalMinutes} color="bg-pink-500" />
        </Card>
      </div>

      {/* ─── Study Time Stats ─────────────────── */}
      <div className="grid grid-cols-3 gap-4">
        {[{ l: 'This Week', v: formatHours(analysisData.weekly), c: 'text-blue-400' },
          { l: 'This Month', v: formatHours(analysisData.monthly), c: 'text-emerald-400' },
          { l: 'All Time', v: formatHours(analysisData.total), c: 'text-violet-400' }
        ].map(s => (
          <div key={s.l} className="bg-slate-900 border border-slate-800 rounded-xl p-4 text-center">
            <div className={`text-2xl font-bold ${s.c}`}>{s.v}</div>
            <div className="text-xs text-slate-500 mt-1">{s.l}</div>
          </div>
        ))}
      </div>

      {/* ─── Study Heatmap ─────────────────────── */}
      <StudyHeatmap />

      {/* ─── Daily Intentions + Spaced Reviews ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Intentions (replaces old separate Daily Goals) */}
        <Card>
          <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <Target className="w-5 h-5 text-cyan-400" /> Today's Contract
          </h3>
          {!intentions || editingIntentions ? (
            <form onSubmit={saveIntentions} className="space-y-3">
              <div className="text-xs text-cyan-400 font-semibold uppercase tracking-wider mb-1">📋 Today I Will...</div>
              {[1, 2, 3].map(n => (
                <input key={n} type="text" value={intForm[`intention_${n}`]} onChange={e => setIntForm({ ...intForm, [`intention_${n}`]: e.target.value })}
                  placeholder={n === 1 ? 'e.g., Complete Linear Algebra Ch.3' : n === 2 ? 'e.g., Read NCERT History Ch.5' : 'e.g., 30 min The Hindu + notes'}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-4 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-500 transition-colors" />
              ))}
              <button type="submit" className="w-full bg-cyan-500 hover:bg-cyan-600 text-white font-bold py-2.5 rounded-lg text-sm flex items-center justify-center gap-2 transition-colors">
                <Target size={16} /> Lock In My Intentions (+10 XP)
              </button>
            </form>
          ) : (
            <div className="space-y-2">
              {[1, 2, 3].map(n => {
                const text = intentions[`intention_${n}`];
                const done = intentions[`completed_${n}`];
                if (!text) return null;
                return (
                  <button key={n} onClick={() => toggleIntention(n)}
                    className={`w-full flex items-center gap-3 p-3 rounded-lg border text-left transition-all ${done ? 'border-emerald-500/30 bg-emerald-500/5' : 'border-slate-800 bg-slate-950/50 hover:border-slate-700'}`}>
                    {done ? <CheckCircle2 size={20} className="text-emerald-400 flex-shrink-0" /> : <Circle size={20} className="text-slate-600 flex-shrink-0" />}
                    <span className={`text-sm ${done ? 'line-through text-slate-500' : 'text-slate-200'}`}>{text}</span>
                  </button>
                );
              })}
              <button onClick={() => setEditingIntentions(true)} className="text-xs text-slate-500 hover:text-white mt-2">Edit intentions</button>
            </div>
          )}
        </Card>

        {/* Spaced Reviews Due */}
        <Card className={dueReviews.length > 0 ? 'border-l-4 border-l-orange-500' : ''}>
          <h3 className="text-lg font-semibold text-white mb-3 flex items-center gap-2">
            <RotateCcw className="w-5 h-5 text-orange-400" /> Spaced Reviews
            {dueReviews.length > 0 && <span className="text-xs px-2 py-0.5 rounded-full bg-orange-500/20 text-orange-400">{dueReviews.length} due</span>}
          </h3>
          {dueReviews.length === 0 ? (
            <div className="text-center py-6 text-slate-500 text-sm">✅ No reviews due. Your memory is consolidating!</div>
          ) : (
            <div className="space-y-2 max-h-[220px] overflow-y-auto">
              {dueReviews.map(r => {
                const due = getNextDue(r);
                if (!due) return null;
                return (
                  <div key={r.id} className="flex items-center gap-3 p-3 rounded-lg bg-slate-950/50 border border-slate-800 group">
                    <div className="flex-1 min-w-0">
                      <div className="text-sm text-white truncate">{r.topic_name}</div>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-orange-500/10 text-orange-400">{due.label}</span>
                        <span className="text-[10px] text-slate-500">{r.exam_type}</span>
                      </div>
                    </div>
                    <button onClick={() => completeReview(r.id, due.level)}
                      className="px-3 py-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 text-xs font-medium hover:bg-emerald-500/20 transition-colors flex-shrink-0">
                      ✓ Done (+25 XP)
                    </button>
                  </div>
                );
              })}
            </div>
          )}
          <p className="text-[10px] text-slate-500 mt-3 italic">70% of what you learn is forgotten within 24h without review.</p>
        </Card>
      </div>

      {/* ─── Tasks + Quick Actions ────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <CheckSquare className="w-5 h-5 text-emerald-400" /> Tasks
          </h3>
          <form onSubmit={addTodo} className="flex gap-2 mb-4">
            <input type="text" value={newTodo} onChange={(e) => setNewTodo(e.target.value)} placeholder="Add a task..."
              className="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-4 py-2 text-sm text-white focus:outline-none focus:border-emerald-500 transition-colors" />
            <button type="submit" className="bg-emerald-500 hover:bg-emerald-600 text-white p-2 rounded-lg"><Plus size={20} /></button>
          </form>
          <div className="space-y-2 max-h-[200px] overflow-y-auto">
            {todos.length === 0 && <div className="text-center text-slate-500 py-4 text-sm">No tasks yet.</div>}
            {todos.map(todo => (
              <div key={todo.id} className={`group flex items-center gap-3 p-3 rounded-lg border transition-all ${todo.is_done ? 'bg-slate-900/50 border-slate-800 opacity-60' : 'bg-slate-800/50 border-slate-700'}`}>
                <button onClick={() => toggleTodo(todo.id)} className={`flex-shrink-0 ${todo.is_done ? 'text-emerald-500' : 'text-slate-400'}`}>
                  {todo.is_done ? <CheckSquare size={20} /> : <Square size={20} />}
                </button>
                <span className={`flex-1 text-sm ${todo.is_done ? 'line-through text-slate-500' : 'text-slate-200'}`}>{todo.text}</span>
                <button onClick={() => deleteTodo(todo.id)} className="text-slate-500 hover:text-red-400 opacity-0 group-hover:opacity-100"><Trash2 size={16} /></button>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-yellow-400" /> Quick Actions
          </h3>
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: 'Focus Timer', sub: 'Start a session', color: 'text-pink-400', tab: 'tools' },
              { label: 'GATE DA Topics', sub: 'Continue tracking', color: 'text-violet-400', tab: 'syllabus-da' },
              { label: 'UPSC Syllabus', sub: 'Track NCERTs', color: 'text-amber-400', tab: 'upsc-syllabus' },
              { label: 'Study Planner', sub: 'Timetable & phases', color: 'text-cyan-400', tab: 'planner' },
              { label: 'Library & PYQs', sub: 'Books & resources', color: 'text-emerald-400', tab: 'library' },
              { label: 'CS Stream', sub: 'Core CS topics', color: 'text-emerald-400', tab: 'syllabus-cs' },
            ].map(item => (
              <button key={item.tab} onClick={() => setActiveTab(item.tab)}
                className="p-3 bg-slate-800 rounded-lg hover:bg-slate-700 transition-colors text-left group">
                <div className={`font-medium text-sm ${item.color} group-hover:translate-x-1 transition-transform`}>{item.label}</div>
                <div className="text-[11px] text-slate-400">{item.sub}</div>
              </button>
            ))}
          </div>
        </Card>
      </div>

      {/* ─── Active Courses ───────────────────── */}
      {playlistStats.length > 0 && (
        <Card>
          <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <Zap className="w-5 h-5 text-amber-400" /> Active Courses
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {playlistStats.slice(0, 4).map(pl => (
              <div key={pl.id} className="flex items-center gap-3 p-3 bg-slate-950 rounded-lg border border-slate-800">
                <img src={pl.thumbnail} alt="" className="w-10 h-7 object-cover rounded bg-slate-900" />
                <div className="flex-1 min-w-0">
                  <h4 className="font-medium text-slate-200 text-sm truncate">{pl.title}</h4>
                  <ProgressBar value={pl.completed_videos} max={pl.total_videos || 1} color="bg-amber-500" />
                  <div className="text-[10px] text-slate-500">{pl.completed_videos}/{pl.total_videos} lectures</div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* ─── Link with Mentor/Parent ─────────────────── */}
      <div className="mt-8 bg-gradient-to-r from-blue-500/10 to-violet-500/10 border border-blue-500/20 rounded-xl p-6 shadow-sm">
        <div className="flex flex-col md:flex-row gap-6 items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-white flex items-center gap-2 mb-2">
              <UserPlus className="text-blue-400" /> Link with Mentor or Parent
            </h3>
            <p className="text-sm text-slate-400 max-w-2xl">
              Generate an invite code to securely share your progress. Mentors can assign you tasks, and parents can monitor your study hours. Invite codes expire in 7 days.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 min-w-max">
            <button 
              onClick={async () => {
                const res = await fetch('/api/auth/invite', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${localStorage.getItem('gate_access_token')}` }, body: JSON.stringify({ role_for: 'MENTOR' }) });
                if (res.ok) { const { code } = await res.json(); alert('Your Mentor Invite Code is: ' + code + '\nGive this code to your mentor to register.'); }
              }} 
              className="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg text-sm font-medium transition-colors shadow-sm"
            >
              Generate Mentor Code
            </button>
            <button 
              onClick={async () => {
                const res = await fetch('/api/auth/invite', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${localStorage.getItem('gate_access_token')}` }, body: JSON.stringify({ role_for: 'PARENT' }) });
                if (res.ok) { const { code } = await res.json(); alert('Your Parent Invite Code is: ' + code + '\nGive this code to your parent to register.'); }
              }}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-sm font-medium transition-colors border border-slate-700"
            >
              Generate Parent Code
            </button>
          </div>
        </div>
      </div>

    </div>
  );
};

export default Dashboard;
