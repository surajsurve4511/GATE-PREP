import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Send,
  Check,
  CheckCheck,
  User,
  Users,
  MessageSquare,
  Clock,
  ArrowLeft,
  AlertCircle,
  RefreshCw,
  Search
} from 'lucide-react';

/**
 * Format time helper (e.g. "3:45 PM")
 */
function formatMessageTime(dateString) {
  if (!dateString) return '';
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return '';
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

/**
 * Format date divider helper (e.g. "Today", "Yesterday", "October 9, 2026")
 */
function formatDateDivider(dateString) {
  if (!dateString) return '';
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return '';
  const now = new Date();

  if (date.toDateString() === now.toDateString()) {
    return 'Today';
  }
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (date.toDateString() === yesterday.toDateString()) {
    return 'Yesterday';
  }
  return date.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric'
  });
}

/**
 * Direct Messaging Component (Student ↔ Mentor)
 * - Fetches assigned contacts (Mentor's students or Student's mentors)
 * - Renders responsive split-pane chat interface
 * - HTTP polling every 5 seconds with automatic unmount cleanup
 * - Optimistic message sending with rollback on failure
 * - Distinct styling for sender vs recipient messages
 */
export default function Messages({ user, onNavigate }) {
  const [contacts, setContacts] = useState([]);
  const [selectedContact, setSelectedContact] = useState(null);
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [contactsLoading, setContactsLoading] = useState(true);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [sendError, setSendError] = useState(null);

  const messagesEndRef = useRef(null);
  const activeContactRef = useRef(null);
  const isPollingRef = useRef(false);

  // Keep activeContactRef updated for polling closure
  useEffect(() => {
    activeContactRef.current = selectedContact;
  }, [selectedContact]);

  // Scroll to bottom of chat
  const scrollToBottom = (behavior = 'smooth') => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior });
    }
  };

  // 1. Fetch Contacts List
  const fetchContacts = useCallback(async () => {
    try {
      setContactsLoading(true);

      // Attempt 1: Check unified conversations API
      let conversationContacts = [];
      try {
        const convRes = await fetch('/api/messages/conversations');
        if (convRes.ok) {
          const convData = await convRes.json();
          if (Array.isArray(convData) && convData.length > 0) {
            conversationContacts = convData.map(c => ({
              id: c.contact_id || c.id,
              name: c.name || 'User',
              email: c.email || '',
              role: c.role || (user?.role === 'MENTOR' ? 'STUDENT' : 'MENTOR'),
              avatar_url: c.avatar_url,
              last_message: c.last_message || null,
              last_message_at: c.last_message_at || null,
              unread_count: c.unread_count || 0
            }));
          }
        }
      } catch (e) {
        // Fallback to role-based relationship endpoints
      }

      // If conversations endpoint returned contacts, use them
      if (conversationContacts.length > 0) {
        setContacts(conversationContacts);
        if (!selectedContact) {
          setSelectedContact(conversationContacts[0]);
        }
        return;
      }

      // Attempt 2: Role-based lookup
      const endpoint = user?.role === 'MENTOR' ? '/api/mentor/students' : '/api/mentor/my-mentors';
      const res = await fetch(endpoint);

      if (res.ok) {
        const data = await res.json();
        const rawList = Array.isArray(data) ? data : (data.students || data.mentors || []);
        const formatted = rawList.map(item => ({
          id: item.id || item.student_id || item.mentor_id,
          name: item.name || item.student_name || item.mentor_name || 'Contact',
          email: item.email || '',
          role: item.role || (user?.role === 'MENTOR' ? 'STUDENT' : 'MENTOR'),
          avatar_url: item.avatar_url,
          last_message: null,
          last_message_at: null,
          unread_count: 0
        }));

        setContacts(formatted);
        if (formatted.length > 0 && !selectedContact) {
          setSelectedContact(formatted[0]);
        }
      }
    } catch (err) {
      console.error('Failed to fetch contacts:', err);
    } finally {
      setContactsLoading(false);
    }
  }, [user?.role, selectedContact]);

  useEffect(() => {
    fetchContacts();
  }, [fetchContacts]);

  // 2. Fetch Messages for Selected Contact
  const fetchMessages = useCallback(async (contactId, isInitial = false) => {
    if (!contactId || isPollingRef.current) return;
    if (isInitial) setMessagesLoading(true);

    try {
      isPollingRef.current = true;
      const res = await fetch(
        `/api/messages?partner_id=${encodeURIComponent(contactId)}&other_user_id=${encodeURIComponent(contactId)}`
      );

      if (res.ok) {
        const data = await res.json();
        const msgList = Array.isArray(data) ? data : (data.messages || []);

        setMessages(prev => {
          // Compare message count and latest message ID to avoid unnecessary state triggers
          if (
            prev.length === msgList.length &&
            prev[prev.length - 1]?.id === msgList[msgList.length - 1]?.id
          ) {
            return prev;
          }
          return msgList;
        });

        if (isInitial) {
          setTimeout(() => scrollToBottom('auto'), 50);
        }

        // Mark incoming messages as read
        try {
          await fetch('/api/messages/mark-read', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ sender_id: contactId })
          });
        } catch (e) {
          // Non-critical
        }
      }
    } catch (err) {
      console.warn('Failed to poll messages:', err.message);
    } finally {
      isPollingRef.current = false;
      if (isInitial) setMessagesLoading(false);
    }
  }, []);

  // 3. HTTP Polling every 5 seconds for Active Contact
  useEffect(() => {
    if (!selectedContact?.id) {
      setMessages([]);
      return;
    }

    // Initial load
    fetchMessages(selectedContact.id, true);

    // Setup 5-second polling interval
    const pollInterval = setInterval(() => {
      if (activeContactRef.current?.id) {
        fetchMessages(activeContactRef.current.id, false);
      }
    }, 5000);

    // Strict cleanup on unmount or contact switch
    return () => clearInterval(pollInterval);
  }, [selectedContact?.id, fetchMessages]);

  // 4. Send Message (Optimistic Update)
  const handleSendMessage = async (e) => {
    if (e) e.preventDefault();
    const content = inputText.trim();
    if (!content || !selectedContact?.id || sending) return;

    setSending(true);
    setSendError(null);

    const tempId = `temp-${Date.now()}`;
    const optimisticMessage = {
      id: tempId,
      sender_id: user?.id,
      recipient_id: selectedContact.id,
      receiver_id: selectedContact.id,
      content,
      is_read: false,
      created_at: new Date().toISOString(),
      is_optimistic: true
    };

    // Optimistically append message
    setMessages(prev => [...prev, optimisticMessage]);
    setInputText('');
    setTimeout(() => scrollToBottom('smooth'), 50);

    try {
      const res = await fetch('/api/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          receiver_id: selectedContact.id,
          recipient_id: selectedContact.id,
          content
        })
      });

      if (!res.ok) {
        throw new Error(`Failed to send message: ${res.status}`);
      }

      const savedMessage = await res.json();

      // Replace optimistic message with actual persisted record
      setMessages(prev =>
        prev.map(m => (m.id === tempId ? { ...savedMessage, is_optimistic: false } : m))
      );
    } catch (err) {
      console.error('Send message error:', err);
      // Rollback optimistic message
      setMessages(prev => prev.filter(m => m.id !== tempId));
      setInputText(content);
      setSendError('Failed to send message. Please check connection and try again.');
    } finally {
      setSending(false);
    }
  };

  // Keyboard shortcut: Enter to send (Shift+Enter for newline)
  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const filteredContacts = contacts.filter(c =>
    (c.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (c.email || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl shadow-xl overflow-hidden flex flex-col h-[calc(100vh-8.5rem)] min-h-[500px]">
      <div className="flex-1 flex overflow-hidden">
        {/* Left Pane: Contacts List */}
        <aside
          className={`w-full md:w-80 border-r border-slate-800 bg-slate-950 flex flex-col ${
            selectedContact ? 'hidden md:flex' : 'flex'
          }`}
        >
          {/* Contacts Header */}
          <div className="p-4 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-indigo-500/15 border border-indigo-500/20 text-indigo-400 flex items-center justify-center">
                <Users size={18} />
              </div>
              <div>
                <h2 className="text-sm font-bold text-white leading-tight">
                  {user?.role === 'MENTOR' ? 'My Students' : 'My Mentors'}
                </h2>
                <span className="text-[11px] text-slate-500">
                  {contacts.length} {contacts.length === 1 ? 'contact' : 'contacts'}
                </span>
              </div>
            </div>
            <button
              onClick={fetchContacts}
              className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
              title="Refresh contacts"
            >
              <RefreshCw size={15} className={contactsLoading ? 'animate-spin' : ''} />
            </button>
          </div>

          {/* Search bar */}
          {contacts.length > 0 && (
            <div className="p-3 border-b border-slate-850">
              <div className="relative">
                <Search size={14} className="absolute left-3 top-2.5 text-slate-500" />
                <input
                  type="text"
                  placeholder="Search contacts..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-8 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors"
                />
              </div>
            </div>
          )}

          {/* Contacts Scrollable List */}
          <div className="flex-1 overflow-y-auto divide-y divide-slate-850">
            {contactsLoading && contacts.length === 0 ? (
              <div className="py-12 text-center text-slate-500">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-indigo-500 mx-auto mb-2" />
                <span className="text-xs">Loading contacts...</span>
              </div>
            ) : contacts.length === 0 ? (
              <div className="p-6 text-center text-slate-400">
                <div className="w-12 h-12 rounded-full bg-slate-900 border border-slate-800 text-slate-500 flex items-center justify-center mx-auto mb-3">
                  <User size={20} />
                </div>
                <h3 className="text-sm font-semibold text-white mb-1">No contacts linked</h3>
                <p className="text-xs text-slate-500 leading-relaxed mb-4">
                  {user?.role === 'MENTOR'
                    ? 'Students who join with your mentor invite code will appear here.'
                    : 'Link with a mentor using an invite code to start direct messaging.'}
                </p>
                {onNavigate && user?.role === 'STUDENT' && (
                  <button
                    onClick={() => onNavigate('student-tasks')}
                    className="text-xs text-indigo-400 hover:text-indigo-300 font-medium underline"
                  >
                    Go to Mentor Assignments
                  </button>
                )}
              </div>
            ) : filteredContacts.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">
                No contacts match "{searchTerm}"
              </div>
            ) : (
              filteredContacts.map(contact => {
                const isSelected = selectedContact?.id === contact.id;
                return (
                  <button
                    key={contact.id}
                    onClick={() => setSelectedContact(contact)}
                    className={`w-full p-3.5 flex items-center gap-3 text-left transition-colors ${
                      isSelected
                        ? 'bg-indigo-600/15 border-l-4 border-indigo-500'
                        : 'hover:bg-slate-900'
                    }`}
                  >
                    {/* Avatar */}
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-bold text-sm flex-shrink-0 shadow-sm">
                      {contact.name?.[0]?.toUpperCase() || 'U'}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1 mb-0.5">
                        <span className="text-xs font-semibold text-white truncate">
                          {contact.name}
                        </span>
                        {contact.last_message_at && (
                          <span className="text-[10px] text-slate-500 flex-shrink-0">
                            {formatMessageTime(contact.last_message_at)}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[11px] text-slate-400 truncate">
                          {contact.last_message || contact.email || contact.role}
                        </span>
                        {contact.unread_count > 0 && (
                          <span className="bg-indigo-500 text-white text-[10px] font-bold px-1.5 py-0.2 rounded-full min-w-[16px] text-center">
                            {contact.unread_count}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Right Pane: Active Conversation */}
        <section
          className={`flex-1 flex flex-col bg-slate-950/50 ${
            !selectedContact ? 'hidden md:flex' : 'flex'
          }`}
        >
          {selectedContact ? (
            <>
              {/* Chat Header */}
              <div className="px-4 py-3 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  {/* Mobile Back Button */}
                  <button
                    onClick={() => setSelectedContact(null)}
                    className="md:hidden p-1.5 -ml-1 text-slate-400 hover:text-white rounded-lg"
                    title="Back to contacts"
                  >
                    <ArrowLeft size={18} />
                  </button>

                  <div className="w-9 h-9 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-bold text-xs flex-shrink-0">
                    {selectedContact.name?.[0]?.toUpperCase() || 'U'}
                  </div>

                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold text-white">
                        {selectedContact.name}
                      </h3>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-800 text-slate-300 uppercase tracking-wider">
                        {selectedContact.role || 'Member'}
                      </span>
                    </div>
                    <span className="text-[11px] text-slate-400 flex items-center gap-1.5 mt-0.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                      Active • 5s live polling
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <Clock size={13} />
                  <span className="hidden sm:inline">Auto-syncs</span>
                </div>
              </div>

              {/* Error Banner */}
              {sendError && (
                <div className="px-4 py-2 bg-red-500/10 border-b border-red-500/20 text-red-400 text-xs flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <AlertCircle size={14} />
                    <span>{sendError}</span>
                  </div>
                  <button
                    onClick={() => setSendError(null)}
                    className="text-red-400 hover:text-red-300 font-bold ml-2"
                  >
                    ×
                  </button>
                </div>
              )}

              {/* Chat Message Scroll View */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
                {messagesLoading && messages.length === 0 ? (
                  <div className="py-20 text-center text-slate-500">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-500 mx-auto mb-3" />
                    <span className="text-xs">Loading messages...</span>
                  </div>
                ) : messages.length === 0 ? (
                  <div className="py-20 text-center">
                    <div className="w-12 h-12 rounded-full bg-slate-900 border border-slate-800 text-slate-600 flex items-center justify-center mx-auto mb-3">
                      <MessageSquare size={22} />
                    </div>
                    <h4 className="text-sm font-semibold text-slate-300 mb-1">
                      No messages yet
                    </h4>
                    <p className="text-xs text-slate-500 max-w-sm mx-auto">
                      Start the conversation with {selectedContact.name}. Direct messages are private and sync every 5 seconds.
                    </p>
                  </div>
                ) : (
                  messages.map((msg, index) => {
                    const isMine =
                      msg.sender_id === user?.id ||
                      (msg.is_optimistic && msg.sender_id === user?.id);

                    // Date divider check
                    const prevMsg = messages[index - 1];
                    const showDateDivider =
                      !prevMsg ||
                      new Date(msg.created_at).toDateString() !==
                        new Date(prevMsg.created_at).toDateString();

                    return (
                      <React.Fragment key={msg.id || index}>
                        {showDateDivider && (
                          <div className="flex items-center justify-center my-4">
                            <span className="text-[10px] font-semibold text-slate-500 bg-slate-900/90 border border-slate-800/80 px-3 py-1 rounded-full uppercase tracking-wider">
                              {formatDateDivider(msg.created_at)}
                            </span>
                          </div>
                        )}

                        <div
                          className={`flex items-end gap-2.5 ${
                            isMine ? 'justify-end' : 'justify-start'
                          }`}
                        >
                          {/* Recipient Avatar */}
                          {!isMine && (
                            <div className="w-7 h-7 rounded-full bg-slate-800 border border-slate-700 text-slate-300 flex items-center justify-center text-[11px] font-bold flex-shrink-0 mb-0.5">
                              {selectedContact.name?.[0]?.toUpperCase() || 'U'}
                            </div>
                          )}

                          {/* Message Bubble */}
                          <div
                            className={`max-w-[85%] sm:max-w-[70%] px-4 py-2.5 rounded-2xl shadow-sm text-sm break-words leading-relaxed ${
                              isMine
                                ? 'bg-indigo-600 text-white rounded-br-xs shadow-indigo-600/10'
                                : 'bg-slate-800/90 text-slate-100 rounded-bl-xs border border-slate-700/60'
                            }`}
                          >
                            <p className="whitespace-pre-wrap">{msg.content || msg.message}</p>

                            {/* Subtext timestamp & delivery tick */}
                            <div
                              className={`text-[10px] mt-1 flex items-center gap-1 font-medium select-none ${
                                isMine
                                  ? 'justify-end text-indigo-200'
                                  : 'justify-start text-slate-400'
                              }`}
                            >
                              <span>{formatMessageTime(msg.created_at)}</span>
                              {isMine && (
                                <>
                                  {msg.is_optimistic ? (
                                    <Clock size={11} className="opacity-70 animate-spin" />
                                  ) : msg.is_read ? (
                                    <CheckCheck size={13} className="text-blue-200" />
                                  ) : (
                                    <Check size={13} className="text-indigo-200" />
                                  )}
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                      </React.Fragment>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Composer Footer */}
              <div className="p-3 sm:p-4 bg-slate-950 border-t border-slate-800">
                <form
                  onSubmit={handleSendMessage}
                  className="flex items-center gap-2 max-w-4xl mx-auto"
                >
                  <input
                    type="text"
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder={`Message ${selectedContact.name}... (Press Enter to send)`}
                    disabled={sending}
                    className="flex-1 bg-slate-900 border border-slate-800 focus:border-indigo-500 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none transition-all disabled:opacity-50"
                  />
                  <button
                    type="submit"
                    disabled={!inputText.trim() || sending}
                    className="p-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 disabled:hover:bg-indigo-600 text-white rounded-xl transition-all shadow-md focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                    title="Send message"
                  >
                    <Send size={18} />
                  </button>
                </form>
              </div>
            </>
          ) : (
            /* Empty State when no contact selected */
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
              <div className="w-16 h-16 rounded-2xl bg-slate-900 border border-slate-800 text-indigo-400 flex items-center justify-center mb-4 shadow-inner">
                <MessageSquare size={32} />
              </div>
              <h3 className="text-base font-bold text-white mb-2">
                Select a conversation
              </h3>
              <p className="text-xs text-slate-400 max-w-sm leading-relaxed">
                Choose a student or mentor from the list on the left to view messages and chat in real time.
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
