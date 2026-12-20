import React from 'react';
import { Box, Typography, IconButton, Tooltip } from '@mui/material';
import { Headset, RefreshCw, Maximize2, Minimize2, X } from 'lucide-react';
import { CUSTOMER_COLORS, CUSTOMER_FONTS } from '../../config/customerThemeTokens';

// Two-tier support header with Headset specialist badge, unified controls, and live status strip
const SupportHeader = ({
  isMaximized,
  onToggleMaximize,
  onClose,
  onRefresh,
  loading = false,
  inquiryId = null,
  isSalesOnline = false,
}) => {
  const statusDotColor = isSalesOnline ? '#22c55e' : '#94a3b8';
  const statusTextColor = isSalesOnline ? '#15803d' : '#64748b';
  return (
    <Box
      sx={{
        p: { xs: 1.75, sm: 2.25 },
        pb: { xs: 1.5, sm: 1.75 },
        bgcolor: 'background.paper',
        borderBottom: '1px solid',
        borderColor: 'divider',
        display: 'flex',
        flexDirection: 'column',
        gap: 1.5,
        flexShrink: 0,
        maxWidth: '100%',
        boxSizing: 'border-box',
        overflowX: 'hidden',
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1.25 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0, flex: 1 }}>
          <Box
            sx={{
              position: 'relative',
              width: { xs: 38, sm: 42 },
              height: { xs: 38, sm: 42 },
              borderRadius: '10px',
              bgcolor: CUSTOMER_COLORS.surfaceDark,
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <Headset size={20} strokeWidth={2} aria-hidden="true" />
            <Box
              sx={{
                position: 'absolute',
                bottom: -2,
                right: -2,
                width: 10,
                height: 10,
                borderRadius: '50%',
                bgcolor: statusDotColor,
                border: '2px solid #ffffff',
              }}
            />
          </Box>

          <Box sx={{ minWidth: 0, flex: 1 }}>
            <Typography
              variant="subtitle1"
              noWrap
              sx={{
                fontFamily: CUSTOMER_FONTS.heading,
                fontWeight: 800,
                fontSize: { xs: '0.92rem', sm: '1.02rem' },
                lineHeight: 1.25,
                color: 'text.primary',
              }}
            >
              Customer Support &amp; Sales Desk
            </Typography>
            <Typography
              variant="caption"
              noWrap
              sx={{
                fontFamily: CUSTOMER_FONTS.body,
                color: 'text.secondary',
                display: 'block',
                mt: 0.2,
                fontSize: { xs: '0.72rem', sm: '0.76rem' },
              }}
            >
              Direct line to Mega Pacific consultants &amp; orders team
            </Typography>
          </Box>
        </Box>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, flexShrink: 0 }}>
          <Tooltip title={loading ? 'Refreshing conversation...' : 'Refresh messages'}>
            <span>
              <IconButton
                size="small"
                onClick={onRefresh}
                disabled={loading}
                aria-label="Refresh conversation"
                sx={{
                  width: 32,
                  height: 32,
                  border: '1px solid',
                  borderColor: 'divider',
                  borderRadius: '8px',
                  bgcolor: (theme) => (theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.03)' : CUSTOMER_COLORS.pageBg),
                  color: 'text.secondary',
                  '&:hover': {
                    color: CUSTOMER_COLORS.navy,
                    borderColor: CUSTOMER_COLORS.navy,
                    bgcolor: CUSTOMER_COLORS.navyTint,
                  },
                }}
              >
                <RefreshCw
                  size={14}
                  strokeWidth={2}
                  style={{
                    animation: loading ? 'spin 1s linear infinite' : 'none',
                  }}
                />
              </IconButton>
            </span>
          </Tooltip>

          <Tooltip title={isMaximized ? 'Restore standard width' : 'Expand to wide view'}>
            <IconButton
              size="small"
              onClick={onToggleMaximize}
              aria-label={isMaximized ? 'Restore standard width' : 'Expand to wide view'}
              sx={{
                display: { xs: 'none', sm: 'inline-flex' },
                width: 32,
                height: 32,
                border: '1px solid',
                borderColor: 'divider',
                borderRadius: '8px',
                bgcolor: (theme) => (theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.03)' : CUSTOMER_COLORS.pageBg),
                color: 'text.secondary',
                '&:hover': {
                  color: CUSTOMER_COLORS.navy,
                  borderColor: CUSTOMER_COLORS.navy,
                  bgcolor: CUSTOMER_COLORS.navyTint,
                },
              }}
            >
              {isMaximized ? <Minimize2 size={14} strokeWidth={2} /> : <Maximize2 size={14} strokeWidth={2} />}
            </IconButton>
          </Tooltip>

          <Tooltip title="Close Support Desk">
            <IconButton
              size="small"
              onClick={onClose}
              aria-label="Close Support Desk"
              sx={{
                width: 32,
                height: 32,
                border: '1px solid',
                borderColor: 'divider',
                borderRadius: '8px',
                bgcolor: (theme) => (theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.03)' : CUSTOMER_COLORS.pageBg),
                color: 'text.secondary',
                '&:hover': {
                  bgcolor: CUSTOMER_COLORS.dangerBg,
                  color: CUSTOMER_COLORS.dangerText,
                  borderColor: CUSTOMER_COLORS.dangerBorder,
                },
              }}
            >
              <X size={15} strokeWidth={2} />
            </IconButton>
          </Tooltip>
        </Box>
      </Box>

      <Box
        sx={{
          display: 'flex',
          alignItems: { xs: 'flex-start', sm: 'center' },
          justifyContent: 'space-between',
          flexDirection: { xs: 'column', sm: 'row' },
          gap: 0.5,
          px: 1.5,
          py: 0.9,
          borderRadius: '8px',
          bgcolor: (theme) => (theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.03)' : CUSTOMER_COLORS.pageBg),
          border: '1px solid',
          borderColor: 'divider',
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
          <Box
            component="span"
            sx={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 0.75,
              fontFamily: CUSTOMER_FONTS.body,
              fontSize: '0.74rem',
              fontWeight: 700,
              color: statusTextColor,
            }}
          >
            <Box
              component="span"
              sx={{
                width: 7,
                height: 7,
                borderRadius: '50%',
                bgcolor: statusDotColor,
                display: 'inline-block',
              }}
            />
            {isSalesOnline ? 'Consultants Online' : 'Consultants Offline'}
          </Box>

          {inquiryId && (
            <Typography
              component="span"
              sx={{
                fontFamily: CUSTOMER_FONTS.body,
                fontSize: '0.73rem',
                color: 'text.secondary',
                fontWeight: 600,
              }}
            >
              · Message ID:{' '}
              <Box component="span" sx={{ fontFamily: 'monospace', color: CUSTOMER_COLORS.navy, fontWeight: 700 }}>
                #INQ-{inquiryId}
              </Box>
            </Typography>
          )}
        </Box>

        <Typography
          variant="caption"
          sx={{
            fontFamily: CUSTOMER_FONTS.body,
            color: 'text.secondary',
            fontSize: '0.72rem',
            fontWeight: 500,
          }}
        >
          {isSalesOnline ? 'Typical reply within 15 mins' : "Leave a message — we'll reply once online"}
        </Typography>
      </Box>
    </Box>
  );
};

export default SupportHeader;
