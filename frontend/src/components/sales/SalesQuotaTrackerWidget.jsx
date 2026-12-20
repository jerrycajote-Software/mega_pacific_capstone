import React from 'react';
import { Box } from '@mui/material';

// Pick badge and progress bar colors based on the current quota progress percentage
const getSalesQuotaPalette = (statusLabel, rawProgressPercent) => {
  if (statusLabel === 'Target Reached' || rawProgressPercent >= 100) {
    return {
      badgeColor: '#15803d',
      badgeBg: 'rgba(22, 163, 74, 0.12)',
      barColor: '#16a34a'
    };
  }
  if (statusLabel === 'On Track' || rawProgressPercent >= 70) {
    return {
      badgeColor: '#1d4ed8',
      badgeBg: 'rgba(37, 99, 235, 0.12)',
      barColor: '#2563eb'
    };
  }
  if (statusLabel === 'In Progress' || rawProgressPercent >= 35) {
    return {
      badgeColor: '#b45309',
      badgeBg: 'rgba(245, 158, 11, 0.14)',
      barColor: '#d97706'
    };
  }
  return {
    badgeColor: '#b91c1c',
    badgeBg: 'rgba(239, 68, 68, 0.12)',
    barColor: '#d97706'
  };
};

const SalesQuotaTrackerWidget = ({ salesQuota }) => {
  if (!salesQuota) {
    return (
      <div className="erp-section" style={{ padding: '20px 0', borderTop: '1px solid var(--erp-border)', borderBottom: '1px solid var(--erp-border)' }}>
        <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--erp-text)' }}>
          Business Sales Target from Owner
        </div>
        <p style={{ margin: '6px 0 0', fontSize: '13px', color: 'var(--erp-text-muted)' }}>
          No active sales target has been set by the Business Owner yet.
        </p>
      </div>
    );
  }

  const rawPercent = Number(salesQuota.rawProgressPercent ?? 0);
  const progressPercent = Math.min(Math.max(Number(salesQuota.progressPercent ?? 0), 0), 100);
  const palette = getSalesQuotaPalette(salesQuota.statusLabel, rawPercent);

  const updatedLabel = salesQuota.updatedAt
    ? `Updated by ${salesQuota.updatedBy || 'Business Owner'} · ${new Date(salesQuota.updatedAt).toLocaleString('en-PH', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}`
    : `Set by ${salesQuota.updatedBy || 'Business Owner'}`;

  return (
    <div className="erp-section">
      {/* Header row with period and status tag */}
      <div
        style={{
          padding: '0 0 14px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 10,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <h2 style={{ margin: 0, fontSize: '14px', fontWeight: 600, color: 'var(--erp-text)' }}>
            {salesQuota.periodLabel || 'Monthly Sales Target'}
          </h2>
          {salesQuota.periodRangeText && (
            <span style={{ fontSize: '12px', color: 'var(--erp-text-muted)' }}>
              ({salesQuota.periodRangeText})
            </span>
          )}
        </div>

        <span
          style={{
            fontSize: '12px',
            fontWeight: 600,
            padding: '3px 10px',
            borderRadius: 4,
            color: palette.badgeColor,
            backgroundColor: palette.badgeBg,
          }}
        >
          {salesQuota.statusLabel || 'In Progress'}
        </span>
      </div>

      {/* Open 4-column summary strip */}
      <Box
        className="erp-kpi-strip"
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))', xl: 'repeat(4, minmax(0, 1fr))' },
          '& > div': {
            py: '18px',
            px: { xs: 0, sm: '20px' },
            borderBottom: { xs: '1px solid var(--erp-border)', xl: 'none' },
            borderRight: { xs: 'none', sm: '1px solid var(--erp-border)' },
          },
          '& > div:nth-of-type(1)': {
            pl: 0,
          },
          '& > div:nth-of-type(2)': {
            borderRight: { xs: 'none', sm: 'none', xl: '1px solid var(--erp-border)' },
            pr: { sm: 0, xl: '20px' },
          },
          '& > div:nth-of-type(3)': {
            borderBottom: { xs: '1px solid var(--erp-border)', sm: 'none' },
            pl: { sm: 0, xl: '20px' },
          },
          '& > div:last-child': {
            borderBottom: 'none',
            borderRight: 'none',
            pr: 0,
          },
        }}
      >
        <div>
          <div style={{ fontSize: '12px', fontWeight: 500, color: 'var(--erp-text-muted)' }}>Target Sales Quota</div>
          <div className="erp-tabular" style={{ fontSize: '22px', fontWeight: 700, color: 'var(--erp-text)', marginTop: 4 }}>
            {salesQuota.formattedTargetAmount ?? '₱0'}
          </div>
        </div>

        <div>
          <div style={{ fontSize: '12px', fontWeight: 500, color: 'var(--erp-text-muted)' }}>Current Sales Achieved</div>
          <div className="erp-tabular" style={{ fontSize: '22px', fontWeight: 700, color: 'var(--erp-accent-text)', marginTop: 4 }}>
            {salesQuota.formattedCurrentSales ?? '₱0'}
          </div>
          <div className="erp-tabular" style={{ fontSize: '12px', color: 'var(--erp-text-muted)', marginTop: 2 }}>
            {rawPercent}% of quota
          </div>
        </div>

        <div>
          <div style={{ fontSize: '12px', fontWeight: 500, color: 'var(--erp-text-muted)' }}>Remaining to Reach Target</div>
          <div className="erp-tabular" style={{ fontSize: '22px', fontWeight: 700, color: salesQuota.isQuotaReached ? '#16a34a' : '#d97706', marginTop: 4 }}>
            {salesQuota.isQuotaReached ? 'Target Reached' : (salesQuota.formattedRemainingAmount ?? '₱0')}
          </div>
        </div>

        <div>
          <div style={{ fontSize: '12px', fontWeight: 500, color: 'var(--erp-text-muted)' }}>Orders Progress</div>
          <div className="erp-tabular" style={{ fontSize: '22px', fontWeight: 700, color: 'var(--erp-text)', marginTop: 4 }}>
            {salesQuota.currentOrdersCount ?? 0}
            {salesQuota.targetOrders ? ` / ${salesQuota.targetOrders}` : ''} orders
          </div>
        </div>
      </Box>

      {/* Quota progress bar and Owner's Note */}
      <div style={{ padding: '20px 0 0', display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12.5px', fontWeight: 600 }}>
            <span style={{ color: 'var(--erp-text-secondary)' }}>Quota Progress</span>
            <span className="erp-tabular" style={{ color: palette.badgeColor }}>{rawPercent}%</span>
          </div>
          <div style={{ width: '100%', height: 8, borderRadius: 99, backgroundColor: 'var(--erp-subtle)', overflow: 'hidden' }}>
            <div
              style={{
                width: '100%',
                height: '100%',
                borderRadius: 99,
                backgroundColor: palette.barColor,
                transform: `scaleX(${Math.max(0, Math.min(1, progressPercent / 100))})`,
                transformOrigin: 'left',
                transition: 'transform 0.35s ease',
              }}
            />
          </div>
        </div>

        <div
          style={{
            padding: '12px 14px',
            borderRadius: 6,
            backgroundColor: 'var(--erp-subtle)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 8,
          }}
        >
          <div style={{ fontSize: '13px', color: 'var(--erp-text)' }}>
            <strong>Note from Owner: </strong>
            <span style={{ color: 'var(--erp-text-secondary)' }}>
              {salesQuota.noteToSales || 'Keep following up on customer orders and inquiries to hit our target.'}
            </span>
          </div>
          <span style={{ fontSize: '12px', color: 'var(--erp-text-muted)' }}>
            {updatedLabel}
          </span>
        </div>
      </div>
    </div>
  );
};

export default SalesQuotaTrackerWidget;
