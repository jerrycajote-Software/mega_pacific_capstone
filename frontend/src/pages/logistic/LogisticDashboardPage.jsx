import React, { useState, useEffect } from 'react';
import {
  Box,
  Paper,
  Typography,
  useTheme
} from '@mui/material';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  Legend
} from 'recharts';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { CustomChevronRightIcon } from '../../components/icons';
import { usePreventBackToLogin } from '../../hooks/usePreventBackToLogin';
import { ErpDashboardSkeleton } from '../../components/common/AppSkeletons';
import { getStoredAuthToken } from '../../utils/authApiHelper';
import { getColorHex } from '../../constants/roofingSpecs';
import { createAppSocket } from '../../utils/socketClient';
import RecentTransactionsList from '../../components/financial/RecentTransactionsList';

const CustomLogisticTooltip = ({ active, payload, label }) => {
  if (!active || !payload || !payload.length) return null;

  return (
    <Paper
      elevation={2}
      sx={{
        p: 1.5,
        borderRadius: '6px',
        border: '1px solid var(--erp-border)',
        bgcolor: 'var(--erp-surface)',
        backgroundImage: 'none',
      }}
    >
      <Typography variant="caption" fontWeight={700} sx={{ color: 'var(--erp-text-muted)', display: 'block', mb: 0.5 }}>
        {label}
      </Typography>
      {payload.map((item, idx) => (
        <Box key={idx} sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2, my: 0.25 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Box sx={{ width: 8, height: 8, borderRadius: '2px', bgcolor: item.color }} />
            <Typography variant="caption" sx={{ color: 'var(--erp-text-secondary)' }}>
              {item.name}
            </Typography>
          </Box>
          <Typography variant="caption" fontWeight={700} className="erp-tabular" sx={{ color: item.color }}>
            {item.value} order{item.value !== 1 ? 's' : ''}
          </Typography>
        </Box>
      ))}
    </Paper>
  );
};

