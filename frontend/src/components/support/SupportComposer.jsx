import React, { useRef, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  IconButton,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import { HelpCircle, ImagePlus, Trash2, X } from 'lucide-react';
import SupportFaqPopover from './SupportFaqPopover';
import { isMobileBrowser } from '../../utils/deviceDetect';
import { compressChatImage } from '../../utils/chatImageHelper';
import {
  CUSTOMER_COLORS,
  CUSTOMER_FONTS,
  customerPrimaryButtonSx,
} from '../../config/customerThemeTokens';

// Message input bar with clean FAQ popover trigger, image upload, draft reset, and send action
const SupportComposer = ({
  newMessage = '',
  onChangeMessage,
  onSendMessage,
  onClearMessage,
  onSendFaq,
  sending = false,
  attachedImage = null,
  onAttachImage,
  onRemoveAttachedImage,
}) => {
  const fileInputRef = useRef(null);
  const faqTriggerRef = useRef(null);
  const [compressing, setCompressing] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [faqAnchorEl, setFaqAnchorEl] = useState(null);

  const isFaqOpen = Boolean(faqAnchorEl);

  const handleToggleFaqMenu = () => {
    setFaqAnchorEl((prev) => (prev ? null : faqTriggerRef.current));
  };

  const handleCloseFaqMenu = () => {
    setFaqAnchorEl(null);
  };

  const handleSelectFaqQuestion = (faq) => {
    handleCloseFaqMenu();
    if (onSendFaq && !sending) {
      onSendFaq({
        question: faq.question,
        answer: faq.answer,
      });
    }
  };

  const handleComposerKeyDown = (event) => {
    const isMobile = isMobileBrowser() || (typeof window !== 'undefined' && window.innerWidth < 768);
    if (isMobile) return;

    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      const hasContent = Boolean(newMessage.trim()) || Boolean(attachedImage);
      if (hasContent && !sending && !compressing) {
        onSendMessage(event);
      }
    }
  };

  const handleTriggerFileInput = () => {
    setUploadError('');
    fileInputRef.current?.click();
  };

  const handleSelectImageFile = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploadError('');
    setCompressing(true);

    try {
      const compressedDataUrl = await compressChatImage(file, 1280, 0.82);
      onAttachImage?.(compressedDataUrl);
    } catch (err) {
      console.error('Image compression failed:', err);
      setUploadError(err.message || 'Failed to process the selected image. Please try again.');
    } finally {
      setCompressing(false);
      if (event.target) event.target.value = '';
    }
  };

  const handleRemoveImageAttachment = () => {
    setUploadError('');
    onRemoveAttachedImage?.();
  };

  const hasDraft = Boolean(newMessage.trim()) || Boolean(attachedImage);

  return (
    <Box
      component="form"
      onSubmit={onSendMessage}
      sx={{
        p: { xs: 1.5, sm: 2 },
        borderTop: '1px solid',
        borderColor: 'divider',
        bgcolor: 'background.paper',
        display: 'flex',
        flexDirection: 'column',
        gap: 1.25,
        flexShrink: 0,
        maxWidth: '100%',
        boxSizing: 'border-box',
        overflowX: 'hidden',
      }}
    >
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleSelectImageFile}
        accept="image/png,image/jpeg,image/webp,image/jpg"
        style={{ display: 'none' }}
      />

      {uploadError && (
        <Alert
          severity="error"
          onClose={() => setUploadError('')}
          sx={{ py: 0.5, px: 1.5, fontSize: '0.78rem', borderRadius: '8px' }}
        >
          {uploadError}
        </Alert>
      )}

      {attachedImage && (
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1.5,
            p: 1,
            borderRadius: '8px',
            border: '1px solid',
            borderColor: 'divider',
            bgcolor: (theme) => (theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.04)' : CUSTOMER_COLORS.pageBg),
            maxWidth: '100%',
            overflow: 'hidden',
          }}
        >
          <Box
            component="img"
            src={attachedImage}
            alt="Attached preview"
            sx={{
              width: 52,
              height: 52,
              borderRadius: '8px',
              objectFit: 'cover',
              border: '1px solid',
              borderColor: 'divider',
              flexShrink: 0,
            }}
          />
          <Box sx={{ flexGrow: 1, minWidth: 0 }}>
            <Typography variant="caption" sx={{ fontWeight: 700, display: 'block', color: 'text.primary' }}>
              Image Attached
            </Typography>
            <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '0.72rem' }}>
              Ready to send with your message
            </Typography>
          </Box>
          <Tooltip title="Remove image attachment">
            <IconButton
              size="small"
              onClick={handleRemoveImageAttachment}
              disabled={sending}
              aria-label="Remove image attachment"
              sx={{ color: 'text.secondary', '&:hover': { color: CUSTOMER_COLORS.dangerText } }}
            >
              <X size={16} strokeWidth={2} />
            </IconButton>
          </Tooltip>
        </Box>
      )}

      <TextField
        fullWidth
        multiline
        minRows={2}
        maxRows={5}
        size="small"
        placeholder="Type your message or roofing question here..."
        value={newMessage}
        onChange={(e) => onChangeMessage(e.target.value)}
        onKeyDown={handleComposerKeyDown}
        autoComplete="off"
        disabled={sending}
        sx={{
          '& .MuiOutlinedInput-root': {
            borderRadius: '10px',
            bgcolor: (theme) => (theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.02)' : CUSTOMER_COLORS.surface),
            fontSize: '0.88rem',
            lineHeight: 1.5,
            '& fieldset': { borderColor: CUSTOMER_COLORS.borderStrong },
            '&:hover fieldset': { borderColor: CUSTOMER_COLORS.borderHover },
            '&.Mui-focused fieldset': {
              borderColor: CUSTOMER_COLORS.navy,
              borderWidth: '1.5px',
            },
          },
        }}
      />

      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, flexWrap: 'wrap' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
          <Box
            ref={faqTriggerRef}
            component="button"
            type="button"
            onClick={handleToggleFaqMenu}
            disabled={sending}
            aria-label="Open frequently asked questions"
            aria-expanded={isFaqOpen}
            sx={{
              height: 34,
              px: 1.4,
              borderRadius: '8px',
              border: '1px solid',
              borderColor: isFaqOpen ? CUSTOMER_COLORS.navy : 'divider',
              bgcolor: isFaqOpen
                ? CUSTOMER_COLORS.navyTint
                : (theme) => (theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.04)' : CUSTOMER_COLORS.pageBg),
              color: isFaqOpen ? CUSTOMER_COLORS.navy : 'text.primary',
              fontFamily: CUSTOMER_FONTS.body,
              fontSize: '0.76rem',
              fontWeight: 600,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 0.75,
              cursor: sending ? 'not-allowed' : 'pointer',
              transition: 'all 0.15s ease',
              '&:hover': {
                borderColor: CUSTOMER_COLORS.navy,
                bgcolor: CUSTOMER_COLORS.navyTint,
                color: CUSTOMER_COLORS.navy,
              },
            }}
          >
            <HelpCircle size={14} strokeWidth={2.1} aria-hidden="true" />
            <span>FAQs</span>
          </Box>

          <Box
            component="button"
            type="button"
            onClick={handleTriggerFileInput}
            disabled={sending || compressing}
            aria-label="Attach photo or roofing plan"
            sx={{
              height: 34,
              px: 1.4,
              borderRadius: '8px',
              border: '1px solid',
              borderColor: attachedImage ? CUSTOMER_COLORS.navy : 'divider',
              bgcolor: attachedImage
                ? CUSTOMER_COLORS.navyTint
                : (theme) => (theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.04)' : CUSTOMER_COLORS.pageBg),
              color: attachedImage ? CUSTOMER_COLORS.navy : 'text.primary',
              fontFamily: CUSTOMER_FONTS.body,
              fontSize: '0.76rem',
              fontWeight: 600,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 0.75,
              cursor: sending || compressing ? 'not-allowed' : 'pointer',
              transition: 'all 0.15s ease',
              '&:hover': {
                borderColor: CUSTOMER_COLORS.navy,
                bgcolor: CUSTOMER_COLORS.navyTint,
                color: CUSTOMER_COLORS.navy,
              },
            }}
          >
            {compressing ? (
              <CircularProgress size={14} sx={{ color: CUSTOMER_COLORS.navy }} />
            ) : (
              <ImagePlus size={14} strokeWidth={2.1} aria-hidden="true" />
            )}
            <span>{compressing ? 'Optimizing...' : 'Attach Photo'}</span>
          </Box>

          {hasDraft && (
            <Tooltip title="Clear message draft">
              <IconButton
                size="small"
                onClick={() => {
                  handleRemoveImageAttachment();
                  onClearMessage?.();
                }}
                disabled={sending}
                aria-label="Clear message draft"
                sx={{
                  width: 32,
                  height: 32,
                  borderRadius: '8px',
                  color: 'text.secondary',
                  '&:hover': { color: CUSTOMER_COLORS.dangerText, bgcolor: CUSTOMER_COLORS.dangerBg },
                }}
              >
                <Trash2 size={14} strokeWidth={2} />
              </IconButton>
            </Tooltip>
          )}
        </Box>

        <Button
          type="submit"
          variant="contained"
          disabled={!hasDraft || sending || compressing}
          sx={{
            ...customerPrimaryButtonSx,
            px: 2.5,
            minHeight: 38,
            fontSize: '0.82rem',
          }}
        >
          {sending ? 'Sending...' : compressing ? 'Optimizing...' : 'Send Message'}
        </Button>
      </Box>

      <SupportFaqPopover
        open={isFaqOpen}
        anchorEl={faqAnchorEl}
        sending={sending}
        onClose={handleCloseFaqMenu}
        onSelectFaq={handleSelectFaqQuestion}
      />
    </Box>
  );
};

export default SupportComposer;
