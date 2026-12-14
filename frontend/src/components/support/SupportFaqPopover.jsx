import React from 'react';
import { Box, IconButton, Popover, Typography } from '@mui/material';
import { ChevronRight, X } from 'lucide-react';
import { FAQ_QUESTIONS } from '../../utils/supportFaqData';
import { CUSTOMER_COLORS, CUSTOMER_FONTS } from '../../config/customerThemeTokens';

// Quick-answer FAQ popover triggered from the composer toolbar at any stage of the chat
const SupportFaqPopover = ({
  open,
  anchorEl,
  sending = false,
  onClose,
  onSelectFaq,
}) => {
  return (
    <Popover
      open={open}
      anchorEl={anchorEl}
      onClose={onClose}
      anchorOrigin={{ vertical: 'top', horizontal: 'left' }}
      transformOrigin={{ vertical: 'bottom', horizontal: 'left' }}
      slotProps={{
        paper: {
          sx: {
            p: { xs: 2, sm: 2.5 },
            mt: -1.25,
            borderRadius: '12px',
            width: { xs: 'calc(100vw - 32px)', sm: 460 },
            maxWidth: 'calc(100vw - 32px)',
            maxHeight: 420,
            overflowY: 'auto',
            border: '1px solid',
            borderColor: 'divider',
            bgcolor: 'background.paper',
            boxShadow: (theme) =>
              theme.palette.mode === 'dark'
                ? '0 12px 36px rgba(0, 0, 0, 0.45)'
                : '0 12px 36px rgba(15, 23, 42, 0.14)',
          },
        },
      }}
    >
      <Box
        sx={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: 2,
          pb: 1.5,
          mb: 1.75,
          borderBottom: '1px solid',
          borderColor: 'divider',
        }}
      >
        <Box>
          <Typography
            variant="subtitle2"
            sx={{
              fontFamily: CUSTOMER_FONTS.heading,
              fontWeight: 800,
              fontSize: '0.95rem',
              lineHeight: 1.3,
              mb: 0.35,
              color: 'text.primary',
            }}
          >
            Frequently Asked Questions
          </Typography>
          <Typography
            variant="caption"
            sx={{
              fontFamily: CUSTOMER_FONTS.body,
              color: 'text.secondary',
              fontSize: '0.78rem',
              lineHeight: 1.45,
              display: 'block',
            }}
          >
            Select any question below to receive an instant automatic answer:
          </Typography>
        </Box>

        <IconButton
          size="small"
          onClick={onClose}
          aria-label="Close questions menu"
          sx={{
            mt: -0.5,
            mr: -0.5,
            flexShrink: 0,
            color: 'text.secondary',
            '&:hover': { color: CUSTOMER_COLORS.dangerText, bgcolor: CUSTOMER_COLORS.dangerBg },
          }}
        >
          <X size={16} strokeWidth={2} />
        </IconButton>
      </Box>

      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.1 }}>
        {FAQ_QUESTIONS.map((faq) => (
          <Box
            key={faq.id}
            component="button"
            type="button"
            onClick={() => onSelectFaq(faq)}
            disabled={sending}
            sx={{
              width: '100%',
              minHeight: 46,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              py: 1.25,
              px: 1.65,
              borderRadius: '10px',
              border: '1px solid',
              borderColor: (theme) =>
                theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.1)' : CUSTOMER_COLORS.border,
              bgcolor: (theme) =>
                theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.04)' : CUSTOMER_COLORS.pageBg,
              cursor: 'pointer',
              textAlign: 'left',
              gap: 1.5,
              transition: 'all 0.15s ease',
              '&:hover': {
                borderColor: CUSTOMER_COLORS.navy,
                bgcolor: (theme) =>
                  theme.palette.mode === 'dark' ? 'rgba(37, 99, 235, 0.16)' : CUSTOMER_COLORS.navyTint,
                color: CUSTOMER_COLORS.navy,
              },
            }}
          >
            <Typography
              variant="body2"
              sx={{
                fontFamily: CUSTOMER_FONTS.body,
                fontWeight: 600,
                fontSize: '0.84rem',
                lineHeight: 1.45,
                color: 'inherit',
              }}
            >
              {faq.question}
            </Typography>
            <ChevronRight size={16} strokeWidth={2.2} style={{ flexShrink: 0 }} />
          </Box>
        ))}
      </Box>
    </Popover>
  );
};

export default SupportFaqPopover;