const LogisticDashboardPage = () => {
  usePreventBackToLogin();
  const navigate = useNavigate();
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

  const [loading, setLoading] = useState(true);
  const [data, setData] = useState({
    kpi: {},
    fulfillmentTrend: [],
    recentDeliveries: [],
  });
  const [coilAlerts, setCoilAlerts] = useState([]);
  const [coilSummary, setCoilSummary] = useState(null);

  const fetchDashboardData = async () => {
    try {
      const token = getStoredAuthToken();
      if (!token) return;
      const API_URL = import.meta.env.VITE_API_URL || '';
      const headers = { Authorization: `Bearer ${token}` };

      const [dashRes, coilsRes, summaryRes] = await Promise.allSettled([
        axios.get(`${API_URL}/api/logistic/dashboard`, { headers }),
        axios.get(`${API_URL}/api/logistic/coils`, { headers }),
        axios.get(`${API_URL}/api/logistic/coils/summary`, { headers }),
      ]);

      if (dashRes.status === 'fulfilled' && dashRes.value.data?.success) {
        setData((prev) => {
          const next = dashRes.value.data.data;
          if (JSON.stringify(prev) === JSON.stringify(next)) return prev;
          return next;
        });
      }

      if (coilsRes.status === 'fulfilled' && coilsRes.value.data?.success) {
        const allCoils = coilsRes.value.data.data || [];
        // Keep only Out of Stock and Low Stock finishes, ordered from lowest stock to highest
        const alerts = allCoils
          .filter((coil) => {
            if (coil?.status) {
              return coil.status === 'Out of Stock' || coil.status === 'Low Stock';
            }
            const rolls = Number(coil?.coilCount ?? 0);
            const minAlert = Number(coil?.minAlertCount ?? 1);
            return rolls <= minAlert;
          })
          .sort((a, b) => {
            const metersA = Number(a.availableMeters ?? a.linearMeters ?? (Number(a.coilCount ?? 0) * 4100));
            const metersB = Number(b.availableMeters ?? b.linearMeters ?? (Number(b.coilCount ?? 0) * 4100));
            if (metersA !== metersB) return metersA - metersB;
            const rollsA = Number(a.coilCount ?? 0);
            const rollsB = Number(b.coilCount ?? 0);
            if (rollsA !== rollsB) return rollsA - rollsB;
            return `${a.thickness || ''}-${a.color || ''}`.localeCompare(`${b.thickness || ''}-${b.color || ''}`);
          })
          .slice(0, 6);
        setCoilAlerts(alerts);
      }

      if (summaryRes.status === 'fulfilled' && summaryRes.value.data?.success) {
        setCoilSummary(summaryRes.value.data.data);
      }
    } catch (error) {
      console.error('Failed to load logistic dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();

    const handleFocus = () => {
      fetchDashboardData();
    };
    window.addEventListener('focus', handleFocus);

    const socket = createAppSocket();
    socket.emit('join_room', 'logistic');
    socket.on('coil_inventory_updated', fetchDashboardData);
    socket.on('order_status_updated', fetchDashboardData);

    return () => {
      window.removeEventListener('focus', handleFocus);
      socket.off('coil_inventory_updated', fetchDashboardData);
      socket.off('order_status_updated', fetchDashboardData);
      socket.close();
    };
  }, []);

  if (loading) {
    return <ErpDashboardSkeleton label="Loading delivery and pick-up monitoring..." />;
  }

  const kpis = [
    {
      label: 'Waiting for Preparation',
      value: data.kpi.readyToShip || 0,
      badge: 'Action Needed',
      badgeBg: 'var(--erp-warning-soft)',
      badgeColor: 'var(--erp-warning)',
      valueColor: (data.kpi.readyToShip || 0) > 0 ? 'var(--erp-warning)' : 'var(--erp-text)',
      sub: 'Cleared by Finance',
    },
    {
      label: 'Out for Delivery',
      value: data.kpi.outForDelivery || 0,
      badge: 'On the Way',
      badgeBg: 'var(--erp-accent-soft)',
      badgeColor: 'var(--erp-accent-text)',
      valueColor: 'var(--erp-accent-text)',
      sub: 'Active trucks on route',
    },
    {
      label: 'Pending Store Pick-Up',
      value: data.kpi.pendingPickups || 0,
      badge: 'Pick-Up Counter',
      badgeBg: 'var(--erp-accent-soft)',
      badgeColor: 'var(--erp-accent-text)',
      valueColor: 'var(--erp-text)',
      sub: 'Ready at Imus Plant',
    },
    {
      label: 'Completed Today',
      value: data.kpi.completedToday || 0,
      badge: `${data.kpi.onTimeRate || '98.8%'} On Time`,
      badgeBg: 'var(--erp-success-soft)',
      badgeColor: 'var(--erp-success)',
      valueColor: 'var(--erp-success)',
      sub: 'Received by customers today',
    },
  ];

  const deliveryBarColor = isDark ? '#38bdf8' : '#0369a1';
  const pickupBarColor = isDark ? '#64748b' : '#94a3b8';
  const borderStroke = isDark ? '#1f2937' : '#e2e8f0';
  const axisColor = isDark ? '#94a3b8' : '#64748b';

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
      {/* Clean ERP Header */}
      <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, justifyContent: 'space-between', alignItems: { xs: 'flex-start', sm: 'center' }, gap: 1.5 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <h1 style={{ margin: 0, fontSize: 20, fontWeight: 700, letterSpacing: '-0.02em', color: 'var(--erp-text)' }}>
              Logistics Overview
            </h1>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                padding: '2px 8px',
                borderRadius: 4,
                background: 'var(--erp-accent-soft)',
                border: '1px solid var(--erp-accent-border)',
                color: 'var(--erp-accent-text)',
                fontSize: 11,
                fontWeight: 600,
              }}
            >
              Production &amp; Delivery Control
            </span>
          </div>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--erp-text-muted)' }}>
            Track orders awaiting preparation, active deliveries on the road, store pick-ups, and raw coil inventory health.
          </p>
        </div>

        <button
          type="button"
          className="erp-btn-secondary"
          onClick={() => navigate('/logistic/products')}
          style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
        >
          <span>Inspect Raw Coil Stock</span>
          <CustomChevronRightIcon sx={{ fontSize: 15 }} />
        </button>
      </Box>

      {/* Open 4-column metric strip */}
      <Box
        className="erp-kpi-strip"
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', lg: 'repeat(4, 1fr)' },
        }}
      >
        {kpis.map((kpi, idx) => (
          <Box
            key={kpi.label}
            sx={{
              py: '16px',
              pl: { xs: 0, sm: idx % 2 === 0 ? 0 : '20px', lg: idx === 0 ? 0 : '20px' },
              pr: { xs: 0, sm: idx % 2 === 0 ? '20px' : 0, lg: idx === 3 ? 0 : '20px' },
              borderBottom: {
                xs: idx < 3 ? '1px solid var(--erp-border)' : 'none',
                sm: idx < 2 ? '1px solid var(--erp-border)' : 'none',
                lg: 'none',
              },
              borderRight: {
                sm: idx % 2 === 0 ? '1px solid var(--erp-border)' : 'none',
                lg: idx < 3 ? '1px solid var(--erp-border)' : 'none',
              },
            }}
          >
            <div style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--erp-text-muted)' }}>
              {kpi.label}
            </div>
            <div className="erp-tabular" style={{ fontSize: 24, fontWeight: 700, color: kpi.valueColor, marginTop: 6, letterSpacing: '-0.02em' }}>
              {kpi.value}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginTop: 8, fontSize: 12 }}>
              <span
                style={{
                  display: 'inline-flex',
                  padding: '2px 7px',
                  borderRadius: 4,
                  background: kpi.badgeBg,
                  color: kpi.badgeColor,
                  fontSize: 11,
                  fontWeight: 600,
                }}
              >
                {kpi.badge}
              </span>
              <span style={{ color: 'var(--erp-text-muted)' }}>{kpi.sub}</span>
            </div>
          </Box>
        ))}
      </Box>

      {/* Analytics + Raw Coil Health split grid */}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', xl: '1.5fr 1fr' },
          gap: { xs: 3, xl: 4 },
          alignItems: 'stretch',
        }}
      >
        <Box
          className="erp-section"
          sx={{
            display: 'flex',
            flexDirection: 'column',
            borderTop: '1px solid var(--erp-border)',
          }}
        >
          <Box sx={{ px: 0, py: '14px', borderBottom: '1px solid var(--erp-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1.5, flexWrap: 'wrap' }}>
            <div>
              <Typography variant="subtitle1" fontWeight={700} sx={{ color: 'var(--erp-text)', letterSpacing: '-0.01em' }}>
                Delivery &amp; Pick-Up Volume (Past 7 Days)
              </Typography>
              <Typography variant="caption" sx={{ color: 'var(--erp-text-muted)' }}>
                Daily count of direct deliveries versus Imus Plant pick-ups
              </Typography>
            </div>
            <span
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
              Real-Time
            </span>
          </Box>

          <Box sx={{ px: 0, pt: '18px', pb: '6px', width: '100%', height: 310, flex: 1, minHeight: 280 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data.fulfillmentTrend}
                margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={borderStroke} vertical={false} />
                <XAxis
                  dataKey="day"
                  stroke={axisColor}
                  fontSize={12}
                  tickLine={false}
                  axisLine={{ stroke: borderStroke }}
                />
                <YAxis
                  stroke={axisColor}
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                  allowDecimals={false}
                />
                <RechartsTooltip content={<CustomLogisticTooltip />} />
                <Legend verticalAlign="top" align="right" iconType="square" iconSize={9} wrapperStyle={{ paddingBottom: 14, fontSize: '0.78rem' }} />
                <Bar
                  dataKey="deliveries"
                  name="Direct Delivery"
                  fill={deliveryBarColor}
                  radius={[3, 3, 0, 0]}
                  maxBarSize={26}
                />
                <Bar
                  dataKey="pickups"
                  name="Store Pick-Up"
                  fill={pickupBarColor}
                  radius={[3, 3, 0, 0]}
                  maxBarSize={26}
                />
              </BarChart>
            </ResponsiveContainer>
          </Box>
        </Box>

        {/* Raw Steel Coil Health Alert Panel */}
        <Box
          className="erp-section"
          sx={{
            display: 'flex',
            flexDirection: 'column',
            borderTop: '1px solid var(--erp-border)',
          }}
        >
          <Box sx={{ px: 0, py: '14px', borderBottom: '1px solid var(--erp-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1 }}>
            <div>
              <Typography variant="subtitle1" fontWeight={700} sx={{ color: 'var(--erp-text)', letterSpacing: '-0.01em' }}>
                Raw Steel Coil Stock Health
              </Typography>
              <Typography variant="caption" sx={{ color: 'var(--erp-text-muted)' }}>
                {coilSummary
                  ? `${coilSummary.optimalCount || 0} Optimal · ${coilSummary.lowCount || 0} Low · ${coilSummary.criticalCount || 0} Critical`
                  : 'Finishes requiring Logistics restock review'}
              </Typography>
            </div>
          </Box>

          <Box sx={{ px: 0, pt: '10px', pb: '4px', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 2 }}>
            {coilAlerts.length === 0 ? (
              <Box
                sx={{
                  py: 4,
                  px: 2,
                  textAlign: 'center',
                  borderBottom: '1px solid var(--erp-border)',
                }}
              >
                <Typography variant="body2" fontWeight={600} sx={{ color: 'var(--erp-success)' }}>
                  All steel coil finishes are above minimum stock levels.
                </Typography>
                <Typography variant="caption" sx={{ color: 'var(--erp-text-muted)', display: 'block', mt: 0.5 }}>
                  No restock alerts triggered at Imus Plant.
                </Typography>
              </Box>
            ) : (
              <div>
                {coilAlerts.map((coil, idx) => {
                  const rolls = Number(coil.coilCount ?? 0);
                  const meters = Number(coil.availableMeters ?? coil.linearMeters ?? 0);
                  const isOut = coil.status === 'Out of Stock' || rolls <= 0 || meters <= 0;
                  const finishLabel = coil.color || coil.colorName || 'Standard Finish';
                  const swatchHex = coil.colorHex || getColorHex(finishLabel);
                  return (
                    <div
                      key={coil.id || `${coil.thickness}-${finishLabel}`}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '10px 0',
                        borderBottom: idx < coilAlerts.length - 1 ? '1px solid var(--erp-border)' : 'none',
                        fontSize: 13,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <span
                          style={{
                            width: 12,
                            height: 12,
                            borderRadius: '50%',
                            background: swatchHex,
                            border: '1px solid rgba(15, 23, 42, 0.2)',
                            flexShrink: 0,
                          }}
                        />
                        <span style={{ fontWeight: 500, color: 'var(--erp-text)' }}>
                          {finishLabel} · <span className="erp-mono" style={{ color: 'var(--erp-text-muted)' }}>{coil.thickness || '0.35mm'}</span>
                        </span>
                      </div>
                      <span
                        className="erp-mono"
                        style={{
                          padding: '2px 7px',
                          borderRadius: 4,
                          fontSize: 11,
                          fontWeight: 700,
                          background: isOut ? 'var(--erp-danger-soft)' : 'var(--erp-warning-soft)',
                          color: isOut ? 'var(--erp-danger)' : 'var(--erp-warning)',
                        }}
                      >
                        {rolls} {rolls === 1 ? 'Roll' : 'Rolls'}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}

            <button
              type="button"
              className="erp-btn-secondary"
              style={{ width: '100%' }}
              onClick={() => navigate('/logistic/products')}
            >
              Open Coil Inventory Manager
            </button>
          </Box>
        </Box>
      </Box>

      <RecentTransactionsList
        title="Recent Transactions"
        subtitle="Latest 8 truck delivery and store pick-up orders"
        actionLabel="View All Deliveries"
        onAction={() => navigate('/logistic/deliveries')}
        items={(data?.recentDeliveries ?? []).slice(0, 8).map((entry) => {
          const isPickup = entry.fulfillmentType === 'Pickup';
          const orderTotal = Number(entry.total || 0);
          return {
            key: `log-${entry.rawId || entry.id}`,
            reference: entry.id,
            date: entry.date,
            party: entry.customer || 'Customer',
            typeLabel: isPickup ? 'Pick-up' : 'Delivery',
            typeTone: isPickup ? 'pickup' : 'delivery',
            detail: entry.address || (isPickup ? 'Plant Store Pick-up' : 'Jobsite Delivery'),
            status: entry.status || 'processing',
            amount: orderTotal > 0 ? `₱${orderTotal.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '—',
            onClick: () => navigate('/logistic/deliveries'),
          };
        })}
        partyHeader="Customer"
        detailHeader="Destination"
        amountHeader="Order Total"
        showTypeColumn
        typeHeader="Method"
        emptyMessage="No recent delivery or store pick-up orders yet."
      />
    </Box>
  );
};

export default LogisticDashboardPage;
