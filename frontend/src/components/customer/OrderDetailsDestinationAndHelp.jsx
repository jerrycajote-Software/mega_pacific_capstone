import React from 'react';
import { Avatar, Box, Divider, Paper, Stack, Typography } from '@mui/material';

// Side-by-side delivery/pick-up address card and customer support contact card
const OrderDetailsDestinationAndHelp = ({ order, isPickup = false }) => {
  const cityLine = [
    order?.shippingCity || '',
    order?.shippingProvince || '',
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: '1fr', md: '1.35fr 1fr' },
        gap: 2.5,
        alignItems: 'stretch',
      }}
    >
      <Paper
        elevation={0}
        sx={{
          p: { xs: 2.5, sm: 3 },
          borderRadius: '12px',
          border: '1px solid #e2e8f0',
          bgcolor: '#ffffff',
          boxShadow: 'none',
        }}
      >
        <Typography variant="subtitle1" fontWeight={800} color="text.primary" sx={{ mb: 1.5 }}>
          {isPickup ? 'Store Pick-up Location' : 'Delivery Address'}
        </Typography>

        <Divider sx={{ mb: 2 }} />

        {isPickup ? (
          <Stack spacing={1.25}>
            <Box>
              <Typography variant="subtitle2" fontWeight={800} color="text.primary">
                Mega Pacific Metal & Steel Corp.
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
                379 Aguinaldo Highway Anabu 1-C, Imus City, Cavite
              </Typography>
            </Box>

            <Box sx={{ pt: 0.5 }}>
              <Typography variant="caption" fontWeight={700} color="text.secondary" display="block">
                Store Hours
              </Typography>
              <Typography variant="body2" fontWeight={700} color="text.primary">
                Monday – Saturday, 8:00 AM – 5:00 PM
              </Typography>
            </Box>

            {order?.notes && (
              <Box
                sx={{
                  mt: 0.5,
                  pt: 1.25,
                  borderTop: '1px dashed',
                  borderColor: 'divider',
                }}
              >
                <Typography variant="caption" fontWeight={700} color="text.secondary" display="block">
                  Pick-up Notes
                </Typography>
                <Typography variant="body2" color="text.primary" sx={{ mt: 0.25 }}>
                  {order.notes}
                </Typography>
              </Box>
            )}
          </Stack>
        ) : (
          <Stack spacing={0.75}>
            <Typography variant="subtitle2" fontWeight={800} color="text.primary">
              {order?.shippingName || order?.customerName || 'Customer'}
            </Typography>
            <Typography variant="body2" color="text.primary">
              {order?.shippingAddress || 'Address on file'}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {cityLine} {order?.shippingZipCode || ''}
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{ pt: 0.5 }}>
              Contact: <strong>{order?.shippingContactNumber || 'N/A'}</strong>
            </Typography>

            {order?.notes && (
              <Box
                sx={{
                  mt: 1,
                  pt: 1.25,
                  borderTop: '1px dashed',
                  borderColor: 'divider',
                }}
              >
                <Typography variant="caption" fontWeight={700} color="text.secondary" display="block">
                  Delivery Notes
                </Typography>
                <Typography variant="body2" color="text.primary" sx={{ mt: 0.25 }}>
                  {order.notes}
                </Typography>
              </Box>
            )}
          </Stack>
        )}
      </Paper>

      <Paper
        elevation={0}
        sx={{
          p: { xs: 2.5, sm: 3 },
          borderRadius: '12px',
          border: '1px solid #e2e8f0',
          bgcolor: '#ffffff',
          boxShadow: 'none',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
      >
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, mb: 1.5 }}>
            <Avatar sx={{ bgcolor: '#eff6ff', color: '#1e3a8a', border: '1px solid #bfdbfe', width: 34, height: 34 }}>
              <i className="fi fi-rr-headset" style={{ fontSize: 16 }} />
            </Avatar>
            <Typography sx={{ fontFamily: '"Montserrat", sans-serif', fontWeight: 700, fontSize: '15px', color: '#0f172a' }}>
              Need Help with This Order?
            </Typography>
          </Box>

          <Divider sx={{ mb: 2 }} />

          <Typography sx={{ fontFamily: '"Inter", sans-serif', fontSize: '13.5px', color: '#475569', lineHeight: 1.55, mb: 1.75 }}>
            Call or message our team if you have questions about your order or delivery schedule.
          </Typography>
        </Box>

        <Stack spacing={0.75}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography sx={{ fontFamily: '"Inter", sans-serif', fontSize: '12.5px', color: '#64748b', fontWeight: 600 }}>
              Landline
            </Typography>
            <Typography sx={{ fontFamily: '"Montserrat", sans-serif', fontSize: '13.5px', fontWeight: 700, color: '#1e3a8a', fontVariantNumeric: 'tabular-nums' }}>
              (046) 416 9217
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography sx={{ fontFamily: '"Inter", sans-serif', fontSize: '12.5px', color: '#64748b', fontWeight: 600 }}>
              Mobile
            </Typography>
            <Typography sx={{ fontFamily: '"Montserrat", sans-serif', fontSize: '13.5px', fontWeight: 700, color: '#1e3a8a', fontVariantNumeric: 'tabular-nums' }}>
              0917 277 7727
            </Typography>
          </Box>
        </Stack>
      </Paper>
    </Box>
  );
};

export default OrderDetailsDestinationAndHelp;
