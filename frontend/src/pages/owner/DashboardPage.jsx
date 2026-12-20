import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { ErpDashboardSkeleton } from '../../components/common/AppSkeletons';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { useAdminTheme } from '../../context/ThemeContext';
import { useDashboardMockData } from '../../context/DashboardMockDataContext';
import { CustomChevronRightIcon as ChevronRightIcon } from '../../components/icons';
import {
  DashboardDataModeToggle,
  SampleDataActiveBadge,
  SampleDataNoticeBanner,
} from '../../components/financial/DashboardDataModeToggle';
import { buildMockOwnerDashboardData } from '../../utils/mockDashboardData';
import { formatOwnerPeso } from '../../services/ownerFinanceApi';

// Tooltip showing daily collected revenue, PayPal fees, approved operating expenses, and net profit
const OwnerProfitTooltip = ({ active, payload, label }) => {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0]?.payload || {};
  const rev = Number(point.revenue || 0);
  const gatewayFees = Number(point.gatewayFees || 0);
  const exp = Number(point.expenses || 0);
  const net = typeof point.netProfit === 'number' ? point.netProfit : (rev - gatewayFees - exp);

  return (
    <div
      style={{
        background: 'var(--erp-surface)',
        border: '1px solid var(--erp-border)',
        borderRadius: 6,
        padding: '10px 12px',
        fontSize: 12,
      }}
    >
      <div style={{ fontWeight: 700, color: 'var(--erp-text)', marginBottom: 6 }}>{label}</div>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, color: 'var(--erp-accent-text)', fontWeight: 600 }}>
        <span>Revenue:</span>
        <span className="erp-tabular">{formatOwnerPeso(rev)}</span>
      </div>
      {gatewayFees > 0 && (
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, color: 'var(--erp-warning)', fontWeight: 600, marginTop: 2 }}>
          <span>PayPal Fees:</span>
          <span className="erp-tabular">{formatOwnerPeso(gatewayFees)}</span>
        </div>
      )}
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, color: 'var(--erp-danger)', fontWeight: 600, marginTop: 2 }}>
        <span>Expenses:</span>
        <span className="erp-tabular">{formatOwnerPeso(exp)}</span>
      </div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          gap: 16,
          borderTop: '1px solid var(--erp-border)',
          marginTop: 6,
          paddingTop: 5,
          fontWeight: 700,
          color: net >= 0 ? 'var(--erp-success)' : 'var(--erp-danger)',
        }}
      >
        <span>Net Profit:</span>
        <span className="erp-tabular">{formatOwnerPeso(net)}</span>
      </div>
    </div>
  );
};

const SurfaceSection = ({ title, subtitle, action, badge, children }) => (
  <div className="erp-surface" style={{ overflow: 'hidden' }}>
    <div
      style={{
        padding: '13px 18px',
        borderBottom: '1px solid var(--erp-border)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: 12,
        flexWrap: 'wrap',
      }}
    >
      <div>
        <h3 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: 'var(--erp-text)' }}>{title}</h3>
        {subtitle && (
          <p style={{ margin: '2px 0 0', fontSize: 12, color: 'var(--erp-text-muted)' }}>{subtitle}</p>
        )}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        {badge}
        {action && (
          <button
            type="button"
            onClick={action.fn}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 3,
              background: 'none',
              border: 'none',
              padding: 0,
              cursor: 'pointer',
              color: 'var(--erp-accent-text)',
              fontSize: 12.5,
              fontWeight: 700,
            }}
          >
            <span>{action.label}</span>
            <ChevronRightIcon sx={{ fontSize: 15 }} />
          </button>
        )}
      </div>
    </div>
    {children}
  </div>
);

