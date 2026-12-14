import React from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Box, Typography } from '@mui/material';

const CAPABILITY_ITEMS = [
  { label: 'Automatic portal routing by role', dotColor: '#3b82f6' },
  { label: 'New device 6-digit email verification', dotColor: '#38bdf8' },
  { label: 'Self-service staff password recovery', dotColor: '#f59e0b' },
];

// Compact Bento dual-pane layout shared by the unified Business Portal login and password recovery pages
const StaffAuthShell = ({ cardMaxWidth = 920, children }) => (
  <Box
    sx={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      bgcolor: '#e8edf5',
      px: { xs: 2, sm: 3, md: 4 },
      py: { xs: 3, sm: 5 },
    }}
  >
    <Box
      sx={{
        width: '100%',
        maxWidth: cardMaxWidth,
        bgcolor: '#ffffff',
        border: '1px solid #e2e8f0',
        borderRadius: '16px',
        boxShadow: '0 24px 60px -15px rgba(15, 23, 42, 0.14)',
        overflow: 'hidden',
        display: 'grid',
        gridTemplateColumns: { xs: '1fr', md: '5fr 7fr' },
      }}
    >
      {/* Left architectural brand and operations pane */}
      <Box
        sx={{
          position: 'relative',
          bgcolor: '#0f172a',
          color: '#ffffff',
          p: { xs: 3, sm: 4, md: '38px' },
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: { xs: 2, md: 4 },
          overflow: 'hidden',
        }}
      >
        <Box
          component="svg"
          aria-hidden="true"
          preserveAspectRatio="none"
          viewBox="0 0 400 600"
          sx={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            pointerEvents: 'none',
            opacity: 0.07,
          }}
        >
          <defs>
            <pattern id="staff-bento-steel-grid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M0 40 L20 0 L40 40" fill="none" stroke="#93c5fd" strokeWidth="1.2" />
            </pattern>
          </defs>
          <rect width="400" height="600" fill="url(#staff-bento-steel-grid)" />
        </Box>

        <Box
          component={RouterLink}
          to="/staff/login"
          aria-label="Mega Pacific Metal and Steel Corp"
          sx={{
            position: 'relative',
            zIndex: 1,
            display: 'inline-flex',
            flexDirection: 'column',
            gap: '4px',
            textDecoration: 'none',
            width: 'fit-content',
          }}
        >
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              fontFamily: '"Montserrat", sans-serif',
              fontWeight: 900,
              fontSize: { xs: '19px', sm: '21px' },
              letterSpacing: '0.8px',
              lineHeight: 1,
            }}
          >
            <Box component="span" sx={{ color: '#60a5fa' }}>MEGA</Box>
            <Box component="span" sx={{ color: '#ffffff' }}>PACIFIC</Box>
          </Box>
          <Typography
            sx={{
              fontFamily: '"Montserrat", sans-serif',
              fontWeight: 700,
              fontSize: '9.5px',
              letterSpacing: '2px',
              color: '#cbd5e1',
              lineHeight: 1,
            }}
          >
            METAL AND STEEL CORP
          </Typography>
        </Box>

        <Box
          sx={{
            position: 'relative',
            zIndex: 1,
            display: { xs: 'none', md: 'flex' },
            flexDirection: 'column',
            gap: '16px',
            my: 'auto',
          }}
        >
          <Typography
            component="h2"
            sx={{
              fontFamily: '"Montserrat", sans-serif',
              fontWeight: 700,
              fontSize: '20px',
              lineHeight: 1.35,
              color: '#ffffff',
            }}
          >
            Mega Pacific Business Operations
          </Typography>
          <Typography
            sx={{
              fontFamily: '"Inter", sans-serif',
              fontSize: '13px',
              lineHeight: 1.6,
              color: '#cbd5e1',
            }}
          >
            Unified access for Sales, Finance, Logistic, Owner, and Admin accounts.
          </Typography>

          <Box sx={{ display: 'flex', flexDirection: 'column', gap: '10px', pt: '6px' }}>
            {CAPABILITY_ITEMS.map((item) => (
              <Box
                key={item.label}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  fontFamily: '"Inter", sans-serif',
                  fontSize: '12.5px',
                  color: '#e2e8f0',
                }}
              >
                <Box
                  component="span"
                  sx={{
                    width: 8,
                    height: 8,
                    borderRadius: '50%',
                    bgcolor: item.dotColor,
                    flexShrink: 0,
                  }}
                />
                {item.label}
              </Box>
            ))}
          </Box>
        </Box>

        <Box
          sx={{
            position: 'relative',
            zIndex: 1,
            display: { xs: 'none', md: 'block' },
            pt: '16px',
            borderTop: '1px solid #1e293b',
          }}
        >
          <Typography sx={{ fontFamily: '"Inter", sans-serif', fontSize: '12px', color: '#94a3b8' }}>
            Imus City, Cavite · Operations Plant
          </Typography>
        </Box>
      </Box>

      {/* Right light form pane */}
      <Box
        component="main"
        sx={{
          bgcolor: '#ffffff',
          p: { xs: 3, sm: 4.5, md: '44px 48px' },
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
        }}
      >
        {children}
      </Box>
    </Box>
  </Box>
);

export default StaffAuthShell;
