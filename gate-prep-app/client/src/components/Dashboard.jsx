import React, { useState, useEffect } from 'react';
import {
  BarChart3, Cpu, BrainCircuit, Clock, Zap, Target, FileText,
  Plus, Trash2, CheckSquare, Square, Flame, TrendingUp,
  GraduationCap, BookOpen, CalendarDays, Newspaper
} from 'lucide-react';

const ProgressBar = ({ value, max, color = "bg-blue-500" }) => {
  const percentage = Math.min(100, Math.max(0, (value / max) * 100));
  return (
    <div className="w-full bg-slate-800 rounded-full h-2.5 mb-1 overflow-hidden">
      <div className={`h-2.5 rounded-full transition-all duration-500 ease-out ${color}`} style={{ width: `${percentage}%` }} />
    </div>
  );
};

const Card = ({ children, className = "" }) => (
  <div className={`bg-slate-900 border border-slate-800 rounded-xl shadow-lg p-6 ${className}`}>{children}</div>
);

const Dashboard = ({ csProgress, daProgress, todos, setTodos, setActiveTab, studyStreak, dailyGoalMinutes, setDailyGoalMinutes }) => {
  const [paperStats, setPaperStats] = useState({ cs: 0, da: 0 });
  const [playlistStats, setPlaylistStats] = useState([]);
  const [newTodo, setNewTodo] = useState("");
  const [analysisData, setAnalysisData] = useState({ daily: 0, weekly: 0, monthly: 0, total: 0 });

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const res = await fetch('/api/dashboard/data');
        const data = await res.json();
        let cs = 0, da = 0;
        data.solvedPapers?.forEach(p => { if (p.is_solved) { if (p.stream === 'CS') cs++; if (p.stream === 'DA') da++; } });
        setPaperStats({ cs, da });
        setPlaylistStats(data.playlists || []);
      } catch (err) { console.error(err); }
    };

    const fetchAnalysis = async () => {
      try {
        const res = await fetch('/api/sessions/analysis');
        if (res.ok) setAnalysisData(await res.json());
      } catch (err) { console.error(err); }
    };

    fetchDashboardData();
    fetchAnalysis();
  }, []);

  const addTodo = async (e) => {
    e.preventDefault();
    if (!newTodo.trim()) return;
    try {
      const res = await fetch('/api/todos', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: newTodo }) });
      const data = await res.json();
      setTodos([data, ...todos]); setNewTodo("");
    } catch (err) { console.error(err); }
  };

  const toggleTodo = async (id) => {
    const todo = todos.find(t => t.id === id);
    try {
      await fetch(`/api/todos/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ is_done: !todo.is_done }) });
      setTodos(todos.map(t => t.id === id ? { ...t, is_done: !t.is_done } : t));
    } catch (err) { console.error(err); }
  };

  const deleteTodo = async (id) => {
    try { await fetch(`/api/todos/${id}`, { method: 'DELETE' }); setTodos(todos.filter(t => t.id !== id)); }
    catch (err) { console.error(err); }
  };

  const gateDays = Math.max(0, Math.ceil((new Date('2027-02-15') - new Date()) / (1000 * 60 * 60 * 24)));
  const upscDays = Math.max(0, Math.ceil((new Date('2027-06-15') - new Date()) / (1000 * 60 * 60 * 24)));
  const formatHours = (secs) => secs ? `${(secs / 3600).toFixed(1)}h` : '0h';

  // Current phase detection
  const now = new Date();
  const month = now.getMonth(); // 0-indexed
  let currentPhase = '';
  if (month >= 3 && month <= 4) currentPhase = 'Phase 1: Foundation';
  else if (month >= 5 && month <= 8) currentPhase = 'Phase 2: Core Build';
  else if (month >= 9 && month <= 10) currentPhase = 'Phase 3: Advanced';
  else if (month === 11) currentPhase = 'Phase 4: College Exams';
  else if (month === 0) currentPhase = 'Phase 5: Mock Blitz';
  else currentPhase = 'Phase 6: Final Prep';

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <header className="mb-6">
        <h1 className="text-3xl font-bold text-white tracking-tight">Command Center</h1>
        <div className="flex items-center gap-4 mt-1 flex-wrap">
          <p className="text-slate-400">GATE DA 2027 + UPSC Prelims 2027</p>
          {studyStreak > 0 && (
            <div className="flex items-center gap-1.5 px-3 py-1 bg-orange-500/10 border border-orange-500/30 rounded-full">
              <Flame size={14} className="text-orange-400" />
              <span className="text-sm font-bold text-orange-400">{studyStreak}</span>
              <span className="text-xs text-orange-400/60">day streak</span>
            </div>
          )}
          <div className="flex items-center gap-1.5 px-3 py-1 bg-cyan-500/10 border border-cyan-500/30 rounded-full">
            <CalendarDays size={14} className="text-cyan-400" />
            <span className="text-xs text-cyan-400">{currentPhase}</span>
          </div>
        </div>
      </header>

      {/* Exam Countdown Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-l-4 border-l-violet-500">
          <div className="flex justify-between items-center mb-3">
            <h3 className="text-sm font-semibold text-slate-400">GATE DA</h3>
            <Target className="text-violet-500 w-5 h-5" />
          </div>
          <div className="text-3xl font-bold text-white">{gateDays}</div>
          <p className="text-xs text-slate-500 mt-1">days to Feb 2027</p>
        </Card>

        <Card className="border-l-4 border-l-amber-500">
          <div className="flex justify-between items-center mb-3">
            <h3 className="text-sm font-semibold text-slate-400">UPSC Prelims</h3>
            <GraduationCap className="text-amber-500 w-5 h-5" />
          </div>
          <div className="text-3xl font-bold text-white">{upscDays}</div>
          <p className="text-xs text-slate-500 mt-1">days to Jun 2027</p>
        </Card>

        <Card className="border-l-4 border-l-emerald-500">
          <div className="flex justify-between items-center mb-3">
            <h3 className="text-sm font-semibold text-slate-400">DA Progress</h3>
            <BrainCircuit className="text-emerald-500 w-5 h-5" />
          </div>
          <div className="text-3xl font-bold text-white mb-2">{daProgress}%</div>
          <ProgressBar value={daProgress} max={100} color="bg-emerald-500" />
        </Card>

        <Card className="border-l-4 border-l-pink-500">
          <div className="flex justify-between items-center mb-3">
            <h3 className="text-sm font-semibold text-slate-400">Study Today</h3>
            <Clock className="text-pink-500 w-5 h-5" />
          </div>
          <div className="text-3xl font-bold text-white">{formatHours(analysisData.daily)}</div>
          <ProgressBar value={analysisData.daily / 60} max={dailyGoalMinutes} color="bg-pink-500" />
          <p className="text-[10px] text-slate-500 mt-1">Goal: {(dailyGoalMinutes / 60).toFixed(0)}h</p>
        </Card>
      </div>

      {/* Study Stats */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'This Week', value: formatHours(analysisData.weekly), color: 'text-blue-400' },
          { label: 'This Month', value: formatHours(analysisData.monthly), color: 'text-emerald-400' },
          { label: 'All Time', value: formatHours(analysisData.total), color: 'text-violet-400' },
        ].map(stat => (
          <div key={stat.label} className="bg-slate-900 border border-slate-800 rounded-xl p-4 text-center">
            <div className={`text-2xl font-bold ${stat.color}`}>{stat.value}</div>
            <div className="text-xs text-slate-500 mt-1">{stat.label}</div>
          </div>
        ))}
      </div>

      {/* Course Progress + Papers */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <Zap className="w-5 h-5 text-amber-400" /> Active Courses
          </h3>
          <div className="space-y-3">
            {playlistStats.length === 0 ? (
              <div className="text-center py-6 text-slate-500 text-sm">No courses yet. Go to Library to add one.</div>
            ) : (
              playlistStats.slice(0, 4).map(pl => (
                <div key={pl.id} className="flex items-center gap-3 p-3 bg-slate-950 rounded-lg border border-slate-800">
                  <img src={pl.thumbnail} alt="" className="w-10 h-7 object-cover rounded bg-slate-900" />
                  <div className="flex-1 min-w-0">
                    <h4 className="font-medium text-slate-200 text-sm truncate">{pl.title}</h4>
                    <ProgressBar value={pl.completed_videos} max={pl.total_videos || 1} color="bg-amber-500" />
                    <div className="text-[10px] text-slate-500">{pl.completed_videos}/{pl.total_videos} lectures</div>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>

        <Card>
          <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <Zap className="w-5 h-5 text-yellow-400" /> Quick Actions
          </h3>
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: 'GATE DA Topics', sub: 'Continue tracking', color: 'text-violet-400', tab: 'syllabus-da' },
              { label: 'UPSC Syllabus', sub: 'Track NCERTs', color: 'text-amber-400', tab: 'upsc-syllabus' },
              { label: 'Study Planner', sub: 'Timetable & phases', color: 'text-cyan-400', tab: 'planner' },
              { label: 'Focus Timer', sub: 'Start a session', color: 'text-pink-400', tab: 'tools' },
              { label: 'Library & PYQs', sub: 'Books & resources', color: 'text-emerald-400', tab: 'library' },
              { label: 'CS Stream', sub: 'Reference syllabus', color: 'text-blue-400', tab: 'syllabus-cs' },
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

      {/* To-Do List */}
      <Card className="flex flex-col">
        <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
          <CheckSquare className="w-5 h-5 text-emerald-400" /> Daily Goals
        </h3>
        <form onSubmit={addTodo} className="flex gap-2 mb-4">
          <input type="text" value={newTodo} onChange={(e) => setNewTodo(e.target.value)}
            placeholder="Add a new task..."
            className="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-4 py-2 text-sm text-white focus:outline-none focus:border-emerald-500 transition-colors" />
          <button type="submit" className="bg-emerald-500 hover:bg-emerald-600 text-white p-2 rounded-lg transition-colors">
            <Plus size={20} />
          </button>
        </form>
        <div className="flex-1 overflow-y-auto space-y-2 pr-2 max-h-[250px]">
          {todos.length === 0 && (
            <div className="text-center text-slate-500 py-6 text-sm">No tasks for today. Add one to get started!</div>
          )}
          {todos.map(todo => (
            <div key={todo.id} className={`group flex items-center gap-3 p-3 rounded-lg border transition-all ${todo.is_done
              ? 'bg-slate-900/50 border-slate-800 opacity-60' : 'bg-slate-800/50 border-slate-700 hover:border-slate-600'}`}>
              <button onClick={() => toggleTodo(todo.id)}
                className={`flex-shrink-0 transition-colors ${todo.is_done ? 'text-emerald-500' : 'text-slate-400 hover:text-white'}`}>
                {todo.is_done ? <CheckSquare size={20} /> : <Square size={20} />}
              </button>
              <span className={`flex-1 text-sm ${todo.is_done ? 'line-through text-slate-500' : 'text-slate-200'}`}>{todo.text}</span>
              <button onClick={() => deleteTodo(todo.id)}
                className="text-slate-500 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-all">
                <Trash2 size={18} />
              </button>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
};

export default Dashboard;
