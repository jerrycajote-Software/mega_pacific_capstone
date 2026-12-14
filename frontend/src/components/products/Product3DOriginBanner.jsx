import React from 'react';
import { Box, Chip, Typography } from '@mui/material';

// Context banner shown on the Product Page when a customer arrived from the 3D Roof Customizer
const Product3DOriginBanner = ({ houseShortLabel = '' }) => {
  return (
    <Box
      role="status"
      aria-label="3D Roof Customizer session context"
      sx={{
        mb: { xs: 2.5, md: 3 },
        px: { xs: 1.75, sm: 2.25 },
        py: 1.4,
        borderRadius: '10px',
        display: 'flex',
        flexDirection: { xs: 'column', sm: 'row' },
        alignItems: { xs: 'flex-start', sm: 'center' },
        justifyContent: 'space-between',
        gap: 1,
        bgcolor: '#eff6ff',
        border: '1px solid #bfdbfe',
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, flexWrap: 'wrap' }}>
        <Chip
          label="3D Roof Customizer Active"
          size="small"
          sx={{
            bgcolor: '#1e3a8a',
            color: '#ffffff',
            fontFamily: '"Montserrat", sans-serif',
            fontWeight: 700,
            fontSize: '11.5px',
            height: 24,
            borderRadius: '6px',
            '& .MuiChip-label': { px: 1.25 },
          }}
        />
        {houseShortLabel && (
          <Typography
            sx={{
              fontFamily: '"Montserrat", sans-serif',
              fontWeight: 700,
              color: '#0f172a',
              fontSize: '13.5px',
            }}
          >
            House Model: {houseShortLabel}
          </Typography>
        )}
      </Box>

      <Typography
        sx={{
          fontFamily: '"Inter", sans-serif',
          fontSize: '12.5px',
          color: '#1e3a8a',
          fontWeight: 500,
          lineHeight: 1.45,
        }}
      >
        Changes to thickness, color, or sheet count will sync when you return to the 3D Customizer.
      </Typography>
    </Box>
  );
};

export default Product3DOriginBanner;
