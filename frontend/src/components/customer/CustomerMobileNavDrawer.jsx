import React from 'react';
import { Link } from 'react-router-dom';
import {
  Avatar,
  Box,
  Chip,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Typography,
} from '@mui/material';
import { Headset, X } from 'lucide-react';

const getInitials = (name) => {
  if (!name || typeof name !== 'string') return 'MP';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'MP';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

// Mobile slide-out navigation drawer for the Customer Portal
const CustomerMobileNavDrawer = ({
  open,
  user,
  navLinks,
  currentPathname,
  isSalesOnline = false,
  onCloseDrawer,
  onSelectNavRoute,
  onOpenSupportDesk,
}) => {
  const hasCustomAvatar = Boolean(
    user?.avatarUrl && !String(user.avatarUrl).includes('default-profile.png')
  );

  return (
    <Drawer
      anchor="left"
      open={open}
      onClose={onCloseDrawer}
      PaperProps={{
        sx: {
          width: 288,
          bgcolor: '#ffffff',
          p: 2.25,
          display: 'flex',
          flexDirection: 'column',
        },
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2.25 }}>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              fontFamily: '"Roboto", sans-serif',
              fontWeight: 900,
              fontSize: '19px',
              letterSpacing: '0.8px',
              lineHeight: 1,
            }}
          >
            <Box component="span" sx={{ color: '#1e3a8a' }}>
              MEGA
            </Box>
            <Box component="span" sx={{ color: '#0f172a' }}>
              PACIFIC
            </Box>
          </Box>
          <Typography
            sx={{
              fontFamily: '"Roboto", sans-serif',
              fontWeight: 700,
              fontSize: '8.5px',
              letterSpacing: '1.8px',
              color: '#64748b',
              lineHeight: 1,
            }}
          >
            METAL AND STEEL CORP
          </Typography>
        </Box>
        <IconButton
          size="small"
          onClick={onCloseDrawer}
          aria-label="Close navigation menu"
          sx={{ color: '#475569' }}
        >
          <X size={16} strokeWidth={2} />
        </IconButton>
      </Box>

      <Box
        component={Link}
        to="/profile"
        onClick={onCloseDrawer}
        sx={{
          p: 1.5,
          mb: 2,
          borderRadius: '10px',
          bgcolor: '#f8fafc',
          border: '1px solid #e2e8f0',
          display: 'flex',
          alignItems: 'center',
          gap: 1.5,
          textDecoration: 'none',
          color: '#0f172a',
          transition: 'background-color 0.18s ease, border-color 0.18s ease',
          '&:hover': {
            bgcolor: '#eff6ff',
            borderColor: '#bfdbfe',
          },
        }}
      >
        <Avatar
          src={hasCustomAvatar ? user.avatarUrl : undefined}
          alt={user?.name || 'Customer'}
          sx={{
            width: 38,
            height: 38,
            bgcolor: '#1e3a8a',
            color: '#ffffff',
            fontFamily: '"Roboto", sans-serif',
            fontWeight: 700,
            fontSize: '0.8rem',
          }}
        >
          {getInitials(user?.name)}
        </Avatar>
        <Box sx={{ minWidth: 0, flex: 1 }}>
          <Typography sx={{ fontFamily: '"Roboto", sans-serif', fontWeight: 600, fontSize: '0.88rem' }} noWrap>
            {user?.name || 'Customer'}
          </Typography>
          <Typography sx={{ fontFamily: '"Roboto", sans-serif', fontSize: '0.75rem', color: '#64748b' }} noWrap>
            {user?.email || 'Manage account profile'}
          </Typography>
        </Box>
      </Box>

      <Divider sx={{ mb: 1.5, borderColor: '#e2e8f0' }} />

      <List sx={{ p: 0, flexGrow: 1 }}>
        {navLinks.map((link) => {
          const isActive =
            link.to === '/dashboard'
              ? currentPathname === '/' || currentPathname === '/dashboard'
              : currentPathname.startsWith(link.to);
          const IconComponent = link.icon;

          return (
            <ListItem key={link.to} disablePadding sx={{ mb: 0.5 }}>
              <ListItemButton
                onClick={() => onSelectNavRoute(link.to)}
                sx={{
                  borderRadius: '8px',
                  py: 1,
                  bgcolor: isActive ? '#eff6ff' : 'transparent',
                  color: isActive ? '#1e3a8a' : '#334155',
                  '&:hover': {
                    bgcolor: isActive ? '#dbeafe' : '#f8fafc',
                    color: '#1e3a8a',
                  },
                }}
              >
                {IconComponent && (
                  <ListItemIcon sx={{ minWidth: 34, color: 'inherit' }}>
                    <IconComponent size={19} isActive={isActive} />
                  </ListItemIcon>
                )}
                <ListItemText
                  primary={link.label}
                  primaryTypographyProps={{
                    fontFamily: '"Roboto", sans-serif',
                    fontWeight: isActive ? 600 : 500,
                    fontSize: '0.9rem',
                  }}
                />
              </ListItemButton>
            </ListItem>
          );
        })}

        <ListItem disablePadding sx={{ mt: 1 }}>
          <ListItemButton
            onClick={onOpenSupportDesk}
            sx={{
              borderRadius: '8px',
              py: 1,
              bgcolor: '#f1f5f9',
              color: '#0f172a',
              '&:hover': { bgcolor: '#e2e8f0' },
            }}
          >
            <ListItemIcon sx={{ minWidth: 34, color: '#1e3a8a' }}>
              <Headset size={18} strokeWidth={2.1} aria-hidden="true" />
            </ListItemIcon>
            <ListItemText
              primary={
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Typography sx={{ fontFamily: '"Roboto", sans-serif', fontSize: '0.88rem', fontWeight: 600 }}>
                    Support Desk
                  </Typography>
                  <Chip
                    label={isSalesOnline ? 'Online' : 'Offline'}
                    size="small"
                    sx={{
                      height: 18,
                      fontSize: '0.64rem',
                      bgcolor: isSalesOnline ? '#dcfce7' : '#f1f5f9',
                      color: isSalesOnline ? '#15803d' : '#64748b',
                      fontWeight: 700,
                    }}
                  />
                </Box>
              }
            />
          </ListItemButton>
        </ListItem>
      </List>
    </Drawer>
  );
};

export default CustomerMobileNavDrawer;
