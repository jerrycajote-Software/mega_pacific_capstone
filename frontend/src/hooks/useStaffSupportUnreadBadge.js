import { useState, useEffect, useCallback } from 'react';
import { createAppSocket } from '../utils/socketClient';
import { fetchStaffSupportUnreadSummary } from '../services/staffSupportApi';

// Tracks unread Admin reply count in real time for Logistics, Finance, Sales, and Owner sidebars
export const useStaffSupportUnreadBadge = (user, { onIncomingReply } = {}) => {
  const [unreadCount, setUnreadCount] = useState(0);

  const refreshUnreadCount = useCallback(async () => {
    try {
      const token = localStorage.getItem('appToken');
      if (!token) return;
      const res = await fetchStaffSupportUnreadSummary(token);
      if (res?.success && res.data) {
        setUnreadCount(res.data.unreadMessages || 0);
      }
    } catch {
      // Ignore silent badge refresh failures
    }
  }, []);

  useEffect(() => {
    if (!user?.id) return undefined;
    const initialTimer = setTimeout(() => {
      refreshUnreadCount();
    }, 0);

    const socket = createAppSocket(user);

    socket.emit('join_room', `user_${user.id}`);

    socket.on('staff_support_reply', (payload) => {
      refreshUnreadCount();
      if (typeof onIncomingReply === 'function') {
        onIncomingReply(payload);
      }
    });

    socket.on('staff_support_status_updated', (payload) => {
      refreshUnreadCount();
      if (typeof onIncomingReply === 'function') {
        onIncomingReply(payload);
      }
    });

    socket.on('staff_support_badge_updated', () => {
      refreshUnreadCount();
    });

    return () => {
      clearTimeout(initialTimer);
      socket.disconnect();
    };
  }, [user, refreshUnreadCount, onIncomingReply]);

  return { unreadCount, refreshUnreadCount };
};
