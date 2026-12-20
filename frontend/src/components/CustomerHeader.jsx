import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { AppBar, Box, Button, IconButton, Toolbar, Typography } from '@mui/material';
import { Headset, Menu as MenuIcon } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSalesSupportPresence } from '../hooks/useSalesSupportPresence';
import { openCustomerSupport } from '../utils/supportEvents';
import {
  CustomCustomerHomeIcon,
  CustomCustomerCatalogIcon,
  CustomOrdersIcon,
  CustomCoilInventoryIcon,
} from './icons';
import CustomerMobileNavDrawer from './customer/CustomerMobileNavDrawer';
import CustomerAccountMenu from './customer/CustomerAccountMenu';
import { CUSTOMER_COLORS, CUSTOMER_FONTS } from '../config/customerThemeTokens';

const NAV_LINKS = [
  { to: '/dashboard', label: 'Home', icon: CustomCustomerHomeIcon },
  { to: '/products', label: 'Products', icon: CustomCustomerCatalogIcon },
  { to: '/3d-customization', label: '3D Roof Customizer', icon: CustomCoilInventoryIcon },
  { to: '/orders', label: 'My Orders', icon: CustomOrdersIcon },
];

// Top navigation bar using Option B: Centered Segmented Capsule + Compact Right Utility
const CustomerHeader = () => {
  const { user, logout } = useAuth();
  const { isSalesOnline } = useSalesSupportPresence();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const handleOpenMobileMenu = () => setMobileDrawerOpen(true);
  const handleCloseMobileMenu = () => setMobileDrawerOpen(false);

  const handleSelectMobileRoute = (targetPath) => {
    setMobileDrawerOpen(false);
    navigate(targetPath);
  };

  const handleOpenSupportDesk = () => {
    setMobileDrawerOpen(false);
    openCustomerSupport();
  };

  const handleNavigateFromAccountMenu = (targetPath) => {
    navigate(targetPath);
  };

  const handleSignOutFromHeader = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <>
      <AppBar
        position="sticky"
        elevation={0}
        sx={{
          bgcolor: 'rgba(255, 255, 255, 0.97)',
          backdropFilter: 'blur(10px)',
          borderBottom: `1px solid ${CUSTOMER_COLORS.border}`,
          boxShadow: 'none',
          color: CUSTOMER_COLORS.inkPrimary,
          zIndex: 1100,
        }}
      >
        <Toolbar
          disableGutters
          sx={{
            width: '100%',
            maxWidth: 1360,
            mx: 'auto',
            minHeight: { xs: 62, md: 68 },
            px: { xs: 2, sm: 3, lg: 5 },
            py: '12px',
            display: 'grid',
            gridTemplateColumns: { xs: '1fr auto', md: '1fr auto 1fr' },
            alignItems: 'center',
            gap: 2,
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, justifySelf: 'start' }}>
            <IconButton
              onClick={handleOpenMobileMenu}
              size="medium"
              aria-label="Open mobile navigation menu"
              sx={{
                display: { xs: 'inline-flex', md: 'none' },
                color: CUSTOMER_COLORS.inkPrimary,
                p: 0.9,
                borderRadius: '8px',
                border: `1px solid ${CUSTOMER_COLORS.border}`,
                '&:hover': { bgcolor: CUSTOMER_COLORS.surfaceMuted },
              }}
            >
              <MenuIcon size={18} strokeWidth={2.1} aria-hidden="true" />
            </IconButton>

            <Box
              component={Link}
              to="/dashboard"
              sx={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'flex-start',
                gap: '2px',
                textDecoration: 'none',
              }}
            >
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  fontFamily: CUSTOMER_FONTS.heading,
                  fontWeight: 900,
                  fontSize: { xs: '18px', sm: '21px' },
                  letterSpacing: '0.7px',
                  lineHeight: 1,
                }}
              >
                <Box component="span" sx={{ color: CUSTOMER_COLORS.navy }}>
                  MEGA
                </Box>
                <Box component="span" sx={{ color: CUSTOMER_COLORS.inkPrimary }}>
                  PACIFIC
                </Box>
              </Box>
              <Typography
                sx={{
                  color: CUSTOMER_COLORS.inkMuted,
                  fontSize: { xs: '8px', sm: '8.5px' },
                  fontWeight: 700,
                  letterSpacing: '1.8px',
                  fontFamily: CUSTOMER_FONTS.heading,
                  lineHeight: 1,
                }}
              >
                METAL AND STEEL CORP
              </Typography>
            </Box>
          </Box>

          <Box
            component="nav"
            aria-label="Primary Customer Navigation"
            sx={{
              display: { xs: 'none', md: 'inline-flex' },
              alignItems: 'center',
              gap: '4px',
              p: '4px',
              borderRadius: '999px',
              bgcolor: CUSTOMER_COLORS.surfaceMuted,
              border: `1px solid ${CUSTOMER_COLORS.border}`,
              justifySelf: 'center',
            }}
          >
            {NAV_LINKS.map((link) => {
              const isActive =
                link.to === '/dashboard'
                  ? location.pathname === '/' || location.pathname === '/dashboard'
                  : link.to === '/orders'
                    ? location.pathname.startsWith('/orders') || location.pathname.startsWith('/order/')
                    : location.pathname.startsWith(link.to);

              return (
                <Button
                  key={link.to}
                  component={Link}
                  to={link.to}
                  disableRipple
                  sx={{
                    px: { md: '14px', lg: '18px' },
                    py: '7px',
                    minWidth: 'auto',
                    whiteSpace: 'nowrap',
                    borderRadius: '999px',
                    fontFamily: CUSTOMER_FONTS.body,
                    fontSize: '13.5px',
                    lineHeight: 1.25,
                    textTransform: 'none',
                    fontWeight: isActive ? 700 : 500,
                    color: isActive ? CUSTOMER_COLORS.navy : CUSTOMER_COLORS.inkBody,
                    bgcolor: isActive ? CUSTOMER_COLORS.surface : 'transparent',
                    border: isActive ? `1px solid ${CUSTOMER_COLORS.borderStrong}` : '1px solid transparent',
                    boxShadow: isActive ? '0 1px 2px rgba(15, 23, 42, 0.06)' : 'none',
                    transition: 'background-color 0.16s ease, color 0.16s ease',
                    '&:hover': {
                      bgcolor: isActive ? CUSTOMER_COLORS.surface : 'rgba(255, 255, 255, 0.65)',
                      color: isActive ? CUSTOMER_COLORS.navy : CUSTOMER_COLORS.inkPrimary,
                      boxShadow: isActive ? '0 1px 2px rgba(15, 23, 42, 0.06)' : 'none',
                    },
                  }}
                >
                  {link.label}
                </Button>
              );
            })}
          </Box>

          <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 1, sm: 1.25 }, justifySelf: 'end' }}>
            <Box
              component="button"
              type="button"
              onClick={handleOpenSupportDesk}
              aria-label="Open customer support desk"
              sx={{
                height: 36,
                display: { xs: 'none', sm: 'inline-flex' },
                alignItems: 'center',
                gap: '7px',
                px: '12px',
                borderRadius: '8px',
                border: '1px solid transparent',
                bgcolor: 'transparent',
                color: CUSTOMER_COLORS.inkBody,
                cursor: 'pointer',
                fontFamily: CUSTOMER_FONTS.body,
                fontWeight: 600,
                fontSize: '13px',
                whiteSpace: 'nowrap',
                transition: 'background-color 0.16s ease, border-color 0.16s ease, color 0.16s ease',
                '&:hover': {
                  bgcolor: CUSTOMER_COLORS.navyTint,
                  borderColor: CUSTOMER_COLORS.navyTintBorder,
                  color: CUSTOMER_COLORS.navy,
                },
              }}
            >
              <Headset size={15} strokeWidth={2.1} color={CUSTOMER_COLORS.navy} aria-hidden="true" />
              <span>Support</span>
              <Box
                component="span"
                sx={{
                  width: 7,
                  height: 7,
                  borderRadius: '50%',
                  bgcolor: isSalesOnline ? '#22c55e' : '#94a3b8',
                  flexShrink: 0,
                }}
              />
            </Box>

            <CustomerAccountMenu
              user={user}
              onNavigate={handleNavigateFromAccountMenu}
              onLogout={handleSignOutFromHeader}
            />
          </Box>
        </Toolbar>
      </AppBar>

      <CustomerMobileNavDrawer
        open={mobileDrawerOpen}
        user={user}
        navLinks={NAV_LINKS}
        currentPathname={location.pathname}
        isSalesOnline={isSalesOnline}
        onCloseDrawer={handleCloseMobileMenu}
        onSelectNavRoute={handleSelectMobileRoute}
        onOpenSupportDesk={handleOpenSupportDesk}
      />
    </>
  );
};

export default CustomerHeader;
