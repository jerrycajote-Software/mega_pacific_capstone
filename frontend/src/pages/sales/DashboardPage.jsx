import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { Box, CircularProgress } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { CustomChevronRightIcon as ChevronRightIcon } from '../../components/icons';

// Sales Operations Overview structured as an Industrial ERP workspace
const SalesDashboard = () => {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');
  const [lastUpdated, setLastUpdated] = useState(new Date());
  const [hoveredBarIndex, setHoveredBarIndex] = useState(null);
  const [coilSummary, setCoilSummary] = useState(null);

  const API_URL = import.meta.env.VITE_API_URL || '';

  const fetchDashboardData = useCallback(async () => {
    try {
      setFetchError('');
      const token = localStorage.getItem('appToken');
      const res = await axios.get(`${API_URL}/api/sales/dashboard`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.data?.success) {
        setData(res.data.data);
        setLastUpdated(new Date());
      } else {
        setFetchError(res.data?.message || 'Unable to load sales dashboard right now.');
      }

      try {
        const coilRes = await axios.get(`${API_URL}/api/logistic/coils/summary`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (coilRes.data?.success) {
          setCoilSummary(coilRes.data.data);
        }
      } catch {
        // Ignore coil summary errors so core sales metrics still render
      }
    } catch (err) {
      console.error('Failed to fetch sales dashboard data', err);
      setFetchError(
        err.response?.data?.message ||
        err.response?.data?.error ||
        'Unable to connect to the server to load Sales Overview.'
      );
    } finally {
      setLoading(false);
    }
  }, [API_URL]);

  useEffect(() => {
    fetchDashboardData();
    const handleFocus = () => fetchDashboardData();
    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [fetchDashboardData]);

  const handleRetryDashboardLoad = () => {
    setLoading(true);
    fetchDashboardData();
  };

  if (loading) {
    return (
      <div className="erp-surface" style={{ minHeight: '55vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12 }}>
        <CircularProgress size={28} sx={{ color: 'var(--erp-accent)' }} />
        <span style={{ fontSize: '13px', fontWeight: 500, color: 'var(--erp-text-muted)' }}>
          Loading Sales Overview...
        </span>
      </div>
    );
  }

  if (fetchError || !data) {
    return (
      <div className="erp-surface" style={{ padding: '24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <span style={{ fontSize: '13px', fontWeight: 600, color: '#dc2626' }}>
          {fetchError || 'No dashboard metrics available.'}
        </span>
        <button type="button" className="erp-btn-secondary" onClick={handleRetryDashboardLoad}>
          Retry Loading Overview
        </button>
      </div>
    );
  }

  const {
    counts = {},
    dailyActivity = {},
    totals = {},
    topProducts = [],
    salesTrend = [],
    customerService = {},
    salesQuota = null
  } = data;

  const totalPipelineActive = (counts.pending || 0) + (counts.processing || 0);
  const maxWeeklyOrders = Math.max(...(salesTrend.map((s) => s.orders || 0)), 1);
  const peakSlot = salesTrend.reduce((best, slot) => ((slot.orders || 0) >= (best?.orders || 0) ? slot : best), salesTrend[0] || null);
  const hoveredSlot = hoveredBarIndex !== null ? salesTrend[hoveredBarIndex] : null;

  const criticalCoils = Number(coilSummary?.criticalCount || 0);
  const lowCoils = Number(coilSummary?.lowCount || 0);
  const lowCoilTotal = criticalCoils + lowCoils;

  const attentionItems = [];
  if ((counts.pending || 0) > 0) {
    attentionItems.push({
      id: 'pending-orders',
      dotColor: '#f59e0b',
      text: `${counts.pending} customer ${counts.pending === 1 ? 'order is' : 'orders are'} awaiting Sales approval`,
      actionLabel: 'Review Orders',
      path: '/sales/orders',
    });
  }
  if ((customerService?.openInquiries || 0) > 0) {
    attentionItems.push({
      id: 'open-inquiries',
      dotColor: 'var(--erp-accent)',
      text: `${customerService.openInquiries} open customer support ${customerService.openInquiries === 1 ? 'inquiry requires' : 'inquiries require'} a reply`,
      actionLabel: 'Open Support',
      path: '/sales/customer-service',
    });
  }
  if (lowCoilTotal > 0) {
    attentionItems.push({
      id: 'low-coils',
      dotColor: criticalCoils > 0 ? '#ef4444' : '#f59e0b',
      text: `${lowCoilTotal} steel coil ${lowCoilTotal === 1 ? 'gauge is' : 'gauges are'} ${criticalCoils > 0 ? 'at critical stock level' : 'running low'}`,
      actionLabel: 'Check Products',
      path: '/sales/pre-order-products',
    });
  }
  if ((customerService?.pendingReviews || 0) > 0) {
    attentionItems.push({
      id: 'pending-reviews',
      dotColor: '#64748b',
      text: `${customerService.pendingReviews} customer ${customerService.pendingReviews === 1 ? 'review has' : 'reviews have'} no Sales reply yet`,
      actionLabel: 'Reply to Reviews',
      path: '/sales/reviews',
    });
  }

  const maxProductSold = Math.max(...(topProducts || []).map((p) => p.sold || 0), 1);
  const quotaPct = Math.min(Math.max(Number(salesQuota?.progressPercent ?? 0), 0), 100);
  const rawQuotaPct = Number(salesQuota?.rawProgressPercent ?? 0);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', paddingBottom: '24px' }}>
      {/* Page title row with synced timestamp */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '20px', fontWeight: 700, color: 'var(--erp-text)', letterSpacing: '-0.02em' }}>
            Sales Overview
          </h1>
          <p style={{ margin: '2px 0 0', fontSize: '12.5px', color: 'var(--erp-text-muted)' }}>
            {new Date().toLocaleDateString('en-PH', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
            {' · '}
            Synced {lastUpdated.toLocaleTimeString('en-PH', { hour: '2-digit', minute: '2-digit' })}
          </p>
        </div>
      </div>

      {/* Joined 4-Column Summary Strip */}
      <Box
        className="erp-surface"
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))', xl: 'repeat(4, minmax(0, 1fr))' },
          overflow: 'hidden',
          '& > div': {
            p: '18px 20px',
            borderBottom: { xs: '1px solid var(--erp-border)', xl: 'none' },
            borderRight: { sm: '1px solid var(--erp-border)' },
          },
          '& > div:last-child': {
            borderBottom: 'none',
            borderRight: 'none',
          },
          '& > div:nth-of-type(2)': {
            borderRight: { xs: 'none', sm: 'none', xl: '1px solid var(--erp-border)' },
          },
          '& > div:nth-of-type(3)': {
            borderBottom: { xs: '1px solid var(--erp-border)', sm: 'none' },
          },
        }}
      >
        <div>
          <div style={{ fontSize: '12px', fontWeight: 500, color: 'var(--erp-text-muted)' }}>Gross Revenue</div>
          <div className="erp-tabular" style={{ fontSize: '24px', fontWeight: 700, color: 'var(--erp-text)', marginTop: 4, letterSpacing: '-0.02em' }}>
            {totals?.revenue || '₱0'}
          </div>
          <div className="erp-tabular" style={{ fontSize: '12px', color: 'var(--erp-text-secondary)', marginTop: 4 }}>
            {totals?.orders || 0} orders
            {totals?.rawPendingBalanceTotal > 0 && (
              <>
                {' · '}
                <span style={{ color: '#d97706', fontWeight: 600 }}>Pending 50%: {totals.pendingBalanceTotal}</span>
              </>
            )}
          </div>
        </div>

        <div>
          <div style={{ fontSize: '12px', fontWeight: 500, color: 'var(--erp-text-muted)' }}>Orders in Progress</div>
          <div className="erp-tabular" style={{ fontSize: '24px', fontWeight: 700, color: 'var(--erp-text)', marginTop: 4, letterSpacing: '-0.02em' }}>
            {totalPipelineActive}
          </div>
          <div className="erp-tabular" style={{ fontSize: '12px', color: 'var(--erp-text-secondary)', marginTop: 4 }}>
            {counts.pending || 0} pending approval · {counts.processing || 0} in production
          </div>
        </div>

        <div>
          <div style={{ fontSize: '12px', fontWeight: 500, color: 'var(--erp-text-muted)' }}>Out for Delivery</div>
          <div className="erp-tabular" style={{ fontSize: '24px', fontWeight: 700, color: 'var(--erp-text)', marginTop: 4, letterSpacing: '-0.02em' }}>
            {counts.delivery || 0}
          </div>
          <div className="erp-tabular" style={{ fontSize: '12px', color: 'var(--erp-text-secondary)', marginTop: 4 }}>
            {dailyActivity.delivered || 0} delivered today by truck
          </div>
        </div>

        <div>
          <div style={{ fontSize: '12px', fontWeight: 500, color: 'var(--erp-text-muted)' }}>Customer Rating</div>
          <div className="erp-tabular" style={{ fontSize: '24px', fontWeight: 700, color: 'var(--erp-text)', marginTop: 4, letterSpacing: '-0.02em' }}>
            {customerService?.averageRating || '4.9'} / 5.0
          </div>
          <div className="erp-tabular" style={{ fontSize: '12px', color: 'var(--erp-text-secondary)', marginTop: 4 }}>
            {customerService?.openInquiries || 0} open inquiries · {customerService?.pendingReviews || 0} awaiting reply
          </div>
        </div>
      </Box>

      {/* Needs Attention Triage Ledger */}
      {attentionItems.length > 0 && (
        <div className="erp-surface" style={{ overflow: 'hidden' }}>
          <div
            style={{
              padding: '10px 16px',
              backgroundColor: 'var(--erp-subtle)',
              borderBottom: '1px solid var(--erp-border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--erp-text)' }}>Needs Attention</span>
            <span className="erp-tabular" style={{ fontSize: '12px', color: 'var(--erp-text-muted)' }}>
              {attentionItems.length} {attentionItems.length === 1 ? 'item' : 'items'}
            </span>
          </div>
          <div>
            {attentionItems.map((item, idx) => (
              <div
                key={item.id}
                onClick={() => navigate(item.path)}
                style={{
                  padding: '11px 16px',
                  borderBottom: idx < attentionItems.length - 1 ? '1px solid var(--erp-border)' : 'none',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  cursor: 'pointer',
                  backgroundColor: 'var(--erp-surface)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                  <span style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: item.dotColor, flexShrink: 0 }} />
                  <span style={{ fontSize: '13px', fontWeight: 500, color: 'var(--erp-text)' }}>{item.text}</span>
                </div>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, fontSize: '12px', fontWeight: 600, color: 'var(--erp-accent-text)', whiteSpace: 'nowrap' }}>
                  {item.actionLabel}
                  <ChevronRightIcon sx={{ fontSize: 15 }} />
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Asymmetric 2-Column Workspace */}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', xl: '8fr 4fr' },
          gap: '20px',
          alignItems: 'start',
        }}
      >
        {/* Left Column: 7-Day Volume + Top Selling Roofing Profiles */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', minWidth: 0 }}>
          {/* 7-Day Order Volume */}
          <div className="erp-surface" style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
              <div>
                <h2 style={{ margin: 0, fontSize: '14px', fontWeight: 600, color: 'var(--erp-text)' }}>
                  7-Day Order Volume
                </h2>
                <p style={{ margin: '2px 0 0', fontSize: '12px', color: 'var(--erp-text-muted)' }}>
                  Daily order counts and sales across the past 7 days
                </p>
              </div>
              <span
                className="erp-tabular"
                style={{
                  fontSize: '12px',
                  fontWeight: 500,
                  padding: '4px 10px',
                  borderRadius: 6,
                  backgroundColor: 'var(--erp-subtle)',
                  border: '1px solid var(--erp-border)',
                  color: 'var(--erp-text-secondary)',
                }}
              >
                {hoveredSlot
                  ? `${hoveredSlot.date}: ${hoveredSlot.orders} ${hoveredSlot.orders === 1 ? 'order' : 'orders'} · ₱${Number(hoveredSlot.revenue || 0).toLocaleString()}`
                  : peakSlot
                    ? `Peak: ${peakSlot.orders || 0} ${peakSlot.orders === 1 ? 'order' : 'orders'} (${peakSlot.date || peakSlot.day})`
                    : 'No weekly data'}
              </span>
            </div>

            <div style={{ position: 'relative', paddingTop: '12px' }}>
              <div
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  top: 12,
                  bottom: 26,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  pointerEvents: 'none',
                }}
              >
                <div style={{ borderBottom: '1px dashed var(--erp-border)' }} />
                <div style={{ borderBottom: '1px dashed var(--erp-border)' }} />
                <div style={{ borderBottom: '1px dashed var(--erp-border)' }} />
                <div style={{ borderBottom: '1px solid var(--erp-border)' }} />
              </div>

              <div
                style={{
                  position: 'relative',
                  zIndex: 1,
                  height: 156,
                  display: 'grid',
                  gridTemplateColumns: `repeat(${Math.max(salesTrend.length, 1)}, minmax(0, 1fr))`,
                  gap: '10px',
                  alignItems: 'end',
                }}
              >
                {salesTrend.map((slot, idx) => {
                  const pct = maxWeeklyOrders > 0 ? Math.max(Math.round(((slot.orders || 0) / maxWeeklyOrders) * 100), 8) : 8;
                  const isHovered = hoveredBarIndex === idx;
                  return (
                    <div
                      key={slot.date || slot.day || idx}
                      onMouseEnter={() => setHoveredBarIndex(idx)}
                      onMouseLeave={() => setHoveredBarIndex(null)}
                      style={{
                        height: '100%',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'flex-end',
                        gap: '6px',
                        cursor: 'pointer',
                      }}
                    >
                      <span
                        className="erp-tabular"
                        style={{
                          fontSize: '12px',
                          fontWeight: 600,
                          color: isHovered ? 'var(--erp-accent-text)' : 'var(--erp-text-muted)',
                        }}
                      >
                        {slot.orders || 0}
                      </span>
                      <div
                        style={{
                          width: '100%',
                          maxWidth: 38,
                          height: `${pct}%`,
                          minHeight: 8,
                          borderRadius: '3px 3px 0 0',
                          backgroundColor: (slot.orders || 0) > 0 ? 'var(--erp-accent)' : 'var(--erp-border)',
                          opacity: isHovered ? 1 : ((slot.orders || 0) > 0 ? 0.85 : 0.55),
                          transition: 'opacity 0.15s ease',
                        }}
                      />
                      <span
                        style={{
                          fontSize: '12px',
                          fontWeight: isHovered ? 600 : 400,
                          color: isHovered ? 'var(--erp-text)' : 'var(--erp-text-muted)',
                        }}
                      >
                        {slot.day}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Top Selling Roofing Profiles Table */}
          <div className="erp-surface" style={{ overflow: 'hidden' }}>
            <div
              style={{
                padding: '14px 20px',
                borderBottom: '1px solid var(--erp-border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
              }}
            >
              <div>
                <h2 style={{ margin: 0, fontSize: '14px', fontWeight: 600, color: 'var(--erp-text)' }}>
                  Top Selling Roofing Profiles
                </h2>
                <p style={{ margin: '2px 0 0', fontSize: '12px', color: 'var(--erp-text-muted)' }}>
                  Ranked by units sold across non-cancelled orders
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('/sales/pre-order-products')}
                style={{
                  background: 'none',
                  border: 'none',
                  padding: 0,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 3,
                  fontSize: '12px',
                  fontWeight: 600,
                  color: 'var(--erp-accent-text)',
                  cursor: 'pointer',
                }}
              >
                View Catalog
                <ChevronRightIcon sx={{ fontSize: 15 }} />
              </button>
            </div>

            {(!topProducts || topProducts.length === 0) ? (
              <div style={{ padding: '28px', textAlign: 'center', fontSize: '13px', color: 'var(--erp-text-muted)' }}>
                No product sales recorded yet.
              </div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                  <thead>
                    <tr style={{ backgroundColor: 'var(--erp-subtle)', borderBottom: '1px solid var(--erp-border)', fontSize: '12px', fontWeight: 600, color: 'var(--erp-text-muted)' }}>
                      <th style={{ padding: '10px 16px', width: 44 }}>#</th>
                      <th style={{ padding: '10px 16px' }}>Product</th>
                      <th style={{ padding: '10px 16px' }}>Profile</th>
                      <th style={{ padding: '10px 16px', minWidth: 160 }}>Volume</th>
                      <th style={{ padding: '10px 16px', textAlign: 'right' }}>Revenue</th>
                    </tr>
                  </thead>
                  <tbody>
                    {topProducts.map((product, idx) => {
                      const pct = Math.max(Math.round(((product.sold || 0) / maxProductSold) * 100), 6);
                      const rankText = String(idx + 1).padStart(2, '0');
                      return (
                        <tr
                          key={product.name || idx}
                          style={{
                            borderBottom: idx < topProducts.length - 1 ? '1px solid var(--erp-border)' : 'none',
                            fontSize: '13px',
                          }}
                        >
                          <td className="erp-mono" style={{ padding: '12px 16px', fontSize: '12px', color: 'var(--erp-text-muted)' }}>
                            {rankText}
                          </td>
                          <td style={{ padding: '12px 16px', fontWeight: 600, color: 'var(--erp-text)' }}>
                            {product.name}
                          </td>
                          <td style={{ padding: '12px 16px', fontSize: '12px', color: 'var(--erp-text-secondary)' }}>
                            {product.type}
                          </td>
                          <td className="erp-tabular" style={{ padding: '12px 16px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                              <div style={{ flex: 1, height: 6, borderRadius: 99, backgroundColor: 'var(--erp-subtle)', overflow: 'hidden' }}>
                                <div style={{ height: '100%', width: `${pct}%`, borderRadius: 99, backgroundColor: 'var(--erp-accent)' }} />
                              </div>
                              <span style={{ fontSize: '12px', color: 'var(--erp-text-secondary)', minWidth: 52, textAlign: 'right' }}>
                                {product.sold || 0} pcs
                              </span>
                            </div>
                          </td>
                          <td className="erp-tabular" style={{ padding: '12px 16px', textAlign: 'right', fontWeight: 600, color: 'var(--erp-text)' }}>
                            {product.revenue}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Business Sales Target + Today's Activity */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', minWidth: 0 }}>
          {/* Monthly Sales Target */}
          <div className="erp-surface" style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <h2 style={{ margin: 0, fontSize: '14px', fontWeight: 600, color: 'var(--erp-text)' }}>
                {salesQuota?.periodLabel || 'Business Sales Target'}
              </h2>
              <button
                type="button"
                onClick={() => navigate('/sales/sales-target')}
                style={{
                  background: 'none',
                  border: 'none',
                  padding: 0,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 3,
                  fontSize: '12px',
                  fontWeight: 600,
                  color: 'var(--erp-accent-text)',
                  cursor: 'pointer',
                }}
              >
                Details
                <ChevronRightIcon sx={{ fontSize: 15 }} />
              </button>
            </div>

            {salesQuota ? (
              <>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 }}>
                    <span className="erp-tabular" style={{ fontSize: '20px', fontWeight: 700, color: 'var(--erp-text)' }}>
                      {salesQuota.formattedCurrentSales ?? '₱0'}
                    </span>
                    <span className="erp-tabular" style={{ fontSize: '12px', fontWeight: 600, color: 'var(--erp-accent-text)' }}>
                      {rawQuotaPct}%
                    </span>
                  </div>
                  <div style={{ height: 7, borderRadius: 99, backgroundColor: 'var(--erp-subtle)', overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: `${quotaPct}%`, borderRadius: 99, backgroundColor: 'var(--erp-accent)' }} />
                  </div>
                  <div className="erp-tabular" style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: 'var(--erp-text-muted)' }}>
                    <span>Target: {salesQuota.formattedTargetAmount ?? '₱0'}</span>
                    <span>
                      {salesQuota.isQuotaReached ? 'Target reached' : `${salesQuota.formattedRemainingAmount ?? '₱0'} left`}
                    </span>
                  </div>
                </div>

                {salesQuota.noteToSales && (
                  <div
                    style={{
                      padding: '10px 12px',
                      borderRadius: 6,
                      backgroundColor: 'var(--erp-subtle)',
                      border: '1px solid var(--erp-border)',
                      fontSize: '12px',
                      lineHeight: 1.5,
                    }}
                  >
                    <div style={{ fontWeight: 600, color: 'var(--erp-text)', marginBottom: 2 }}>Note from Owner</div>
                    <div style={{ color: 'var(--erp-text-secondary)' }}>{salesQuota.noteToSales}</div>
                  </div>
                )}
              </>
            ) : (
              <p style={{ margin: 0, fontSize: '12.5px', color: 'var(--erp-text-muted)' }}>
                No active sales target has been set by the Business Owner yet.
              </p>
            )}
          </div>

          {/* Today's Activity Ledger */}
          <div className="erp-surface" style={{ overflow: 'hidden' }}>
            <div style={{ padding: '14px 20px', borderBottom: '1px solid var(--erp-border)' }}>
              <h2 style={{ margin: 0, fontSize: '14px', fontWeight: 600, color: 'var(--erp-text)' }}>
                Today&apos;s Activity
              </h2>
            </div>
            <div>
              {[
                { label: 'New orders placed', value: dailyActivity.newOrders ?? 0 },
                { label: 'In production / processing', value: counts.processing ?? 0 },
                { label: 'Delivered today', value: dailyActivity.delivered ?? 0 },
                { label: 'Pending approvals', value: counts.pending ?? 0, highlight: (counts.pending || 0) > 0 },
              ].map((row, idx, arr) => (
                <div
                  key={row.label}
                  style={{
                    padding: '11px 20px',
                    borderBottom: idx < arr.length - 1 ? '1px solid var(--erp-border)' : 'none',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    fontSize: '12.5px',
                  }}
                >
                  <span style={{ color: 'var(--erp-text-secondary)' }}>{row.label}</span>
                  <span
                    className="erp-tabular"
                    style={{
                      fontWeight: 600,
                      color: row.highlight ? '#d97706' : 'var(--erp-text)',
                    }}
                  >
                    {row.value}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Box>
    </div>
  );
};

export default SalesDashboard;
