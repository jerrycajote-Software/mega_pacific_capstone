import React, { useState } from 'react';
import OwnerSalesQuotaModal from './OwnerSalesQuotaModal';

// Return status styles for the quota status chip and completion bar based on achievement progress
const getQuotaStatusStyle = (statusLabel) => {
  switch (statusLabel) {
    case 'Target Reached':
      return { color: 'var(--erp-success)', bg: 'var(--erp-success-soft)', bar: 'var(--erp-success)' };
    case 'On Track':
      return { color: '#0369a1', bg: '#e0f2fe', bar: '#0284c7' };
    case 'In Progress':
      return { color: 'var(--erp-accent-text)', bg: 'var(--erp-accent-soft)', bar: 'var(--erp-accent)' };
    default:
      return { color: 'var(--erp-danger)', bg: 'var(--erp-danger-soft)', bar: 'var(--erp-danger)' };
  }
};

const OwnerSalesQuotaWidget = ({ salesQuota, onQuotaUpdated }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);

  const handleOpenSalesQuotaModal = () => setIsModalOpen(true);
  const handleCloseSalesQuotaModal = () => setIsModalOpen(false);

  const statusStyle = getQuotaStatusStyle(salesQuota?.statusLabel);
  const progressPercent = Math.min(Math.max(Number(salesQuota?.progressPercent ?? 0), 0), 100);
  const updatedTimeLabel = salesQuota?.updatedAt
    ? `Sent to Sales • Updated ${new Date(salesQuota.updatedAt).toLocaleString('en-PH', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}`
    : 'Active Default Sales Target';

  return (
    <>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        {/* Header Bar & Quota Action */}
        <div
          className="erp-surface"
          style={{
            padding: '14px 18px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <h2 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: 'var(--erp-text)' }}>
                Business Sales Quota &amp; Target
              </h2>
              <span
                style={{
                  fontSize: 11.5,
                  fontWeight: 700,
                  padding: '2px 8px',
                  borderRadius: 4,
                  color: statusStyle.color,
                  background: statusStyle.bg,
                }}
              >
                {salesQuota?.statusLabel || 'In Progress'}
              </span>
            </div>
            <p style={{ margin: '3px 0 0', fontSize: 12.5, color: 'var(--erp-text-muted)' }}>
              Set target sales for your Sales team and monitor real-time achievement.
            </p>
          </div>

          <button
            type="button"
            className="erp-btn-primary"
            onClick={handleOpenSalesQuotaModal}
          >
            {salesQuota?.updatedAt ? 'Update Sales Quota Target' : 'Set Sales Quota Target'}
          </button>
        </div>

        {/* Joined 3-column quota metric strip */}
        <div
          className="erp-surface"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            overflow: 'hidden',
          }}
        >
          <div style={{ padding: '16px 18px', borderRight: '1px solid var(--erp-border)' }}>
            <div style={{ fontSize: 11.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--erp-text-muted)' }}>
              Target Sales Quota
            </div>
            <div className="erp-tabular" style={{ fontSize: 23, fontWeight: 800, color: 'var(--erp-text)', marginTop: 6 }}>
              {salesQuota?.formattedTargetAmount ?? '₱0'}
            </div>
            <div style={{ fontSize: 12, color: 'var(--erp-text-muted)', marginTop: 4 }}>
              {salesQuota?.periodLabel || 'Monthly Sales Target'} • {salesQuota?.periodRangeText || ''}
            </div>
          </div>

          <div style={{ padding: '16px 18px', borderRight: '1px solid var(--erp-border)' }}>
            <div style={{ fontSize: 11.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--erp-text-muted)' }}>
              Achieved Sales
            </div>
            <div className="erp-tabular" style={{ fontSize: 23, fontWeight: 800, color: 'var(--erp-success)', marginTop: 6 }}>
              {salesQuota?.formattedCurrentSales ?? '₱0'}
            </div>
            <div style={{ fontSize: 12, color: 'var(--erp-text-muted)', marginTop: 4 }}>
              {salesQuota?.currentOrdersCount ?? 0} valid orders{salesQuota?.targetOrders ? ` of ${salesQuota.targetOrders} target orders` : ''}
            </div>
          </div>

          <div style={{ padding: '16px 18px' }}>
            <div style={{ fontSize: 11.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--erp-text-muted)' }}>
              Remaining to Goal
            </div>
            <div
              className="erp-tabular"
              style={{
                fontSize: 23,
                fontWeight: 800,
                color: salesQuota?.isQuotaReached ? 'var(--erp-success)' : 'var(--erp-accent-text)',
                marginTop: 6,
              }}
            >
              {salesQuota?.isQuotaReached ? '₱0 (Goal Reached!)' : (salesQuota?.formattedRemainingAmount ?? '₱0')}
            </div>
            <div style={{ fontSize: 12, color: 'var(--erp-text-muted)', marginTop: 4 }}>
              {salesQuota?.rawProgressPercent ?? 0}% achieved
            </div>
          </div>
        </div>

        {/* Completion Progress Bar and Note to Sales Staff */}
        <div
          className="erp-surface"
          style={{
            padding: 18,
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12.5, fontWeight: 700 }}>
              <span style={{ color: 'var(--erp-text-secondary)' }}>Quota Achievement Progress</span>
              <span className="erp-tabular" style={{ color: statusStyle.color }}>{salesQuota?.rawProgressPercent ?? 0}%</span>
            </div>
            <div
              style={{
                width: '100%',
                height: 10,
                borderRadius: 999,
                background: 'var(--erp-surface-muted)',
                border: '1px solid var(--erp-border)',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  width: '100%',
                  height: '100%',
                  borderRadius: 999,
                  background: statusStyle.bar,
                  transform: `scaleX(${progressPercent / 100})`,
                  transformOrigin: 'left center',
                  transition: 'transform 0.35s ease',
                }}
              />
            </div>
          </div>

          {/* Owner goal note shared with the Sales team */}
          <div
            style={{
              padding: '12px 14px',
              borderRadius: 6,
              background: 'var(--erp-warning-soft)',
              border: '1px solid var(--erp-accent-border)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 8,
            }}
          >
            <div style={{ fontSize: 13, color: 'var(--erp-text)' }}>
              <strong style={{ color: 'var(--erp-accent-text)' }}>Note to Sales Staff: </strong>
              {salesQuota?.noteToSales || 'No message added yet for the Sales team.'}
            </div>
            <span style={{ fontSize: 12, color: 'var(--erp-text-muted)', fontWeight: 600 }}>
              {updatedTimeLabel}
            </span>
          </div>
        </div>
      </div>

      {/* Modal for setting or updating the Owner's target sales quota */}
      <OwnerSalesQuotaModal
        isOpen={isModalOpen}
        onClose={handleCloseSalesQuotaModal}
        initialQuota={salesQuota}
        onQuotaUpdated={onQuotaUpdated}
      />
    </>
  );
};

export default OwnerSalesQuotaWidget;
