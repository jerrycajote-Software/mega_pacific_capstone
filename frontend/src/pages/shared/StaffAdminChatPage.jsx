import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Box } from '@mui/material';
import { createAppSocket } from '../../utils/socketClient';
import { useAuth } from '../../context/AuthContext';
import NewStaffThreadModal from '../../components/staffSupport/NewStaffThreadModal';
import StaffThreadListSidebar from '../../components/staffSupport/StaffThreadListSidebar';
import StaffChatConversationPanel from '../../components/staffSupport/StaffChatConversationPanel';
import {
  fetchStaffSupportThreads,
  fetchStaffSupportThreadDetail,
  createStaffSupportThread,
  sendStaffSupportReply,
  markStaffSupportThreadAsRead
} from '../../services/staffSupportApi';

const StaffAdminChatPage = () => {
  const { user, token } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryThreadId = Number(searchParams.get('threadId')) || null;

  const [threads, setThreads] = useState([]);
  const [loadingList, setLoadingList] = useState(true);
  const [selectedThreadId, setSelectedThreadId] = useState(queryThreadId);
  const [activeThread, setActiveThread] = useState(null);
  const [loadingThread, setLoadingThread] = useState(false);

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');

  const [newModalOpen, setNewModalOpen] = useState(false);
  const [creatingThread, setCreatingThread] = useState(false);
  const [createError, setCreateError] = useState('');

  const [sendingReply, setSendingReply] = useState(false);
  const [replyError, setReplyError] = useState('');
  const socketRef = useRef(null);
  const selectedThreadIdRef = useRef(selectedThreadId);
  const userRef = useRef(user);
  const tokenRef = useRef(token);

  useEffect(() => {
    selectedThreadIdRef.current = selectedThreadId;
  }, [selectedThreadId]);

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  useEffect(() => {
    tokenRef.current = token;
  }, [token]);

  const loadThreadList = useCallback(async ({ silent = false } = {}) => {
    if (!token) return;
    if (!silent) setLoadingList(true);
    try {
      const res = await fetchStaffSupportThreads(
        { status: statusFilter, category: categoryFilter, search: searchTerm },
        token
      );
      if (res?.success) {
        const list = res.data ?? [];
        setThreads(list);
        setSelectedThreadId((prev) => {
          if (queryThreadId && list.some((t) => t.id === queryThreadId)) return queryThreadId;
          if (prev && list.some((t) => t.id === prev)) return prev;
          return list[0]?.id || null;
        });
      }
    } catch (err) {
      console.error('Failed to load staff support threads:', err);
    } finally {
      if (!silent) setLoadingList(false);
    }
  }, [token, statusFilter, categoryFilter, searchTerm, queryThreadId]);

  const loadThreadListRef = useRef(loadThreadList);
  useEffect(() => {
    loadThreadListRef.current = loadThreadList;
  }, [loadThreadList]);

  const loadActiveThread = useCallback(async (threadId) => {
    if (!token || !threadId) {
      setActiveThread(null);
      return;
    }
    setLoadingThread(true);
    setReplyError('');
    try {
      const res = await fetchStaffSupportThreadDetail(threadId, token);
      if (res?.success) {
        setActiveThread(res.data);
        if ((res.data?.staffUnreadCount || 0) > 0) {
          await markStaffSupportThreadAsRead(threadId, token);
          setThreads((prev) =>
            prev.map((item) => (item.id === threadId ? { ...item, staffUnreadCount: 0 } : item))
          );
        }
      }
    } catch (err) {
      setReplyError(err.response?.data?.message || 'Unable to load conversation messages.');
    } finally {
      setLoadingThread(false);
    }
  }, [token]);

  useEffect(() => {
    loadThreadList();
  }, [loadThreadList]);

  useEffect(() => {
    if (queryThreadId && queryThreadId !== selectedThreadId) {
      setSelectedThreadId(queryThreadId);
    }
  }, [queryThreadId, selectedThreadId]);

  useEffect(() => {
    loadActiveThread(selectedThreadId);
  }, [selectedThreadId, loadActiveThread]);

  // Connect Socket.IO once per signed-in user and re-join active rooms on reconnect
  useEffect(() => {
    const userId = user?.id;
    if (!userId) return undefined;

    const socket = createAppSocket(userRef.current);
    socketRef.current = socket;

    const joinActiveRooms = () => {
      socket.emit('join_room', `user_${userId}`);
      if (selectedThreadIdRef.current) {
        socket.emit('join_room', `staff_support_thread_${selectedThreadIdRef.current}`);
      }
    };

    const applyIncomingSupportUpdate = (payload) => {
      const incomingMsg = payload?.message;
      const updatedThread = payload?.thread;
      const targetThreadId = Number(payload?.threadId || updatedThread?.id || 0);

      if (incomingMsg && targetThreadId) {
        setActiveThread((prev) => {
          if (!prev || prev.id !== targetThreadId) return prev;
          const alreadyExists = (prev.messages ?? []).some((m) => m.id === incomingMsg.id);
          return {
            ...prev,
            ...(updatedThread || {}),
            messages: alreadyExists ? prev.messages : [...(prev.messages ?? []), incomingMsg]
          };
        });

        if (selectedThreadIdRef.current === targetThreadId && Number(incomingMsg.senderId) !== Number(userId) && tokenRef.current) {
          markStaffSupportThreadAsRead(targetThreadId, tokenRef.current).catch(() => {});
        }
      }

      if (updatedThread) {
        const isViewingUpdatedThread = selectedThreadIdRef.current === updatedThread.id;
        setThreads((prev) => {
          const normalizedThread = isViewingUpdatedThread ? { ...updatedThread, staffUnreadCount: 0 } : updatedThread;
          const exists = prev.some((t) => t.id === normalizedThread.id);
          const next = exists
            ? prev.map((t) => (t.id === normalizedThread.id ? { ...t, ...normalizedThread } : t))
            : [normalizedThread, ...prev];
          return [...next].sort((a, b) => new Date(b.lastMessageAt) - new Date(a.lastMessageAt));
        });
      } else {
        loadThreadListRef.current({ silent: true });
      }
    };

    joinActiveRooms();
    socket.on('connect', joinActiveRooms);
    socket.on('staff_support_message', applyIncomingSupportUpdate);
    socket.on('staff_support_reply', applyIncomingSupportUpdate);

    socket.on('staff_support_status_updated', (payload) => {
      const updatedThread = payload?.thread;
      if (!updatedThread) return;
      setThreads((prev) => prev.map((t) => (t.id === updatedThread.id ? { ...t, ...updatedThread } : t)));
      setActiveThread((prev) => (prev && prev.id === updatedThread.id ? { ...prev, ...updatedThread } : prev));
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [user?.id]);

  useEffect(() => {
    if (socketRef.current && selectedThreadId) {
      socketRef.current.emit('join_room', `staff_support_thread_${selectedThreadId}`);
    }
  }, [selectedThreadId]);

  const handleSelectThread = (threadId) => {
    setSelectedThreadId(threadId);
    setSearchParams({ threadId: String(threadId) });
  };

  const handleCreateNewThread = async (payload) => {
    setCreatingThread(true);
    setCreateError('');
    try {
      const res = await createStaffSupportThread(payload, token);
      if (res?.success && res.data) {
        setNewModalOpen(false);
        setThreads((prev) => [res.data, ...prev]);
        setSelectedThreadId(res.data.id);
        setActiveThread(res.data);
        setSearchParams({ threadId: String(res.data.id) });
      }
    } catch (err) {
      setCreateError(err.response?.data?.message || 'Unable to send your message right now.');
    } finally {
      setCreatingThread(false);
    }
  };

  const handleSendThreadReply = async (threadId, payload) => {
    setSendingReply(true);
    setReplyError('');
    try {
      const res = await sendStaffSupportReply(threadId, payload, token);
      if (res?.success && res.data?.message) {
        const newMsg = res.data.message;
        const updatedThread = res.data.thread;
        setActiveThread((prev) => {
          if (!prev || prev.id !== threadId) return prev;
          const exists = (prev.messages ?? []).some((m) => m.id === newMsg.id);
          return {
            ...prev,
            ...(updatedThread || {}),
            messages: exists ? prev.messages : [...(prev.messages ?? []), newMsg]
          };
        });
        if (updatedThread) {
          setThreads((prev) => {
            const next = prev.map((t) => (t.id === updatedThread.id ? { ...t, ...updatedThread } : t));
            return [...next].sort((a, b) => new Date(b.lastMessageAt) - new Date(a.lastMessageAt));
          });
        }
        return true;
      }
      return false;
    } catch (err) {
      setReplyError(err.response?.data?.message || 'Unable to send your reply right now.');
      return false;
    } finally {
      setSendingReply(false);
    }
  };

  return (
    <div style={{ padding: '1.75rem 2rem', maxWidth: 1400, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 14 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
            Message Admin
          </h1>
          <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            Report a system issue, suggest a new feature, or chat directly with the Administrator.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setCreateError('');
            setNewModalOpen(true);
          }}
          style={{
            padding: '0.7rem 1.35rem',
            borderRadius: 11,
            border: 'none',
            background: '#4f772d',
            color: '#ffffff',
            fontSize: '0.84rem',
            fontWeight: 700,
            cursor: 'pointer'
          }}
        >
          Start New Conversation
        </button>
      </div>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', lg: 'minmax(290px, 360px) 1fr' },
          gap: 0,
          alignItems: 'stretch',
          borderTop: '1px solid var(--erp-border, var(--border-light))',
        }}
      >
        <Box
          sx={{
            minWidth: 0,
            borderRight: { lg: '1px solid var(--erp-border, var(--border-light))' },
            borderBottom: { xs: '1px solid var(--erp-border, var(--border-light))', lg: 'none' },
          }}
        >
          <StaffThreadListSidebar
            isAdminView={false}
            threads={threads}
            loading={loadingList}
            selectedThreadId={selectedThreadId}
            searchTerm={searchTerm}
            statusFilter={statusFilter}
            categoryFilter={categoryFilter}
            onSearchChange={setSearchTerm}
            onStatusFilterChange={setStatusFilter}
            onCategoryFilterChange={setCategoryFilter}
            onSelectThread={handleSelectThread}
          />
        </Box>

        <Box sx={{ minWidth: 0 }}>
          <StaffChatConversationPanel
            isAdminView={false}
            currentUserId={user?.id}
            thread={activeThread}
            loading={loadingThread}
            sending={sendingReply}
            errorMessage={replyError}
            onSendReply={handleSendThreadReply}
          />
        </Box>
      </Box>

      <NewStaffThreadModal
        open={newModalOpen}
        submitting={creatingThread}
        serverError={createError}
        onCloseModal={() => !creatingThread && setNewModalOpen(false)}
        onCreateThread={handleCreateNewThread}
      />
    </div>
  );
};

export default StaffAdminChatPage;
