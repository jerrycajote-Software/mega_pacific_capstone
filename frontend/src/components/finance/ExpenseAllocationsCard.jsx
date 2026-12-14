import React, { useMemo } from 'react';
import { Box, Paper, Typography, Stack } from '@mui/material';

const ALLOCATION_COLORS = ['#1E3A8A', '#0369A1', '#15803D', '#B45309', '#64748B', '#4338CA'];

// Format peso amounts consistently with two decimal places
const formatPesoExact = (value) => {
  const num = Number(value || 0);
  return `₱${num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

// Display Expense Allocations card showing department spending shares
const ExpenseAllocationsCard = ({ expenseCategoryBreakdown = [], totalExpenses = 0 }) => {
  // Normalize and sort expense categories from highest spend to lowest
  const categories = useMemo(() => {
    if (!Array.isArray(expenseCategoryBreakdown)) return [];
    return expenseCategoryBreakdown
      .filter((item) => Number(item?.value || 0) > 0)
      .map((item, idx) => ({
        name: item?.name || 'Uncategorized',
        value: Number(item?.value || 0),
        color: ALLOCATION_COLORS[idx % ALLOCATION_COLORS.length],
      }))
      .sort((a, b) => b.value - a.value);
  }, [expenseCategoryBreakdown]);

  // Compute total allocated expenses with safe fallback to KPI total
  const computedTotal = useMemo(() => {
    const sum = categories.reduce((acc, item) => acc + item.value, 0);
    return sum > 0 ? sum : Number(totalExpenses || 0);
  }, [categories, totalExpenses]);

  return (
    <Paper
      elevation={0}
      className="erp-surface"
      sx={{
        bgcolor: 'var(--erp-surface)',
        border: '1px solid var(--erp-border)',
        borderRadius: '8px',
        backgroundImage: 'none',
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
            Expense Allocations
          </Typography>
          <Typography variant="caption" sx={{ color: 'var(--erp-text-muted)' }}>
            Operating expenses grouped by category
          </Typography>
        </div>

        <span
          className="erp-tabular"
          style={{
            padding: '2px 8px',
            borderRadius: 4,
            background: 'var(--erp-danger-soft)',
            color: 'var(--erp-danger)',
            fontSize: 11.5,
            fontWeight: 600,
          }}
        >
          Total: {formatPesoExact(computedTotal)}
        </span>
      </Box>

      <Box sx={{ p: '18px' }}>
        {categories.length === 0 ? (
          <Box
            sx={{
              minHeight: 140,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: '6px',
              border: '1px dashed var(--erp-border)',
              p: 3,
            }}
          >
            <Typography variant="body2" sx={{ color: 'var(--erp-text-muted)' }}>
              No expense allocations recorded yet.
            </Typography>
          </Box>
        ) : (
          <Stack spacing={2}>
            {categories.map((cat) => {
              const pct = computedTotal > 0 ? (cat.value / computedTotal) * 100 : 0;

              return (
                <Box key={cat.name}>
                  <Box
                    sx={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 1,
                      mb: 0.75,
                    }}
                  >
                    <Stack direction="row" spacing={1.25} alignItems="center">
                      <Box sx={{ width: 9, height: 9, borderRadius: '2px', bgcolor: cat.color, flexShrink: 0 }} />
                      <Typography variant="body2" fontWeight={600} sx={{ color: 'var(--erp-text)' }}>
                        {cat.name}
                      </Typography>
                    </Stack>

                    <Stack direction="row" spacing={1.25} alignItems="center" sx={{ ml: 'auto' }}>
                      <Typography variant="body2" fontWeight={700} className="erp-tabular" sx={{ color: 'var(--erp-text)' }}>
                        {formatPesoExact(cat.value)}
                      </Typography>
                      <Typography variant="caption" className="erp-tabular" sx={{ color: 'var(--erp-text-muted)', minWidth: 44, textAlign: 'right' }}>
                        {pct.toFixed(1)}%
                      </Typography>
                    </Stack>
                  </Box>

                  <Box sx={{ width: '100%', height: 7, borderRadius: '4px', bgcolor: 'var(--erp-surface-muted)', overflow: 'hidden' }}>
                    <Box
                      sx={{
                        width: '100%',
                        height: '100%',
                        bgcolor: cat.color,
                        transform: `scaleX(${Math.max(0.02, Math.min(1, pct / 100))})`,
                        transformOrigin: 'left',
                      }}
                    />
                  </Box>
                </Box>
              );
            })}
          </Stack>
        )}
      </Box>
    </Paper>
  );
};

export default ExpenseAllocationsCard;
