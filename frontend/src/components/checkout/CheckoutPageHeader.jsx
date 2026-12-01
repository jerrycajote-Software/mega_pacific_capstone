import React from 'react';
import { Box, Typography } from '@mui/material';
import { CustomHomeIcon } from '../icons';

// Compact top header with catalog breadcrumb and page title
const CheckoutPageHeader = ({ onRequestExitCheckout }) => {
  return (
    <Box sx={{ mb: 3 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1, flexWrap: 'wrap', fontSize: '0.85rem' }}>
        <Box
          component="button"
          type="button"
          onClick={onRequestExitCheckout}
          sx={{
            background: 'none',
            border: 'none',
            p: 0,
            cursor: 'pointer',
            color: '#64748b',
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
            fontFamily: 'inherit',
            fontSize: '0.85rem',
            '&:hover': { color: 'primary.main' },
          }}
        >
          <CustomHomeIcon size={14} color="#64748b" />
          <span>Catalog</span>
        </Box>
        <span style={{ color: '#cbd5e1' }}>/</span>
        <Typography variant="body2" fontWeight={700} color="primary.main">
          Secure Checkout
        </Typography>
      </Box>

      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'baseline',
          flexWrap: 'wrap',
          gap: 1.5,
        }}
      >
        <Typography
          variant="h4"
          fontWeight={900}
          sx={{
            letterSpacing: '-0.02em',
            color: 'text.primary',
            fontSize: { xs: '1.5rem', md: '2rem' },
          }}
        >
          Checkout
        </Typography>

        <Typography
          variant="caption"
          color="text.secondary"
          sx={{ display: { xs: 'none', md: 'block' }, fontWeight: 600 }}
        >
          Secure payment through PayPal
        </Typography>
      </Box>
    </Box>
  );
};

export default CheckoutPageHeader;
