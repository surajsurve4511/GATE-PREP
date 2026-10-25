import React, { useState, useEffect } from 'react';
import {
  Calendar, Download, Copy, Check, RefreshCw, ExternalLink,
  ShieldAlert, Sparkles, X, Smartphone, Globe, Clock, AlertCircle
} from 'lucide-react';

export default function CalendarSyncModal({ isOpen, onClose }) {
  const [loading, setLoading] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [feedData, setFeedData] = useState(null);
  const [copiedType, setCopiedType] = useState(null);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('google'); // 'google' | 'apple' | 'download'

  useEffect(() => {
    if (isOpen) {
      loadFeedUrls();
    }
  }, [isOpen]);

  const loadFeedUrls = async () => {
    setLoading(true);
    setError(null);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/calendar/feed-url', {
        headers: {
          'Authorization': token ? `Bearer ${token}` : '',
          'Content-Type': 'application/json'
        }
      });
      if (!res.ok) {
        throw new Error('Failed to load calendar sync links. Please ensure you are logged in.');
      }
      const data = await res.json();
      setFeedData(data);
    } catch (err) {
      console.error(err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleResetToken = async () => {
    if (!window.confirm('Are you sure you want to regenerate your calendar token? Any existing calendar subscriptions on your phone or laptop will stop updating until you re-subscribe with the new link.')) {
      return;
    }
    setResetting(true);
    setError(null);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/calendar/reset-token', {
        method: 'POST',
        headers: {
          'Authorization': token ? `Bearer ${token}` : '',
          'Content-Type': 'application/json'
        }
      });
      if (!res.ok) {
        throw new Error('Failed to rotate calendar token.');
      }
      const data = await res.json();
      setFeedData(prev => ({
        ...prev,
        token: data.token,
        feed_url: data.feed_url,
        webcal_url: data.webcal_url
      }));
    } catch (err) {
      console.error(err);
      setError(err.message);
    } finally {
      setResetting(false);
    }
  };

  const copyToClipboard = async (text, type) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedType(type);
      setTimeout(() => setCopiedType(null), 2500);
    } catch (e) {
      console.error('Clipboard copy error', e);
    }
  };

  const downloadIcsFile = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/calendar/download.ics', {
        headers: {
          'Authorization': token ? `Bearer ${token}` : ''
        }
      });
      if (!res.ok) throw new Error('Download failed');
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'gate_nexus_schedule.ics';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError('Failed to download .ics file: ' + err.message);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="p-6 border-b border-slate-800 flex items-center justify-between bg-gradient-to-r from-blue-900/30 via-slate-900 to-indigo-900/30">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400">
              <Calendar className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                Calendar Integration & iCal Live Sync
                <span className="text-[10px] uppercase tracking-wider font-semibold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                  Live Feed
                </span>
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Sync daily study slots, countdowns, mentor tasks, and spaced reviews to Google, Apple, or Outlook Calendar.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 text-slate-300 text-sm">
          {error && (
            <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-center gap-3">
              <AlertCircle className="w-5 h-5 flex-shrink-0 text-rose-400" />
              <span>{error}</span>
            </div>
          )}

          {loading ? (
            <div className="flex flex-col items-center justify-center py-12 text-slate-400 gap-3">
              <RefreshCw className="w-7 h-7 animate-spin text-blue-400" />
              <p className="text-xs font-medium">Generating your personalized calendar feed...</p>
            </div>
          ) : feedData ? (
            <>
              {/* Direct Subscription URL card */}
              <div className="p-4 rounded-xl bg-slate-800/60 border border-slate-700/60 space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-300 flex items-center gap-2 uppercase tracking-wider">
                    <Sparkles className="w-4 h-4 text-amber-400" />
                    Live Subscription Feed URL
                  </label>
                  <span className="text-[11px] text-slate-400">RFC 5545 iCalendar</span>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={feedData.feed_url}
                    className="flex-1 bg-slate-900 border border-slate-700/80 rounded-lg px-3 py-2 text-xs font-mono text-blue-300 select-all focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                  <button
                    onClick={() => copyToClipboard(feedData.feed_url, 'https')}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-medium text-xs transition-colors shadow-sm"
                  >
                    {copiedType === 'https' ? <Check className="w-4 h-4 text-emerald-300" /> : <Copy className="w-4 h-4" />}
                    {copiedType === 'https' ? 'Copied!' : 'Copy'}
                  </button>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => copyToClipboard(feedData.webcal_url, 'webcal')}
                      className="text-xs text-slate-400 hover:text-white flex items-center gap-1 transition-colors"
                    >
                      {copiedType === 'webcal' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      Copy Apple <code className="text-blue-300 font-mono">webcal://</code> link
                    </button>
                  </div>
                  <button
                    onClick={handleResetToken}
                    disabled={resetting}
                    className="text-xs text-rose-400 hover:text-rose-300 flex items-center gap-1.5 transition-colors"
                    title="Rotate token if link was accidentally leaked"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${resetting ? 'animate-spin' : ''}`} />
                    Reset Token
                  </button>
                </div>
              </div>

              {/* Synchronized Content Details */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                <div className="p-3 rounded-lg bg-slate-800/40 border border-slate-700/40">
                  <div className="text-base font-bold text-white">5x / wk</div>
                  <div className="text-[11px] text-slate-400 mt-0.5">Recurring Slots</div>
                </div>
                <div className="p-3 rounded-lg bg-slate-800/40 border border-slate-700/40">
                  <div className="text-base font-bold text-amber-400">Feb & May</div>
                  <div className="text-[11px] text-slate-400 mt-0.5">Exam Milestones</div>
                </div>
                <div className="p-3 rounded-lg bg-slate-800/40 border border-slate-700/40">
                  <div className="text-base font-bold text-cyan-400">Auto-sync</div>
                  <div className="text-[11px] text-slate-400 mt-0.5">Mentor Tasks</div>
                </div>
                <div className="p-3 rounded-lg bg-slate-800/40 border border-slate-700/40">
                  <div className="text-base font-bold text-emerald-400">Daily</div>
                  <div className="text-[11px] text-slate-400 mt-0.5">Spaced Reviews</div>
                </div>
              </div>

              {/* Instructions Tabs */}
              <div className="space-y-3">
                <div className="flex border-b border-slate-800">
                  <button
                    onClick={() => setActiveTab('google')}
                    className={`pb-2.5 px-4 text-xs font-semibold border-b-2 flex items-center gap-2 transition-all ${
                      activeTab === 'google'
                        ? 'border-blue-500 text-blue-400'
                        : 'border-transparent text-slate-400 hover:text-slate-300'
                    }`}
                  >
                    <Globe className="w-4 h-4" /> Google Calendar
                  </button>
                  <button
                    onClick={() => setActiveTab('apple')}
                    className={`pb-2.5 px-4 text-xs font-semibold border-b-2 flex items-center gap-2 transition-all ${
                      activeTab === 'apple'
                        ? 'border-blue-500 text-blue-400'
                        : 'border-transparent text-slate-400 hover:text-slate-300'
                    }`}
                  >
                    <Smartphone className="w-4 h-4" /> Apple / iOS / Mac
                  </button>
                  <button
                    onClick={() => setActiveTab('download')}
                    className={`pb-2.5 px-4 text-xs font-semibold border-b-2 flex items-center gap-2 transition-all ${
                      activeTab === 'download'
                        ? 'border-blue-500 text-blue-400'
                        : 'border-transparent text-slate-400 hover:text-slate-300'
                    }`}
                  >
                    <Download className="w-4 h-4" /> Offline .ICS File
                  </button>
                </div>

                {activeTab === 'google' && (
                  <div className="p-4 rounded-xl bg-slate-800/30 border border-slate-800 space-y-2.5 text-xs text-slate-300 leading-relaxed">
                    <p className="font-semibold text-white">How to subscribe in Google Calendar (Web & Android):</p>
                    <ol className="list-decimal list-inside space-y-1.5 text-slate-300">
                      <li>Open <a href="https://calendar.google.com" target="_blank" rel="noreferrer" className="text-blue-400 hover:underline font-medium inline-flex items-center gap-1">calendar.google.com <ExternalLink className="w-3 h-3" /></a> on your computer.</li>
                      <li>On the left sidebar, click the <strong className="text-white">+</strong> next to <em>"Other calendars"</em>.</li>
                      <li>Choose <strong>"From URL"</strong>.</li>
                      <li>Paste your copied Live Subscription Feed URL into the field.</li>
                      <li>Click <strong>"Add calendar"</strong>. Google will now automatically refresh your study slots and deadlines!</li>
                    </ol>
                  </div>
                )}

                {activeTab === 'apple' && (
                  <div className="p-4 rounded-xl bg-slate-800/30 border border-slate-800 space-y-2.5 text-xs text-slate-300 leading-relaxed">
                    <p className="font-semibold text-white">How to subscribe in Apple Calendar (iPhone, iPad, Mac):</p>
                    <ol className="list-decimal list-inside space-y-1.5 text-slate-300">
                      <li>Open <strong>Calendar</strong> on your Mac or iOS Settings &gt; <em>Calendar</em> &gt; <em>Accounts</em>.</li>
                      <li>Click <strong>File &gt; New Calendar Subscription...</strong> (or <em>Add Subscribed Calendar</em> on iOS).</li>
                      <li>Paste either your <code className="text-blue-300 font-mono">webcal://</code> link or the standard Feed URL.</li>
                      <li>Set <em>Auto-refresh</em> to <strong>"Every hour"</strong> or <strong>"Every day"</strong> for real-time mentor updates.</li>
                    </ol>
                  </div>
                )}

                {activeTab === 'download' && (
                  <div className="p-4 rounded-xl bg-slate-800/30 border border-slate-800 space-y-3 text-xs text-slate-300">
                    <p className="leading-relaxed">
                      If you prefer not to subscribe to live background updates, you can download a standalone snapshot of your study timetable as a standard <code className="text-blue-300 font-mono">.ics</code> file and import it manually into any calendar app (Outlook, Thunderbird, etc.).
                    </p>
                    <button
                      onClick={downloadIcsFile}
                      className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-medium transition-colors shadow-sm"
                    >
                      <Download className="w-4 h-4" /> Download gate_nexus_schedule.ics
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : null}
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-950/50 border-t border-slate-800 flex items-center justify-between">
          <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5" />
            Timezone: Asia/Kolkata (IST standard)
          </div>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-medium text-xs transition-colors"
          >
            Close
          </button>
        </div>

      </div>
    </div>
  );
}
