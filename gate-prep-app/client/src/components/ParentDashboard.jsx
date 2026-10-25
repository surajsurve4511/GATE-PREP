import React, { useState, useEffect, useCallback } from 'react';
import {
  ShieldCheck,
  Shield,
  Users,
  TrendingUp,
  BookOpen,
  Clock,
  AlertTriangle,
  CheckCircle2,
  Bell,
  RefreshCw,
  Lock,
  Unlock,
  Sliders,
  ArrowRight,
  Check,
  X,
  Sparkles,
  ShieldAlert,
  Calendar
} from 'lucide-react';

const ParentDashboard = () => {
  const [studentData, setStudentData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [feedback, setFeedback] = useState(null);

  // Invite code linking state
  const [inviteCode, setInviteCode] = useState('');
  const [isLinking, setIsLinking] = useState(false);
  const [showLinkCard, setShowLinkCard] = useState(false);

  // Parental rules state
  const [blockAi, setBlockAi] = useState(false);
  const [maxDailyHours, setMaxDailyHours] = useState(4);
  const [isSavingRules, setIsSavingRules] = useState(false);

  // Notifications state
  const [notifications, setNotifications] = useState([]);
  const [markingReadId, setMarkingReadId] = useState(null);
  const [filterUnread, setFilterUnread] = useState(false);

  const showFeedback = (message, type = 'success') => {
    setFeedback({ message, type });
    setTimeout(() => {
      setFeedback(null);
    }, 3500);
  };

  const fetchDashboard = useCallback(async (isManualRefresh = false) => {
    try {
      if (isManualRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);

      const res = await fetch('/api/parent/student-progress');

      if (res.status === 404) {
        setStudentData(null);
        return;
      }

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.error || `HTTP error ${res.status}`);
      }

      const data = await res.json();
      setStudentData(data);

      // Hydrate rules state
      if (data.rules && Array.isArray(data.rules)) {
        const aiRule = data.rules.find((r) => r.rule_type === 'BLOCK_AI');
        if (aiRule) {
          setBlockAi(Boolean(aiRule.is_active));
        } else {
          setBlockAi(false);
        }

        const hoursRule = data.rules.find((r) => r.rule_type === 'MAX_DAILY_HOURS');
        if (hoursRule) {
          let hours = 4;
          if (typeof hoursRule.rule_value === 'object' && hoursRule.rule_value !== null) {
            hours = hoursRule.rule_value.max_hours || hoursRule.rule_value.hours || 4;
          } else if (typeof hoursRule.rule_value === 'number' || typeof hoursRule.rule_value === 'string') {
            hours = Number(hoursRule.rule_value) || 4;
          }
          setMaxDailyHours(hours);
        }
      }

      // Hydrate notifications
      if (data.notifications && Array.isArray(data.notifications)) {
        setNotifications(data.notifications);
      }
    } catch (err) {
      console.error('Failed to load parent dashboard:', err);
      setError(err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  // Handle toggling Block AI Tutor rule
  const handleToggleBlockAi = async () => {
    const nextVal = !blockAi;
    setBlockAi(nextVal);
    setIsSavingRules(true);

    try {
      const res = await fetch('/api/parent/rules', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          student_id: studentData?.student?.id,
          rule_type: 'BLOCK_AI',
          rule_value: { blocked: nextVal },
          is_active: nextVal
        })
      });

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.error || 'Failed to update rule');
      }

      showFeedback(
        nextVal
          ? 'AI Tutor feature blocked for student'
          : 'AI Tutor access unblocked successfully',
        'success'
      );
    } catch (err) {
      setBlockAi(!nextVal); // Revert on failure
      showFeedback(err.message, 'error');
    } finally {
      setIsSavingRules(false);
    }
  };

  // Handle saving max study hours
  const handleSaveMaxHours = async (hours) => {
    const numericHours = Number(hours);
    setMaxDailyHours(numericHours);
    setIsSavingRules(true);

    try {
      const res = await fetch('/api/parent/rules', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          student_id: studentData?.student?.id,
          rule_type: 'MAX_DAILY_HOURS',
          rule_value: { max_hours: numericHours },
          is_active: true
        })
      });

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.error || 'Failed to update study limit');
      }

      showFeedback(`Daily study limit set to ${numericHours} hours`, 'success');
    } catch (err) {
      showFeedback(err.message, 'error');
    } finally {
      setIsSavingRules(false);
    }
  };

  // Mark notification as read
  const handleMarkAsRead = async (id) => {
    setMarkingReadId(id);
    try {
      const res = await fetch(`/api/parent/notifications/${id}/read`, {
        method: 'PATCH'
      });

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.error || 'Failed to mark notification as read');
      }

      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
      );
      showFeedback('Notification marked as read', 'success');
    } catch (err) {
      showFeedback(err.message, 'error');
    } finally {
      setMarkingReadId(null);
    }
  };

  // Link student with invite code
  const handleLinkStudent = async (e) => {
    e?.preventDefault();
    const code = inviteCode.trim();
    if (!code) {
      showFeedback('Please enter an invite code', 'error');
      return;
    }

    setIsLinking(true);
    try {
      // First try /api/parent/link
      let res = await fetch('/api/parent/link', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code })
      });

      if (!res.ok && res.status === 404) {
        // Fallback to /api/auth/redeem-invite
        res = await fetch('/api/auth/redeem-invite', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ code })
        });
      }

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.error || 'Failed to link student. Verify invite code.');
      }

      showFeedback('Student account successfully linked!', 'success');
      setInviteCode('');
      setShowLinkCard(false);
      fetchDashboard();
    } catch (err) {
      showFeedback(err.message, 'error');
    } finally {
      setIsLinking(false);
    }
  };

  const formatDuration = (seconds) => {
    if (!seconds || seconds <= 0) return '0 min';
    const mins = Math.round(seconds / 60);
    if (mins >= 60) {
      const hrs = (mins / 60).toFixed(1);
      return `${hrs} hrs`;
    }
    return `${mins} min`;
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return 'N/A';
    try {
      const d = new Date(dateStr);
      return isNaN(d.getTime()) ? 'N/A' : d.toLocaleString();
    } catch {
      return 'N/A';
    }
  };

  // Loading Skeleton State
  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-24 bg-slate-900 border border-slate-800 rounded-2xl" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-slate-900 border border-slate-800 rounded-xl" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 h-96 bg-slate-900 border border-slate-800 rounded-xl" />
          <div className="h-96 bg-slate-900 border border-slate-800 rounded-xl" />
        </div>
      </div>
    );
  }

  // Error State with Retry
  if (error && !studentData) {
    return (
      <div className="bg-slate-900 border border-red-500/30 rounded-2xl p-8 max-w-xl mx-auto text-center space-y-4">
        <div className="w-14 h-14 rounded-full bg-red-500/10 text-red-400 mx-auto flex items-center justify-center">
          <AlertTriangle size={28} />
        </div>
        <h3 className="text-xl font-bold text-white">Failed to Load Dashboard</h3>
        <p className="text-slate-400 text-sm">{error}</p>
        <button
          onClick={() => fetchDashboard(true)}
          className="px-5 py-2.5 bg-blue-500 hover:bg-blue-600 text-white rounded-lg text-sm font-medium transition-colors inline-flex items-center gap-2"
        >
          <RefreshCw size={16} /> Try Again
        </button>
      </div>
    );
  }

  // Unlinked State: Prompt for Invite Code
  if (!studentData || !studentData.student) {
    return (
      <div className="max-w-2xl mx-auto py-8 space-y-6">
        {feedback && (
          <div
            className={`p-4 rounded-xl text-sm font-medium border flex items-center justify-between ${
              feedback.type === 'error'
                ? 'bg-red-500/10 text-red-400 border-red-500/20'
                : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
            }`}
          >
            <span>{feedback.message}</span>
            <button onClick={() => setFeedback(null)} className="opacity-70 hover:opacity-100">
              <X size={16} />
            </button>
          </div>
        )}

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center space-y-6 shadow-xl">
          <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 mx-auto flex items-center justify-center shadow-inner">
            <ShieldCheck size={36} />
          </div>

          <div className="space-y-2">
            <h2 className="text-2xl font-bold text-white tracking-tight">Parent Dashboard</h2>
            <p className="text-slate-400 text-sm max-w-md mx-auto">
              Welcome! To view student progress, configure study guardrails, and receive safety alerts, please link your child's student account.
            </p>
          </div>

          <form onSubmit={handleLinkStudent} className="max-w-md mx-auto space-y-4 pt-2">
            <div className="text-left space-y-1.5">
              <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                Student Invite Code
              </label>
              <div className="relative">
                <input
                  type="text"
                  placeholder="Enter 8-character code (e.g. 7f3a9b1c)"
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition-colors uppercase font-mono tracking-widest text-center"
                  maxLength={16}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLinking || !inviteCode.trim()}
              className="w-full py-3 bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 disabled:cursor-not-allowed text-white font-medium rounded-xl transition-colors flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20"
            >
              {isLinking ? (
                <>
                  <RefreshCw size={18} className="animate-spin" />
                  <span>Linking Student...</span>
                </>
              ) : (
                <>
                  <span>Link Student Account</span>
                  <ArrowRight size={18} />
                </>
              )}
            </button>
          </form>

          <div className="pt-6 border-t border-slate-800 text-left bg-slate-950/50 p-4 rounded-xl border">
            <h4 className="text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <Sparkles size={14} className="text-amber-400" /> How to get an invite code:
            </h4>
            <ol className="text-xs text-slate-400 space-y-1.5 list-decimal list-inside leading-relaxed">
              <li>Have your child log into their GATE Nexus student account.</li>
              <li>Navigate to their Dashboard and click <strong className="text-slate-200">"Generate Parent Code"</strong>.</li>
              <li>Copy or enter the 8-character hex code above to establish the parent link.</li>
            </ol>
          </div>
        </div>
      </div>
    );
  }

  // Linked State: Main Dashboard
  const { student, xp = 0, completed_topics = 0, completed_topic_ids = [], recent_sessions = [] } = studentData;
  const unreadNotifications = notifications.filter((n) => !n.is_read);
  const displayedNotifications = filterUnread ? unreadNotifications : notifications;

  const totalStudyMinutes = recent_sessions.reduce(
    (sum, s) => sum + Math.round((s.duration || 0) / 60),
    0
  );

  const completedCount = Array.isArray(completed_topics)
    ? completed_topics.length
    : typeof completed_topics === 'number'
    ? completed_topics
    : completed_topic_ids.length;

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Toast Feedback */}
      {feedback && (
        <div
          className={`p-4 rounded-xl text-sm font-medium border flex items-center justify-between shadow-lg ${
            feedback.type === 'error'
              ? 'bg-red-500/10 text-red-400 border-red-500/20'
              : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === 'error' ? (
              <AlertTriangle size={18} />
            ) : (
              <CheckCircle2 size={18} />
            )}
            <span>{feedback.message}</span>
          </div>
          <button onClick={() => setFeedback(null)} className="opacity-70 hover:opacity-100">
            <X size={16} />
          </button>
        </div>
      )}

      {/* Header Profile Card */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 bg-gradient-to-br from-emerald-500 to-teal-700 text-white rounded-2xl flex items-center justify-center font-bold text-2xl shadow-inner border border-emerald-400/30">
            {student?.name ? student.name.charAt(0).toUpperCase() : 'S'}
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-2xl font-bold text-white tracking-tight">
                {student?.name || 'Linked Student'}
              </h2>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 text-xs font-semibold border border-emerald-500/20 flex items-center gap-1">
                <ShieldCheck size={12} /> Linked Student
              </span>
            </div>
            <p className="text-slate-400 text-xs mt-1 flex items-center gap-3 flex-wrap">
              <span>{student?.email}</span>
              {(student?.linked_at || student?.created_at) && (
                <>
                  <span className="text-slate-600">•</span>
                  <span>Linked on {new Date(student?.linked_at || student?.created_at).toLocaleDateString()}</span>
                </>
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => fetchDashboard(true)}
            disabled={refreshing}
            className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-xl text-xs font-medium transition-colors border border-slate-700 flex items-center gap-2"
            title="Refresh student stats"
          >
            <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />
            <span>Refresh</span>
          </button>

          <button
            onClick={() => setShowLinkCard(!showLinkCard)}
            className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-xl text-xs font-medium transition-colors border border-slate-700 flex items-center gap-2"
          >
            <Users size={14} />
            <span>Link Another</span>
          </button>
        </div>
      </div>

      {/* Optional Link Another Student Drawer */}
      {showLinkCard && (
        <div className="bg-slate-900 border border-slate-700 rounded-2xl p-6 shadow-md animate-in fade-in slide-in-from-top-2">
          <div className="flex justify-between items-center mb-4">
            <h4 className="text-base font-semibold text-white flex items-center gap-2">
              <Users size={18} className="text-blue-400" /> Link Another Student
            </h4>
            <button
              onClick={() => setShowLinkCard(false)}
              className="text-slate-400 hover:text-white"
            >
              <X size={18} />
            </button>
          </div>
          <form onSubmit={handleLinkStudent} className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              placeholder="Enter student invite code"
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value)}
              className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 uppercase font-mono text-sm"
            />
            <button
              type="submit"
              disabled={isLinking || !inviteCode.trim()}
              className="px-5 py-2.5 bg-blue-500 hover:bg-blue-600 disabled:opacity-50 text-white rounded-xl text-sm font-medium transition-colors flex items-center justify-center gap-2"
            >
              {isLinking ? <RefreshCw size={16} className="animate-spin" /> : 'Connect Student'}
            </button>
          </form>
        </div>
      )}

      {/* KPI Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total XP Card */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-amber-500/15 text-amber-400 rounded-xl border border-amber-500/20">
            <TrendingUp size={24} />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Total XP</p>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-white tracking-tight">{xp}</span>
              <span className="text-xs text-amber-400 font-semibold">
                Level {Math.floor((xp || 0) / 100) + 1}
              </span>
            </div>
          </div>
        </div>

        {/* Completed Topics Card */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-blue-500/15 text-blue-400 rounded-xl border border-blue-500/20">
            <BookOpen size={24} />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Completed Topics</p>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-white tracking-tight">{completedCount}</span>
              <span className="text-xs text-blue-400 font-semibold">Topics Mastered</span>
            </div>
          </div>
        </div>

        {/* Total Study Time Card */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-emerald-500/15 text-emerald-400 rounded-xl border border-emerald-500/20">
            <Clock size={24} />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Study Activity</p>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-white tracking-tight">
                {totalStudyMinutes >= 60
                  ? `${(totalStudyMinutes / 60).toFixed(1)}h`
                  : `${totalStudyMinutes}m`}
              </span>
              <span className="text-xs text-emerald-400 font-semibold">
                {recent_sessions.length} Sessions
              </span>
            </div>
          </div>
        </div>

        {/* Active Rules Card */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-violet-500/15 text-violet-400 rounded-xl border border-violet-500/20">
            <ShieldCheck size={24} />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Safety Status</p>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-white tracking-tight">
                {blockAi ? 'Protected' : 'Standard'}
              </span>
              <span className="text-xs text-violet-400 font-semibold">
                {blockAi ? 'AI Blocked' : 'AI Allowed'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Grid: Rules & Sessions on Left, Notifications on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column (2 spans): Rules & Progress */}
        <div className="lg:col-span-2 space-y-6">
          {/* Parental Rules Configuration Panel */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-sm">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  <Sliders size={20} />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white">Parental Rules & Controls</h3>
                  <p className="text-xs text-slate-400">
                    Define study boundaries and restrict AI assistance for your student
                  </p>
                </div>
              </div>

              {isSavingRules && (
                <span className="text-xs text-emerald-400 flex items-center gap-1.5 animate-pulse">
                  <RefreshCw size={12} className="animate-spin" /> Saving rules...
                </span>
              )}
            </div>

            <div className="space-y-5">
              {/* Rule 1: Block AI Tutor */}
              <div className="p-4 bg-slate-950/70 border border-slate-800 rounded-xl flex items-center justify-between gap-4 transition-colors hover:border-slate-700">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    {blockAi ? (
                      <Lock size={16} className="text-amber-400" />
                    ) : (
                      <Unlock size={16} className="text-slate-400" />
                    )}
                    <span className="text-sm font-semibold text-white">
                      Block AI Tutor & Explanations
                    </span>
                    {blockAi && (
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20">
                        Active Block
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-400 max-w-md">
                    When enabled, the student cannot query the AI Tutor for answers or explanations.
                    Any attempt is blocked with a 403 Forbidden alert.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleToggleBlockAi}
                  disabled={isSavingRules}
                  aria-pressed={blockAi}
                  className={`relative inline-flex h-7 w-14 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                    blockAi ? 'bg-amber-500' : 'bg-slate-800'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                      blockAi ? 'translate-x-7' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {/* Rule 2: Maximum Daily Study Limit */}
              <div className="p-4 bg-slate-950/70 border border-slate-800 rounded-xl space-y-3 transition-colors hover:border-slate-700">
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Clock size={16} className="text-blue-400" />
                      <span className="text-sm font-semibold text-white">
                        Maximum Daily Study Limit
                      </span>
                    </div>
                    <p className="text-xs text-slate-400">
                      Notify you when the student reaches or exceeds daily study hours
                    </p>
                  </div>
                  <span className="text-sm font-bold text-blue-400 bg-blue-500/10 px-2.5 py-1 rounded-lg border border-blue-500/20">
                    {maxDailyHours} hrs / day
                  </span>
                </div>

                <div className="flex items-center gap-2 pt-2">
                  {[2, 4, 6, 8, 10].map((hours) => (
                    <button
                      key={hours}
                      type="button"
                      onClick={() => handleSaveMaxHours(hours)}
                      disabled={isSavingRules}
                      className={`flex-1 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                        maxDailyHours === hours
                          ? 'bg-blue-500 text-white shadow-sm'
                          : 'bg-slate-900 text-slate-400 hover:text-white hover:bg-slate-800 border border-slate-800'
                      }`}
                    >
                      {hours}h
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Recent Study Sessions Table */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Clock className="text-emerald-400" size={20} /> Recent Study Sessions
              </h3>
              <span className="text-xs text-slate-500">
                {recent_sessions.length} logged sessions
              </span>
            </div>

            {recent_sessions.length > 0 ? (
              <div className="space-y-2.5">
                {recent_sessions.map((session, idx) => (
                  <div
                    key={session.id || idx}
                    className="p-3.5 bg-slate-950/60 border border-slate-800 rounded-xl flex items-center justify-between gap-4 hover:border-slate-700 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-2.5 h-2.5 rounded-full ${
                          session.mode === 'focus' || session.mode === 'POMODORO'
                            ? 'bg-emerald-400'
                            : 'bg-blue-400'
                        }`}
                      />
                      <div>
                        <div className="text-sm font-medium text-white">
                          {session.session_label || 'Self-Study Session'}
                        </div>
                        <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
                          <Calendar size={11} />
                          <span>{formatDate(session.start_time || session.created_at)}</span>
                        </div>
                      </div>
                    </div>

                    <div className="text-right">
                      <span className="text-sm font-bold text-emerald-400">
                        {formatDuration(session.duration)}
                      </span>
                      <div className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">
                        {session.mode || 'FOCUS'}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-slate-500 border border-dashed border-slate-800 rounded-xl">
                <Clock className="mx-auto mb-2 opacity-40" size={28} />
                <p className="text-sm">No recent study sessions logged yet.</p>
              </div>
            )}
          </div>

          {/* Completed Topics Section */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <BookOpen className="text-blue-400" size={20} /> Mastered & Completed Topics
              </h3>
              <span className="text-xs text-blue-400 font-semibold bg-blue-500/10 px-2.5 py-0.5 rounded-full border border-blue-500/20">
                {completedCount} Completed
              </span>
            </div>

            {completed_topic_ids && completed_topic_ids.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {completed_topic_ids.map((topicId, i) => (
                  <span
                    key={i}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-300 text-xs font-medium"
                  >
                    <CheckCircle2 size={13} className="text-blue-400" />
                    <span>{typeof topicId === 'string' ? topicId : topicId?.title || topicId?.topic_id || `Topic #${i + 1}`}</span>
                  </span>
                ))}
              </div>
            ) : Array.isArray(completed_topics) && completed_topics.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {completed_topics.map((item, i) => (
                  <span
                    key={i}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-300 text-xs font-medium"
                  >
                    <CheckCircle2 size={13} className="text-blue-400" />
                    <span>{typeof item === 'string' ? item : item.topic_id || item.topic || `Topic #${i + 1}`}</span>
                  </span>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-slate-500 border border-dashed border-slate-800 rounded-xl">
                <BookOpen className="mx-auto mb-2 opacity-40" size={28} />
                <p className="text-sm">No topics recorded as completed yet.</p>
              </div>
            )}
          </div>
        </div>

        {/* Right Column (1 span): In-App Alerts & Notifications */}
        <div className="space-y-6">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-sm flex flex-col h-full">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-lg bg-red-500/10 text-red-400 border border-red-500/20">
                  <Bell size={18} />
                </div>
                <h3 className="text-lg font-bold text-white">Alerts & In-App Activity</h3>
              </div>

              {unreadNotifications.length > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-red-500 text-white text-xs font-bold shadow-sm">
                  {unreadNotifications.length}
                </span>
              )}
            </div>

            {/* Filter Toggle */}
            <div className="flex items-center gap-2 mb-4 bg-slate-950 p-1 rounded-xl border border-slate-800">
              <button
                type="button"
                onClick={() => setFilterUnread(false)}
                className={`flex-1 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  !filterUnread
                    ? 'bg-slate-800 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                All ({notifications.length})
              </button>
              <button
                type="button"
                onClick={() => setFilterUnread(true)}
                className={`flex-1 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  filterUnread
                    ? 'bg-slate-800 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Unread ({unreadNotifications.length})
              </button>
            </div>

            {/* Notifications Feed */}
            {displayedNotifications.length > 0 ? (
              <div className="space-y-3 overflow-y-auto max-h-[600px] pr-1">
                {displayedNotifications.map((notif) => (
                  <div
                    key={notif.id}
                    className={`p-4 rounded-xl border transition-all ${
                      notif.is_read
                        ? 'bg-slate-950/40 border-slate-800/60 opacity-75'
                        : 'bg-slate-950 border-red-500/30 shadow-sm'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className="mt-0.5">
                        {notif.type === 'RULE_VIOLATION' || notif.type === 'FEATURE_ATTEMPT' ? (
                          <div className="p-1.5 rounded-lg bg-amber-500/15 text-amber-400 border border-amber-500/20">
                            <ShieldAlert size={16} />
                          </div>
                        ) : (
                          <div className="p-1.5 rounded-lg bg-blue-500/15 text-blue-400 border border-blue-500/20">
                            <Bell size={16} />
                          </div>
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="text-xs font-bold text-white uppercase tracking-wider">
                            {notif.type?.replace('_', ' ') || 'ALERT'}
                          </span>
                          <span className="text-[10px] text-slate-500">
                            {formatDate(notif.created_at)}
                          </span>
                        </div>

                        <p className="text-xs text-slate-300 leading-relaxed mb-3">
                          {notif.message}
                        </p>

                        {!notif.is_read && (
                          <button
                            type="button"
                            onClick={() => handleMarkAsRead(notif.id)}
                            disabled={markingReadId === notif.id}
                            className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 transition-colors flex items-center gap-1.5"
                          >
                            {markingReadId === notif.id ? (
                              <>
                                <RefreshCw size={12} className="animate-spin" />
                                <span>Marking...</span>
                              </>
                            ) : (
                              <>
                                <Check size={13} />
                                <span>Mark as Read</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 text-slate-500 border border-dashed border-slate-800 rounded-xl my-auto">
                <ShieldCheck className="mx-auto mb-2 text-emerald-500/50" size={32} />
                <p className="text-xs font-medium text-slate-400">
                  {filterUnread
                    ? 'No unread notifications.'
                    : 'No alerts logged. Student is studying safely.'}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ParentDashboard;
