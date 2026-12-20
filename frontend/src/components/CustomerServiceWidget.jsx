import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Drawer } from '@mui/material';
import axios from 'axios';
import { createAppSocket } from '../utils/socketClient';

import { useAuth } from '../context/AuthContext';
import { useSalesSupportPresence } from '../hooks/useSalesSupportPresence';
import SupportHeader from './support/SupportHeader';
import SupportMessageList from './support/SupportMessageList';
import SupportComposer from './support/SupportComposer';
import SupportDockTab from './support/SupportDockTab';

const CustomerServiceWidget = () => {
  const { user, token } = useAuth();
  const { isSalesOnline } = useSalesSupportPresence();
  const [isOpen, setIsOpen] = useState(false);
  const [isMaximized, setIsMaximized] = useState(false);
  const [messages, setMessages] = useState([]);
  const [inquiryId, setInquiryId] = useState(null);
  const [newMessage, setNewMessage] = useState('');
  const [attachedImage, setAttachedImage] = useState(null);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [socket, setSocket] = useState(null);
  const messagesEndRef = useRef(null);

  const API_URL = import.meta.env.VITE_API_URL || '';

  // Listen for custom trigger events from Header, Footer, or navigation actions
  useEffect(() => {
    const handleOpenFromEvent = (e) => {
      setIsOpen(true);
      if (e?.detail?.initialPrompt) {
        setNewMessage(e.detail.initialPrompt);
      }
    };

    window.addEventListener('mega_open_support', handleOpenFromEvent);
    return () => window.removeEventListener('mega_open_support', handleOpenFromEvent);
  }, []);

  // Initialize Socket.io connection for customer
  useEffect(() => {
    if (!user || user.role !== 'customer') return;

    const newSocket = createAppSocket(user);
    setSocket(newSocket);

    return () => newSocket.close();
  }, [user]);

  const fetchCustomerInquiries = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await axios.get(`${API_URL}/api/inquiries/customer`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (Array.isArray(res.data) && res.data.length > 0) {
        const recentInquiry = res.data[0];
        setInquiryId(recentInquiry.id);
        setMessages(recentInquiry.messages || []);
      }
    } catch (error) {
      console.error('Error fetching customer inquiries:', error);
    } finally {
      setLoading(false);
    }
  }, [API_URL, token]);

  // Fetch recent inquiry when drawer is opened
  useEffect(() => {
    if (isOpen && token) {
      fetchCustomerInquiries();
    }
  }, [isOpen, token, fetchCustomerInquiries]);

  // Subscribe to real-time messages in the active inquiry room
  useEffect(() => {
    if (socket && inquiryId) {
      socket.emit('join_room', `inquiry_${inquiryId}`);

      const handleIncomingMessage = (incomingMsg) => {
        setMessages((prev) => {
          if (incomingMsg?.id && prev.some((m) => m.id === incomingMsg.id)) {
            return prev;
          }
          return [...prev, incomingMsg];
        });
      };

      socket.on('new_message', handleIncomingMessage);

      return () => {
        socket.off('new_message', handleIncomingMessage);
      };
    }
  }, [socket, inquiryId]);

  // Smooth auto-scroll to the latest message
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  const handleSendMessage = async (e) => {
    if (e) e.preventDefault();
    const trimmed = newMessage.trim();
    if ((!trimmed && !attachedImage) || sending) return;

    setSending(true);
    try {
      if (!inquiryId) {
        const res = await axios.post(
          `${API_URL}/api/inquiries`,
          {
            subject: 'Customer Roofing Inquiry',
            initialMessage: trimmed || 'Image attachment',
            image: attachedImage || null
          },
          {
            headers: { Authorization: `Bearer ${token}` }
          }
        );
        setInquiryId(res.data.id);
        setMessages(res.data.messages || []);
      } else {
        const res = await axios.post(
          `${API_URL}/api/inquiries/${inquiryId}/messages`,
          {
            content: trimmed,
            image: attachedImage || null
          },
          {
            headers: { Authorization: `Bearer ${token}` }
          }
        );
        if (Array.isArray(res.data)) {
          setMessages((prev) => {
            const existingIds = new Set(prev.map((m) => m.id));
            const newOnes = res.data.filter((m) => m?.id && !existingIds.has(m.id));
            return [...prev, ...newOnes];
          });
        } else if (res.data && res.data.id) {
          setMessages((prev) => {
            if (prev.some((m) => m.id === res.data.id)) return prev;
            return [...prev, res.data];
          });
        }
      }
      setNewMessage('');
      setAttachedImage(null);
    } catch (error) {
      console.error('Error sending message:', error);
    } finally {
      setSending(false);
    }
  };

  const handleSendFaqToConversation = async ({ question, answer }) => {
    if (sending) return;

    setSending(true);
    try {
      if (!inquiryId) {
        const res = await axios.post(
          `${API_URL}/api/inquiries`,
          {
            subject: 'Customer Roofing Inquiry',
            initialMessage: question,
            automatedAnswer: answer
          },
          {
            headers: { Authorization: `Bearer ${token}` }
          }
        );
        setInquiryId(res.data.id);
        setMessages(res.data.messages || []);
      } else {
        const res = await axios.post(
          `${API_URL}/api/inquiries/${inquiryId}/messages`,
          {
            content: question,
            automatedAnswer: answer
          },
          {
            headers: { Authorization: `Bearer ${token}` }
          }
        );
        if (Array.isArray(res.data)) {
          setMessages((prev) => {
            const existingIds = new Set(prev.map((m) => m.id));
            const newOnes = res.data.filter((m) => m?.id && !existingIds.has(m.id));
            return [...prev, ...newOnes];
          });
        } else if (res.data && res.data.id) {
          setMessages((prev) => {
            if (prev.some((m) => m.id === res.data.id)) return prev;
            return [...prev, res.data];
          });
        }
      }
    } catch (error) {
      console.error('Error sending FAQ to conversation:', error);
    } finally {
      setSending(false);
    }
  };

  const handleClearDraft = () => {
    setNewMessage('');
    setAttachedImage(null);
  };

  const handleToggleMaximize = () => {
    setIsMaximized((prev) => !prev);
  };

  const handleCloseSupportWorkspace = () => {
    setIsOpen(false);
  };

  const handleOpenSupportWorkspace = () => {
    setIsOpen(true);
  };

  if (!user || user.role !== 'customer') return null;

  return (
    <>
      <SupportDockTab
        isOpen={isOpen}
        isSalesOnline={isSalesOnline}
        onOpenSupport={handleOpenSupportWorkspace}
      />

      <Drawer
        anchor="right"
        open={isOpen}
        onClose={handleCloseSupportWorkspace}
        slotProps={{
          paper: {
            sx: {
              width: isMaximized
                ? { xs: '100%', sm: '92vw', md: 880, lg: 1040 }
                : { xs: '100%', sm: 540, md: 620 },
              maxWidth: { xs: '100%', sm: '100vw' },
              height: '100%',
              maxHeight: '100vh',
              bgcolor: 'background.paper',
              boxShadow: '-8px 0 32px rgba(0, 0, 0, 0.18)',
              transition: 'width 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              boxSizing: 'border-box'
            }
          }
        }}
        sx={{
          '& .MuiDrawer-paper': {
            boxSizing: 'border-box',
            width: isMaximized
              ? { xs: '100%', sm: '92vw', md: 880, lg: 1040 }
              : { xs: '100%', sm: 540, md: 620 },
            maxWidth: { xs: '100%', sm: '100vw' }
          }
        }}
      >
        <SupportHeader
          isMaximized={isMaximized}
          onToggleMaximize={handleToggleMaximize}
          onClose={handleCloseSupportWorkspace}
          onRefresh={fetchCustomerInquiries}
          loading={loading}
          inquiryId={inquiryId}
          isSalesOnline={isSalesOnline}
        />

        <SupportMessageList
          messages={messages}
          loading={loading}
          sending={sending}
          currentUser={user}
          onSelectFaq={handleSendFaqToConversation}
          messagesEndRef={messagesEndRef}
        />

        <SupportComposer
          newMessage={newMessage}
          onChangeMessage={setNewMessage}
          onSendMessage={handleSendMessage}
          onClearMessage={handleClearDraft}
          onSendFaq={handleSendFaqToConversation}
          sending={sending}
          attachedImage={attachedImage}
          onAttachImage={setAttachedImage}
          onRemoveAttachedImage={() => setAttachedImage(null)}
        />
      </Drawer>
    </>
  );
};

export default CustomerServiceWidget;
