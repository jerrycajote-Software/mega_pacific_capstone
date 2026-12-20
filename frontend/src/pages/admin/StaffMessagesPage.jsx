import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Box } from '@mui/material';
import { createAppSocket } from '../../utils/socketClient';
import { useAuth } from '../../context/AuthContext';
import StaffThreadListSidebar from '../../components/staffSupport/StaffThreadListSidebar';
import StaffChatConversationPanel from '../../components/staffSupport/StaffChatConversationPanel';
import {
  fetchStaffSupportThreads,
  fetchStaffSupportThreadDetail,
  sendStaffSupportReply,
  markStaffSupportThreadAsRead,
  updateStaffSupportThreadStatus
} from '../../services/staffSupportApi';

const StaffMessagesPage = () => {
  const { user, token } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryThreadId = Number(searchParams.get('threadId')) || null;

  const [threads, setThreads] = useState([]);
  const [summary, setSummary] = useState({
    open: 0,
    inProgress: 0,
    resolved: 0,
    systemProblems: 0,
    featureRequests: 0,
    unreadMessages: 0
  });
  const [loadingList, setLoadingList] = useState(true);
  const [selectedThreadId, setSelectedThreadId] = useState(queryThreadId);
  const [activeThread, setActiveThread] = useState(null);
  const [loadingThread, setLoadingThread] = useState(false);

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [departmentFilter, setDepartmentFilter] = useState('all');

  const [sendingReply, setSendingReply] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [chatError, setChatError] = useState('');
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

  const loadAdminThreads = useCallback(async ({ silent = false } = {}) => {
    if (!token) return;
    if (!silent) setLoadingList(true);
    try {
      const res = await fetchStaffSupportThreads(
        {
          status: statusFilter,
          category: categoryFilter,
          department: departmentFilter,
          search: searchTerm
        },
        token
      );
      if (res?.success) {
        const list = res.data ?? [];
        setThreads(list);
        if (res.summary) setSummary(res.summary);
        setSelectedThreadId((prev) => {
          if (queryThreadId && list.some((t) => t.id === queryThreadId)) return queryThreadId;
          if (prev && list.some((t) => t.id === prev)) return prev;
          return list[0]?.id || null;
        });
      }
    } catch (err) {
      console.error('Failed to load Admin staff messages:', err);
    } finally {
      if (!silent) setLoadingList(false);
    }
  }, [token, statusFilter, categoryFilter, departmentFilter, searchTerm, queryThreadId]);

  const loadAdminThreadsRef = useRef(loadAdminThreads);
  useEffect(() => {
    loadAdminThreadsRef.current = loadAdminThreads;
  }, [loadAdminThreads]);

  const loadSelectedThread = useCallback(async (threadId) => {
    if (!token || !threadId) {
      setActiveThread(null);
      return;
    }
    setLoadingThread(true);
    setChatError('');
    try {
      const res = await fetchStaffSupportThreadDetail(threadId, token);
      if (res?.success) {
        setActiveThread(res.data);
        if ((res.data?.adminUnreadCount || 0) > 0) {
          await markStaffSupportThreadAsRead(threadId, token);
          setThreads((prev) =>
            prev.map((item) => (item.id === threadId ? { ...item, adminUnreadCount: 0 } : item))
          );
        }
      }
    } catch (err) {
      setChatError(err.response?.data?.message || 'Unable to load conversation messages.');
    } finally {
      setLoadingThread(false);
    }
  }, [token]);

  useEffect(() => {
    loadAdminThreads();
  }, [loadAdminThreads]);

  useEffect(() => {
    if (queryThreadId && queryThreadId !== selectedThreadId) {
      setSelectedThreadId(queryThreadId);
    }
  }, [queryThreadId, selectedThreadId]);

  useEffect(() => {
    loadSelectedThread(selectedThreadId);
  }, [selectedThreadId, loadSelectedThread]);

  // Listen to live staff support events inside the Admin room without tearing down on thread selection
  useEffect(() => {
    const userId = user?.id;
    if (!userId) return undefined;

    const socket = createAppSocket(userRef.current);
    socketRef.current = socket;

    const joinActiveRooms = () => {
      socket.emit('join_room', 'admin');
      if (selectedThreadIdRef.current) {
        socket.emit('join_room', `staff_support_thread_${selectedThreadIdRef.current}`);
      }
    };

    const applyLiveThreadMessage = (payload) => {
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
    };

    joinActiveRooms();
    socket.on('connect', joinActiveRooms);

    socket.on('admin_staff_support_created', () => {
      loadAdminThreadsRef.current({ silent: true });
    });

    socket.on('admin_staff_support_updated', (payload) => {
      applyLiveThreadMessage(payload);
      loadAdminThreadsRef.current({ silent: true });
    });

    socket.on('staff_support_message', (payload) => {
      applyLiveThreadMessage(payload);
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

  const handleSendAdminReply = async (threadId, payload) => {
    setSendingReply(true);
    setChatError('');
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
        loadAdminThreads({ silent: true });
        return true;
      }
      return false;
    } catch (err) {
      setChatError(err.response?.data?.message || 'Unable to send your reply right now.');
      return false;
    } finally {
      setSendingReply(false);
    }
  };

  const handleChangeThreadStatus = async (threadId, nextStatus) => {
    setUpdatingStatus(true);
    setChatError('');
    try {
      const res = await updateStaffSupportThreadStatus(threadId, nextStatus, token);
      if (res?.success && res.data) {
        setActiveThread((prev) => (prev && prev.id === threadId ? { ...prev, ...res.data } : prev));
        loadAdminThreads({ silent: true });
      }
    } catch (err) {
      setChatError(err.response?.data?.message || 'Unable to update conversation status.');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const kpiCards = [
    { label: 'Open Conversations', value: summary.open + summary.inProgress, color: 'var(--erp-warning)' },
    { label: 'Active System Problems', value: summary.systemProblems, color: 'var(--erp-danger)' },
    { label: 'Active Feature Requests', value: summary.featureRequests, color: 'var(--erp-accent-text)' },
    { label: 'Unread Messages', value: summary.unreadMessages, color: 'var(--erp-success)' },
  ];

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
      <div>
        <h1 style={{ margin: 0, fontSize: 20, fontWeight: 700, color: 'var(--erp-text)', letterSpacing: '-0.02em' }}>
          Staff Messages
        </h1>
        <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--erp-text-muted)' }}>
          Respond to system issues, feature requests, and questions from Logistics, Finance, Sales, and Owner teams.
        </p>
      </div>

      {/* Open 4-column summary strip */}
      <Box
        className="erp-kpi-strip"
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', lg: 'repeat(4, 1fr)' },
        }}
      >
        {kpiCards.map((card, idx) => (
          <Box
            key={card.label}
            sx={{
              py: '16px',
              pl: {
                xs: 0,
                sm: idx % 2 === 1 ? '20px' : 0,
                lg: idx > 0 ? '20px' : 0,
              },
              pr: {
                xs: 0,
                sm: idx % 2 === 0 ? '20px' : 0,
                lg: idx < 3 ? '20px' : 0,
              },
              borderBottom: { xs: idx < 3 ? '1px solid var(--erp-border)' : 'none', lg: 'none' },
              borderRight: { sm: idx % 2 === 0 ? '1px solid var(--erp-border)' : 'none', lg: idx < 3 ? '1px solid var(--erp-border)' : 'none' },
            }}
          >
            <div style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--erp-text-muted)' }}>
              {card.label}
            </div>
            <div className="erp-tabular" style={{ fontSize: 22, fontWeight: 700, color: card.value > 0 ? card.color : 'var(--erp-text)', marginTop: 6 }}>
              {card.value}
            </div>
          </Box>
        ))}
      </Box>

      {/* Open split inbox workspace */}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', lg: 'minmax(300px, 370px) 1fr' },
          gap: 0,
          alignItems: 'stretch',
          borderTop: '1px solid var(--erp-border)',
        }}
      >
        <Box
          sx={{
            minWidth: 0,
            borderRight: { lg: '1px solid var(--erp-border)' },
            borderBottom: { xs: '1px solid var(--erp-border)', lg: 'none' },
          }}
        >
          <StaffThreadListSidebar
            isAdminView={true}
            threads={threads}
            loading={loadingList}
            selectedThreadId={selectedThreadId}
            searchTerm={searchTerm}
            statusFilter={statusFilter}
            categoryFilter={categoryFilter}
            departmentFilter={departmentFilter}
            onSearchChange={setSearchTerm}
            onStatusFilterChange={setStatusFilter}
            onCategoryFilterChange={setCategoryFilter}
            onDepartmentFilterChange={setDepartmentFilter}
            onSelectThread={handleSelectThread}
          />
        </Box>

        <Box sx={{ minWidth: 0 }}>
          <StaffChatConversationPanel
            isAdminView={true}
            currentUserId={user?.id}
            thread={activeThread}
            loading={loadingThread}
            sending={sendingReply}
            updatingStatus={updatingStatus}
            errorMessage={chatError}
            onSendReply={handleSendAdminReply}
            onUpdateStatus={handleChangeThreadStatus}
          />
        </Box>
      </Box>
    </Box>
  );
};

export default StaffMessagesPage;
