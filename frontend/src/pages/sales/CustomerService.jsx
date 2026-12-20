import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import axios from 'axios';
import { Avatar, Box, CircularProgress, Dialog } from '@mui/material';
import { ChatThreadListSkeleton, ChatMessagesSkeleton } from '../../components/common/AppSkeletons';
import {
  CustomSearchIcon as SearchIcon,
  CustomClearIcon as ClearIcon,
  CustomChatBubbleOutlinedIcon as ChatBubbleOutlinedIcon,
  CustomMailOutlinedIcon as MailOutlinedIcon,
  CustomPhoneInTalkOutlinedIcon as PhoneInTalkOutlinedIcon,
  CustomPlaceOutlinedIcon as PlaceOutlinedIcon,
  CustomImageOutlinedIcon as ImageOutlinedIcon,
  CustomCloseIcon as CloseIcon
} from '../../components/icons';
import { useAuth } from '../../context/AuthContext';
import { createAppSocket } from '../../utils/socketClient';
import { isMobileBrowser } from '../../utils/deviceDetect';
import { parseMessageContent, formatMessagePreview, compressChatImage } from '../../utils/chatImageHelper';

const QUICK_MACROS = [
  { label: 'Greeting', text: 'Hello! Thank you for reaching out to Mega Pacific. How may I assist you with your roofing materials today?' },
  { label: 'Stock Check', text: 'We are currently reviewing our warehouse inventory for your requested specifications. Give us a moment to confirm availability.' },
  { label: 'Delivery Update', text: 'Your delivery is being processed with our logistics team. We will update you with the estimated delivery schedule shortly.' },
  { label: 'Resolution', text: 'We have updated your inquiry with the requested information. Please let us know if you need any additional assistance!' },
];

