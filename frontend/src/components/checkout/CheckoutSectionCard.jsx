import React from 'react';
import { Box, Paper, Typography } from '@mui/material';
import { CUSTOMER_COLORS, CUSTOMER_FONTS, customerSurfaceCardSx } from '../../config/customerThemeTokens';

// Section wrapper supporting either standalone card or hairline-divided unified sheet mode
const CheckoutSectionCard = ({ title, subtitle, action, embedded = false, children }) => {
  const content = (
    <>
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 1.5,
          mb: 2,
        }}
      >
        <Box sx={{ minWidth: 0 }}>
          <Typography
            component="h2"
            sx={{
              fontFamily: CUSTOMER_FONTS.heading,
              fontWeight: 800,
              letterSpacing: '-0.015em',
              color: CUSTOMER_COLORS.inkPrimary,
              fontSize: { xs: '1rem', md: '1.08rem' },
              lineHeight: 1.25,
            }}
          >
            {title}
          </Typography>
          {subtitle && (
            <Typography
              sx={{
                fontFamily: CUSTOMER_FONTS.body,
                color: CUSTOMER_COLORS.inkMuted,
                fontSize: '13px',
                mt: 0.25,
              }}
            >
              {subtitle}
            </Typography>
          )}
        </Box>

        {action && <Box sx={{ flexShrink: 0 }}>{action}</Box>}
      </Box>

      {children}
    </>
  );

  if (embedded) {
    return <Box sx={{ p: { xs: 2.25, md: 3 } }}>{content}</Box>;
  }

  return (
    <Paper
      elevation={0}
      sx={{
        ...customerSurfaceCardSx,
        p: { xs: 2.25, md: 3 },
      }}
    >
      {content}
    </Paper>
  );
};

export default CheckoutSectionCard;
