import React from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Box, Typography } from '@mui/material';


// Open white canvas layout shared by the Business Portal login and password recovery pages
const StaffAuthShell = ({ cardMaxWidth = 460, children }) => (
  <Box
    sx={{
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column',
      bgcolor: '#ffffff',
    }}
  >
    {/* Minimal top header with brand wordmark and portal label */}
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
      <Box
        component={RouterLink}
        to="/staff/login"
        aria-label="Mega Pacific Metal and Steel Corp"
        sx={{
          display: 'flex',
          flexDirection: 'column',
          gap: '2px',
          textDecoration: 'none',
        }}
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

      <Typography
        sx={{
          fontFamily: '"Inter", sans-serif',
          fontWeight: 600,
          fontSize: '13px',
          color: '#475569',
          whiteSpace: 'nowrap',
        }}
      >
        Business Portal
      </Typography>
    </Box>

    {/* Centered open form column with no card container */}
    <Box
      component="main"
      sx={{
        flex: 1,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        px: { xs: 2.5, sm: 3 },
        py: { xs: 4, sm: 6 },
      }}
    >
      <Box
        sx={{
          width: '100%',
          maxWidth: cardMaxWidth,
        }}
      >
        {children}
      </Box>
    </Box>

    {/* Minimal bottom footer separated by a hairline divider */}
    <Box
      component="footer"
      sx={{
        borderTop: '1px solid #e2e8f0',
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
        © {new Date().getFullYear()} Mega Pacific Metal and Steel Corporation
      </Typography>
      <Typography sx={{ fontFamily: '"Inter", sans-serif', fontWeight: 500, fontSize: '12px', color: '#64748b' }}>
        Imus City, Cavite · Operations Plant
      </Typography>
    </Box>
  </Box>
);

export default StaffAuthShell;