const MetricCell = ({ label, value, meta, chipText, chipTone = 'neutral', valueColor, borderRight = true }) => {
  const toneStyles = {
    accent: { bg: 'var(--erp-accent-soft)', color: 'var(--erp-accent-text)', border: 'var(--erp-accent-border)' },
    success: { bg: 'var(--erp-success-soft)', color: 'var(--erp-success)', border: 'transparent' },
    danger: { bg: 'var(--erp-danger-soft)', color: 'var(--erp-danger)', border: 'transparent' },
    warning: { bg: 'var(--erp-warning-soft)', color: 'var(--erp-warning)', border: 'transparent' },
    neutral: { bg: 'var(--erp-subtle)', color: 'var(--erp-text-secondary)', border: 'var(--erp-border)' },
  }[chipTone] || { bg: 'var(--erp-subtle)', color: 'var(--erp-text-secondary)', border: 'var(--erp-border)' };

  return (
    <div
      style={{
        padding: '16px 18px',
        borderRight: borderRight ? '1px solid var(--erp-border)' : 'none',
        display: 'flex',
        flexDirection: 'column',
        gap: 6,
        minWidth: 0,
      }}
    >
      <div style={{ fontSize: 11.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--erp-text-muted)' }}>
        {label}
      </div>
      <div
        className="erp-tabular"
        style={{
          fontSize: typeof value === 'string' && value.length > 13 ? 21 : 24,
          fontWeight: 800,
          letterSpacing: '-0.02em',
          lineHeight: 1.15,
          color: valueColor || 'var(--erp-text)',
          wordBreak: 'break-word',
        }}
        title={typeof value === 'string' ? value : undefined}
      >
        {value}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: 2, flexWrap: 'wrap' }}>
        <span style={{ fontSize: 12, color: 'var(--erp-text-secondary)' }}>{meta}</span>
        {chipText && (
          <span
            style={{
              padding: '2px 8px',
              borderRadius: 4,
              fontSize: 11,
              fontWeight: 700,
              background: toneStyles.bg,
              color: toneStyles.color,
              border: `1px solid ${toneStyles.border}`,
              whiteSpace: 'nowrap',
            }}
          >
            {chipText}
          </span>
        )}
      </div>
    </div>
  );
};

const getOrderChipStyle = (status) => {
  const s = String(status || '').toLowerCase();
  if (s === 'completed' || s === 'delivered') {
    return { bg: 'var(--erp-success-soft)', color: 'var(--erp-success)' };
  }
  if (s === 'pending' || s === 'for verification') {
    return { bg: 'var(--erp-warning-soft)', color: 'var(--erp-warning)' };
  }
  if (s === 'cancelled' || s === 'rejected') {
    return { bg: 'var(--erp-danger-soft)', color: 'var(--erp-danger)' };
  }
  return { bg: 'var(--erp-accent-soft)', color: 'var(--erp-accent-text)' };
};

const thStyle = {
  padding: '10px 16px',
  fontSize: 11,
  fontWeight: 700,
  letterSpacing: '0.06em',
  textTransform: 'uppercase',
  color: 'var(--erp-text-muted)',
  background: 'var(--erp-surface-muted)',
  borderBottom: '1px solid var(--erp-border)',
  whiteSpace: 'nowrap',
  textAlign: 'left',
};

const tdStyle = (right = false) => ({
  padding: '11px 16px',
  fontSize: 13,
  color: 'var(--erp-text)',
  textAlign: right ? 'right' : 'left',
  borderBottom: '1px solid var(--erp-border)',
});

