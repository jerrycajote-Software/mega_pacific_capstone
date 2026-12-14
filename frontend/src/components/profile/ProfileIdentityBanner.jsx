import React, { useRef } from 'react';
import {
  Avatar,
  Box,
  Button,
  IconButton,
  Paper,
  Tooltip,
  Typography,
} from '@mui/material';
import {
  CUSTOMER_COLORS,
  CUSTOMER_FONTS,
  customerSurfaceCardSx,
} from '../../config/customerThemeTokens';

// Top identity header card displaying customer details, avatar upload trigger, and saved location summary
const ProfileIdentityBanner = ({
  user,
  avatarUrl,
  hasCustomPhoto,
  addressCount,
  defaultAddress,
  onSelectPhotoFile,
  onOpenRemovePhotoDialog,
}) => {
  const fileInputRef = useRef(null);

  const locationSummary = defaultAddress
    ? `Default: ${defaultAddress.city}, ${defaultAddress.province}`
    : 'Default location not set';

  return (
    <Paper
      elevation={0}
      sx={{
        ...customerSurfaceCardSx,
        p: { xs: 2.5, sm: 3, md: 3.5 },
        mb: 3,
      }}
    >
      <Box
        sx={{
          display: 'flex',
          flexDirection: { xs: 'column', sm: 'row' },
          alignItems: { xs: 'center', sm: 'center' },
          textAlign: { xs: 'center', sm: 'left' },
          gap: { xs: 2, sm: 2.5 },
          minWidth: 0,
        }}
      >
        <Box sx={{ position: 'relative', width: 80, height: 80, flexShrink: 0 }}>
          <Avatar
            src={avatarUrl}
            alt={user?.name || 'Customer'}
            onClick={() => fileInputRef.current?.click()}
            sx={{
              width: 80,
              height: 80,
              bgcolor: CUSTOMER_COLORS.navyTint,
              border: `2px solid ${CUSTOMER_COLORS.navy}`,
              cursor: 'pointer',
              transition: 'opacity 0.2s ease',
              '&:hover': { opacity: 0.9 },
            }}
          />

          <Tooltip title={hasCustomPhoto ? 'Change Profile Photo' : 'Upload Profile Photo'}>
            <IconButton
              component="label"
              size="small"
              aria-label={hasCustomPhoto ? 'Change profile photo' : 'Upload profile photo'}
              sx={{
                position: 'absolute',
                bottom: -2,
                right: -2,
                width: 30,
                height: 30,
                bgcolor: CUSTOMER_COLORS.navy,
                color: '#ffffff',
                border: '2px solid #ffffff',
                '&:hover': { bgcolor: CUSTOMER_COLORS.navyHover },
              }}
            >
              <input
                ref={fileInputRef}
                type="file"
                hidden
                accept="image/png, image/jpeg, image/jpg, image/webp"
                onChange={onSelectPhotoFile}
              />
              <i className="fi fi-rr-camera" style={{ fontSize: '13px' }} />
            </IconButton>
          </Tooltip>
        </Box>

        <Box sx={{ minWidth: 0 }}>
          <Typography
            sx={{
              fontFamily: CUSTOMER_FONTS.heading,
              fontWeight: 800,
              fontSize: { xs: '1.15rem', sm: '1.3rem' },
              letterSpacing: '-0.01em',
              color: CUSTOMER_COLORS.inkPrimary,
              lineHeight: 1.25,
            }}
          >
            {user?.name || 'Valued Customer'}
          </Typography>

          <Typography
            sx={{
              fontFamily: CUSTOMER_FONTS.body,
              fontSize: '0.875rem',
              color: CUSTOMER_COLORS.inkBody,
              mt: 0.35,
              wordBreak: 'break-word',
            }}
          >
            {user?.email || ''}
          </Typography>

          <Box
            sx={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: { xs: 'center', sm: 'flex-start' },
              gap: 1.25,
              mt: 1.25,
            }}
          >
            <Box
              component="span"
              sx={{
                px: 1.25,
                py: 0.4,
                borderRadius: '6px',
                bgcolor: CUSTOMER_COLORS.surfaceMuted,
                color: CUSTOMER_COLORS.inkPrimary,
                fontFamily: CUSTOMER_FONTS.body,
                fontSize: '0.78rem',
                fontWeight: 600,
              }}
            >
              {addressCount} {addressCount === 1 ? 'Saved Location' : 'Saved Locations'}
            </Box>

            <Typography
              component="span"
              sx={{
                fontFamily: CUSTOMER_FONTS.body,
                fontSize: '0.8rem',
                color: CUSTOMER_COLORS.inkMuted,
                fontWeight: 500,
              }}
            >
              {locationSummary}
            </Typography>

            {hasCustomPhoto && (
              <Button
                size="small"
                onClick={onOpenRemovePhotoDialog}
                sx={{
                  textTransform: 'none',
                  fontFamily: CUSTOMER_FONTS.heading,
                  fontWeight: 700,
                  fontSize: '0.78rem',
                  color: CUSTOMER_COLORS.dangerText,
                  minWidth: 'auto',
                  px: 1,
                  py: 0.25,
                  borderRadius: '6px',
                  '&:hover': { bgcolor: CUSTOMER_COLORS.dangerBg },
                }}
              >
                Reset Default Photo
              </Button>
            )}
          </Box>
        </Box>
      </Box>
    </Paper>
  );
};

export default ProfileIdentityBanner;
