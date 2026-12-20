import React from 'react';
import { Box, Typography } from '@mui/material';
import { ChevronRight } from 'lucide-react';
import { CUSTOMER_COLORS, CUSTOMER_FONTS } from '../../config/customerThemeTokens';

// Top checkout header with catalog exit breadcrumb and page title
const CheckoutPageHeader = ({ onRequestExitCheckout }) => {
  return (
    <Box sx={{ mb: 2 }}>
      <Box
        component="nav"
        aria-label="Checkout breadcrumb"
        sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 1, flexWrap: 'wrap' }}
      >
        <Box
          component="button"
          type="button"
          onClick={onRequestExitCheckout}
          sx={{
            background: 'none',
            border: 'none',
            p: 0,
            cursor: 'pointer',
            color: CUSTOMER_COLORS.inkMuted,
            fontFamily: CUSTOMER_FONTS.body,
            fontWeight: 500,
            fontSize: '13.5px',
            textDecoration: 'none',
            '&:hover': { color: CUSTOMER_COLORS.navy, textDecoration: 'none' },
          }}
        >
          Products
        </Box>
        <ChevronRight size={15} strokeWidth={2} color={CUSTOMER_COLORS.inkDisabled} aria-hidden="true" />
        <Typography
          sx={{
            fontFamily: CUSTOMER_FONTS.body,
            fontWeight: 600,
            fontSize: '13.5px',
            color: CUSTOMER_COLORS.inkPrimary,
          }}
        >
          Checkout
        </Typography>
      </Box>

      <Typography
        component="h1"
        sx={{
          fontFamily: CUSTOMER_FONTS.heading,
          fontWeight: 900,
          letterSpacing: '-0.025em',
          color: CUSTOMER_COLORS.inkPrimary,
          fontSize: { xs: '1.5rem', md: '1.85rem' },
        }}
      >
        Order Checkout
      </Typography>
    </Box>
  );
};

export default CheckoutPageHeader;