const OwnerDashboardPage = () => {
  const navigate = useNavigate();
  const { mode } = useAdminTheme();
  const { useMockData } = useDashboardMockData();
  const isDark = mode === 'dark';
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Build simulated daily transaction data only while Sample Data preview is turned on
  const sampleData = useMemo(
    () => (useMockData ? buildMockOwnerDashboardData() : null),
    [useMockData]
  );

  // Fetch all business metrics and chart data for the Owner dashboard
  const fetchDashboardData = async () => {
    try {
      setError(null);
      const token = localStorage.getItem('appToken');
      const API_URL = import.meta.env.VITE_API_URL || '';
      const res = await axios.get(`${API_URL}/api/owner/dashboard`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.data?.success) {
        setData(res.data.data);
      } else {
        setError(res.data?.message || 'Unable to load dashboard metrics right now.');
      }
    } catch (err) {
      console.error('Failed to fetch owner dashboard data', err);
      setError(err.response?.data?.message || 'Failed to load dashboard data. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
    const handleFocus = () => fetchDashboardData();
    window.addEventListener('focus', handleFocus);
    return () => {
      window.removeEventListener('focus', handleFocus);
    };
  }, []);

  if (loading && !data && !useMockData) {
    return <ErpDashboardSkeleton label="Loading Executive Overview..." />;
  }

  if (error && !data && !useMockData) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <DashboardDataModeToggle />
        </div>
        <div
          className="erp-surface"
          style={{
            padding: '18px 20px',
            borderColor: 'var(--erp-danger)',
            background: 'var(--erp-danger-soft)',
            color: 'var(--erp-danger)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
            flexWrap: 'wrap',
          }}
        >
          <span style={{ fontSize: 13.5, fontWeight: 600 }}>{error}</span>
          <button type="button" className="erp-btn-secondary" onClick={fetchDashboardData}>
            Reload Dashboard
          </button>
        </div>
      </div>
    );
  }

  const activeData = useMockData ? sampleData : data;
  const { totals = {}, revenueChartData = [], recentOrders = [], topProducts = [] } = activeData || {};
  const coilAlertCount = (activeData?.coilHealth?.criticalCount || 0) + (activeData?.coilHealth?.lowCount || 0);
  const coilStockBadge = coilAlertCount > 0
    ? `${coilAlertCount} Low Stock`
    : `${activeData?.coilHealth?.uniqueColorCount || 14} Colors`;

  const rawNetProfit = typeof totals.rawNetProfit === 'number'
    ? totals.rawNetProfit
    : (Number(totals.rawRevenue || 0) - Number(totals.rawTotalExpenses || 0));
  const isNetProfitPositive = rawNetProfit >= 0;
  const profitMarginLabel = isNetProfitPositive
    ? `${totals.profitMargin ?? 0}% Profit`
    : 'Net Loss';

  const revenueStroke = isDark ? '#fbbf24' : '#b45309';
  const expenseStroke = isDark ? '#f87171' : '#dc2626';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <h1 style={{ margin: 0, fontSize: 20, fontWeight: 800, color: 'var(--erp-text)', letterSpacing: '-0.02em' }}>
              Business Overview
            </h1>
            <SampleDataActiveBadge />
          </div>
          <p style={{ margin: '3px 0 0', fontSize: 13, color: 'var(--erp-text-muted)' }}>
            {new Date().toLocaleDateString('en-PH', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <DashboardDataModeToggle />
          <button
            type="button"
            className="erp-btn-primary"
            onClick={() => navigate('/owner/expenses?tab=breakdown')}
          >
            View Profit Breakdown
          </button>
        </div>
      </div>

      <SampleDataNoticeBanner />

      {error && !useMockData && (
        <div
          style={{
            padding: '12px 16px',
            borderRadius: 6,
            background: 'var(--erp-danger-soft)',
            border: '1px solid var(--erp-danger)',
            color: 'var(--erp-danger)',
            fontSize: 13,
            fontWeight: 600,
          }}
        >
          {error}
        </div>
      )}

      {/* Row 1: Financial Health Joined 3-Column Strip */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, flexWrap: 'wrap', gap: 8 }}>
          <span style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--erp-text-muted)' }}>
            Financial Health
          </span>
          <button
            type="button"
            onClick={() => navigate('/owner/expenses?tab=breakdown')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 3,
              background: 'none',
              border: 'none',
              padding: 0,
              cursor: 'pointer',
              color: 'var(--erp-accent-text)',
              fontSize: 12.5,
              fontWeight: 700,
            }}
          >
            <span>View Profit Breakdown</span>
            <ChevronRightIcon sx={{ fontSize: 15 }} />
          </button>
        </div>

        <div
          className="erp-surface"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
            overflow: 'hidden',
          }}
        >
          <MetricCell
            label="Gross Collected Revenue"
            value={formatOwnerPeso(totals.rawRevenue, totals.revenue)}
            meta={totals.rawPendingBalanceTotal > 0
              ? `Pending 50%: ${formatOwnerPeso(totals.rawPendingBalanceTotal, totals.pendingBalanceTotal)}`
              : 'Collected Total'}
            chipText="Collected"
            chipTone="accent"
            valueColor="var(--erp-accent-text)"
          />
          <MetricCell
            label="Total Company Expenses"
            value={formatOwnerPeso(totals.rawTotalExpenses, totals.totalExpenses)}
            meta={`${totals.expenseCategoriesCount || 0} ${(totals.expenseCategoriesCount || 0) === 1 ? 'Category' : 'Categories'}`}
            chipText="Verified"
            chipTone="danger"
            valueColor="var(--erp-danger)"
          />
          <MetricCell
            label="Net Profit"
            value={formatOwnerPeso(rawNetProfit, totals.netProfit)}
            meta="After PayPal Fees & Expenses"
            chipText={profitMarginLabel}
            chipTone={isNetProfitPositive ? 'success' : 'danger'}
            valueColor={isNetProfitPositive ? 'var(--erp-success)' : 'var(--erp-danger)'}
            borderRight={false}
          />
        </div>
      </div>

      {/* Row 2: Operations & Volume Joined 3-Column Strip */}
      <div>
        <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--erp-text-muted)', marginBottom: 8 }}>
          Operations &amp; Volume
        </div>

        <div
          className="erp-surface"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
            overflow: 'hidden',
          }}
        >
          <MetricCell
            label="Raw Coil Stock"
            value={totals.rawCoilMeters || `${activeData?.coilHealth?.totalCoils || 0} Coils`}
            meta="Imus Warehouse Coils"
            chipText={coilStockBadge}
            chipTone={coilAlertCount > 0 ? 'warning' : 'success'}
          />
          <MetricCell
            label="Total Orders"
            value={totals.orders ?? 0}
            meta="All Valid Orders"
            chipText="Active"
            chipTone="neutral"
          />
          <MetricCell
            label="Avg Order Value"
            value={formatOwnerPeso(totals.rawAvgOrderValue, totals.avgOrderValue)}
            meta="Average Spend"
            chipText="Order Avg"
            chipTone="neutral"
            borderRight={false}
          />
        </div>
      </div>

      {/* 30-Day Revenue vs. Expenses Area Chart */}
      <SurfaceSection
        title="30-Day Revenue vs. Expenses"
        subtitle="Daily collected revenue compared against Finance-approved company expenses"
        action={{ label: 'View All Expenses', fn: () => navigate('/owner/expenses?tab=expenses') }}
      >
        <div style={{ width: '100%', height: 300, padding: '16px 16px 12px' }}>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={revenueChartData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="ownerErpRevFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={revenueStroke} stopOpacity={0.28} />
                  <stop offset="95%" stopColor={revenueStroke} stopOpacity={0} />
                </linearGradient>
                <linearGradient id="ownerErpExpFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={expenseStroke} stopOpacity={0.22} />
                  <stop offset="95%" stopColor={expenseStroke} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--erp-border)" vertical={false} />
              <XAxis dataKey="date" stroke="var(--erp-text-muted)" fontSize={12} tickLine={false} axisLine={false} />
              <YAxis stroke="var(--erp-text-muted)" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `₱${value.toLocaleString()}`} />
              <Tooltip content={<OwnerProfitTooltip />} />
              <Legend wrapperStyle={{ fontSize: '12px', paddingTop: 6 }} />
              <Area type="monotone" dataKey="revenue" name="Collected Revenue" stroke={revenueStroke} strokeWidth={2.2} fillOpacity={1} fill="url(#ownerErpRevFill)" />
              <Area type="monotone" dataKey="expenses" name="Company Expenses" stroke={expenseStroke} strokeWidth={2} fillOpacity={1} fill="url(#ownerErpExpFill)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </SurfaceSection>

      {/* Side-by-side Top Selling Products & Raw Material Coil Stock */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 18 }}>
        <SurfaceSection
          title="Top Selling Products"
          action={{ label: 'View All Product Sales', fn: () => navigate('/owner/expenses?tab=products') }}
        >
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  <th style={thStyle}>Product</th>
                  <th style={thStyle}>Sold</th>
                  <th style={{ ...thStyle, textAlign: 'right' }}>Generated Revenue</th>
                </tr>
              </thead>
              <tbody>
                {topProducts.length === 0 ? (
                  <tr>
                    <td colSpan={3} style={{ padding: 28, textAlign: 'center', color: 'var(--erp-text-muted)', fontSize: 13 }}>
                      No product sales recorded yet.
                    </td>
                  </tr>
                ) : (
                  topProducts.map((p) => (
                    <tr key={p.name}>
                      <td style={tdStyle()}>
                        <div style={{ fontWeight: 600, color: 'var(--erp-text)' }}>{p.name}</div>
                        <div style={{ fontSize: 11.5, color: 'var(--erp-text-muted)' }}>{p.type}</div>
                      </td>
                      <td style={tdStyle()} className="erp-tabular">{p.sold}</td>
                      <td style={{ ...tdStyle(true), color: 'var(--erp-success)', fontWeight: 700 }} className="erp-tabular">
                        {p.revenueStr}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </SurfaceSection>

        <SurfaceSection
          title="Raw Material Coil Stock"
          badge={(
            <span
              className="erp-tabular"
              style={{
                padding: '2px 8px',
                borderRadius: 4,
                fontSize: 11.5,
                fontWeight: 700,
                background: 'var(--erp-success-soft)',
                color: 'var(--erp-success)',
              }}
            >
              {(activeData?.coilHealth?.totalCoils || 0).toLocaleString()} rolls in stock
            </span>
          )}
        >
          <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ fontSize: 12, color: 'var(--erp-text-muted)' }}>
              Steel coils tracked across {activeData?.coilHealth?.uniqueColorCount || 14} finishes
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, overflowY: 'auto', maxHeight: 240 }}>
              {activeData?.coilHealth?.lowCoils && activeData.coilHealth.lowCoils.length > 0 ? (
                activeData.coilHealth.lowCoils.map((c) => {
                  const isEmpty = (c.availableMeters || 0) === 0;
                  return (
                    <div
                      key={c.name}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '10px 12px',
                        borderRadius: 6,
                        background: isEmpty ? 'var(--erp-danger-soft)' : 'var(--erp-warning-soft)',
                        border: `1px solid ${isEmpty ? 'var(--erp-danger)' : 'var(--erp-accent-border)'}`,
                      }}
                    >
                      <div style={{ display: 'flex', flexDirection: 'column' }}>
                        <span style={{ color: isEmpty ? 'var(--erp-danger)' : 'var(--erp-warning)', fontSize: 13, fontWeight: 700 }}>
                          {c.name}
                        </span>
                        <span style={{ color: 'var(--erp-text-muted)', fontSize: 11.5 }}>
                          Minimum alert: {c.minAlertMeters || 1} roll
                        </span>
                      </div>
                      <span
                        className="erp-tabular"
                        style={{
                          padding: '2px 8px',
                          borderRadius: 4,
                          fontSize: 11.5,
                          fontWeight: 700,
                          background: 'var(--erp-surface)',
                          color: isEmpty ? 'var(--erp-danger)' : 'var(--erp-warning)',
                          border: `1px solid ${isEmpty ? 'var(--erp-danger)' : 'var(--erp-accent-border)'}`,
                        }}
                      >
                        {c.availableMeters || 0} {(c.availableMeters || 0) === 1 ? 'roll' : 'rolls'}
                      </span>
                    </div>
                  );
                })
              ) : (
                <div style={{ textAlign: 'center', padding: '28px 12px', color: 'var(--erp-success)', fontSize: 13 }}>
                  <p style={{ margin: 0, fontWeight: 700 }}>
                    All {activeData?.coilHealth?.totalCoils || 56} steel coil rolls are in optimal stock.
                  </p>
                  <span style={{ fontSize: 12, color: 'var(--erp-text-muted)' }}>
                    Raw materials ready for production.
                  </span>
                </div>
              )}
            </div>
          </div>
        </SurfaceSection>
      </div>

      {/* Recent Actionable Orders */}
      <SurfaceSection title="Recent Actionable Orders">
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <th style={thStyle}>Order ID</th>
                <th style={thStyle}>Customer</th>
                <th style={thStyle}>Status</th>
                <th style={{ ...thStyle, textAlign: 'right' }}>Total</th>
              </tr>
            </thead>
            <tbody>
              {recentOrders.length === 0 ? (
                <tr>
                  <td colSpan={4} style={{ padding: 28, textAlign: 'center', color: 'var(--erp-text-muted)', fontSize: 13 }}>
                    No pending actionable orders right now.
                  </td>
                </tr>
              ) : (
                recentOrders.map((o) => {
                  const chipStyle = getOrderChipStyle(o.status);
                  return (
                    <tr key={o.id}>
                      <td style={{ ...tdStyle(), color: 'var(--erp-accent-text)', fontWeight: 700 }} className="erp-mono">
                        {o.id}
                      </td>
                      <td style={{ ...tdStyle(), fontWeight: 600 }}>{o.customer}</td>
                      <td style={tdStyle()}>
                        <span
                          style={{
                            display: 'inline-block',
                            padding: '2px 8px',
                            borderRadius: 4,
                            fontSize: 11.5,
                            fontWeight: 700,
                            background: chipStyle.bg,
                            color: chipStyle.color,
                          }}
                        >
                          {o.status}
                        </span>
                      </td>
                      <td style={{ ...tdStyle(true), fontWeight: 700 }} className="erp-tabular">{o.total}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </SurfaceSection>
    </div>
  );
};

export default OwnerDashboardPage;