const CustomerService = () => {
  const { token, user } = useAuth();
  const [inquiries, setInquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedInquiryId, setSelectedInquiryId] = useState(null);
  const [newMessage, setNewMessage] = useState('');
  const [attachedImage, setAttachedImage] = useState(null);
  const [compressing, setCompressing] = useState(false);
  const [previewImage, setPreviewImage] = useState(null);
  const [sending, setSending] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [socket, setSocket] = useState(null);
  const [isLiveConnected, setIsLiveConnected] = useState(false);

  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);
  const fileInputRef = useRef(null);

  const API_URL = import.meta.env.VITE_API_URL || '';

  const fetchInquiries = useCallback(async () => {
    try {
      const res = await axios.get(`${API_URL}/api/inquiries`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = Array.isArray(res.data) ? res.data : [];
      setInquiries(data);
      setSelectedInquiryId((prevSelectedId) => {
        if (prevSelectedId) {
          const stillExists = data.some((inq) => inq.id === prevSelectedId);
          return stillExists ? prevSelectedId : (data[0]?.id || null);
        }
        return data.length > 0 ? data[0].id : null;
      });
    } catch (error) {
      console.error('Error fetching inquiries', error);
    } finally {
      setLoading(false);
    }
  }, [API_URL, token]);

  const handleSelectInquiry = (inquiryId) => {
    setSelectedInquiryId(inquiryId);
  };

  useEffect(() => {
    fetchInquiries();

    const newSocket = createAppSocket(user);
    setSocket(newSocket);

    newSocket.on('connect', () => {
      setIsLiveConnected(true);
      newSocket.emit('join_room', 'sales');
      if (user?.id) {
        newSocket.emit('join_room', `user_${user.id}`);
      }
    });

    newSocket.on('disconnect', () => {
      setIsLiveConnected(false);
    });

    newSocket.on('new_inquiry', (inquiry) => {
      setInquiries((prev) => {
        if (prev.some((i) => i.id === inquiry.id)) return prev;
        return [inquiry, ...prev];
      });
    });

    newSocket.on('inquiry_updated', ({ inquiryId, message }) => {
      const targetId = parseInt(inquiryId, 10);
      setInquiries((prev) => prev.map((inq) => {
        if (inq.id === targetId) {
          const exists = inq.messages?.some((m) => m.id === message.id);
          const updatedMessages = exists ? inq.messages : [...(inq.messages || []), message];
          return { ...inq, messages: updatedMessages, updatedAt: new Date().toISOString() };
        }
        return inq;
      }));
    });

    newSocket.on('inquiry_status_updated', (updated) => {
      setInquiries((prev) => prev.map((inq) => (inq.id === updated.id ? { ...inq, status: updated.status } : inq)));
    });

    const handleFocus = () => {
      fetchInquiries();
    };
    window.addEventListener('focus', handleFocus);

    return () => {
      window.removeEventListener('focus', handleFocus);
      newSocket.close();
    };
  }, [fetchInquiries, API_URL, token, user]);

  const selectedInquiry = useMemo(() => {
    return inquiries.find((i) => i.id === selectedInquiryId) || null;
  }, [inquiries, selectedInquiryId]);

  useEffect(() => {
    if (socket && selectedInquiryId) {
      socket.emit('join_room', `inquiry_${selectedInquiryId}`);

      const handleRoomMessage = (msg) => {
        setInquiries((prev) => prev.map((inq) => {
          if (inq.id === selectedInquiryId) {
            const exists = inq.messages?.some((m) => m.id === msg.id);
            if (exists) return inq;
            return { ...inq, messages: [...(inq.messages || []), msg], updatedAt: new Date().toISOString() };
          }
          return inq;
        }));
      };

      const handleRoomStatus = (updated) => {
        setInquiries((prev) => prev.map((inq) => (inq.id === updated.id ? { ...inq, status: updated.status } : inq)));
      };

      socket.on('new_message', handleRoomMessage);
      socket.on('status_updated', handleRoomStatus);

      return () => {
        socket.off('new_message', handleRoomMessage);
        socket.off('status_updated', handleRoomStatus);
      };
    }
  }, [socket, selectedInquiryId]);

  const hasSelectedInquiry = Boolean(selectedInquiry);
  const selectedInquiryMessageCount = selectedInquiry?.messages?.length || 0;

  useEffect(() => {
    if (hasSelectedInquiry) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [hasSelectedInquiry, selectedInquiryMessageCount, selectedInquiryId]);

  const handleSendInquiryMessage = async (e) => {
    if (e) e.preventDefault();
    const trimmed = newMessage.trim();
    if ((!trimmed && !attachedImage) || !selectedInquiry || sending || compressing) return;

    setSending(true);
    try {
      const res = await axios.post(`${API_URL}/api/inquiries/${selectedInquiry.id}/messages`, {
        content: trimmed,
        image: attachedImage || null
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      const createdMessage = res.data;
      if (createdMessage && createdMessage.id) {
        setInquiries((prev) => prev.map((inq) => {
          if (inq.id === selectedInquiry.id) {
            const exists = inq.messages?.some((m) => m.id === createdMessage.id);
            if (exists) return inq;
            return {
              ...inq,
              messages: [...(inq.messages || []), createdMessage],
              updatedAt: new Date().toISOString()
            };
          }
          return inq;
        }));
      }

      setNewMessage('');
      setAttachedImage(null);
      if (textareaRef.current) {
        textareaRef.current.focus();
      }
    } catch (error) {
      console.error('Error sending message', error);
    } finally {
      setSending(false);
    }
  };

  const handleComposerKeyDown = (e) => {
    const isMobile = isMobileBrowser() || (typeof window !== 'undefined' && window.innerWidth < 768);
    if (isMobile) return;

    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      const hasContent = Boolean(newMessage.trim()) || Boolean(attachedImage);
      if (hasContent && !sending && !compressing) {
        handleSendInquiryMessage();
      }
    }
  };

  const handleTriggerImageFileInput = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const handleSelectImageAttachment = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setCompressing(true);
    try {
      const compressedDataUrl = await compressChatImage(file, 1280, 0.82);
      setAttachedImage(compressedDataUrl);
    } catch (err) {
      console.error('Image compression failed:', err);
      alert(err.message || 'Failed to process the selected image.');
    } finally {
      setCompressing(false);
      if (e.target) e.target.value = '';
    }
  };

  const handleRemoveImageAttachment = () => {
    setAttachedImage(null);
  };

  const handleOpenImagePreviewModal = (imageUrl) => {
    setPreviewImage(imageUrl);
  };

  const handleCloseImagePreviewModal = () => {
    setPreviewImage(null);
  };

  const getCustomerName = (inquiry) => {
    return inquiry?.customer?.customerProfile?.name || inquiry?.customer?.name || inquiry?.customer?.email?.split('@')[0] || 'Customer';
  };

  const formatRelativeTime = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    const now = new Date();
    const diffSec = Math.floor((now - date) / 1000);
    const diffMin = Math.floor(diffSec / 60);
    const diffHour = Math.floor(diffMin / 60);
    const diffDay = Math.floor(diffHour / 24);

    if (diffDay > 30) {
      return date.toLocaleDateString('en-PH', { month: 'short', day: 'numeric' });
    }
    if (diffDay > 0) return `${diffDay}d ago`;
    if (diffHour > 0) return `${diffHour}h ago`;
    if (diffMin > 0) return `${diffMin}m ago`;
    return 'Just now';
  };

  const filteredInquiries = useMemo(() => {
    return inquiries.filter((inquiry) => {
      const customerName = getCustomerName(inquiry).toLowerCase();
      const email = (inquiry.customer?.email || '').toLowerCase();
      const subject = (inquiry.subject || '').toLowerCase();
      const lastMsgRaw = inquiry.messages && inquiry.messages.length > 0
        ? inquiry.messages[inquiry.messages.length - 1]?.content
        : '';
      const lastMsgParsed = parseMessageContent(lastMsgRaw);
      const lastMsgPreview = (lastMsgParsed.text || (lastMsgParsed.image ? 'photo attachment' : '')).toLowerCase();

      const q = searchTerm.toLowerCase();
      return customerName.includes(q) || email.includes(q) || subject.includes(q) || lastMsgPreview.includes(q);
    });
  }, [inquiries, searchTerm]);

  if (loading) {
    return (
      <div
        style={{
          borderTop: '1px solid var(--erp-border)',
          display: 'grid',
          gridTemplateColumns: 'minmax(240px, 320px) minmax(0, 1fr)',
          minHeight: '62vh',
          overflow: 'hidden',
        }}
      >
        <div style={{ borderRight: '1px solid var(--erp-border)' }}>
          <ChatThreadListSkeleton rows={6} />
        </div>
        <ChatMessagesSkeleton />
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', height: 'calc(100vh - 116px)', minHeight: 540 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', flexShrink: 0 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '20px', fontWeight: 700, color: 'var(--erp-text)', letterSpacing: '-0.02em' }}>
            Customer Support
          </h1>
          <p style={{ margin: '2px 0 0', fontSize: '12.5px', color: 'var(--erp-text-muted)' }}>
            Respond directly to customer inquiries and technical roofing questions.
          </p>
        </div>

        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            padding: '4px 10px',
            borderRadius: 6,
            backgroundColor: 'var(--erp-surface)',
            border: '1px solid var(--erp-border)',
            fontSize: '12px',
            fontWeight: 600,
            color: isLiveConnected ? '#15803d' : '#dc2626',
          }}
        >
          <span style={{ width: 7, height: 7, borderRadius: '50%', backgroundColor: isLiveConnected ? '#16a34a' : '#dc2626' }} />
          {isLiveConnected ? 'Live Connected' : 'Connecting...'}
        </div>
      </div>

      {/* Split 2-Pane Support Inbox */}
      <Box
        sx={{
          flexGrow: 1,
          minHeight: 0,
          overflow: 'hidden',
          borderTop: '1px solid var(--erp-border)',
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: '340px 1fr' },
        }}
      >
        {/* Left Thread List */}
        <div
          style={{
            borderRight: '1px solid var(--erp-border)',
            display: 'flex',
            flexDirection: 'column',
            minHeight: 0,
            overflow: 'hidden',
          }}
        >
          <div style={{ padding: '12px', borderBottom: '1px solid var(--erp-border)' }}>
            <div style={{ position: 'relative' }}>
              <SearchIcon sx={{ fontSize: 16, color: 'var(--erp-text-muted)', position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)' }} />
              <input
                type="text"
                placeholder="Search customer or message..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{
                  width: '100%',
                  height: 36,
                  backgroundColor: 'var(--erp-canvas)',
                  border: '1px solid var(--erp-border)',
                  padding: '0 30px 0 32px',
                  borderRadius: 6,
                  color: 'var(--erp-text)',
                  fontSize: '12.5px',
                  outline: 'none',
                  boxSizing: 'border-box',
                }}
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm('')}
                  aria-label="Clear search"
                  style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'var(--erp-text-muted)', cursor: 'pointer', display: 'flex' }}
                >
                  <ClearIcon sx={{ fontSize: 14 }} />
                </button>
              )}
            </div>
          </div>

          <div style={{ flexGrow: 1, overflowY: 'auto' }}>
            {filteredInquiries.length === 0 ? (
              <div style={{ padding: '40px 16px', textAlign: 'center', color: 'var(--erp-text-muted)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                <ChatBubbleOutlinedIcon sx={{ fontSize: 28, opacity: 0.35 }} />
                <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--erp-text)' }}>No inquiries found</span>
                <span style={{ fontSize: '12px' }}>Try clearing the search filter.</span>
              </div>
            ) : (
              filteredInquiries.map((inquiry) => {
                const isSelected = selectedInquiryId === inquiry.id;
                const customerName = getCustomerName(inquiry);
                const lastMsg = inquiry.messages && inquiry.messages.length > 0
                  ? inquiry.messages[inquiry.messages.length - 1]
                  : null;
                const isLastMsgFromStaff = lastMsg?.sender?.role === 'sales' || lastMsg?.sender?.role === 'admin';

                return (
                  <div
                    key={inquiry.id}
                    onClick={() => handleSelectInquiry(inquiry.id)}
                    style={{
                      padding: '12px 14px',
                      borderBottom: '1px solid var(--erp-border)',
                      borderLeft: isSelected ? '3px solid var(--erp-accent)' : '3px solid transparent',
                      backgroundColor: isSelected ? 'var(--erp-accent-soft)' : 'transparent',
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 4,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                        <Avatar
                          src={inquiry.user?.customerProfile?.avatarUrl || '/default-profile.png'}
                          alt={customerName}
                          sx={{ width: 24, height: 24, fontSize: '11px', fontWeight: 700, bgcolor: 'var(--erp-accent)', color: '#ffffff' }}
                        />
                        <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--erp-text)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {customerName}
                        </span>
                      </div>
                      <span className="erp-tabular" style={{ fontSize: '11px', color: 'var(--erp-text-muted)', flexShrink: 0 }}>
                        {formatRelativeTime(inquiry.updatedAt || inquiry.createdAt)}
                      </span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span className="erp-mono" style={{ fontSize: '11px', fontWeight: 600, color: 'var(--erp-text-muted)' }}>
                        #INQ-{inquiry.id.toString().padStart(4, '0')}
                      </span>
                      <span style={{ fontSize: '12px', fontWeight: 500, color: 'var(--erp-text)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {inquiry.subject || 'Customer Inquiry'}
                      </span>
                    </div>

                    <div style={{ fontSize: '12px', color: 'var(--erp-text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {lastMsg ? (
                        <>
                          <span style={{ fontWeight: 600, color: isLastMsgFromStaff ? 'var(--erp-accent-text)' : 'var(--erp-text-secondary)' }}>
                            {isLastMsgFromStaff ? 'You: ' : `${customerName.split(' ')[0]}: `}
                          </span>
                          <span>{formatMessagePreview(lastMsg.content)}</span>
                        </>
                      ) : (
                        'No messages yet.'
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Conversation Canvas */}
        <div style={{ display: 'flex', flexDirection: 'column', minHeight: 0, overflow: 'hidden', backgroundColor: 'transparent' }}>
          {selectedInquiry ? (
            <>
              {/* Thread Header */}
              <div
                style={{
                  padding: '12px 20px',
                  borderBottom: '1px solid var(--erp-border)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: 12,
                  flexShrink: 0,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                  <Avatar
                    src={selectedInquiry.user?.customerProfile?.avatarUrl || '/default-profile.png'}
                    alt={getCustomerName(selectedInquiry)}
                    sx={{ width: 38, height: 38, bgcolor: 'var(--erp-accent)', color: '#ffffff', fontWeight: 700, fontSize: '15px' }}
                  />
                  <div style={{ minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <span style={{ fontSize: '14px', fontWeight: 700, color: 'var(--erp-text)' }}>
                        {getCustomerName(selectedInquiry)}
                      </span>
                      <span
                        className="erp-mono"
                        style={{
                          fontSize: '11px',
                          fontWeight: 600,
                          padding: '2px 6px',
                          borderRadius: 4,
                          backgroundColor: 'var(--erp-subtle)',
                          border: '1px solid var(--erp-border)',
                          color: 'var(--erp-text-muted)',
                        }}
                      >
                        #INQ-{selectedInquiry.id.toString().padStart(4, '0')}
                      </span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 2, flexWrap: 'wrap', fontSize: '12px', color: 'var(--erp-text-muted)' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <MailOutlinedIcon sx={{ fontSize: 13 }} />
                        {selectedInquiry.customer?.email}
                      </span>
                      {selectedInquiry.customer?.customerProfile?.contactNumber && (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <PhoneInTalkOutlinedIcon sx={{ fontSize: 13 }} />
                          {selectedInquiry.customer.customerProfile.contactNumber}
                        </span>
                      )}
                      {selectedInquiry.customer?.customerProfile?.city && (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <PlaceOutlinedIcon sx={{ fontSize: 13 }} />
                          {selectedInquiry.customer.customerProfile.city}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Message Feed */}
              <div
                style={{
                  flexGrow: 1,
                  overflowY: 'auto',
                  padding: '16px 20px',
                  backgroundColor: 'var(--erp-canvas)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 12,
                }}
              >
                <div
                  style={{
                    padding: '0 0 10px',
                    borderBottom: '1px solid var(--erp-border)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 8,
                    fontSize: '12px',
                  }}
                >
                  <span style={{ color: 'var(--erp-text-muted)' }}>
                    Topic: <strong style={{ color: 'var(--erp-text)' }}>{selectedInquiry.subject || 'General Inquiry'}</strong>
                  </span>
                  <span style={{ color: 'var(--erp-text-muted)' }}>
                    Created {new Date(selectedInquiry.createdAt).toLocaleDateString('en-PH', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>

                {(!selectedInquiry.messages || selectedInquiry.messages.length === 0) ? (
                  <div style={{ textAlign: 'center', color: 'var(--erp-text-muted)', padding: '32px', fontSize: '13px' }}>
                    No messages recorded yet. Start the conversation below.
                  </div>
                ) : (
                  selectedInquiry.messages.map((msg, index) => {
                    const isStaff = msg.sender?.role === 'sales' || msg.sender?.role === 'admin';
                    const staffName = msg.sender?.salesProfile?.name || msg.sender?.adminProfile?.name || 'Sales Rep';
                    const customerSenderName = getCustomerName(selectedInquiry);
                    const { text, image } = parseMessageContent(msg.content);

                    return (
                      <div
                        key={msg.id || index}
                        style={{
                          alignSelf: isStaff ? 'flex-end' : 'flex-start',
                          maxWidth: '75%',
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: isStaff ? 'flex-end' : 'flex-start',
                          gap: 4,
                        }}
                      >
                        <div style={{ fontSize: '11.5px', color: 'var(--erp-text-muted)', fontWeight: 500 }}>
                          {isStaff ? `You (${staffName})` : customerSenderName} · {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>

                        <div
                          style={{
                            padding: text ? '10px 14px' : '6px',
                            borderRadius: 8,
                            backgroundColor: isStaff ? 'var(--erp-accent)' : 'var(--erp-surface)',
                            color: isStaff ? '#ffffff' : 'var(--erp-text)',
                            border: isStaff ? 'none' : '1px solid var(--erp-border)',
                            fontSize: '13px',
                            lineHeight: 1.5,
                            wordBreak: 'break-word',
                            whiteSpace: 'pre-wrap',
                          }}
                        >
                          {text && <div>{text}</div>}

                          {image && (
                            <div
                              onClick={() => handleOpenImagePreviewModal(image)}
                              style={{
                                marginTop: text ? 8 : 0,
                                cursor: 'pointer',
                                borderRadius: 6,
                                overflow: 'hidden',
                                border: '1px solid rgba(255,255,255,0.2)',
                                maxWidth: 300,
                                position: 'relative',
                              }}
                            >
                              <img
                                src={image}
                                alt="Attachment"
                                style={{ display: 'block', width: '100%', maxHeight: 220, objectFit: 'cover' }}
                                loading="lazy"
                              />
                              <div
                                style={{
                                  position: 'absolute',
                                  bottom: 6,
                                  right: 6,
                                  background: 'rgba(15,23,42,0.75)',
                                  color: '#ffffff',
                                  borderRadius: 4,
                                  padding: '2px 7px',
                                  fontSize: '11px',
                                  fontWeight: 600,
                                }}
                              >
                                View Full Image
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Composer */}
              <div
                style={{
                  padding: '12px 16px',
                  borderTop: '1px solid var(--erp-border)',
                  backgroundColor: 'transparent',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                  flexShrink: 0,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, overflowX: 'auto' }}>
                  <span style={{ fontSize: '11.5px', fontWeight: 600, color: 'var(--erp-text-muted)', flexShrink: 0 }}>
                    Quick Replies:
                  </span>
                  {QUICK_MACROS.map((m) => (
                    <button
                      key={m.label}
                      type="button"
                      onClick={() => setNewMessage(m.text)}
                      style={{
                        padding: '4px 10px',
                        borderRadius: 4,
                        backgroundColor: 'var(--erp-subtle)',
                        border: '1px solid var(--erp-border)',
                        color: 'var(--erp-text)',
                        fontSize: '12px',
                        fontWeight: 500,
                        cursor: 'pointer',
                        whiteSpace: 'nowrap',
                        flexShrink: 0,
                      }}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>

                {attachedImage && (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      padding: '6px 10px',
                      borderRadius: 6,
                      backgroundColor: 'var(--erp-subtle)',
                      border: '1px solid var(--erp-border)',
                      maxWidth: 300,
                    }}
                  >
                    <img
                      src={attachedImage}
                      alt="Attachment preview"
                      style={{ width: 40, height: 40, borderRadius: 4, objectFit: 'cover', border: '1px solid var(--erp-border)' }}
                    />
                    <div style={{ flexGrow: 1, minWidth: 0, fontSize: '12px' }}>
                      <div style={{ fontWeight: 600, color: 'var(--erp-text)' }}>Image attached</div>
                      <div style={{ fontSize: '11px', color: 'var(--erp-text-muted)' }}>Ready to send</div>
                    </div>
                    <button
                      type="button"
                      onClick={handleRemoveImageAttachment}
                      aria-label="Remove attached image"
                      style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--erp-text-muted)', padding: 4, display: 'flex' }}
                    >
                      <CloseIcon sx={{ fontSize: 15 }} />
                    </button>
                  </div>
                )}

                <form onSubmit={handleSendInquiryMessage} style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleSelectImageAttachment}
                    accept="image/png,image/jpeg,image/webp,image/jpg"
                    style={{ display: 'none' }}
                  />

                  <button
                    type="button"
                    onClick={handleTriggerImageFileInput}
                    disabled={sending || compressing}
                    aria-label="Attach image"
                    style={{
                      height: 46,
                      width: 44,
                      borderRadius: 6,
                      border: '1px solid var(--erp-border)',
                      backgroundColor: attachedImage ? 'var(--erp-accent-soft)' : 'var(--erp-canvas)',
                      color: attachedImage ? 'var(--erp-accent-text)' : 'var(--erp-text-muted)',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    {compressing ? <CircularProgress size={16} color="inherit" /> : <ImageOutlinedIcon sx={{ fontSize: 18 }} />}
                  </button>

                  <textarea
                    ref={textareaRef}
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    onKeyDown={handleComposerKeyDown}
                    placeholder="Type your response... (Enter to send, Shift+Enter for new line)"
                    rows={2}
                    style={{
                      flex: 1,
                      backgroundColor: 'var(--erp-canvas)',
                      border: '1px solid var(--erp-border)',
                      padding: '8px 12px',
                      borderRadius: 6,
                      color: 'var(--erp-text)',
                      fontSize: '13px',
                      outline: 'none',
                      resize: 'none',
                      lineHeight: 1.45,
                      fontFamily: 'inherit',
                      boxSizing: 'border-box',
                    }}
                  />

                  <button
                    type="submit"
                    className="erp-btn-primary"
                    disabled={(!newMessage.trim() && !attachedImage) || sending || compressing}
                    style={{ height: 46, padding: '0 18px', flexShrink: 0 }}
                  >
                    {sending ? <CircularProgress size={16} color="inherit" /> : 'Send Message'}
                  </button>
                </form>
              </div>
            </>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', padding: '32px', color: 'var(--erp-text-muted)', textAlign: 'center', gap: 10 }}>
              <ChatBubbleOutlinedIcon sx={{ fontSize: 34, opacity: 0.35 }} />
              <div style={{ fontSize: '15px', fontWeight: 700, color: 'var(--erp-text)' }}>
                Select an Inquiry to Respond
              </div>
              <p style={{ margin: 0, fontSize: '12.5px', maxWidth: 380, lineHeight: 1.55 }}>
                Choose a customer inquiry from the left list to read messages, share images, and reply in real time.
              </p>
            </div>
          )}
        </div>
      </Box>

      <Dialog
        open={Boolean(previewImage)}
        onClose={(_event, reason) => {
          if (reason !== 'backdropClick') handleCloseImagePreviewModal();
        }}
        maxWidth="md"
        fullWidth
        slotProps={{
          paper: {
            style: {
              borderRadius: 10,
              backgroundColor: 'var(--erp-surface)',
              color: 'var(--erp-text)',
              border: '1px solid var(--erp-border)',
              overflow: 'hidden',
            }
          }
        }}
      >
        <div style={{ padding: '12px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--erp-border)' }}>
          <div style={{ fontWeight: 600, fontSize: '14px' }}>Image Attachment Preview</div>
          <button
            type="button"
            onClick={handleCloseImagePreviewModal}
            style={{ background: 'transparent', border: 'none', color: 'var(--erp-text-muted)', cursor: 'pointer', display: 'flex' }}
            aria-label="Close image preview"
          >
            <CloseIcon sx={{ fontSize: 18 }} />
          </button>
        </div>
        <div style={{ padding: 16, display: 'flex', justifyContent: 'center', alignItems: 'center', background: '#0f172a', maxHeight: '75vh', overflow: 'auto' }}>
          <img
            src={previewImage}
            alt="Enlarged attachment"
            style={{ maxWidth: '100%', maxHeight: '70vh', objectFit: 'contain' }}
          />
        </div>
      </Dialog>
    </div>
  );
};

export default CustomerService;
