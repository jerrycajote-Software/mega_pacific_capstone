import React, { useRef } from 'react';
import { Avatar, Box, Button, Typography } from '@mui/material';
import { CUSTOMER_COLORS, CUSTOMER_FONTS } from '../../config/customerThemeTokens';

// Top identity header row rendered directly on the open white profile page between hairline dividers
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
    : 'No default delivery address set';

  return (
    <Box
      sx={{
        px: 0,
        py: { xs: 2.5, sm: 3 },
        borderTop: `1px solid ${CUSTOMER_COLORS.border}`,
        borderBottom: `1px solid ${CUSTOMER_COLORS.border}`,
        display: 'flex',
        flexDirection: { xs: 'column', sm: 'row' },
        alignItems: { xs: 'flex-start', sm: 'center' },
        justifyContent: 'space-between',
        gap: 2.5,
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2.25, minWidth: 0 }}>
        <input
          ref={fileInputRef}
          type="file"
          hidden
          accept="image/png, image/jpeg, image/jpg, image/webp"
          onChange={onSelectPhotoFile}
        />

        <Avatar
          src={avatarUrl}
          alt={user?.name || 'Customer'}
          onClick={() => fileInputRef.current?.click()}
          sx={{
            width: 68,
            height: 68,
            flexShrink: 0,
            bgcolor: CUSTOMER_COLORS.navyTint,
            border: `1px solid ${CUSTOMER_COLORS.borderStrong}`,
            cursor: 'pointer',
            transition: 'opacity 0.15s ease',
            '&:hover': { opacity: 0.88 },
          }}
        />

        <Box sx={{ minWidth: 0 }}>
          <Typography
            sx={{
              fontFamily: CUSTOMER_FONTS.heading,
              fontWeight: 800,
              fontSize: { xs: '1.15rem', sm: '1.28rem' },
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
              fontSize: '0.86rem',
              color: CUSTOMER_COLORS.inkBody,
              mt: 0.25,
              wordBreak: 'break-word',
            }}
          >
            {user?.email || ''}
          </Typography>

          <Typography
            sx={{
              fontFamily: CUSTOMER_FONTS.body,
              fontSize: '0.8rem',
              color: CUSTOMER_COLORS.inkMuted,
              mt: 0.5,
              fontWeight: 500,
            }}
          >
            {addressCount} {addressCount === 1 ? 'Saved Location' : 'Saved Locations'} · {locationSummary}
          </Typography>
        </Box>
      </Box>

      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexShrink: 0, flexWrap: 'wrap' }}>
        <Button
          size="small"
          variant="outlined"
          onClick={() => fileInputRef.current?.click()}
          sx={{
            textTransform: 'none',
            fontFamily: CUSTOMER_FONTS.heading,
            fontWeight: 700,
            fontSize: '0.8rem',
            color: CUSTOMER_COLORS.inkPrimary,
            borderColor: CUSTOMER_COLORS.borderStrong,
            borderRadius: '8px',
            px: 2,
            minHeight: 36,
            '&:hover': {
              borderColor: CUSTOMER_COLORS.navy,
              color: CUSTOMER_COLORS.navy,
              bgcolor: '#f8fafc',
            },
          }}
        >
          {hasCustomPhoto ? 'Change Profile Photo' : 'Upload Profile Photo'}
        </Button>

        {hasCustomPhoto && (
          <Button
            size="small"
            variant="text"
            onClick={onOpenRemovePhotoDialog}
            sx={{
              textTransform: 'none',
              fontFamily: CUSTOMER_FONTS.heading,
              fontWeight: 700,
              fontSize: '0.8rem',
              color: CUSTOMER_COLORS.dangerText,
              borderRadius: '8px',
              px: 1.25,
              minHeight: 36,
              '&:hover': { bgcolor: CUSTOMER_COLORS.dangerBg },
            }}
          >
            Reset Default Photo
          </Button>
        )}
      </Box>
    </Box>
  );
};

export default ProfileIdentityBanner;
