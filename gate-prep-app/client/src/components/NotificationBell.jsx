import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Bell,
  Check,
  CheckCheck,
  Target,
  MessageSquare,
  AlertCircle,
  X,
  Clock,
  Sparkles
} from 'lucide-react';

/**
 * Format relative timestamp helper (e.g. "Just now", "5m ago", "2h ago", "Yesterday")
 */
function formatRelativeTime(dateString) {
  if (!dateString) return '';
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return '';
  const now = new Date();
  const diffSec = Math.floor((now - date) / 1000);

  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

/**
 * In-App Notification Bell & Popover Component
 * - Displays unread badge counter (hidden if 0)
 * - HTTP polling every 10 seconds with cleanup
 * - Interactive popover listing notifications with timestamps
 * - Mark as read (single and all) with optimistic updates
 * - Navigates to relevant tab upon notification click
 */
export default function NotificationBell({ onNavigate }) {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [filterUnread, setFilterUnread] = useState(false);
  const dropdownRef = useRef(null);

  // Fetch notifications from server
  const fetchNotifications = useCallback(async (isInitial = false) => {
    if (isInitial) setLoading(true);
    try {
      const res = await fetch('/api/notifications');
      if (!res.ok) {
        if (res.status === 401 || res.status === 403) return;
        throw new Error(`Failed to fetch notifications: ${res.status}`);
      }
      const data = await res.json();

      let list = [];
      let count = 0;

      if (Array.isArray(data)) {
        list = data;
        count = data.filter(n => !n.is_read).length;
      } else if (data && typeof data === 'object') {
        list = Array.isArray(data.notifications) ? data.notifications : [];
        if (typeof data.unread_count === 'number') {
          count = data.unread_count;
        } else {
          count = list.filter(n => !n.is_read).length;
        }
      }

      setNotifications(list);
      setUnreadCount(count);
    } catch (err) {
      // Silent error logging to avoid breaking UI during polling
      console.warn('Notifications poll warning:', err.message);
    } finally {
      if (isInitial) setLoading(false);
    }
  }, []);

  // Initial fetch and 10s polling interval
  useEffect(() => {
    fetchNotifications(true);

    const interval = setInterval(() => {
      fetchNotifications(false);
    }, 10000);

    return () => clearInterval(interval);
  }, [fetchNotifications]);

  // Handle click outside to close popover
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  // Mark single notification as read
  const handleMarkAsRead = async (id, event) => {
    if (event) event.stopPropagation();

    // Optimistic UI update
    setNotifications(prev =>
      prev.map(n => (n.id === id ? { ...n, is_read: true } : n))
    );
    setUnreadCount(prev => Math.max(0, prev - 1));

    try {
      const res = await fetch(`/api/notifications/${id}/read`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' }
      });
      if (!res.ok && res.status !== 404) {
        // Fallback to PUT if PATCH not supported
        await fetch(`/api/notifications/${id}/read`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' }
        });
      }
    } catch (err) {
      console.error('Failed to mark notification read:', err);
      // Re-fetch to synchronize in case of error
      fetchNotifications(false);
    }
  };

  // Mark all notifications as read
  const handleMarkAllRead = async () => {
    if (unreadCount === 0) return;

    // Optimistic UI update
    setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
    setUnreadCount(0);

    try {
      const res = await fetch('/api/notifications/read-all', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      if (!res.ok) {
        // Fallback to PATCH /api/notifications/read-all
        await fetch('/api/notifications/read-all', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' }
        });
      }
    } catch (err) {
      console.error('Failed to mark all notifications read:', err);
      fetchNotifications(false);
    }
  };

  // Handle clicking a notification item
  const handleNotificationClick = (notification) => {
    if (!notification.is_read) {
      handleMarkAsRead(notification.id);
    }

    setIsOpen(false);

    // Deep link or navigate based on notification type/link
    if (onNavigate) {
      if (notification.type === 'TASK_ASSIGNED' || notification.link === '/student-tasks') {
        onNavigate('student-tasks');
      } else if (
        notification.type === 'NEW_MESSAGE' ||
        notification.type === 'MESSAGE' ||
        notification.link === '/messages'
      ) {
        onNavigate('messages');
      } else if (notification.link) {
        const cleanTab = notification.link.replace(/^\//, '');
        if (cleanTab) onNavigate(cleanTab);
      }
    }
  };

  // Pick appropriate icon based on notification type
  const renderNotificationIcon = (type) => {
    switch (type) {
      case 'TASK_ASSIGNED':
        return (
          <div className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-500/20 text-emerald-400 flex items-center justify-center flex-shrink-0">
            <Target size={16} />
          </div>
        );
      case 'NEW_MESSAGE':
      case 'MESSAGE':
        return (
          <div className="w-8 h-8 rounded-lg bg-indigo-500/15 border border-indigo-500/20 text-indigo-400 flex items-center justify-center flex-shrink-0">
            <MessageSquare size={16} />
          </div>
        );
      default:
        return (
          <div className="w-8 h-8 rounded-lg bg-blue-500/15 border border-blue-500/20 text-blue-400 flex items-center justify-center flex-shrink-0">
            <Bell size={16} />
          </div>
        );
    }
  };

  const displayedNotifications = filterUnread
    ? notifications.filter(n => !n.is_read)
    : notifications;

  return (
    <div className="relative inline-block" ref={dropdownRef}>
      {/* Bell Trigger Button */}
      <button
        onClick={() => setIsOpen(prev => !prev)}
        className="relative p-2 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800/80 transition-all focus:outline-none focus:ring-2 focus:ring-blue-500/40"
        title="Notifications"
        aria-label="Notifications"
        aria-expanded={isOpen}
      >
        <Bell
          size={19}
          className={`transition-transform duration-200 ${
            unreadCount > 0 ? 'text-blue-400' : 'text-slate-400'
          }`}
        />

        {/* Unread Badge Counter */}
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] font-black rounded-full h-4 min-w-[16px] px-1 flex items-center justify-center ring-2 ring-slate-950 shadow-md animate-pulse">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* Popover Dropdown Drawer */}
      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 max-w-[calc(100vw-2rem)] bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-150">
          {/* Header */}
          <div className="px-4 py-3 bg-slate-950/80 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-sm text-white">Notifications</span>
              {unreadCount > 0 ? (
                <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-blue-500/20 text-blue-400 border border-blue-500/30">
                  {unreadCount} new
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-800 text-slate-400">
                  0 unread
                </span>
              )}
            </div>

            <div className="flex items-center gap-1">
              {unreadCount > 0 && (
                <button
                  onClick={handleMarkAllRead}
                  className="flex items-center gap-1 px-2 py-1 text-xs text-blue-400 hover:text-blue-300 hover:bg-blue-500/10 rounded-lg transition-colors font-medium"
                  title="Mark all as read"
                >
                  <CheckCheck size={14} />
                  <span>Mark all read</span>
                </button>
              )}
              <button
                onClick={() => setIsOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-lg transition-colors"
                title="Close"
              >
                <X size={15} />
              </button>
            </div>
          </div>

          {/* Filter Bar */}
          <div className="px-4 py-2 bg-slate-950/40 border-b border-slate-800/60 flex items-center justify-between text-xs text-slate-400">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setFilterUnread(false)}
                className={`px-2 py-1 rounded-md transition-colors font-medium ${
                  !filterUnread
                    ? 'bg-slate-800 text-white shadow-sm'
                    : 'hover:text-slate-200'
                }`}
              >
                All ({notifications.length})
              </button>
              <button
                onClick={() => setFilterUnread(true)}
                className={`px-2 py-1 rounded-md transition-colors font-medium ${
                  filterUnread
                    ? 'bg-slate-800 text-white shadow-sm'
                    : 'hover:text-slate-200'
                }`}
              >
                Unread ({unreadCount})
              </button>
            </div>
            <span className="text-[10px] text-slate-500 flex items-center gap-1">
              <Clock size={11} /> Auto-refreshes
            </span>
          </div>

          {/* Notifications List */}
          <div className="max-h-80 sm:max-h-96 overflow-y-auto divide-y divide-slate-800/60">
            {loading && notifications.length === 0 ? (
              <div className="py-12 text-center text-slate-400">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-500 mx-auto mb-2" />
                <span className="text-xs">Loading notifications...</span>
              </div>
            ) : displayedNotifications.length === 0 ? (
              <div className="py-10 px-4 text-center">
                <div className="w-10 h-10 rounded-full bg-slate-800/80 text-slate-500 flex items-center justify-center mx-auto mb-2">
                  <Sparkles size={18} className="text-slate-400" />
                </div>
                <p className="text-sm font-medium text-slate-300">
                  {filterUnread ? 'No unread notifications' : 'All caught up!'}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  {filterUnread
                    ? 'You have read all your notifications.'
                    : 'You will be notified when new tasks or messages arrive.'}
                </p>
              </div>
            ) : (
              displayedNotifications.map(item => {
                const isUnread = !item.is_read;
                return (
                  <div
                    key={item.id}
                    onClick={() => handleNotificationClick(item)}
                    className={`p-3.5 flex items-start gap-3 transition-colors cursor-pointer text-left relative group ${
                      isUnread
                        ? 'bg-slate-900/90 hover:bg-slate-850 hover:bg-slate-800/60'
                        : 'bg-slate-950/30 hover:bg-slate-800/40 opacity-80 hover:opacity-100'
                    }`}
                  >
                    {/* Unread indicator bar */}
                    {isUnread && (
                      <span className="absolute left-0 top-3 bottom-3 w-1 bg-blue-500 rounded-r" />
                    )}

                    {/* Icon */}
                    {renderNotificationIcon(item.type)}

                    {/* Content */}
                    <div className="flex-1 min-w-0 pr-6">
                      <div className="flex items-center justify-between gap-1 mb-0.5">
                        <h4
                          className={`text-xs font-semibold truncate ${
                            isUnread ? 'text-white' : 'text-slate-300'
                          }`}
                        >
                          {item.title || 'Notification'}
                        </h4>
                        <span className="text-[10px] text-slate-500 flex-shrink-0">
                          {formatRelativeTime(item.created_at)}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                        {item.message}
                      </p>
                    </div>

                    {/* Mark Read Action button */}
                    {isUnread && (
                      <button
                        onClick={(e) => handleMarkAsRead(item.id, e)}
                        className="absolute right-2 top-3 p-1 rounded-md text-slate-500 hover:text-blue-400 hover:bg-slate-800 transition-colors opacity-80 group-hover:opacity-100"
                        title="Mark as read"
                      >
                        <Check size={14} />
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* Footer note */}
          <div className="px-4 py-2 bg-slate-950/80 border-t border-slate-800/80 text-center">
            <span className="text-[11px] text-slate-500">
              Click a notification to navigate directly to it
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
