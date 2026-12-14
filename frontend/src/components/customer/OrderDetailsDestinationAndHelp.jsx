import React from 'react';
import { Box, Stack, Typography } from '@mui/material';

// Flat two-column delivery destination and customer support section without extra card wrappers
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
        pt: 3,
        mt: 3,
        borderTop: '1px solid #e2e8f0',
        display: 'grid',
        gridTemplateColumns: { xs: '1fr', md: '1.3fr 1fr' },
        gap: { xs: 3, md: 4 },
        alignItems: 'start',
      }}
    >
      <Box>
        <Typography
          component="h3"
          sx={{ fontFamily: '"Montserrat", sans-serif', fontWeight: 700, fontSize: '0.92rem', color: '#0f172a', mb: 1.25 }}
        >
          {isPickup ? 'Store Pick-up Location' : 'Delivery Address'}
        </Typography>

        {isPickup ? (
          <Stack spacing={1}>
            <Box>
              <Typography variant="body2" fontWeight={600} color="#0f172a">
                Mega Pacific Metal &amp; Steel Corp.
              </Typography>
              <Typography variant="body2" color="#475569" sx={{ mt: 0.25 }}>
                379 Aguinaldo Highway Anabu 1-C, Imus City, Cavite
              </Typography>
            </Box>

            <Typography variant="caption" color="#64748b">
              Store Hours: <strong style={{ color: '#0f172a' }}>Monday – Saturday, 8:00 AM – 5:00 PM</strong>
            </Typography>

            {order?.notes && (
              <Box sx={{ pt: 1, borderTop: '1px solid #f1f5f9' }}>
                <Typography variant="caption" fontWeight={600} color="#64748b" display="block">
                  Pick-up Notes
                </Typography>
                <Typography variant="body2" color="#0f172a" sx={{ mt: 0.25 }}>
                  {order.notes}
                </Typography>
              </Box>
            )}
          </Stack>
        ) : (
          <Stack spacing={0.45}>
            <Typography variant="body2" fontWeight={600} color="#0f172a">
              {order?.shippingName || order?.customerName || 'Customer'}
            </Typography>
            <Typography variant="body2" color="#475569">
              {order?.shippingAddress || 'Address on file'}
            </Typography>
            <Typography variant="body2" color="#475569">
              {cityLine} {order?.shippingZipCode || ''}
            </Typography>
            <Typography variant="caption" color="#64748b" sx={{ pt: 0.5 }}>
              Contact: <strong style={{ color: '#0f172a' }}>{order?.shippingContactNumber || 'N/A'}</strong>
            </Typography>

            {order?.notes && (
              <Box sx={{ mt: 1, pt: 1, borderTop: '1px solid #f1f5f9' }}>
                <Typography variant="caption" fontWeight={600} color="#64748b" display="block">
                  Delivery Notes
                </Typography>
                <Typography variant="body2" color="#0f172a" sx={{ mt: 0.25 }}>
                  {order.notes}
                </Typography>
              </Box>
            )}
          </Stack>
        )}
      </Box>

      <Box>
        <Typography
          component="h3"
          sx={{ fontFamily: '"Montserrat", sans-serif', fontWeight: 700, fontSize: '0.92rem', color: '#0f172a', mb: 1.25 }}
        >
          Need Help with This Order?
        </Typography>

        <Typography sx={{ fontFamily: '"Inter", sans-serif', fontSize: '13px', color: '#475569', lineHeight: 1.55, mb: 1.5 }}>
          Call or message our team if you have questions about your order or delivery schedule.
        </Typography>

        <Stack spacing={0.65}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 2 }}>
            <Typography sx={{ fontFamily: '"Inter", sans-serif', fontSize: '12.5px', color: '#64748b' }}>
              Landline
            </Typography>
            <Typography sx={{ fontFamily: '"Montserrat", sans-serif', fontSize: '13px', fontWeight: 700, color: '#1e3a8a', fontVariantNumeric: 'tabular-nums' }}>
              (046) 416 9217
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 2 }}>
            <Typography sx={{ fontFamily: '"Inter", sans-serif', fontSize: '12.5px', color: '#64748b' }}>
              Mobile
            </Typography>
            <Typography sx={{ fontFamily: '"Montserrat", sans-serif', fontSize: '13px', fontWeight: 700, color: '#1e3a8a', fontVariantNumeric: 'tabular-nums' }}>
              0917 277 7727
            </Typography>
          </Box>
        </Stack>
      </Box>
    </Box>
  );
};

export default OrderDetailsDestinationAndHelp;
