import React, { useMemo, useState } from 'react';
import {
  Box,
  Paper,
  Typography,
  Stack,
  ToggleButton,
  ToggleButtonGroup,
  useTheme
} from '@mui/material';
import {
  Bar,
  ComposedChart,
  LineChart,
  Line,
  ReferenceLine,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  Legend
} from 'recharts';

const CHART_VIEW_OPTIONS = [
  { value: 'combo', label: 'Combo', ariaLabel: 'Show Combo Bar and Net Profit Line Chart' },
  { value: 'line', label: 'Line', ariaLabel: 'Show Clean Line Chart' },
];

// Format Y-axis currency ticks cleanly for positive and negative values
const formatAxisPeso = (value) => {
  const num = Number(value || 0);
  const abs = Math.abs(num);
  const sign = num < 0 ? '-' : '';
  if (abs >= 1000000) return `${sign}₱${(abs / 1000000).toFixed(1)}M`;
  if (abs >= 1000) return `${sign}₱${(abs / 1000).toFixed(0)}k`;
  return `${sign}₱${abs}`;
};

// Format full peso amounts with thousand separators
const formatFullPeso = (value) => {
  const num = Number(value || 0);
  const prefix = num < 0 ? '-₱' : '₱';
  return `${prefix}${Math.abs(num).toLocaleString()}`;
};

