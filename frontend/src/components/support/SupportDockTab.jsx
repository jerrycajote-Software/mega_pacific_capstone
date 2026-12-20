import React from 'react';
import { Box, Typography } from '@mui/material';
import { Headset } from 'lucide-react';
import SupportGreetingBubble from './SupportGreetingBubble';
import { CUSTOMER_COLORS, CUSTOMER_FONTS } from '../../config/customerThemeTokens';

// Floating bottom-right launcher tab matching the Support Desk Headset identity
const SupportDockTab = ({ onOpenSupport, isOpen = false, isSalesOnline = false }) => {
  if (isOpen) return null;

  return (
    <Box
      sx={{
        position: 'fixed',
        bottom: { xs: 'calc(56px + max(10px, env(safe-area-inset-bottom)) + 10px)', sm: 0 },
        right: { xs: 16, sm: 32, md: 48 },
        zIndex: 1200,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-end',
        gap: 1,
        pointerEvents: 'none',
      }}
    >
      <SupportGreetingBubble isOpen={isOpen} isSalesOnline={isSalesOnline} onOpenSupport={onOpenSupport} />

      <Box
        component="button"
        type="button"
        onClick={onOpenSupport}
        aria-label="Open Customer Support Workspace"
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: { xs: 1, sm: 1.25 },
          px: { xs: 1.75, sm: 2 },
          py: { xs: 0.8, sm: 0.85 },
          bgcolor: 'background.paper',
          color: 'text.primary',
          border: '1px solid',
          borderColor: { xs: 'rgba(30, 58, 138, 0.35)', sm: CUSTOMER_COLORS.borderStrong },
          borderBottom: { xs: '1px solid', sm: 'none' },
          borderRadius: { xs: '999px', sm: '10px 10px 0 0' },
          cursor: 'pointer',
          pointerEvents: 'auto',
          boxShadow: { xs: '0 4px 16px rgba(15, 23, 42, 0.14)', sm: '0 -2px 12px rgba(15, 23, 42, 0.06)' },
          backdropFilter: 'blur(10px)',
          transition: 'transform 0.2s cubic-bezier(0.4, 0, 0.2, 1), box-shadow 0.2s ease, border-color 0.2s ease',
          userSelect: 'none',
          '&:hover': {
            transform: 'translateY(-2px)',
            boxShadow: '0 -4px 16px rgba(30, 58, 138, 0.14)',
            borderColor: CUSTOMER_COLORS.navy,
          },
          '&:active': {
            transform: 'scale(0.96)',
          },
        }}
      >
        <Box
          sx={{
            width: 8,
            height: 8,
            borderRadius: '50%',
            bgcolor: isSalesOnline ? '#22c55e' : '#94a3b8',
            boxShadow: isSalesOnline ? '0 0 0 2px rgba(34, 197, 94, 0.25)' : 'none',
            flexShrink: 0,
          }}
        />
        <Headset size={17} strokeWidth={2.1} color={CUSTOMER_COLORS.navy} aria-hidden="true" />
        <Typography
          variant="body2"
          sx={{
            fontFamily: CUSTOMER_FONTS.heading,
            fontWeight: 700,
            fontSize: { xs: '0.78rem', sm: '0.82rem' },
            letterSpacing: '0.01em',
            whiteSpace: 'nowrap',
          }}
        >
          Live Support Desk
        </Typography>
      </Box>
    </Box>
  );
};

export default SupportDockTab;
