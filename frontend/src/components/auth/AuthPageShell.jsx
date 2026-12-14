import React from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Box, Typography } from '@mui/material';

// Brand wordmark that links back to the customer sign-in page
const AuthBrandWordmark = () => (
  <Box
    component={RouterLink}
    to="/login"
    aria-label="Mega Pacific Metal and Steel Corp"
    sx={{ display: 'flex', flexDirection: 'column', gap: '2px', textDecoration: 'none' }}
  >
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        fontFamily: '"Montserrat", sans-serif',
        fontWeight: 900,
        fontSize: { xs: '19px', sm: '22px' },
        letterSpacing: '0.8px',
        lineHeight: 1,
      }}
    >
      <Box component="span" sx={{ color: '#1e3a8a' }}>MEGA</Box>
      <Box component="span" sx={{ color: '#0f172a' }}>PACIFIC</Box>
    </Box>
    <Typography
      sx={{
        fontFamily: '"Montserrat", sans-serif',
        fontWeight: 700,
        fontSize: '9px',
        letterSpacing: '1.9px',
        color: '#64748b',
        lineHeight: 1,
      }}
    >
      METAL AND STEEL CORP
    </Typography>
  </Box>
);

// Centered light page used by the Customer Login and Registration screens
const AuthPageShell = ({
  promptText,
  actionLabel,
  actionTo,
  sheetMaxWidth = 460,
  children,
}) => (
  <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', bgcolor: '#f8fafc' }}>
    <Box
      component="header"
      sx={{
        bgcolor: '#ffffff',
        borderBottom: '1px solid #e2e8f0',
        px: { xs: 2, sm: 4, lg: '80px' },
        py: '16px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 2,
      }}
    >
      <AuthBrandWordmark />

      <Box sx={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
        <Typography
          sx={{
            display: { xs: 'none', sm: 'block' },
            fontFamily: '"Inter", sans-serif',
            fontSize: '13px',
            color: '#475569',
          }}
        >
          {promptText}
        </Typography>
        <Box
          component={RouterLink}
          to={actionTo}
          sx={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px',
            textDecoration: 'none',
            fontFamily: '"Montserrat", sans-serif',
            fontWeight: 700,
            fontSize: '13px',
            color: '#1e3a8a',
            '&:hover': { textDecoration: 'underline' },
          }}
        >
          {actionLabel}
          <Box
            component="img"
            src="/assets/figma-home/icon-chevron-right.svg"
            alt=""
            aria-hidden="true"
            sx={{ width: 14, height: 14, display: 'block' }}
          />
        </Box>
      </Box>
    </Box>

    <Box
      component="main"
      sx={{
        flex: 1,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        px: { xs: 2, sm: 3 },
        py: { xs: 3, sm: 5 },
      }}
    >
      <Box
        sx={{
          width: '100%',
          maxWidth: sheetMaxWidth,
          bgcolor: '#ffffff',
          border: '1px solid #e2e8f0',
          borderRadius: '12px',
          p: { xs: 3, sm: '40px' },
        }}
      >
        {children}
      </Box>
    </Box>

    <Box
      component="footer"
      sx={{
        px: { xs: 2, sm: 4, lg: '80px' },
        pt: '18px',
        pb: '22px',
        display: 'flex',
        flexDirection: { xs: 'column', sm: 'row' },
        alignItems: { xs: 'flex-start', sm: 'center' },
        justifyContent: 'space-between',
        gap: 1,
      }}
    >
      <Typography sx={{ fontFamily: '"Inter", sans-serif', fontSize: '12px', color: '#64748b' }}>
        © {new Date().getFullYear()} Mega Pacific Metal and Steel Corporation · Imus City, Cavite
      </Typography>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        {[
          { label: 'Terms & Conditions', to: '/terms' },
          { label: 'Privacy Policy', to: '/privacy' },
        ].map((item, index) => (
          <React.Fragment key={item.to}>
            {index > 0 && (
              <Typography component="span" sx={{ color: '#94a3b8', fontSize: '12px' }}>·</Typography>
            )}
            <Box
              component={RouterLink}
              to={item.to}
              sx={{
                fontFamily: '"Inter", sans-serif',
                fontWeight: 500,
                fontSize: '12px',
                color: '#64748b',
                textDecoration: 'none',
                '&:hover': { color: '#1e3a8a', textDecoration: 'underline' },
              }}
            >
              {item.label}
            </Box>
          </React.Fragment>
        ))}
      </Box>
    </Box>
  </Box>
);

export default AuthPageShell;
