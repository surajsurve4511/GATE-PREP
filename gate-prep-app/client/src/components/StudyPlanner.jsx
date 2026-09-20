import React, { useState, useEffect } from 'react';
import {
  Calendar, Clock, BookOpen, Newspaper, CheckCircle2, Circle, 
  ChevronDown, ChevronUp, Plus, Trash2, Send, Flag,
  Flame, Target, AlertTriangle, Star, GraduationCap, ShieldCheck
} from 'lucide-react';

const Card = ({ children, className = "" }) => (
  <div className={`bg-slate-900 border border-slate-800 rounded-xl shadow-lg p-6 ${className}`}>
    {children}
  </div>
);

// ─── College Month Detection ───────────────────────────────
const isCollegeMonth = () => {
  const month = new Date().getMonth(); // 0-indexed
  return month === 4 || month === 11; // May (4) or December (11)
};

const getCollegeMonthLabel = () => {
  const month = new Date().getMonth();
  if (month === 4) return 'May 2026';
  if (month === 11) return 'December 2026';
  return '';
};

// ─── College Exam Protocol Banner ──────────────────────────
const CollegeExamBanner = () => {
  if (!isCollegeMonth()) return null;

  const protocolSteps = [
    {
      stage: '2 weeks before',
      action: 'Wrap up current GATE topic. Do not start new subject.',
      rule: 'Finish with a topic test before switching modes.',
      status: 'completed',
    },
    {
      stage: 'During exams',
      action: '100% college. GATE and UPSC fully paused. Only: 30-min The Hindu daily (habit maintenance).',
      rule: 'No guilt. One good exam month > two mediocre study months.',
      status: 'active',
    },
    {
      stage: '1 week after exams',
      action: 'Slow re-entry. Light revision of last GATE topic. Resume UPSC reading.',
      rule: 'Do NOT jump into new material immediately. Ease in.',
      status: 'upcoming',
    },
    {
      stage: 'Week 2 after exams',
      action: 'Full schedule resumes. Start next GATE subject. Check where UPSC reading left off.',
      rule: 'You will not have lost much — the plan has buffer built in.',
      status: 'upcoming',
    },
  ];

  const getStepColor = (status) => {
    if (status === 'completed') return 'border-blue-500 bg-blue-500/10';
    if (status === 'active') return 'border-emerald-500 bg-emerald-500/10';
    return 'border-slate-700 bg-slate-800/50';
  };

  const getStepIcon = (status) => {
    if (status === 'completed') return <CheckCircle2 size={18} className="text-blue-400" />;
    if (status === 'active') return <Flame size={18} className="text-emerald-400 animate-pulse" />;
    return <Circle size={18} className="text-slate-600" />;
  };

  return (
    <div className="space-y-4">
      {/* Main Banner */}
      <div className="relative overflow-hidden rounded-2xl border-2 border-amber-500/40 bg-gradient-to-br from-amber-500/15 via-orange-500/10 to-slate-900 p-6">
        <div className="absolute top-0 right-0 w-40 h-40 bg-amber-500/5 rounded-full -translate-y-1/2 translate-x-1/2" />
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center">
              <GraduationCap className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">College Exam Month — {getCollegeMonthLabel()}</h2>
              <p className="text-amber-400 text-sm font-medium">100% College Focus Active</p>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-4">
            <div className="flex items-start gap-2 p-3 rounded-lg bg-slate-950/50 border border-amber-500/20">
              <ShieldCheck className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
              <div>
                <div className="text-sm font-semibold text-white">GATE & UPSC Paused</div>
                <div className="text-xs text-slate-400">Zero guilt. Full college focus.</div>
              </div>
            </div>
            <div className="flex items-start gap-2 p-3 rounded-lg bg-slate-950/50 border border-amber-500/20">
              <Newspaper className="w-5 h-5 text-orange-400 flex-shrink-0 mt-0.5" />
              <div>
                <div className="text-sm font-semibold text-white">Only The Hindu</div>
                <div className="text-xs text-slate-400">30 min daily. Habit maintenance.</div>
              </div>
            </div>
            <div className="flex items-start gap-2 p-3 rounded-lg bg-slate-950/50 border border-amber-500/20">
              <Star className="w-5 h-5 text-yellow-400 flex-shrink-0 mt-0.5" />
              <div>
                <div className="text-sm font-semibold text-white">The Math Works Out</div>
                <div className="text-xs text-slate-400">32 productive weeks is enough for 7 subjects.</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Protocol Timeline */}
      <Card>
        <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
          <Calendar className="w-5 h-5 text-amber-400" /> College Exam Protocol
        </h3>
        <div className="relative">
          <div className="absolute left-[15px] top-4 bottom-4 w-0.5 bg-slate-800" />
          <div className="space-y-3">
            {protocolSteps.map((step, i) => (
              <div key={i} className={`relative flex items-start gap-4 p-4 rounded-lg border transition-all ${getStepColor(step.status)}`}>
                <div className="flex-shrink-0 z-10 bg-slate-900 rounded-full p-0.5">
                  {getStepIcon(step.status)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-400">{step.stage}</span>
                    {step.status === 'active' && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 font-bold uppercase">Now</span>
                    )}
                  </div>
                  <p className="text-sm text-white mt-1">{step.action}</p>
                  <p className="text-xs text-slate-400 mt-1 italic">📌 {step.rule}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </Card>
    </div>
  );
};

// ─── Phase Milestone Tracker ───────────────────────────────
const PhaseTracker = ({ phases }) => {
  const getStatusColor = (status) => {
    switch (status) {
      case 'active': return 'border-emerald-500 bg-emerald-500/10 text-emerald-400';
      case 'completed': return 'border-blue-500 bg-blue-500/10 text-blue-400';
      default: return 'border-slate-700 bg-slate-800/50 text-slate-500';
    }
  };
  const getIcon = (status) => {
    if (status === 'completed') return <CheckCircle2 size={20} className="text-blue-400" />;
    if (status === 'active') return <Flame size={20} className="text-emerald-400 animate-pulse" />;
    return <Circle size={20} className="text-slate-600" />;
  };

  return (
    <Card>
      <h3 className="text-lg font-semibold text-white mb-5 flex items-center gap-2">
        <Flag className="w-5 h-5 text-amber-400" /> Phase Milestones
      </h3>
      <div className="relative">
        {/* Timeline line */}
        <div className="absolute left-[19px] top-4 bottom-4 w-0.5 bg-slate-800" />
        <div className="space-y-4">
          {phases.map((phase, i) => (
            <div key={phase.id || i} className={`relative flex items-start gap-4 p-4 rounded-lg border transition-all ${getStatusColor(phase.status)}`}>
              <div className="flex-shrink-0 z-10 bg-slate-900 rounded-full p-0.5">
                {getIcon(phase.status)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-bold uppercase tracking-wider opacity-60">Phase {phase.phase_number}</span>
                  {phase.status === 'active' && (
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 font-bold uppercase">Current</span>
                  )}
                </div>
                <h4 className="font-semibold text-white mt-1">{phase.title}</h4>
                <div className="text-xs opacity-60 mt-1">
                  {phase.start_date && new Date(phase.start_date).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}
                  {' → '}
                  {phase.end_date && new Date(phase.end_date).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}
                </div>
                {phase.milestones && phase.milestones.length > 0 && (
                  <div className="mt-2 space-y-1">
                    {phase.milestones.map((m, j) => (
                      <div key={j} className="flex items-center gap-2 text-xs text-slate-400">
                        <span className="text-[10px]">{m.exam}</span>
                        <span>{m.text}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
};

// ─── Daily Timetable ───────────────────────────────────────
const Timetable = ({ schedule }) => {
  const college = isCollegeMonth();
  const [dayFilter, setDayFilter] = useState(college ? 'college' : 'weekday');

  const filtered = schedule.filter(s => s.day_type === dayFilter);

  const getBlockColor = (block) => {
    if (block.includes('College')) return 'border-l-amber-500 bg-amber-500/5';
    if (block.includes('GATE')) return 'border-l-violet-500 bg-violet-500/5';
    if (block.includes('UPSC') || block.includes('Current')) return 'border-l-amber-500 bg-amber-500/5';
    if (block.includes('Internship')) return 'border-l-blue-500 bg-blue-500/5';
    if (block.includes('Break') || block.includes('Rest') || block.includes('Free')) return 'border-l-slate-600 bg-slate-800/30';
    if (block.includes('Review')) return 'border-l-emerald-500 bg-emerald-500/5';
    if (block.includes('Hindu')) return 'border-l-orange-500 bg-orange-500/5';
    return 'border-l-slate-600';
  };

  // Summary stats based on current mode
  const summaryStats = college
    ? [
        { label: 'College', hours: 'Full Day', color: 'text-amber-400' },
        { label: 'The Hindu', hours: '30 min', color: 'text-orange-400' },
      ]
    : [
        { label: 'GATE', hours: '3.5h', color: 'text-violet-400' },
        { label: 'UPSC', hours: '2.5h', color: 'text-amber-400' },
        { label: 'Internship', hours: '3h', color: 'text-blue-400' },
      ];

  // Available day types
  const dayTypes = college
    ? ['college', 'weekday', 'saturday', 'sunday']
    : ['weekday', 'saturday', 'sunday'];

  const dayLabel = (d) => {
    if (d === 'college') return '🎓 College';
    if (d === 'weekday') return 'Mon–Fri';
    return d.charAt(0).toUpperCase() + d.slice(1);
  };

  return (
    <Card>
      <div className="flex items-center justify-between mb-5">
        <h3 className="text-lg font-semibold text-white flex items-center gap-2">
          <Clock className="w-5 h-5 text-pink-400" /> Daily Timetable
        </h3>
        <div className="flex gap-1 bg-slate-800 rounded-lg p-0.5">
          {dayTypes.map(day => (
            <button
              key={day}
              onClick={() => setDayFilter(day)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${dayFilter === day
                ? (day === 'college' ? 'bg-amber-500/20 text-amber-400 shadow' : 'bg-slate-700 text-white shadow')
                : 'text-slate-400 hover:text-white'
                }`}
            >
              {dayLabel(day)}
            </button>
          ))}
        </div>
      </div>

      {dayFilter === 'college' && (
        <div className="mb-4 p-3 rounded-lg bg-amber-500/10 border border-amber-500/20">
          <p className="text-xs text-amber-300 font-medium">🎓 College Exam Month — GATE & UPSC fully paused. Only The Hindu 30 min daily.</p>
        </div>
      )}

      <div className="space-y-2">
        {filtered.map((slot, i) => (
          <div key={i} className={`flex items-center gap-4 p-3 rounded-lg border-l-4 border border-slate-800/50 transition-all hover:border-slate-700 ${getBlockColor(slot.block_name)}`}>
            <div className="w-28 flex-shrink-0">
              <span className="text-xs font-mono text-slate-400">{slot.time_slot}</span>
            </div>
            <div className="flex-1">
              <div className="font-medium text-sm text-white">{slot.block_name}</div>
              <div className="text-xs text-slate-400 mt-0.5">{slot.activity}</div>
            </div>
            {slot.notes && (
              <div className="text-[10px] text-slate-500 max-w-[120px] text-right">{slot.notes}</div>
            )}
          </div>
        ))}
      </div>

      {/* Summary stats */}
      <div className="mt-4 flex gap-3 flex-wrap">
        {summaryStats.map(stat => (
          <div key={stat.label} className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-800/50 border border-slate-700/50">
            <span className={`text-xs font-bold ${stat.color}`}>{stat.hours}</span>
            <span className="text-[10px] text-slate-400">{stat.label}</span>
          </div>
        ))}
      </div>
    </Card>
  );
};

// ─── Current Affairs Logger ────────────────────────────────
const CurrentAffairs = () => {
  const [affairs, setAffairs] = useState([]);
  const [newHeadline, setNewHeadline] = useState('');
  const [newNotes, setNewNotes] = useState('');
  const [newTopic, setNewTopic] = useState('');
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    fetch('/api/affairs').then(r => r.json()).then(setAffairs).catch(() => {});
  }, []);

  const addAffair = async (e) => {
    e.preventDefault();
    if (!newHeadline.trim()) return;
    try {
      const res = await fetch('/api/affairs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ headline: newHeadline, notes: newNotes, linked_topic: newTopic })
      });
      const data = await res.json();
      setAffairs([{ ...data, date: new Date().toISOString().split('T')[0] }, ...affairs]);
      setNewHeadline(''); setNewNotes(''); setNewTopic('');
    } catch (err) { console.error(err); }
  };

  const deleteAffair = async (id) => {
    try {
      await fetch(`/api/affairs/${id}`, { method: 'DELETE' });
      setAffairs(affairs.filter(a => a.id !== id));
    } catch (err) { console.error(err); }
  };

  return (
    <Card>
      <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
        <Newspaper className="w-5 h-5 text-orange-400" /> Current Affairs Log
        {isCollegeMonth() && (
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-orange-500/20 text-orange-400 font-bold">Keep this habit!</span>
        )}
      </h3>

      <form onSubmit={addAffair} className="space-y-2 mb-4">
        <input
          type="text" value={newHeadline} onChange={e => setNewHeadline(e.target.value)}
          placeholder="Today's headline from The Hindu..."
          className="w-full bg-slate-950 border border-slate-800 rounded-lg px-4 py-2 text-sm text-white focus:outline-none focus:border-orange-500 transition-colors"
        />
        <div className="flex gap-2">
          <input
            type="text" value={newTopic} onChange={e => setNewTopic(e.target.value)}
            placeholder="Linked topic (e.g., Polity, Economy)"
            className="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-orange-500"
          />
          <button type="submit" className="bg-orange-500 hover:bg-orange-600 text-white px-4 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1 transition-colors">
            <Plus size={14} /> Add
          </button>
        </div>
      </form>

      <div className="space-y-2 max-h-[300px] overflow-y-auto">
        {affairs.slice(0, expanded ? 50 : 5).map(item => (
          <div key={item.id} className="group flex items-start gap-3 p-3 rounded-lg bg-slate-950/50 border border-slate-800 hover:border-slate-700 transition-colors">
            <div className="flex-shrink-0 text-[10px] text-slate-500 font-mono mt-1 w-16">
              {new Date(item.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-sm text-slate-200">{item.headline}</div>
              {item.linked_topic && (
                <span className="inline-block mt-1 text-[10px] px-2 py-0.5 rounded-full bg-orange-500/10 text-orange-400 border border-orange-500/20">
                  {item.linked_topic}
                </span>
              )}
            </div>
            <button onClick={() => deleteAffair(item.id)} className="text-slate-600 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-all">
              <Trash2 size={14} />
            </button>
          </div>
        ))}
      </div>

      {affairs.length > 5 && (
        <button onClick={() => setExpanded(!expanded)} className="mt-3 w-full text-center text-xs text-slate-400 hover:text-white flex items-center justify-center gap-1">
          {expanded ? <><ChevronUp size={14} /> Show Less</> : <><ChevronDown size={14} /> Show All ({affairs.length})</>}
        </button>
      )}
    </Card>
  );
};

// ─── Weekly Review ─────────────────────────────────────────
const WeeklyReview = () => {
  const [reviews, setReviews] = useState([]);
  const [form, setForm] = useState({ completed_plan: '', slipped_items: '', adjustments: '' });
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    fetch('/api/reviews').then(r => r.json()).then(setReviews).catch(() => {});
  }, []);

  const submitReview = async (e) => {
    e.preventDefault();
    const today = new Date();
    const monday = new Date(today);
    monday.setDate(today.getDate() - today.getDay() + 1);
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, week_start: monday.toISOString().split('T')[0] })
      });
      const data = await res.json();
      setReviews([{ ...data, ...form, week_start: monday.toISOString().split('T')[0] }, ...reviews]);
      setForm({ completed_plan: '', slipped_items: '', adjustments: '' });
      setShowForm(false);
    } catch (err) { console.error(err); }
  };

  return (
    <Card>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-white flex items-center gap-2">
          <Star className="w-5 h-5 text-yellow-400" /> Sunday Review
        </h3>
        <button onClick={() => setShowForm(!showForm)} className="text-xs px-3 py-1.5 rounded-lg bg-yellow-500/10 text-yellow-400 hover:bg-yellow-500/20 transition-colors font-medium">
          {showForm ? 'Cancel' : '+ New Review'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={submitReview} className="space-y-3 mb-4 p-4 rounded-lg bg-slate-950 border border-slate-800">
          <div>
            <label className="text-xs text-slate-400 block mb-1">✅ What did I complete this week?</label>
            <textarea value={form.completed_plan} onChange={e => setForm({ ...form, completed_plan: e.target.value })}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-yellow-500 resize-none" rows={2} />
          </div>
          <div>
            <label className="text-xs text-slate-400 block mb-1">⚠️ What slipped and why?</label>
            <textarea value={form.slipped_items} onChange={e => setForm({ ...form, slipped_items: e.target.value })}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-yellow-500 resize-none" rows={2} />
          </div>
          <div>
            <label className="text-xs text-slate-400 block mb-1">🔄 What adjustment for next week?</label>
            <textarea value={form.adjustments} onChange={e => setForm({ ...form, adjustments: e.target.value })}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-yellow-500 resize-none" rows={2} />
          </div>
          <button type="submit" className="w-full bg-yellow-500 hover:bg-yellow-600 text-slate-900 font-bold py-2 rounded-lg text-sm flex items-center justify-center gap-2 transition-colors">
            <Send size={14} /> Submit Review
          </button>
        </form>
      )}

      <div className="space-y-3 max-h-[300px] overflow-y-auto">
        {reviews.length === 0 ? (
          <div className="text-center text-slate-500 py-6 text-sm">No reviews yet. Start your first Sunday review!</div>
        ) : (
          reviews.map((r, i) => (
            <div key={r.id || i} className="p-3 rounded-lg bg-slate-950/50 border border-slate-800">
              <div className="text-xs text-slate-500 font-mono mb-2">
                Week of {new Date(r.week_start).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
              </div>
              {r.completed_plan && <div className="text-sm text-emerald-400 mb-1">✅ {r.completed_plan}</div>}
              {r.slipped_items && <div className="text-sm text-amber-400 mb-1">⚠️ {r.slipped_items}</div>}
              {r.adjustments && <div className="text-sm text-blue-400">🔄 {r.adjustments}</div>}
            </div>
          ))
        )}
      </div>
    </Card>
  );
};

// ─── Main Study Planner Component ──────────────────────────
const StudyPlanner = () => {
  const [phases, setPhases] = useState([]);
  const [schedule, setSchedule] = useState([]);
  const college = isCollegeMonth();

  useEffect(() => {
    fetch('/api/phases').then(r => r.json()).then(data => {
      if (data && data.length > 0) {
        setPhases(data);
      } else {
        // Fallback phases matching the PDF document exactly
        setPhases(getDefaultPhases());
      }
    }).catch(() => {
      setPhases(getDefaultPhases());
    });

    fetch('/api/schedule').then(r => r.json()).then(data => {
      if (data && data.length > 0) {
        // Merge with college schedule
        setSchedule([...getCollegeSchedule(), ...data]);
      } else {
        setSchedule([...getCollegeSchedule(), ...getDefaultSchedule()]);
      }
    }).catch(() => {
      setSchedule([...getCollegeSchedule(), ...getDefaultSchedule()]);
    });
  }, []);

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <header className="mb-6">
        <h1 className="text-3xl font-bold text-white tracking-tight">Study Planner</h1>
        <p className="text-slate-400 mt-1">
          {college
            ? '🎓 College Exam Month — Focus on your exams. GATE & UPSC will be here when you return.'
            : 'GATE DA 2027 + UPSC Prelims 2027 — Your roadmap to success'}
        </p>
      </header>

      {/* College Exam Banner (only in May/December) */}
      <CollegeExamBanner />

      {/* Exam Countdown Cards */}
      <div className={`grid grid-cols-1 ${college ? 'md:grid-cols-3' : 'md:grid-cols-2'} gap-4`}>
        {college && (
          <div className="p-5 rounded-xl border-2 border-amber-500/40 bg-gradient-to-br from-amber-500/15 to-slate-900">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs uppercase tracking-wider text-amber-400 font-bold">College Exams</div>
                <div className="text-3xl font-bold text-white mt-1">🎓</div>
                <div className="text-xs text-amber-300 font-medium mt-1">Full Focus Mode</div>
              </div>
              <GraduationCap className="w-10 h-10 text-amber-400 opacity-40" />
            </div>
          </div>
        )}
        <div className="p-5 rounded-xl border border-violet-500/30 bg-gradient-to-br from-violet-500/10 to-slate-900">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs uppercase tracking-wider text-violet-400 font-bold">GATE DA 2027</div>
              <div className="text-3xl font-bold text-white mt-1">
                {Math.max(0, Math.ceil((new Date('2027-02-15') - new Date()) / (1000 * 60 * 60 * 24)))}
              </div>
              <div className="text-xs text-slate-400">days remaining</div>
            </div>
            <Target className="w-10 h-10 text-violet-400 opacity-40" />
          </div>
        </div>
        <div className="p-5 rounded-xl border border-amber-500/30 bg-gradient-to-br from-amber-500/10 to-slate-900">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs uppercase tracking-wider text-amber-400 font-bold">UPSC Prelims 2027</div>
              <div className="text-3xl font-bold text-white mt-1">
                {Math.max(0, Math.ceil((new Date('2027-06-15') - new Date()) / (1000 * 60 * 60 * 24)))}
              </div>
              <div className="text-xs text-slate-400">days remaining</div>
            </div>
            <BookOpen className="w-10 h-10 text-amber-400 opacity-40" />
          </div>
        </div>
      </div>

      {/* Timetable + Phases side by side */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Timetable schedule={schedule} />
        <PhaseTracker phases={phases} />
      </div>

      {/* Current Affairs + Weekly Review */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <CurrentAffairs />
        <WeeklyReview />
      </div>

      {/* Smart Tips — context-aware */}
      <Card className="border-l-4 border-l-cyan-500">
        <h3 className="text-lg font-semibold text-white mb-3 flex items-center gap-2">
          <AlertTriangle className="w-5 h-5 text-cyan-400" /> {college ? 'College Month Rules' : 'Smart Study Rules'}
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {(college ? [
            { emoji: '🎓', tip: '100% college focus. GATE and UPSC are fully paused. No guilt, no FOMO.' },
            { emoji: '📰', tip: 'The Hindu, 30 min daily — even in college month. This habit is non-negotiable.' },
            { emoji: '🧘', tip: 'One good exam month > two mediocre study months. Focus wins.' },
            { emoji: '⏳', tip: 'The plan has buffer built in. 32 productive weeks is more than enough for 7 GATE subjects.' },
            { emoji: '🔄', tip: 'After exams: ease in slowly. Week 1 = light revision. Week 2 = full schedule resumes.' },
            { emoji: '💤', tip: 'Protect your sleep and rest. Return fresh, not exhausted.' },
          ] : [
            { emoji: '🧠', tip: 'Never learn two new things in one day — GATE morning = new concept, UPSC = familiar subject' },
            { emoji: '📓', tip: 'One notebook, two sections — GATE formulas in A, UPSC facts in B. Review both on Sundays.' },
            { emoji: '🔄', tip: 'GATE-UPSC overlap — Stats, DI, Probability appear in both. Study once, use twice.' },
            { emoji: '📰', tip: 'The Hindu, 30 min daily, every day. Consistency beats coverage at Prelims stage.' },
            { emoji: '🌅', tip: 'Protect your 6 PM free time — a well-rested brain at 5 AM > two exhausted late-night hours.' },
            { emoji: '📝', tip: 'Mock tests are not optional — Topic tests after each subject, full mocks from Jan 2027.' },
          ]).map((item, i) => (
            <div key={i} className="flex items-start gap-3 p-3 rounded-lg bg-slate-950/50 border border-slate-800">
              <span className="text-lg">{item.emoji}</span>
              <span className="text-sm text-slate-300">{item.tip}</span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
};

// ─── Default Data ──────────────────────────────────────────

function getDefaultPhases() {
  return [
    {
      id: 1, phase_number: 1,
      title: 'Foundation — GATE Calculus + UPSC History + College Exams (May)',
      start_date: '2026-04-01', end_date: '2026-05-31',
      status: 'active',
      milestones: [
        { exam: 'GATE', text: 'Complete Calculus. Score 70%+ in topic test.' },
        { exam: 'UPSC', text: 'Finish Ancient + Medieval History NCERTs.' },
        { exam: '📰', text: 'Current affairs reading streak established.' },
        { exam: '🎓', text: 'Full focus on college exams in May — target strong grades.' },
      ]
    },
    {
      id: 2, phase_number: 2,
      title: 'Core Build — Stats, Prog, Algo, DBMS + Geo, Polity, Economy, Env, Sci/Tech',
      start_date: '2026-06-01', end_date: '2026-09-30',
      status: 'upcoming',
      milestones: [
        { exam: 'GATE', text: 'Complete Statistics, Programming, Algorithms, DBMS (1/month).' },
        { exam: 'UPSC', text: 'Complete Geography, Polity, Economy, Environment, Sci/Tech.' },
        { exam: '📝', text: 'One subject test per GATE topic completed.' },
        { exam: 'UPSC', text: 'Make short notes (max 2 pages) for every NCERT completed.' },
      ]
    },
    {
      id: 3, phase_number: 3,
      title: 'Advanced — ML + AI + PYQ Analysis + CSAT',
      start_date: '2026-10-01', end_date: '2026-11-30',
      status: 'upcoming',
      milestones: [
        { exam: 'GATE', text: 'Complete ML + AI. Begin revision of all subjects.' },
        { exam: 'UPSC', text: 'Start 10-year PYQ analysis. Identify weak areas.' },
        { exam: 'UPSC', text: 'Begin weekly mock tests (1 per week minimum).' },
        { exam: 'CSAT', text: 'Complete CSAT prep — should need max 3 weeks.' },
      ]
    },
    {
      id: 4, phase_number: 4,
      title: 'College Exams — December Pause',
      start_date: '2026-12-01', end_date: '2026-12-31',
      status: 'upcoming',
      milestones: [
        { exam: '🎓', text: '100% focus on college exams. No GATE mock pressure.' },
        { exam: 'UPSC', text: 'Keep 30-min current affairs daily. Do not break this habit.' },
        { exam: 'GATE', text: 'Optional: light topic revision during free evenings only.' },
      ]
    },
    {
      id: 5, phase_number: 5,
      title: 'GATE Mock Blitz',
      start_date: '2027-01-01', end_date: '2027-01-31',
      status: 'upcoming',
      milestones: [
        { exam: 'GATE', text: 'Full mock test every alternate day. Analyse mistakes.' },
        { exam: 'GATE', text: 'Weak topics: 2-hour targeted sessions per day.' },
        { exam: 'UPSC', text: 'CSAT practice + current affairs consolidation.' },
        { exam: '🎯', text: 'Target: GATE mock score consistently above your 2026 score.' },
      ]
    },
    {
      id: 6, phase_number: 6,
      title: 'GATE Exam → UPSC Full Prep',
      start_date: '2027-02-01', end_date: '2027-06-30',
      status: 'upcoming',
      milestones: [
        { exam: 'GATE', text: 'GATE DA exam (mid-February). Give your best.' },
        { exam: 'UPSC', text: 'After GATE: immediate switch to 6–8 hrs UPSC daily.' },
        { exam: 'UPSC', text: 'Full mocks, revision, answer practice for Prelims.' },
        { exam: '🎯', text: 'UPSC Prelims June 2027. Mains planning begins after.' },
      ]
    },
  ];
}

function getCollegeSchedule() {
  return [
    { day_type: 'college', time_slot: '06:00 – 08:00', block_name: 'College Study', activity: 'Morning revision / assignment completion', notes: 'Peak focus for exams' },
    { day_type: 'college', time_slot: '08:00 – 09:00', block_name: 'Break', activity: 'Breakfast, morning routine', notes: 'Non-negotiable reset' },
    { day_type: 'college', time_slot: '09:00 – 13:00', block_name: 'College / Lectures', activity: 'Attend lectures or study at library', notes: 'Full college focus' },
    { day_type: 'college', time_slot: '13:00 – 14:00', block_name: 'Rest', activity: 'Lunch + short rest', notes: 'Recharge' },
    { day_type: 'college', time_slot: '14:00 – 17:00', block_name: 'College Study', activity: 'Exam preparation / practicals / assignments', notes: 'Afternoon study block' },
    { day_type: 'college', time_slot: '17:00 – 17:30', block_name: 'The Hindu — 30 min', activity: 'Daily current affairs reading (habit maintenance)', notes: '📰 Only UPSC activity allowed' },
    { day_type: 'college', time_slot: '17:30 – 18:00', block_name: 'Break', activity: 'Evening tea / walk', notes: 'Mental reset' },
    { day_type: 'college', time_slot: '18:00 – 20:00', block_name: 'College Study', activity: 'Evening revision for next day exams', notes: 'Focused revision' },
    { day_type: 'college', time_slot: '20:00+', block_name: 'Free / Rest', activity: 'Dinner, family, sleep', notes: 'No guilt. Rest well.' },
  ];
}

function getDefaultSchedule() {
  return [
    { day_type: 'weekday', time_slot: '05:00 – 07:00', block_name: 'GATE DA', activity: 'New concept / theory / hard problems', notes: 'Peak focus. No phone.' },
    { day_type: 'weekday', time_slot: '07:00 – 09:00', block_name: 'UPSC', activity: 'NCERT reading OR PYQ practice', notes: 'Still morning-fresh' },
    { day_type: 'weekday', time_slot: '09:00 – 10:00', block_name: 'Break', activity: 'Morning routine, breakfast, walk', notes: 'Non-negotiable reset' },
    { day_type: 'weekday', time_slot: '10:00 – 13:00', block_name: 'Internship', activity: 'Full focus on internship tasks', notes: 'No study multitasking' },
    { day_type: 'weekday', time_slot: '13:00 – 15:00', block_name: 'Rest', activity: 'Lunch + short nap', notes: 'Critical for retention' },
    { day_type: 'weekday', time_slot: '15:00 – 16:30', block_name: 'GATE DA', activity: 'Practice problems + PYQs on morning topic', notes: 'Lower load' },
    { day_type: 'weekday', time_slot: '16:30 – 18:00', block_name: 'UPSC / Current Affairs', activity: 'The Hindu (30 min) + notes (30 min)', notes: 'Daily habit' },
    { day_type: 'weekday', time_slot: '18:00+', block_name: 'Free', activity: 'Walk, entertainment, family, rest', notes: 'Protect this' },
    { day_type: 'saturday', time_slot: '05:00 – 09:00', block_name: 'GATE DA', activity: '2 full topics (revision mode)', notes: 'Weekend deep-dive' },
    { day_type: 'saturday', time_slot: '09:00 – 12:00', block_name: 'GATE DA Mock', activity: 'Mock / topic test', notes: 'Timed conditions' },
    { day_type: 'saturday', time_slot: '14:00 – 17:00', block_name: 'UPSC', activity: 'Long reading session', notes: 'Weekend block' },
    { day_type: 'saturday', time_slot: '17:00 – 18:00', block_name: 'Current Affairs Review', activity: "Week's note review", notes: 'Consolidate' },
    { day_type: 'sunday', time_slot: '05:00 – 09:00', block_name: 'UPSC', activity: '2 subjects or full PYQ session', notes: 'UPSC deep-dive' },
    { day_type: 'sunday', time_slot: '09:00 – 12:00', block_name: 'Weekly Review', activity: 'What slipped? Adjust plan', notes: '20-min calibration' },
    { day_type: 'sunday', time_slot: '14:00+', block_name: 'Rest / Free', activity: 'Free time', notes: 'Recharge' },
  ];
}

export default StudyPlanner;
