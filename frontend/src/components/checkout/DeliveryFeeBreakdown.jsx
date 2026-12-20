import React, { useState } from 'react';
import { Box, Button, Chip, Divider, Popover, Stack, Typography } from '@mui/material';
import { formatPeso } from './formatPeso';

// Plain-language popover explaining how the delivery fee is calculated
const DeliveryFeeBreakdown = ({ shippingCalculation }) => {
  const [anchorEl, setAnchorEl] = useState(null);

  if (!shippingCalculation) return null;

  const handleOpenBreakdown = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleCloseBreakdown = () => {
    setAnchorEl(null);
  };

  const isOpen = Boolean(anchorEl);
  const breakdown = shippingCalculation?.breakdown;
  const distanceKm = shippingCalculation?.destination?.distanceKm || 0;

  return (
    <>
      <Button
        type="button"
        size="small"
        variant="text"
        onClick={handleOpenBreakdown}
        sx={{
          p: 0,
          minWidth: 'auto',
          fontSize: '0.75rem',
          fontWeight: 700,
          textTransform: 'none',
          color: 'primary.main',
          textDecoration: 'none',
          '&:hover': { bgcolor: 'transparent', color: '#172554', textDecoration: 'none' },
        }}
      >
        How is this computed?
      </Button>

      <Popover
        open={isOpen}
        anchorEl={anchorEl}
        onClose={handleCloseBreakdown}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{
          paper: {
            sx: {
              p: 2,
              width: 300,
              borderRadius: 2.5,
              border: '1px solid',
              borderColor: 'divider',
              boxShadow: '0 10px 30px -10px rgba(15, 23, 42, 0.2)',
            },
          },
        }}
      >
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1, mb: 0.75 }}>
          <Typography variant="subtitle2" fontWeight={800}>
            {shippingCalculation?.vehicleType || 'Delivery Truck'}
          </Typography>
          {shippingCalculation?.loadType && (
            <Chip
              label={shippingCalculation.loadType}
              size="small"
              color={shippingCalculation?.isBedLoad ? 'default' : 'warning'}
              sx={{ height: 20, fontSize: '0.68rem', fontWeight: 700 }}
            />
          )}
        </Box>

        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1.25 }}>
          Distance from our Imus store: {distanceKm} km
        </Typography>

        <Divider sx={{ mb: 1.25 }} />

        <Stack spacing={0.75}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 2 }}>
            <Typography variant="caption" color="text.secondary">Round-trip distance</Typography>
            <Typography variant="caption" fontWeight={700} sx={{ fontVariantNumeric: 'tabular-nums' }}>
              {breakdown?.kilometersTravelled ?? 0} km
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 2 }}>
            <Typography variant="caption" color="text.secondary">Fuel</Typography>
            <Typography variant="caption" fontWeight={700} sx={{ fontVariantNumeric: 'tabular-nums' }}>
              {formatPeso(breakdown?.fuelCost)}
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 2 }}>
            <Typography variant="caption" color="text.secondary">Driver and helpers</Typography>
            <Typography variant="caption" fontWeight={700} sx={{ fontVariantNumeric: 'tabular-nums' }}>
              {formatPeso(breakdown?.manpower)}
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 2 }}>
            <Typography variant="caption" color="text.secondary">Extra load charge</Typography>
            <Typography variant="caption" fontWeight={700} sx={{ fontVariantNumeric: 'tabular-nums' }}>
              {formatPeso(breakdown?.topLoadAdditional)}
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 2 }}>
            <Typography variant="caption" color="text.secondary">Truck upkeep</Typography>
            <Typography variant="caption" fontWeight={700} sx={{ fontVariantNumeric: 'tabular-nums' }}>
              {formatPeso(breakdown?.vehicleDepreciation)}
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 2 }}>
            <Typography variant="caption" color="text.secondary">Service fee (20%)</Typography>
            <Typography variant="caption" fontWeight={700} sx={{ fontVariantNumeric: 'tabular-nums' }}>
              {formatPeso(breakdown?.adminCost)}
            </Typography>
          </Box>
          {(breakdown?.tollFee || 0) > 0 && (
            <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 2 }}>
              <Typography variant="caption" color="text.secondary">Toll fees</Typography>
              <Typography variant="caption" fontWeight={700} sx={{ fontVariantNumeric: 'tabular-nums' }}>
                {formatPeso(breakdown?.tollFee)}
              </Typography>
            </Box>
          )}
        </Stack>
      </Popover>
    </>
  );
};

export default DeliveryFeeBreakdown;