// Render detailed hover card showing monthly Revenue, PayPal Fees, Expenses, and Net Profit
const RevenueExpensesTooltip = ({ active, payload, label, chartView, colors }) => {
  if (!active || !payload || payload.length === 0) return null;

  const point = payload[0]?.payload || {};
  const revenueVal = Number(point.revenue || 0);
  const gatewayFeesVal = Number(point.gatewayFees || 0);
  const expensesVal = Number(point.expenses || 0);
  const netVal = Number(point.netProfit ?? (revenueVal - gatewayFeesVal - expensesVal));

  const primaryRows = [
    { name: 'Revenue', value: revenueVal, color: colors.revenue },
    ...(gatewayFeesVal > 0 ? [{ name: 'PayPal Fees', value: gatewayFeesVal, color: '#d97706' }] : []),
    { name: 'Expenses', value: expensesVal, color: colors.expenses },
  ];

  return (
    <Paper
      elevation={2}
      sx={{
        p: 1.5,
        minWidth: 195,
        borderRadius: '6px',
        border: '1px solid var(--erp-border)',
        bgcolor: 'var(--erp-surface)',
        backgroundImage: 'none',
      }}
    >
      <Typography variant="caption" fontWeight={700} sx={{ color: 'var(--erp-text-muted)', display: 'block', mb: 0.75 }}>
        {label}
      </Typography>
      {primaryRows.map((item) => (
        <Box key={item.name} sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2, my: 0.35 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Box sx={{ width: 8, height: 8, borderRadius: '2px', bgcolor: item.color }} />
            <Typography variant="caption" sx={{ color: 'var(--erp-text-secondary)' }}>
              {item.name}
            </Typography>
          </Box>
          <Typography variant="caption" fontWeight={700} className="erp-tabular" sx={{ color: item.color }}>
            {formatFullPeso(item.value)}
          </Typography>
        </Box>
      ))}
      <Box
        sx={{
          mt: 0.75,
          pt: 0.75,
          borderTop: '1px solid var(--erp-border)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 2,
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          {chartView === 'combo' && (
            <Box sx={{ width: 8, height: 3, borderRadius: 1, bgcolor: colors.net }} />
          )}
          <Typography variant="caption" sx={{ color: 'var(--erp-text-muted)', fontWeight: 600 }}>
            Net Income
          </Typography>
        </Box>
        <Typography variant="caption" fontWeight={700} className="erp-tabular" sx={{ color: netVal >= 0 ? colors.net : colors.expenses }}>
          {formatFullPeso(netVal)}
        </Typography>
      </Box>
    </Paper>
  );
};

// Display monthly Revenue vs. Expenses with a switchable Combo and Line view
const RevenueExpensesBarChart = ({ trendData = [] }) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const [chartView, setChartView] = useState('combo');

  const colors = {
    revenue: isDark ? '#3b82f6' : '#1e3a8a',
    expenses: isDark ? '#64748b' : '#94a3b8',
    net: isDark ? '#34d399' : '#15803d',
  };

  // Switch the active chart view when Finance staff choose Combo or Line
  const handleSelectChartView = (_, nextView) => {
    if (nextView) setChartView(nextView);
  };

  // Safeguard chart records and compute monthly net profit for the Combo view
  const safeTrendData = useMemo(() => {
    if (!Array.isArray(trendData)) return [];
    return trendData.map((row) => {
      const revenue = Number(row?.revenue || 0);
      const gatewayFees = Number(row?.gatewayFees || 0);
      const expenses = Number(row?.expenses || 0);
      const netProfit = typeof row?.profit === 'number' ? row.profit : (revenue - gatewayFees - expenses);
      return { month: row?.month ?? '', revenue, gatewayFees, expenses, netProfit };
    });
  }, [trendData]);

  // Show a zero baseline in Combo mode whenever any month records a net loss
  const hasNegativeNet = useMemo(
    () => safeTrendData.some((row) => row.netProfit < 0),
    [safeTrendData]
  );

  const borderStroke = isDark ? '#1f2937' : '#e2e8f0';
  const axisColor = isDark ? '#94a3b8' : '#64748b';
  const gridProps = { strokeDasharray: '3 3', stroke: borderStroke, vertical: false };
  const xAxisProps = {
    dataKey: 'month',
    stroke: axisColor,
    fontSize: 12,
    tickLine: false,
    axisLine: { stroke: borderStroke },
  };
  const yAxisProps = {
    stroke: axisColor,
    fontSize: 12,
    tickLine: false,
    axisLine: false,
    tickFormatter: formatAxisPeso,
  };
  const legendProps = {
    verticalAlign: 'top',
    align: 'right',
    iconType: 'square',
    iconSize: 9,
    wrapperStyle: { paddingBottom: 14, fontSize: '0.78rem' },
  };
  const barCursor = { fill: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(15,23,42,0.03)', radius: 4 };
  const lineCursor = { stroke: borderStroke, strokeWidth: 1.5 };
  const dotStroke = isDark ? '#111827' : '#ffffff';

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
            Revenue &amp; Expenses Trend
          </Typography>
          <Typography variant="caption" sx={{ color: 'var(--erp-text-muted)' }}>
            Monthly ledger comparison (Past 6 Months)
          </Typography>
        </div>

        <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
          <ToggleButtonGroup
            value={chartView}
            exclusive
            onChange={handleSelectChartView}
            size="small"
            aria-label="Revenue and expenses chart type"
            sx={{
              bgcolor: 'var(--erp-surface-muted)',
              p: '2px',
              borderRadius: '6px',
              border: '1px solid var(--erp-border)',
              '& .MuiToggleButtonGroup-grouped': {
                border: 0,
                borderRadius: '4px !important',
                px: 1.5,
                py: 0.35,
                fontSize: '0.74rem',
                fontWeight: 600,
                textTransform: 'none',
                color: 'var(--erp-text-muted)',
                '&.Mui-selected': {
                  bgcolor: 'var(--erp-surface)',
                  color: 'var(--erp-text)',
                  '&:hover': { bgcolor: 'var(--erp-surface)' },
                },
              },
            }}
          >
            {CHART_VIEW_OPTIONS.map((option) => (
              <ToggleButton key={option.value} value={option.value} aria-label={option.ariaLabel}>
                {option.label}
              </ToggleButton>
            ))}
          </ToggleButtonGroup>
        </Stack>
      </Box>

      <Box sx={{ p: '18px', flex: 1, display: 'flex', flexDirection: 'column' }}>
        {safeTrendData.length === 0 ? (
          <Box
            sx={{
              flex: 1,
              minHeight: 280,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: '6px',
              border: '1px dashed var(--erp-border)',
              p: 3,
            }}
          >
            <Typography variant="body2" sx={{ color: 'var(--erp-text-muted)' }}>
              No monthly revenue or expense records available yet.
            </Typography>
          </Box>
        ) : (
          <Box sx={{ width: '100%', height: 300, flex: 1, minHeight: 280 }}>
            <ResponsiveContainer width="100%" height="100%">
              {chartView === 'line' ? (
                <LineChart data={safeTrendData} margin={{ top: 10, right: 16, left: -10, bottom: 0 }}>
                  <CartesianGrid {...gridProps} />
                  <XAxis {...xAxisProps} />
                  <YAxis {...yAxisProps} />
                  <RechartsTooltip content={<RevenueExpensesTooltip chartView={chartView} colors={colors} />} cursor={lineCursor} />
                  <Legend {...legendProps} />
                  <Line
                    type="linear"
                    dataKey="revenue"
                    name="Revenue"
                    stroke={colors.revenue}
                    strokeWidth={2.5}
                    dot={{ r: 4, fill: colors.revenue, stroke: dotStroke, strokeWidth: 2 }}
                    activeDot={{ r: 6, fill: colors.revenue, stroke: dotStroke, strokeWidth: 2 }}
                  />
                  <Line
                    type="linear"
                    dataKey="expenses"
                    name="Expenses"
                    stroke={colors.expenses}
                    strokeWidth={2.2}
                    strokeDasharray="6 4"
                    dot={{ r: 4, fill: colors.expenses, stroke: dotStroke, strokeWidth: 2 }}
                    activeDot={{ r: 6, fill: colors.expenses, stroke: dotStroke, strokeWidth: 2 }}
                  />
                </LineChart>
              ) : (
                <ComposedChart data={safeTrendData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }} barGap={4} barCategoryGap="26%">
                  <CartesianGrid {...gridProps} />
                  <XAxis {...xAxisProps} />
                  <YAxis {...yAxisProps} />
                  <RechartsTooltip content={<RevenueExpensesTooltip chartView={chartView} colors={colors} />} cursor={barCursor} />
                  <Legend {...legendProps} />
                  {hasNegativeNet && <ReferenceLine y={0} stroke={axisColor} strokeWidth={1.2} />}
                  <Bar dataKey="revenue" name="Revenue" fill={colors.revenue} radius={[3, 3, 0, 0]} maxBarSize={22} />
                  <Bar dataKey="expenses" name="Expenses" fill={colors.expenses} radius={[3, 3, 0, 0]} maxBarSize={22} />
                  <Line
                    type="linear"
                    dataKey="netProfit"
                    name="Net Income"
                    stroke={colors.net}
                    strokeWidth={2.2}
                    dot={{ r: 3.5, fill: colors.net, stroke: dotStroke, strokeWidth: 2 }}
                    activeDot={{ r: 5.5, fill: colors.net, stroke: dotStroke, strokeWidth: 2 }}
                  />
                </ComposedChart>
              )}
            </ResponsiveContainer>
          </Box>
        )}
      </Box>
    </Paper>
  );
};

export default RevenueExpensesBarChart;
