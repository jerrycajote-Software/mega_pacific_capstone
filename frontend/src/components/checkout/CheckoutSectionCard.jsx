import React from 'react';
import { Avatar, Box, Paper, Typography } from '@mui/material';

// Shared numbered section card used across the left checkout column
const CheckoutSectionCard = ({ stepNumber, title, subtitle, action, children }) => {
  return (
    <Paper
      elevation={0}
      sx={{
        p: { xs: 2.5, md: 3 },
        borderRadius: 3.5,
        border: '1px solid',
        borderColor: 'divider',
        bgcolor: 'background.paper',
      }}
    >
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: { xs: 'flex-start', sm: 'center' },
          flexWrap: 'wrap',
          gap: 1.5,
          mb: 2.5,
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0 }}>
          <Avatar
            sx={{
              bgcolor: 'primary.main',
              color: '#ffffff',
              width: 32,
              height: 32,
              fontWeight: 800,
              fontSize: '0.88rem',
              flexShrink: 0,
            }}
          >
            {stepNumber}
          </Avatar>
          <Box sx={{ minWidth: 0 }}>
            <Typography
              variant="h6"
              fontWeight={800}
              sx={{ letterSpacing: '-0.01em', fontSize: { xs: '1.05rem', md: '1.15rem' }, lineHeight: 1.25 }}
            >
              {title}
            </Typography>
            {subtitle && (
              <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.82rem', mt: 0.25 }}>
                {subtitle}
              </Typography>
            )}
          </Box>
        </Box>

        {action && <Box sx={{ flexShrink: 0 }}>{action}</Box>}
      </Box>

      {children}
    </Paper>
  );
};

export default CheckoutSectionCard;
