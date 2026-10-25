import React, { useState, useEffect, useCallback } from 'react';
import {
  Users2,
  Plus,
  KeyRound,
  Trophy,
  Activity,
  Copy,
  Check,
  LogOut,
  Target,
  Clock,
  Sparkles,
  Shield,
  Search,
  Globe,
  Lock,
  ArrowLeft,
  Flame,
  Award
} from 'lucide-react';

const EXAM_TARGETS = [
  'GATE DA',
  'GATE CS',
  'UPSC Prelims',
  'General Engineering'
];

export default function StudyGroups() {
  const [joinedGroups, setJoinedGroups] = useState([]);
  const [discoverableGroups, setDiscoverableGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeGroupId, setActiveGroupId] = useState(null);
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [feed, setFeed] = useState([]);
  const [workspaceTab, setWorkspaceTab] = useState('leaderboard'); // 'leaderboard' | 'feed'

  // Modals
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [joinError, setJoinError] = useState('');
  const [joinLoading, setJoinLoading] = useState(false);

  // Create form
  const [createForm, setCreateForm] = useState({
    name: '',
    description: '',
    exam_target: 'GATE DA',
    weekly_goal_hours: 50,
    is_private: false
  });
  const [createLoading, setCreateLoading] = useState(false);
  const [createError, setCreateError] = useState('');

  // Fetch group lists
  const fetchGroups = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/groups');
      if (res.ok) {
        const data = await res.json();
        setJoinedGroups(data.joined || []);
        setDiscoverableGroups(data.discoverable || []);
        // Auto-select first group if none active
        if (data.joined?.length > 0 && !activeGroupId) {
          loadGroupDetails(data.joined[0].id);
        }
      }
    } catch (err) {
      console.error('Failed to load study groups:', err);
    } finally {
      setLoading(false);
    }
  }, [activeGroupId]);

  // Load single group workspace (details, leaderboard, feed)
  const loadGroupDetails = async (groupId) => {
    try {
      setActiveGroupId(groupId);
      const [detailsRes, leaderboardRes, feedRes] = await Promise.all([
        fetch(`/api/groups/${groupId}`),
        fetch(`/api/groups/${groupId}/leaderboard`),
        fetch(`/api/groups/${groupId}/feed`)
      ]);

      if (detailsRes.ok) {
        setSelectedGroup(await detailsRes.json());
      }
      if (leaderboardRes.ok) {
        setLeaderboard(await leaderboardRes.json());
      }
      if (feedRes.ok) {
        setFeed(await feedRes.json());
      }
    } catch (err) {
      console.error('Failed to load group details:', err);
    }
  };

  useEffect(() => {
    fetchGroups();
  }, [fetchGroups]);

  // Handle Create Group
  const handleCreateGroup = async (e) => {
    e.preventDefault();
    if (!createForm.name.trim()) return;
    setCreateLoading(true);
    setCreateError('');

    try {
      const res = await fetch('/api/groups', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(createForm)
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to create group');
      }

      setShowCreateModal(false);
      setCreateForm({
        name: '',
        description: '',
        exam_target: 'GATE DA',
        weekly_goal_hours: 50,
        is_private: false
      });
      await fetchGroups();
      loadGroupDetails(data.id);
    } catch (err) {
      setCreateError(err.message);
    } finally {
      setCreateLoading(false);
    }
  };

  // Handle Join with Invite Code
  const handleJoinWithCode = async (e) => {
    e.preventDefault();
    if (!joinCodeInput.trim()) return;
    setJoinLoading(true);
    setJoinError('');

    try {
      const res = await fetch('/api/groups/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ invite_code: joinCodeInput.trim() })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to join group');
      }

      setShowJoinModal(false);
      setJoinCodeInput('');
      await fetchGroups();
      loadGroupDetails(data.id);
    } catch (err) {
      setJoinError(err.message);
    } finally {
      setJoinLoading(false);
    }
  };

  // Handle Leave Group
  const handleLeaveGroup = async (groupId) => {
    if (!confirm('Are you sure you want to leave this study group?')) return;
    try {
      const res = await fetch(`/api/groups/${groupId}/leave`, { method: 'POST' });
      if (res.ok) {
        const remaining = joinedGroups.filter((g) => g.id !== groupId);
        setJoinedGroups(remaining);
        if (remaining.length > 0) {
          loadGroupDetails(remaining[0].id);
        } else {
          setActiveGroupId(null);
          setSelectedGroup(null);
        }
      }
    } catch (err) {
      console.error('Leave group error:', err);
    }
  };

  // Copy Invite Code Helper
  const copyInviteCode = (code) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  return (
    <div className="space-y-6 text-slate-100 pb-12">
      {/* Top Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400 shadow-inner">
            <Users2 size={24} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold text-white tracking-tight">Study Groups & Peer Circles</h1>
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 font-medium">
                Phase 5.3
              </span>
            </div>
            <p className="text-sm text-slate-400 mt-0.5">
              Collaborate, track team study targets, and compete on weekly peer leaderboards
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setShowJoinModal(true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition-all shadow-sm"
          >
            <KeyRound size={15} className="text-amber-400" />
            <span>Join with Code</span>
          </button>
          <button
            onClick={() => setShowCreateModal(true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white text-xs font-semibold shadow-lg shadow-cyan-500/20 transition-all"
          >
            <Plus size={16} />
            <span>Create Study Group</span>
          </button>
        </div>
      </div>

      {/* Main Container: Group Selector Drawer + Active Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Side: My Groups & Public Discovery (4 cols) */}
        <div className="lg:col-span-4 space-y-4">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              My Circles ({joinedGroups.length})
            </h2>
          </div>

          <div className="space-y-2.5">
            {loading ? (
              <div className="py-8 text-center text-xs text-slate-500">Loading circles...</div>
            ) : joinedGroups.length === 0 ? (
              <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 text-center">
                <Users2 size={32} className="mx-auto text-slate-600 mb-2" />
                <p className="text-xs text-slate-300 font-medium">No study groups joined yet</p>
                <p className="text-[11px] text-slate-500 mt-1 mb-4">
                  Join a peer group with an invite code or create a new circle.
                </p>
                <div className="flex justify-center gap-2">
                  <button
                    onClick={() => setShowJoinModal(true)}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 text-cyan-400 text-xs font-medium border border-slate-700 hover:bg-slate-750"
                  >
                    Enter Code
                  </button>
                  <button
                    onClick={() => setShowCreateModal(true)}
                    className="px-3 py-1.5 rounded-lg bg-cyan-600 text-white text-xs font-semibold hover:bg-cyan-500"
                  >
                    Create
                  </button>
                </div>
              </div>
            ) : (
              joinedGroups.map((group) => {
                const isSelected = activeGroupId === group.id;
                const progress = group.weekly_goal_hours > 0
                  ? Math.min(100, Math.round(((group.weekly_logged_hours || 0) / group.weekly_goal_hours) * 100))
                  : 0;

                return (
                  <div
                    key={group.id}
                    onClick={() => loadGroupDetails(group.id)}
                    className={`p-4 rounded-2xl border cursor-pointer transition-all ${
                      isSelected
                        ? 'bg-slate-850 border-cyan-500 shadow-md ring-1 ring-cyan-500/20'
                        : 'bg-slate-900/60 border-slate-800/80 hover:border-slate-700 hover:bg-slate-900'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h3 className="text-sm font-bold text-white truncate">{group.name}</h3>
                          {group.is_private ? (
                            <Lock size={12} className="text-slate-500 shrink-0" />
                          ) : (
                            <Globe size={12} className="text-slate-500 shrink-0" />
                          )}
                        </div>
                        <span className="inline-block mt-1 text-[10px] px-2 py-0.5 rounded-full bg-cyan-950/70 text-cyan-300 font-mono border border-cyan-800/40">
                          {group.exam_target}
                        </span>
                      </div>
                      <span className="text-[10px] px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 uppercase font-mono font-bold shrink-0">
                        {group.member_role}
                      </span>
                    </div>

                    {/* Progress Bar */}
                    <div className="mt-3.5 space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] text-slate-400">
                        <span className="flex items-center gap-1">
                          <Clock size={11} className="text-slate-500" />
                          {group.weekly_logged_hours || 0}h / {group.weekly_goal_hours}h
                        </span>
                        <span className="font-semibold text-cyan-400">{progress}%</span>
                      </div>
                      <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-cyan-500 to-blue-500 rounded-full transition-all duration-500"
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Discoverable Public Circles */}
          {discoverableGroups.length > 0 && (
            <div className="pt-4 border-t border-slate-800 space-y-3">
              <h2 className="text-xs font-semibold text-slate-400 uppercase tracking-wider px-1">
                Discover Public Groups
              </h2>
              <div className="space-y-2">
                {discoverableGroups.slice(0, 3).map((pub) => (
                  <div
                    key={pub.id}
                    className="p-3.5 rounded-xl bg-slate-900/40 border border-slate-800 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <h4 className="text-xs font-bold text-slate-200 truncate">{pub.name}</h4>
                      <p className="text-[10px] text-slate-400 mt-0.5">{pub.member_count} member{pub.member_count === 1 ? '' : 's'} · {pub.exam_target}</p>
                    </div>
                    <button
                      onClick={async () => {
                        setJoinCodeInput(pub.invite_code);
                        setShowJoinModal(true);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-cyan-600/20 text-cyan-400 hover:bg-cyan-600/30 text-xs font-semibold transition-colors shrink-0"
                    >
                      Join
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Side: Active Group Workspace (8 cols) */}
        <div className="lg:col-span-8">
          {selectedGroup ? (
            <div className="bg-slate-900/60 border border-slate-800/80 rounded-2xl overflow-hidden shadow-xl">
              {/* Group Workspace Header Banner */}
              <div className="p-6 bg-gradient-to-b from-slate-850 to-slate-900/90 border-b border-slate-800">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1.5 max-w-xl">
                    <div className="flex items-center gap-2">
                      <span className="text-xs px-2.5 py-0.5 rounded-full bg-cyan-500/10 text-cyan-300 font-semibold border border-cyan-500/20">
                        {selectedGroup.exam_target}
                      </span>
                      {selectedGroup.is_private ? (
                        <span className="text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-400 flex items-center gap-1">
                          <Lock size={11} /> Private
                        </span>
                      ) : (
                        <span className="text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-400 flex items-center gap-1">
                          <Globe size={11} /> Public
                        </span>
                      )}
                    </div>
                    <h2 className="text-xl font-bold text-white tracking-tight">{selectedGroup.name}</h2>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      {selectedGroup.description || 'No description provided.'}
                    </p>
                  </div>

                  {/* Invite Code & Leave Action */}
                  <div className="flex flex-col items-end gap-2 shrink-0">
                    <div className="flex items-center gap-1.5 p-1.5 pl-3 rounded-xl bg-slate-800/80 border border-slate-700">
                      <span className="text-xs font-mono font-bold text-cyan-400 tracking-wider">
                        {selectedGroup.invite_code}
                      </span>
                      <button
                        onClick={() => copyInviteCode(selectedGroup.invite_code)}
                        className="p-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-slate-300 hover:text-white transition-colors"
                        title="Copy invite code to clipboard"
                      >
                        {copiedCode ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} />}
                      </button>
                    </div>

                    <button
                      onClick={() => handleLeaveGroup(selectedGroup.id)}
                      className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-red-400 transition-colors pt-1"
                    >
                      <LogOut size={13} />
                      <span>Leave Circle</span>
                    </button>
                  </div>
                </div>

                {/* Team Weekly Target Progress Card */}
                <div className="mt-6 p-4 rounded-xl bg-slate-950/40 border border-slate-800/80 flex flex-col md:flex-row items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 shrink-0">
                      <Target size={20} />
                    </div>
                    <div>
                      <div className="text-xs text-slate-400">Team Weekly Study Goal</div>
                      <div className="text-base font-bold text-white">
                        {selectedGroup.weekly_logged_hours} hrs{' '}
                        <span className="text-xs font-normal text-slate-500">
                          / {selectedGroup.weekly_goal_hours} hrs target
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="w-full md:w-64 space-y-1.5">
                    <div className="flex justify-between text-xs font-medium">
                      <span className="text-slate-400">7-Day Completion</span>
                      <span className="text-cyan-400">{selectedGroup.goal_progress_percent}%</span>
                    </div>
                    <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-cyan-500 to-emerald-400 rounded-full transition-all duration-700"
                        style={{ width: `${selectedGroup.goal_progress_percent}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Sub-Tabs: Leaderboard vs Feed */}
                <div className="flex gap-2 mt-6 border-b border-slate-800 -mb-6 pb-2">
                  <button
                    onClick={() => setWorkspaceTab('leaderboard')}
                    className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
                      workspaceTab === 'leaderboard'
                        ? 'bg-cyan-600 text-white shadow-md shadow-cyan-600/20'
                        : 'text-slate-400 hover:text-white hover:bg-slate-800'
                    }`}
                  >
                    <Trophy size={14} />
                    <span>Weekly Leaderboard</span>
                  </button>
                  <button
                    onClick={() => setWorkspaceTab('feed')}
                    className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
                      workspaceTab === 'feed'
                        ? 'bg-cyan-600 text-white shadow-md shadow-cyan-600/20'
                        : 'text-slate-400 hover:text-white hover:bg-slate-800'
                    }`}
                  >
                    <Activity size={14} />
                    <span>Activity Stream ({feed.length})</span>
                  </button>
                </div>
              </div>

              {/* Sub-Tab Contents */}
              <div className="p-6">
                {workspaceTab === 'leaderboard' ? (
                  <div className="space-y-6">
                    {/* Podium for Top 3 Members */}
                    {leaderboard.length >= 2 && (
                      <div className="grid grid-cols-3 gap-3 pt-2 pb-4 text-center items-end">
                        {/* 2nd Place */}
                        <div className="p-4 rounded-2xl bg-slate-850/60 border border-slate-700/60 flex flex-col items-center">
                          <span className="text-2xl mb-1">🥈</span>
                          <span className="text-xs font-bold text-white truncate max-w-full">
                            {leaderboard[1]?.name}
                          </span>
                          <span className="text-xs font-mono font-bold text-slate-300 mt-1">
                            {leaderboard[1]?.weekly_hours}h
                          </span>
                          <span className="text-[10px] text-slate-500">{leaderboard[1]?.total_xp} XP</span>
                        </div>

                        {/* 1st Place */}
                        <div className="p-5 rounded-2xl bg-gradient-to-b from-amber-500/10 to-slate-850 border border-amber-500/30 flex flex-col items-center shadow-lg -translate-y-2">
                          <span className="text-3xl mb-1">🥇</span>
                          <span className="text-sm font-extrabold text-white truncate max-w-full">
                            {leaderboard[0]?.name}
                          </span>
                          <span className="text-sm font-mono font-bold text-amber-400 mt-1">
                            {leaderboard[0]?.weekly_hours}h
                          </span>
                          <span className="text-[11px] text-amber-300/80 font-medium">
                            {leaderboard[0]?.total_xp} XP
                          </span>
                        </div>

                        {/* 3rd Place (if exists) */}
                        <div className="p-4 rounded-2xl bg-slate-850/60 border border-slate-700/60 flex flex-col items-center">
                          <span className="text-2xl mb-1">{leaderboard[2] ? '🥉' : '—'}</span>
                          <span className="text-xs font-bold text-white truncate max-w-full">
                            {leaderboard[2]?.name || 'No rank yet'}
                          </span>
                          <span className="text-xs font-mono font-bold text-slate-300 mt-1">
                            {leaderboard[2] ? `${leaderboard[2].weekly_hours}h` : '0h'}
                          </span>
                          <span className="text-[10px] text-slate-500">
                            {leaderboard[2] ? `${leaderboard[2].total_xp} XP` : '-'}
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Full Leaderboard Table */}
                    <div className="rounded-xl border border-slate-800 overflow-hidden">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-850 text-slate-400 uppercase font-mono text-[11px]">
                          <tr>
                            <th className="py-3 px-4">Rank</th>
                            <th className="py-3 px-4">Student</th>
                            <th className="py-3 px-4 text-center">Role</th>
                            <th className="py-3 px-4 text-right">7-Day Study</th>
                            <th className="py-3 px-4 text-right">Total XP</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800">
                          {leaderboard.map((member) => (
                            <tr key={member.user_id} className="hover:bg-slate-850/40 transition-colors">
                              <td className="py-3 px-4 font-mono font-bold text-slate-300">
                                {member.rank === 1 ? '🥇 1' : member.rank === 2 ? '🥈 2' : member.rank === 3 ? '🥉 3' : `#${member.rank}`}
                              </td>
                              <td className="py-3 px-4">
                                <div className="font-semibold text-white">{member.name}</div>
                              </td>
                              <td className="py-3 px-4 text-center">
                                <span
                                  className={`text-[10px] px-2 py-0.5 rounded font-mono uppercase ${
                                    member.role === 'admin'
                                      ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                                      : 'bg-slate-800 text-slate-400'
                                  }`}
                                >
                                  {member.role}
                                </span>
                              </td>
                              <td className="py-3 px-4 text-right font-mono font-bold text-cyan-400">
                                {member.weekly_hours} hrs
                              </td>
                              <td className="py-3 px-4 text-right font-mono text-slate-300">
                                {member.total_xp} XP
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ) : (
                  /* Activity Stream Tab */
                  <div className="space-y-3">
                    {feed.length === 0 ? (
                      <div className="text-center py-10 text-slate-500 text-xs">
                        No activities logged yet.
                      </div>
                    ) : (
                      feed.map((act) => (
                        <div
                          key={act.id}
                          className="flex items-center gap-3 p-3 rounded-xl bg-slate-850/40 border border-slate-800/80 text-xs"
                        >
                          <div className="w-8 h-8 rounded-full bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400 shrink-0 font-bold">
                            {act.user_name?.[0]?.toUpperCase() || 'U'}
                          </div>
                          <div className="flex-1 min-w-0">
                            <span className="font-semibold text-white">{act.user_name} </span>
                            <span className="text-slate-400">
                              {act.activity_type === 'joined' && 'joined the study circle.'}
                              {act.activity_type === 'created_group' && 'founded this study circle.'}
                              {act.activity_type === 'study_session' && `logged a study session.`}
                              {act.activity_type === 'mock_test' && 'completed a mock test.'}
                            </span>
                          </div>
                          <span className="text-[10px] text-slate-500 font-mono shrink-0">
                            {new Date(act.created_at).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="h-96 rounded-2xl bg-slate-900/40 border border-slate-800 flex flex-col items-center justify-center text-center p-8">
              <Users2 size={36} className="text-slate-600 mb-3" />
              <h3 className="text-base font-bold text-white mb-1">Select a Study Circle</h3>
              <p className="text-xs text-slate-400 max-w-sm">
                Choose a circle from the list or join a new peer group to view collective targets and rankings.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Modal: Create Study Group */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 max-w-md w-full shadow-2xl">
            <h3 className="text-lg font-bold text-white mb-1">Create Study Circle</h3>
            <p className="text-xs text-slate-400 mb-4">Set up a peer group for your target competitive exam.</p>

            {createError && (
              <div className="p-3 mb-4 rounded-xl bg-red-500/10 border border-red-500/20 text-xs text-red-400">
                {createError}
              </div>
            )}

            <form onSubmit={handleCreateGroup} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-400 mb-1 font-medium">Group Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. GATE DA 2025 Warriors"
                  value={createForm.name}
                  onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1 font-medium">Exam Target</label>
                <select
                  value={createForm.exam_target}
                  onChange={(e) => setCreateForm({ ...createForm, exam_target: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-cyan-500"
                >
                  {EXAM_TARGETS.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-400 mb-1 font-medium">Description</label>
                <textarea
                  rows={2}
                  placeholder="Briefly state your circle's daily goals or study rules..."
                  value={createForm.description}
                  onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1 font-medium">Weekly Goal (hrs)</label>
                  <input
                    type="number"
                    min="1"
                    max="500"
                    value={createForm.weekly_goal_hours}
                    onChange={(e) => setCreateForm({ ...createForm, weekly_goal_hours: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1 font-medium">Privacy</label>
                  <select
                    value={createForm.is_private ? 'private' : 'public'}
                    onChange={(e) => setCreateForm({ ...createForm, is_private: e.target.value === 'private' })}
                    className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-cyan-500"
                  >
                    <option value="public">Public (Discoverable)</option>
                    <option value="private">Private (Invite Only)</option>
                  </select>
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createLoading}
                  className="flex-1 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-semibold shadow-lg shadow-cyan-600/20 transition-all disabled:opacity-50"
                >
                  {createLoading ? 'Creating...' : 'Create Circle'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Join with Code */}
      {showJoinModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 max-w-sm w-full shadow-2xl">
            <h3 className="text-lg font-bold text-white mb-1">Join with Invite Code</h3>
            <p className="text-xs text-slate-400 mb-4">Paste the code given to you by a study group admin.</p>

            {joinError && (
              <div className="p-3 mb-4 rounded-xl bg-red-500/10 border border-red-500/20 text-xs text-red-400">
                {joinError}
              </div>
            )}

            <form onSubmit={handleJoinWithCode} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-400 mb-1 font-medium">Invite Code</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. GATEDA-82BD0C"
                  value={joinCodeInput}
                  onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                  className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-white font-mono text-sm tracking-wider uppercase focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowJoinModal(false)}
                  className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={joinLoading}
                  className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-semibold shadow-lg shadow-cyan-600/20 transition-all disabled:opacity-50"
                >
                  {joinLoading ? 'Joining...' : 'Join Circle'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
