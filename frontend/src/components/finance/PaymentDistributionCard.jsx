import React, { useMemo } from 'react';
import { Box, Paper, Typography, Stack } from '@mui/material';

const CHANNEL_COLOR_MAP = {
  'Bank Card': '#1E3A8A',
  GCash: '#0369A1',
  'Cash on Delivery': '#15803D',
  'Bank Transfer': '#2563EB',
  Maya: '#0284C7',
  PayMongo: '#4338CA',
  'Other Payment': '#64748B',
};

const FALLBACK_COLORS = ['#1E3A8A', '#0369A1', '#15803D', '#2563EB', '#0284C7', '#64748B'];

// Format peso amounts consistently with two decimal places
const formatPesoExact = (value) => {
  const num = Number(value || 0);
  return `₱${num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

// Resolve a consistent ledger color for each payment channel
const getChannelColor = (name, index) => (
  CHANNEL_COLOR_MAP[name] || FALLBACK_COLORS[index % FALLBACK_COLORS.length]
);

// Display Payment Distribution ledger with proportional bar and channel share breakdown
const PaymentDistributionCard = ({ paymentBreakdown = [], totalRevenue = 0 }) => {
  // Normalize and sort channel entries defensively so the panel never breaks on empty or raw data
  const channels = useMemo(() => {
    if (!Array.isArray(paymentBreakdown)) return [];
    return paymentBreakdown
      .filter((item) => Number(item?.value || 0) > 0)
      .map((item, idx) => ({
        name: item?.name || 'Other Payment',
        value: Number(item?.value || 0),
        count: Number(item?.count || 0),
        subtitle: item?.subtitle || '',
        color: getChannelColor(item?.name, idx),
      }))
      .sort((a, b) => b.value - a.value);
  }, [paymentBreakdown]);

  // Compute total inflow and order count from channel breakdown with safe fallback
  const computedTotal = useMemo(() => {
    const sum = channels.reduce((acc, item) => acc + item.value, 0);
    return sum > 0 ? sum : Number(totalRevenue || 0);
  }, [channels, totalRevenue]);

  const totalOrders = useMemo(
    () => channels.reduce((acc, item) => acc + item.count, 0),
    [channels]
  );

  return (
    <Paper
      elevation={0}
      className="erp-surface"
      sx={{
        bgcolor: 'var(--erp-surface)',
        border: '1px solid var(--erp-border)',
        borderRadius: '8px',
        backgroundImage: 'none',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
      }}
    >
      <Box
        sx={{
          px: '18px',
          py: '14px',
          borderBottom: '1px solid var(--erp-border)',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 1.5,
        }}
      >
        <div>
          <Typography variant="subtitle1" fontWeight={700} sx={{ color: 'var(--erp-text)', letterSpacing: '-0.01em' }}>
            Payment Channel Breakdown
          </Typography>
          <Typography variant="caption" sx={{ color: 'var(--erp-text-muted)' }}>
            Share of <span className="erp-tabular">{formatPesoExact(computedTotal)}</span> collected inflow
          </Typography>
        </div>

        {totalOrders > 0 && (
          <span
            className="erp-tabular"
            style={{
              padding: '2px 8px',
              borderRadius: 4,
              background: 'var(--erp-surface-muted)',
              border: '1px solid var(--erp-border)',
              color: 'var(--erp-text-secondary)',
              fontSize: 11,
              fontWeight: 600,
            }}
          >
            {totalOrders} {totalOrders === 1 ? 'Order' : 'Orders'}
          </span>
        )}
      </Box>

      <Box sx={{ p: '18px', flex: 1 }}>
        {channels.length === 0 ? (
          <Box
            sx={{
              minHeight: 180,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: '6px',
              border: '1px dashed var(--erp-border)',
              p: 3,
            }}
          >
            <Typography variant="body2" sx={{ color: 'var(--erp-text-muted)' }}>
              No collected payment records available yet.
            </Typography>
          </Box>
        ) : (
          <Box>
            {/* Segmented proportion strip across all channels */}
            <Box
              sx={{
                display: 'flex',
                height: 10,
                borderRadius: '4px',
                overflow: 'hidden',
                bgcolor: 'var(--erp-surface-muted)',
                mb: 2,
                gap: '1px',
              }}
            >
              {channels.map((channel) => {
                const pct = computedTotal > 0 ? (channel.value / computedTotal) * 100 : 0;
                return (
                  <Box
                    key={channel.name}
                    title={`${channel.name}: ${pct.toFixed(1)}%`}
                    sx={{
                      width: `${Math.max(pct, 2)}%`,
                      bgcolor: channel.color,
                      height: '100%',
                    }}
                  />
                );
              })}
            </Box>

            <Stack divider={<Box sx={{ borderBottom: '1px solid var(--erp-border)' }} />}>
              {channels.map((channel) => {
                const pct = computedTotal > 0 ? (channel.value / computedTotal) * 100 : 0;
                const orderText = channel.count > 0 ? `${channel.count} ${channel.count === 1 ? 'order' : 'orders'}` : '';
                const metaText = [channel.subtitle, orderText].filter(Boolean).join(' · ');

                return (
                  <Box
                    key={channel.name}
                    sx={{
                      py: 1.25,
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 1.5,
                    }}
                  >
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, minWidth: 0 }}>
                      <Box sx={{ width: 9, height: 9, borderRadius: '2px', bgcolor: channel.color, flexShrink: 0 }} />
                      <Box sx={{ minWidth: 0 }}>
                        <Typography variant="body2" fontWeight={600} sx={{ color: 'var(--erp-text)', lineHeight: 1.3 }}>
                          {channel.name}
                        </Typography>
                        {metaText && (
                          <Typography variant="caption" sx={{ color: 'var(--erp-text-muted)', display: 'block', lineHeight: 1.3 }}>
                            {metaText}
                          </Typography>
                        )}
                      </Box>
                    </Box>

                    <Box sx={{ textAlign: 'right', flexShrink: 0 }}>
                      <Typography variant="body2" fontWeight={700} className="erp-tabular" sx={{ color: 'var(--erp-text)' }}>
                        {formatPesoExact(channel.value)}
                      </Typography>
                      <Typography variant="caption" className="erp-tabular" sx={{ color: 'var(--erp-text-muted)' }}>
                        {pct.toFixed(1)}%
                      </Typography>
                    </Box>
                  </Box>
                );
              })}
            </Stack>
          </Box>
        )}
      </Box>
    </Paper>
  );
};

export default PaymentDistributionCard;
