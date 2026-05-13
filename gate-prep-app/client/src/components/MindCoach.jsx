import React, { useState } from 'react';
import {
  Zap, Brain, Target, Trophy, Clock,
  CheckCircle2, Circle, Timer, RotateCcw, Heart, Sparkles, Award
} from 'lucide-react';

const Card = ({ children, className = "" }) => (
  <div className={`bg-slate-900 border border-slate-800 rounded-xl shadow-lg p-6 ${className}`}>{children}</div>
);

// ─── MindCoach: Deep Psychology Page (uses shared state from App) ────────

const MindCoach = ({
  xpData, todayXp, intentions, setIntentions, whatNow,
  dueReviews, setDueReviews, achievements,
  refreshXp, refreshIntentions, refreshReviews, onStart5Min
}) => {
  const [editingIntentions, setEditingIntentions] = useState(false);
  const [intForm, setIntForm] = useState({ intention_1: intentions?.intention_1 || '', intention_2: intentions?.intention_2 || '', intention_3: intentions?.intention_3 || '' });
  const [reflecting, setReflecting] = useState(false);
  const [reflection, setReflection] = useState('');
  const [moodRating, setMoodRating] = useState(3);
  const [achievementsExpanded, setAchievementsExpanded] = useState(false);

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

  const submitReflection = async () => {
    await fetch('/api/intentions/reflect', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ evening_reflection: reflection, mood_rating: moodRating }) });
    await fetch('/api/xp/add', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ xp_earned: 15, source: 'reflection' }) });
    setReflecting(false); refreshXp();
    setIntentions(prev => ({ ...prev, evening_reflection: reflection, mood_rating: moodRating }));
  };

  // ─── Review actions ───────────────────────────
  const today = new Date().toISOString().split('T')[0];
  const getNextDue = (r) => {
    if (r.review_1_date <= today && !r.review_1_done) return { level: '1', label: '24h review' };
    if (r.review_3_date <= today && !r.review_3_done) return { level: '3', label: '3-day' };
    if (r.review_7_date <= today && !r.review_7_done) return { level: '7', label: '1-week' };
    if (r.review_14_date <= today && !r.review_14_done) return { level: '14', label: '2-week' };
    if (r.review_30_date <= today && !r.review_30_done) return { level: '30', label: '1-month' };
    return null;
  };

  const completeReview = async (id, level) => {
    await fetch('/api/reviews/complete', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, review_level: level }) });
    refreshReviews(); refreshXp();
  };

  const xpPct = Math.min(100, (xpData.xp_in_level / xpData.xp_for_next) * 100);
  const hour = new Date().getHours();
  const greeting = hour < 12 ? '🌅 Good morning, Suraj.' : hour < 17 ? '☀️ Good afternoon.' : '🌙 Good evening, Suraj.';
  const motivational = hour < 12 ? "Your peak hours are NOW. Set your intentions and start strong."
    : hour < 18 ? "You're in the second half. Stay focused — every minute compounds."
    : "Your study day is done. Reflect on what you achieved. Rest is earned.";

  const nudges = hour < 12
    ? ["🧠 Your prefrontal cortex peaks first 2 hours after waking. Use it for hard topics.", "📌 Implementation intention: 'I will open my notebook at 5:05 AM.'", "⚡ 1 hour now = 365 hours of expertise by next year."]
    : hour < 18
    ? ["🎯 Afternoon dip is real. Stick to practice, not new concepts.", "💡 You've survived the hardest part (starting). Keep going.", "📊 Your brain processes morning input now. Review, don't overload."]
    : ["🌙 Rest is earned. A tired brain forgets faster than it learns.", "✅ Tomorrow-you will thank today-you for showing up.", "💤 Sleep consolidates memory. Studying late = forgetting tomorrow."];
  const [nudgeIdx] = useState(() => Math.floor(Math.random() * nudges.length));

  const unlocked = achievements.filter(a => a.unlocked_at);
  const locked = achievements.filter(a => !a.unlocked_at);

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <header className="mb-2">
        <h1 className="text-3xl font-bold text-white tracking-tight">Mind Coach</h1>
        <p className="text-slate-400 mt-1">Your personal study psychologist — powered by behavioral science</p>
      </header>

      {/* ─── What Now + Nudge ──────────────────── */}
      {whatNow && (
        <div className={`rounded-xl border p-5 ${
          whatNow.urgency === 'high' ? 'border-emerald-500/40 bg-gradient-to-br from-emerald-500/10 to-slate-900' :
          whatNow.urgency === 'rest' ? 'border-violet-500/30 bg-gradient-to-br from-violet-500/5 to-slate-900' :
          'border-blue-500/30 bg-gradient-to-br from-blue-500/5 to-slate-900'
        }`}>
          <div className="flex items-center gap-2 mb-1">
            <Zap className={`w-5 h-5 ${whatNow.urgency === 'high' ? 'text-emerald-400 animate-pulse' : 'text-blue-400'}`} />
            <span className="text-xs uppercase tracking-widest font-bold text-slate-400">Right Now</span>
          </div>
          <h2 className="text-2xl font-bold text-white mt-1">{whatNow.block}</h2>
          <p className="text-slate-300 mt-1 text-sm">{whatNow.activity}</p>
          <div className="mt-3 px-3 py-2 rounded-lg bg-slate-950/50 border border-slate-800">
            <p className="text-xs text-slate-400 italic">💡 {whatNow.tip}</p>
          </div>
        </div>
      )}

      {/* ─── Smart Nudge ──────────────────────── */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
        <div className="flex items-start gap-3">
          <Heart className="w-5 h-5 text-pink-400 flex-shrink-0 mt-0.5" />
          <div>
            <div className="text-[10px] uppercase tracking-wider text-pink-400 font-bold mb-1">Mind Coach</div>
            <p className="text-sm text-slate-300">{nudges[nudgeIdx]}</p>
          </div>
        </div>
      </div>

      {/* ─── XP Bar ───────────────────────────── */}
      <div className="rounded-xl border border-amber-500/20 bg-gradient-to-r from-amber-500/5 to-slate-900 p-5">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center text-xl font-black text-white shadow-lg shadow-amber-500/20">
              {xpData.level}
            </div>
            <div>
              <div className="text-white font-bold">{xpData.title}</div>
              <div className="text-xs text-slate-400">{xpData.total_xp.toLocaleString()} total XP</div>
            </div>
          </div>
          {todayXp > 0 && <div className="text-right"><div className="text-emerald-400 font-bold text-sm">+{todayXp} XP</div><div className="text-[10px] text-slate-500">today</div></div>}
        </div>
        <div className="w-full bg-slate-800 rounded-full h-3 overflow-hidden">
          <div className="h-3 rounded-full bg-gradient-to-r from-amber-500 to-orange-500 transition-all duration-700" style={{ width: `${xpPct}%` }} />
        </div>
        <div className="text-[10px] text-slate-500 mt-1.5">{xpData.xp_in_level} / {xpData.xp_for_next} XP to Level {xpData.level + 1}</div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* ─── Daily Intentions ────────────────── */}
        <Card>
          <div className="mb-4">
            <h3 className="text-lg font-semibold text-white">{greeting}</h3>
            <p className="text-sm text-slate-400 mt-1">{motivational}</p>
          </div>
          {!intentions || editingIntentions ? (
            <form onSubmit={saveIntentions} className="space-y-3">
              <div className="text-xs text-cyan-400 font-semibold uppercase tracking-wider mb-2">📋 Today I Will...</div>
              {[1, 2, 3].map(n => (
                <input key={n} type="text" value={intForm[`intention_${n}`]} onChange={e => setIntForm({ ...intForm, [`intention_${n}`]: e.target.value })}
                  placeholder={`Intention ${n}`}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-4 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-500" />
              ))}
              <button type="submit" className="w-full bg-cyan-500 hover:bg-cyan-600 text-white font-bold py-2.5 rounded-lg text-sm flex items-center justify-center gap-2">
                <Target size={16} /> Lock In (+10 XP)
              </button>
            </form>
          ) : (
            <div className="space-y-2">
              <div className="text-xs text-cyan-400 font-semibold uppercase tracking-wider mb-3">📋 Today's Contract</div>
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
              <div className="flex gap-2 mt-3">
                <button onClick={() => setEditingIntentions(true)} className="text-xs text-slate-500 hover:text-white">Edit</button>
                {hour >= 17 && !intentions.evening_reflection && (
                  <button onClick={() => setReflecting(true)} className="text-xs text-amber-400 hover:text-amber-300 ml-auto">🌙 Evening Reflection</button>
                )}
              </div>
              {reflecting && (
                <div className="mt-3 p-4 rounded-lg bg-slate-950 border border-slate-800 space-y-3">
                  <div className="text-xs text-amber-400 font-semibold">How was today?</div>
                  <div className="flex gap-2">
                    {['😞', '😐', '🙂', '😊', '🔥'].map((emoji, i) => (
                      <button key={i} onClick={() => setMoodRating(i + 1)}
                        className={`text-2xl p-2 rounded-lg transition-all ${moodRating === i + 1 ? 'bg-amber-500/20 scale-110' : 'opacity-50 hover:opacity-80'}`}>
                        {emoji}
                      </button>
                    ))}
                  </div>
                  <textarea value={reflection} onChange={e => setReflection(e.target.value)} placeholder="What went well? What could be better?"
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500 resize-none" rows={2} />
                  <button onClick={submitReflection} className="w-full bg-amber-500 hover:bg-amber-600 text-slate-900 font-bold py-2 rounded-lg text-sm">Save Reflection (+15 XP)</button>
                </div>
              )}
            </div>
          )}
        </Card>

        {/* ─── Spaced Reviews + Just 5 Min ──────── */}
        <div className="space-y-6">
          <button onClick={() => onStart5Min && onStart5Min(5)}
            className="group w-full overflow-hidden rounded-xl border border-emerald-500/30 bg-gradient-to-r from-emerald-500/10 to-cyan-500/10 p-5 transition-all hover:border-emerald-500/50 hover:shadow-lg hover:shadow-emerald-500/10 active:scale-[0.98] text-left">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs uppercase tracking-wider text-emerald-400 font-bold mb-1">⚡ Procrastination Buster</div>
                <h3 className="text-xl font-bold text-white">Just 5 Minutes</h3>
                <p className="text-xs text-slate-400 mt-1">Starting is 10x harder than continuing. Tap to begin.</p>
              </div>
              <Timer className="w-12 h-12 text-emerald-400 opacity-50 group-hover:animate-pulse" />
            </div>
          </button>

          {dueReviews.length > 0 && (
            <Card className="border-l-4 border-l-orange-500">
              <h3 className="text-lg font-semibold text-white mb-3 flex items-center gap-2">
                <RotateCcw className="w-5 h-5 text-orange-400" /> Spaced Reviews Due
              </h3>
              <p className="text-xs text-slate-400 mb-4">70% is lost within 24h without review. These need your attention.</p>
              <div className="space-y-2 max-h-[200px] overflow-y-auto">
                {dueReviews.map(r => {
                  const due = getNextDue(r);
                  if (!due) return null;
                  return (
                    <div key={r.id} className="flex items-center gap-3 p-3 rounded-lg bg-slate-950/50 border border-slate-800">
                      <div className="flex-1 min-w-0">
                        <div className="text-sm text-white truncate">{r.topic_name}</div>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-orange-500/10 text-orange-400">{due.label}</span>
                          <span className="text-[10px] text-slate-500">{r.exam_type}</span>
                        </div>
                      </div>
                      <button onClick={() => completeReview(r.id, due.level)}
                        className="px-3 py-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 text-xs font-medium hover:bg-emerald-500/20 flex-shrink-0">
                        ✓ Done (+25 XP)
                      </button>
                    </div>
                  );
                })}
              </div>
            </Card>
          )}
        </div>
      </div>

      {/* ─── Achievements ─────────────────────── */}
      <Card>
        <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
          <Trophy className="w-5 h-5 text-yellow-400" /> Achievements
          <span className="text-xs text-slate-500 ml-auto">{unlocked.length}/{achievements.length} unlocked</span>
        </h3>
        <div className="grid grid-cols-5 sm:grid-cols-10 gap-2">
          {unlocked.map(a => (
            <div key={a.code} className="flex flex-col items-center gap-1 p-2 rounded-lg bg-amber-500/5 border border-amber-500/20" title={`${a.title}: ${a.description}`}>
              <span className="text-2xl">{a.icon}</span>
              <span className="text-[9px] text-amber-400 text-center leading-tight">{a.title}</span>
            </div>
          ))}
          {!achievementsExpanded && locked.slice(0, 5).map(a => (
            <div key={a.code} className="flex flex-col items-center gap-1 p-2 rounded-lg bg-slate-800/50 border border-slate-800 opacity-40" title={a.description}>
              <span className="text-2xl grayscale">🔒</span>
              <span className="text-[9px] text-slate-500 text-center leading-tight">???</span>
            </div>
          ))}
        </div>
        {locked.length > 5 && (
          <button onClick={() => setAchievementsExpanded(!achievementsExpanded)} className="mt-3 w-full text-center text-xs text-slate-400 hover:text-white">
            {achievementsExpanded ? 'Show Less' : `Show All (${locked.length} locked)`}
          </button>
        )}
        {achievementsExpanded && (
          <div className="grid grid-cols-5 sm:grid-cols-10 gap-2 mt-2">
            {locked.map(a => (
              <div key={a.code} className="flex flex-col items-center gap-1 p-2 rounded-lg bg-slate-800/50 border border-slate-800 opacity-50" title={a.description}>
                <span className="text-2xl grayscale">🔒</span>
                <span className="text-[9px] text-slate-500 text-center leading-tight">{a.title}</span>
                <span className="text-[8px] text-amber-500/50">+{a.xp_reward} XP</span>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};

// ─── Focus Journal Modal (exported for use from Timer) ───
export const FocusJournalModal = ({ open, onClose, onSubmit }) => {
  const [focus, setFocus] = useState(3);
  const [energy, setEnergy] = useState('medium');
  const [learned, setLearned] = useState('');
  const [mood, setMood] = useState('neutral');

  if (!open) return null;
  const handleSubmit = async () => {
    await fetch('/api/journal', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ focus_rating: focus, energy_level: energy, what_learned: learned, mood }) });
    onSubmit && onSubmit();
    onClose(); setLearned('');
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl w-full max-w-md p-6 space-y-4" onClick={e => e.stopPropagation()}>
        <h3 className="text-lg font-bold text-white flex items-center gap-2"><Brain className="w-5 h-5 text-violet-400" /> Session Reflection</h3>
        <p className="text-xs text-slate-400">Students who reflect retain 40% more. 30 seconds.</p>
        <div>
          <label className="text-xs text-slate-400 block mb-2">How focused were you?</label>
          <div className="flex gap-2">
            {[1,2,3,4,5].map(n => (
              <button key={n} onClick={() => setFocus(n)}
                className={`flex-1 py-2 rounded-lg text-sm font-bold transition-all ${focus === n ? 'bg-violet-500 text-white' : 'bg-slate-800 text-slate-400 hover:bg-slate-700'}`}>{n}</button>
            ))}
          </div>
        </div>
        <div>
          <label className="text-xs text-slate-400 block mb-2">Energy</label>
          <div className="flex gap-2">
            {['low','medium','high','peak'].map(e => (
              <button key={e} onClick={() => setEnergy(e)}
                className={`flex-1 py-2 rounded-lg text-xs capitalize ${energy === e ? 'bg-cyan-500 text-white' : 'bg-slate-800 text-slate-400'}`}>{e}</button>
            ))}
          </div>
        </div>
        <textarea value={learned} onChange={e => setLearned(e.target.value)} placeholder="What did you learn?"
          className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-violet-500 resize-none" rows={2} />
        <div>
          <label className="text-xs text-slate-400 block mb-2">Mood</label>
          <div className="flex gap-2">
            {[{v:'frustrated',e:'😤'},{v:'neutral',e:'😐'},{v:'focused',e:'🎯'},{v:'flow',e:'🌊'},{v:'satisfied',e:'😊'}].map(m => (
              <button key={m.v} onClick={() => setMood(m.v)}
                className={`flex-1 py-2 rounded-lg text-xl ${mood === m.v ? 'bg-amber-500/20 scale-110' : 'opacity-40 hover:opacity-70'}`}>{m.e}</button>
            ))}
          </div>
        </div>
        <button onClick={handleSubmit}
          className="w-full bg-gradient-to-r from-violet-500 to-purple-600 text-white font-bold py-3 rounded-xl text-sm flex items-center justify-center gap-2">
          <Sparkles size={16} /> Log Reflection (+15 XP)
        </button>
      </div>
    </div>
  );
};

export default MindCoach;
