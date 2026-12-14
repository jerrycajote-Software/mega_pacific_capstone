import React, { useState } from 'react';
import {
  Avatar,
  Box,
  Divider,
  Menu,
  MenuItem,
  Typography,
} from '@mui/material';
import { ChevronDown, ChevronRight } from 'lucide-react';
import LogoutConfirmModal from '../LogoutConfirmModal';
import { CUSTOMER_COLORS, CUSTOMER_FONTS } from '../../config/customerThemeTokens';

const getInitials = (name) => {
  if (!name || typeof name !== 'string') return 'MP';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'MP';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

// Compact rounded-square account chip and dropdown menu in the customer header
const CustomerAccountMenu = ({ user, onNavigate, onLogout }) => {
  const [menuAnchorEl, setMenuAnchorEl] = useState(null);
  const [isSignOutModalOpen, setIsSignOutModalOpen] = useState(false);

  const isMenuOpen = Boolean(menuAnchorEl);
  const hasCustomAvatar = Boolean(
    user?.avatarUrl && !String(user.avatarUrl).includes('default-profile.png')
  );

  const handleOpenAccountMenu = (event) => {
    setMenuAnchorEl(event.currentTarget);
  };

  const handleCloseAccountMenu = () => {
    setMenuAnchorEl(null);
  };

  const handleSelectMenuRoute = (targetPath) => {
    handleCloseAccountMenu();
    onNavigate?.(targetPath);
  };

  const handleOpenSignOutFromMenu = () => {
    handleCloseAccountMenu();
    setIsSignOutModalOpen(true);
  };

  const handleCloseSignOutModal = () => {
    setIsSignOutModalOpen(false);
  };

  const handleConfirmSignOut = async () => {
    setIsSignOutModalOpen(false);
    await onLogout?.();
  };

  return (
    <>
      <Box
        component="button"
        type="button"
        onClick={handleOpenAccountMenu}
        aria-label="Open customer account menu"
        aria-haspopup="menu"
        aria-expanded={isMenuOpen}
        sx={{
          height: 38,
          display: 'inline-flex',
          alignItems: 'center',
          gap: '9px',
          pl: '6px',
          pr: { xs: '6px', sm: '12px' },
          borderRadius: '10px',
          border: '1px solid',
          borderColor: isMenuOpen ? CUSTOMER_COLORS.navy : CUSTOMER_COLORS.border,
          bgcolor: isMenuOpen ? CUSTOMER_COLORS.navyTint : CUSTOMER_COLORS.pageBg,
          color: CUSTOMER_COLORS.inkPrimary,
          cursor: 'pointer',
          transition: 'background-color 0.16s ease, border-color 0.16s ease',
          '&:hover': {
            bgcolor: CUSTOMER_COLORS.navyTint,
            borderColor: CUSTOMER_COLORS.navyTintBorder,
          },
        }}
      >
        <Avatar
          src={hasCustomAvatar ? user.avatarUrl : undefined}
          alt={user?.name || 'Customer'}
          sx={{
            width: 26,
            height: 26,
            bgcolor: CUSTOMER_COLORS.navy,
            color: '#ffffff',
            fontFamily: CUSTOMER_FONTS.heading,
            fontWeight: 700,
            fontSize: '10.5px',
          }}
        >
          {getInitials(user?.name)}
        </Avatar>

        <Typography
          sx={{
            display: { xs: 'none', sm: 'block' },
            maxWidth: 136,
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            fontFamily: CUSTOMER_FONTS.body,
            fontWeight: 600,
            fontSize: '13px',
            color: CUSTOMER_COLORS.inkPrimary,
          }}
        >
          {user?.name || 'Customer'}
        </Typography>

        <Box
          component="span"
          sx={{
            display: { xs: 'none', sm: 'inline-flex' },
            color: CUSTOMER_COLORS.inkMuted,
            transform: isMenuOpen ? 'rotate(180deg)' : 'rotate(0deg)',
            transition: 'transform 0.16s ease',
          }}
        >
          <ChevronDown size={14} strokeWidth={2.2} aria-hidden="true" />
        </Box>
      </Box>

      <Menu
        anchorEl={menuAnchorEl}
        open={isMenuOpen}
        onClose={handleCloseAccountMenu}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{
          paper: {
            elevation: 0,
            sx: {
              mt: 1,
              minWidth: 224,
              borderRadius: '12px',
              border: `1px solid ${CUSTOMER_COLORS.border}`,
              boxShadow: '0 14px 32px rgba(15, 23, 42, 0.12)',
              bgcolor: CUSTOMER_COLORS.surface,
              p: 0.75,
            },
          },
        }}
      >
        <Box sx={{ px: 1.5, py: 1 }}>
          <Typography
            noWrap
            sx={{
              fontFamily: CUSTOMER_FONTS.heading,
              fontWeight: 800,
              fontSize: '0.84rem',
              color: CUSTOMER_COLORS.inkPrimary,
            }}
          >
            {user?.name || 'Customer'}
          </Typography>
          <Typography
            noWrap
            sx={{
              fontFamily: CUSTOMER_FONTS.body,
              fontSize: '0.74rem',
              color: CUSTOMER_COLORS.inkMuted,
              mt: 0.15,
            }}
          >
            {user?.email || 'Mega Pacific Customer'}
          </Typography>
        </Box>

        <Divider sx={{ my: 0.5, borderColor: CUSTOMER_COLORS.border }} />

        <MenuItem
          onClick={() => handleSelectMenuRoute('/profile')}
          sx={{
            borderRadius: '8px',
            px: 1.5,
            py: 1,
            display: 'flex',
            justifyContent: 'space-between',
            fontFamily: CUSTOMER_FONTS.body,
            fontSize: '0.84rem',
            fontWeight: 600,
            color: CUSTOMER_COLORS.inkPrimary,
            '&:hover': { bgcolor: CUSTOMER_COLORS.navyTint, color: CUSTOMER_COLORS.navy },
          }}
        >
          <span>My Profile</span>
          <ChevronRight size={14} strokeWidth={2.2} />
        </MenuItem>

        <Divider sx={{ my: 0.5, borderColor: CUSTOMER_COLORS.border }} />

        <MenuItem
          onClick={handleOpenSignOutFromMenu}
          sx={{
            borderRadius: '8px',
            px: 1.5,
            py: 1,
            fontFamily: CUSTOMER_FONTS.heading,
            fontSize: '0.82rem',
            fontWeight: 700,
            color: CUSTOMER_COLORS.dangerText,
            '&:hover': { bgcolor: CUSTOMER_COLORS.dangerBg },
          }}
        >
          Sign Out
        </MenuItem>
      </Menu>

      {isSignOutModalOpen && (
        <LogoutConfirmModal
          onClose={handleCloseSignOutModal}
          onConfirm={handleConfirmSignOut}
        />
      )}
    </>
  );
};

export default CustomerAccountMenu;
