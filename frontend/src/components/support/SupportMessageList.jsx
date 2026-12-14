import React, { useState } from 'react';
import {
  Avatar,
  Box,
  CircularProgress,
  Dialog,
  Divider,
  IconButton,
  Paper,
  Typography,
} from '@mui/material';
import { ChevronRight, Headset, X } from 'lucide-react';
import { parseMessageContent } from '../../utils/chatImageHelper';
import { FAQ_QUESTIONS } from '../../utils/supportFaqData';
import { CUSTOMER_COLORS, CUSTOMER_FONTS } from '../../config/customerThemeTokens';

const formatMessageTime = (dateString) => {
  if (!dateString) return '';
  try {
    const parsedDate = new Date(dateString);
    if (Number.isNaN(parsedDate.getTime())) return '';
    return parsedDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
};

// Message thread displaying centered specialist welcome + instant FAQ card when empty, or live chat messages
const SupportMessageList = ({
  messages = [],
  loading = false,
  sending = false,
  currentUser = null,
  onSelectFaq,
  messagesEndRef,
}) => {
  const [previewImage, setPreviewImage] = useState(null);

  if (loading) {
    return (
      <Box sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', p: 4, gap: 1.5 }}>
        <CircularProgress size={32} sx={{ color: CUSTOMER_COLORS.navy }} />
        <Typography variant="body2" color="text.secondary">
          Loading conversation history...
        </Typography>
      </Box>
    );
  }

  return (
    <Box
      sx={{
        flexGrow: 1,
        p: { xs: 1.75, sm: 2.5 },
        overflowY: 'auto',
        overflowX: 'hidden',
        maxWidth: '100%',
        boxSizing: 'border-box',
        bgcolor: (theme) => (theme.palette.mode === 'dark' ? '#0b1120' : CUSTOMER_COLORS.pageBg),
        display: 'flex',
        flexDirection: 'column',
        gap: 2,
      }}
    >
      {messages.length === 0 ? (
        <>
          <Paper
            elevation={0}
            sx={{
              p: { xs: 2.25, sm: 2.75 },
              borderRadius: '12px',
              bgcolor: (theme) => (theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.03)' : CUSTOMER_COLORS.surface),
              border: '1px solid',
              borderColor: 'divider',
              textAlign: 'center',
              boxShadow: 'none',
            }}
          >
            <Box
              sx={{
                width: 48,
                height: 48,
                borderRadius: '12px',
                bgcolor: CUSTOMER_COLORS.navyTint,
                border: `1px solid ${CUSTOMER_COLORS.navyTintBorder}`,
                color: CUSTOMER_COLORS.navy,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                mb: 1.5,
              }}
            >
              <Headset size={24} strokeWidth={2} aria-hidden="true" />
            </Box>

            <Typography
              sx={{
                fontFamily: CUSTOMER_FONTS.heading,
                fontWeight: 800,
                fontSize: { xs: '0.98rem', sm: '1.05rem' },
                color: 'text.primary',
                mb: 0.75,
              }}
            >
              How can we help with your roofing project?
            </Typography>

            <Typography
              sx={{
                fontFamily: CUSTOMER_FONTS.body,
                fontSize: '0.84rem',
                color: 'text.secondary',
                lineHeight: 1.55,
                maxWidth: 420,
                mx: 'auto',
              }}
            >
              Chat directly with our sales and technical team about custom cuts, trims, coil gauges, or your existing order.
            </Typography>
          </Paper>

          <Paper
            elevation={0}
            sx={{
              borderRadius: '12px',
              bgcolor: (theme) => (theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.03)' : CUSTOMER_COLORS.surface),
              border: '1px solid',
              borderColor: 'divider',
              overflow: 'hidden',
              boxShadow: 'none',
            }}
          >
            <Box
              sx={{
                px: 2,
                py: 1.35,
                bgcolor: (theme) => (theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.04)' : CUSTOMER_COLORS.pageBg),
                borderBottom: '1px solid',
                borderColor: 'divider',
              }}
            >
              <Typography
                sx={{
                  fontFamily: CUSTOMER_FONTS.heading,
                  fontWeight: 800,
                  fontSize: '0.78rem',
                  color: 'text.primary',
                }}
              >
                Instant Answers (FAQs)
              </Typography>
            </Box>

            <Box>
              {FAQ_QUESTIONS.map((faq, idx) => (
                <React.Fragment key={faq.id}>
                  <Box
                    component="button"
                    type="button"
                    disabled={sending}
                    onClick={() => onSelectFaq?.({ question: faq.question, answer: faq.answer })}
                    sx={{
                      width: '100%',
                      px: 2,
                      py: 1.45,
                      border: 'none',
                      bgcolor: 'transparent',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 1.5,
                      textAlign: 'left',
                      cursor: sending ? 'not-allowed' : 'pointer',
                      color: 'text.primary',
                      transition: 'background-color 0.15s ease, color 0.15s ease',
                      '&:hover': {
                        bgcolor: CUSTOMER_COLORS.navyTint,
                        color: CUSTOMER_COLORS.navy,
                      },
                    }}
                  >
                    <Typography
                      sx={{
                        fontFamily: CUSTOMER_FONTS.body,
                        fontWeight: 600,
                        fontSize: '0.84rem',
                        lineHeight: 1.4,
                        color: 'inherit',
                      }}
                    >
                      {faq.question}
                    </Typography>
                    <ChevronRight size={16} strokeWidth={2.2} style={{ flexShrink: 0, color: CUSTOMER_COLORS.navy }} />
                  </Box>
                  {idx < FAQ_QUESTIONS.length - 1 && <Divider sx={{ borderColor: 'divider' }} />}
                </React.Fragment>
              ))}
            </Box>
          </Paper>
        </>
      ) : (
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', my: 0.5 }}>
          <Typography
            variant="caption"
            sx={{
              px: 1.5,
              py: 0.4,
              borderRadius: '999px',
              bgcolor: (theme) => (theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.05)' : CUSTOMER_COLORS.surfaceMuted),
              color: CUSTOMER_COLORS.inkBody,
              fontSize: '0.72rem',
              fontWeight: 700,
            }}
          >
            Conversation Thread
          </Typography>
        </Box>
      )}

      {messages.map((msg, index) => {
        const isCustomer = msg?.senderId === currentUser?.id || msg?.sender?.role === 'customer';
        const senderName = msg?.sender?.name || (isCustomer ? 'You' : 'Sales Specialist');
        const timeFormatted = formatMessageTime(msg?.createdAt);
        const { text, image } = parseMessageContent(msg?.content);

        return (
          <Box
            key={msg?.id || index}
            sx={{
              alignSelf: isCustomer ? 'flex-end' : 'flex-start',
              maxWidth: { xs: '88%', sm: '80%' },
              display: 'flex',
              flexDirection: 'column',
              alignItems: isCustomer ? 'flex-end' : 'flex-start',
              gap: 0.5,
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, px: 0.5 }}>
              {!isCustomer && (
                <Avatar
                  sx={{
                    width: 22,
                    height: 22,
                    bgcolor: CUSTOMER_COLORS.surfaceDark,
                    color: '#ffffff',
                  }}
                >
                  <Headset size={12} strokeWidth={2.2} aria-hidden="true" />
                </Avatar>
              )}
              <Typography
                variant="caption"
                sx={{
                  fontWeight: 700,
                  color: isCustomer ? CUSTOMER_COLORS.navy : 'text.secondary',
                  fontSize: '0.72rem',
                }}
              >
                {senderName}
              </Typography>
              {timeFormatted && (
                <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '0.68rem' }}>
                  • {timeFormatted}
                </Typography>
              )}
            </Box>

            <Paper
              elevation={0}
              sx={{
                p: { xs: 1.5, sm: 2 },
                borderRadius: '12px',
                bgcolor: isCustomer
                  ? CUSTOMER_COLORS.navy
                  : (theme) => (theme.palette.mode === 'dark' ? '#1e293b' : CUSTOMER_COLORS.surface),
                color: isCustomer ? '#ffffff' : CUSTOMER_COLORS.inkPrimary,
                border: '1px solid',
                borderColor: isCustomer ? CUSTOMER_COLORS.navyHover : CUSTOMER_COLORS.border,
                boxShadow: 'none',
                wordBreak: 'break-word',
                lineHeight: 1.6,
                fontSize: '0.88rem',
              }}
            >
              {text && (
                <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', fontSize: 'inherit', color: 'inherit' }}>
                  {text}
                </Typography>
              )}

              {image && (
                <Box
                  onClick={() => setPreviewImage(image)}
                  sx={{
                    mt: text ? 1.25 : 0,
                    cursor: 'pointer',
                    borderRadius: '8px',
                    overflow: 'hidden',
                    border: '1px solid',
                    borderColor: isCustomer ? 'rgba(255,255,255,0.25)' : 'divider',
                    bgcolor: isCustomer ? 'rgba(0,0,0,0.18)' : 'rgba(0,0,0,0.03)',
                    maxWidth: 320,
                    position: 'relative',
                    transition: 'opacity 0.15s ease',
                    '&:hover': { opacity: 0.95 },
                  }}
                >
                  <Box
                    component="img"
                    src={image}
                    alt="Message attachment"
                    loading="lazy"
                    sx={{
                      display: 'block',
                      width: '100%',
                      maxHeight: { xs: 200, sm: 260 },
                      objectFit: 'cover',
                    }}
                  />
                  <Box
                    sx={{
                      position: 'absolute',
                      bottom: 6,
                      right: 6,
                      bgcolor: 'rgba(0,0,0,0.72)',
                      color: '#ffffff',
                      borderRadius: '6px',
                      px: 0.85,
                      py: 0.25,
                      fontSize: '0.65rem',
                      fontWeight: 700,
                      pointerEvents: 'none',
                    }}
                  >
                    View Full Image
                  </Box>
                </Box>
              )}
            </Paper>
          </Box>
        );
      })}

      <div ref={messagesEndRef} />

      <Dialog
        open={Boolean(previewImage)}
        onClose={(_event, reason) => {
          if (reason !== 'backdropClick') setPreviewImage(null);
        }}
        maxWidth="md"
        fullWidth
        PaperProps={{
          sx: {
            borderRadius: '12px',
            bgcolor: 'background.paper',
            overflow: 'hidden',
          },
        }}
      >
        <Box sx={{ p: 1.5, display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid', borderColor: 'divider' }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
            Image Attachment Preview
          </Typography>
          <IconButton size="small" onClick={() => setPreviewImage(null)} aria-label="Close attachment preview">
            <X size={16} strokeWidth={2} />
          </IconButton>
        </Box>
        <Box sx={{ p: 2, display: 'flex', justifyContent: 'center', alignItems: 'center', bgcolor: '#000000', maxHeight: '75vh', overflow: 'auto' }}>
          <Box
            component="img"
            src={previewImage}
            alt="Enlarged attachment"
            sx={{ maxWidth: '100%', maxHeight: '70vh', objectFit: 'contain' }}
          />
        </Box>
      </Dialog>
    </Box>
  );
};

export default SupportMessageList;
