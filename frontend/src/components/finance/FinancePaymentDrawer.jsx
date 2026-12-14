import React from 'react';
import { CircularProgress } from '@mui/material';
import { CustomCloseIcon as CloseIcon } from '../icons';
import { getOrderProofCopy } from '../../utils/orderProofLabels';

const formatPeso = (val) =>
  `₱${Number(val || 0).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const FinancePaymentDrawer = ({
  order,
  onClose,
  onOpenOfficialReceipt,
  onVerifyPayment,
  isProcessing,
}) => {
  if (!order) return null;

  const isPending50 = Boolean(
    order.isPending50Payment ||
    order.paymentSummary?.isPending50Payment ||
    (order.paymentStatus || '').toLowerCase().includes('50%')
  );
  const isPaidFull = (order.paymentStatus || '').toLowerCase() === 'paid';
  const collectedAmt = order.collectedAmount ?? (isPending50 ? Math.round((order.totalAmount || 0) * 0.5 * 100) / 100 : (isPaidFull ? order.totalAmount : 0));
  const pendingAmt = order.pendingBalanceAmount ?? Math.max(0, (order.totalAmount || 0) - collectedAmt);
  const needsVerification = order.orderStatus === 'sales_approved';
  const proofCopy = getOrderProofCopy(order);
  const deliveryMethodLabel = String(order.fulfillmentType || '').toLowerCase().includes('pick')
    ? 'Store Pick-Up'
    : 'Delivery';

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1200,
        backgroundColor: 'rgba(15, 23, 42, 0.45)',
        display: 'flex',
        justifyContent: 'flex-end',
      }}
    >
      <div
        className="erp-drawer-enter"
        style={{
          width: '100%',
          maxWidth: 500,
          height: '100vh',
          backgroundColor: 'var(--erp-surface)',
          borderLeft: '1px solid var(--erp-border)',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <div
          style={{
            padding: '16px 20px',
            borderBottom: '1px solid var(--erp-border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
          }}
        >
          <div>
            <div className="erp-mono" style={{ fontSize: 15, fontWeight: 700, color: 'var(--erp-text)' }}>
              {order.id}
            </div>
            <div style={{ fontSize: 12.5, color: 'var(--erp-text-muted)', marginTop: 2 }}>
              {order.customerName || 'Customer Order'}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isProcessing}
            aria-label="Close payment inspection drawer"
            style={{
              width: 32,
              height: 32,
              borderRadius: 6,
              border: '1px solid var(--erp-border)',
              backgroundColor: 'var(--erp-surface)',
              color: 'var(--erp-text-muted)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: isProcessing ? 'not-allowed' : 'pointer',
            }}
          >
            <CloseIcon sx={{ fontSize: 17 }} />
          </button>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 12,
              padding: 14,
              borderRadius: 6,
              border: '1px solid var(--erp-border)',
              backgroundColor: 'var(--erp-subtle)',
            }}
          >
            <div>
              <div style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--erp-text-muted)' }}>
                Order Total
              </div>
              <div className="erp-tabular" style={{ fontSize: 15, fontWeight: 700, color: 'var(--erp-text)', marginTop: 3 }}>
                {formatPeso(order.totalAmount)}
              </div>
            </div>
            <div>
              <div style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--erp-text-muted)' }}>
                Handover Method
              </div>
              <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--erp-text)', marginTop: 4 }}>
                {deliveryMethodLabel}
              </div>
            </div>
            <div>
              <div style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--erp-text-muted)' }}>
                Collected Amount
              </div>
              <div className="erp-tabular" style={{ fontSize: 14, fontWeight: 700, color: 'var(--erp-success)', marginTop: 3 }}>
                {formatPeso(collectedAmt)}
              </div>
            </div>
            <div>
              <div style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--erp-text-muted)' }}>
                Remaining Balance
              </div>
              <div className="erp-tabular" style={{ fontSize: 14, fontWeight: 700, color: pendingAmt > 0 ? 'var(--erp-warning)' : 'var(--erp-text-muted)', marginTop: 3 }}>
                {formatPeso(pendingAmt)}
              </div>
            </div>
          </div>

          <div
            style={{
              padding: 14,
              borderRadius: 6,
              border: '1px solid var(--erp-border)',
              backgroundColor: 'var(--erp-surface)',
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            <div style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--erp-text-muted)' }}>
              Payment &amp; Proof Details
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, gap: 12 }}>
              <span style={{ color: 'var(--erp-text-muted)' }}>Payment Channel</span>
              <strong style={{ color: 'var(--erp-text)' }}>{order.paymentMethod || 'Standard Payment'}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, gap: 12 }}>
              <span style={{ color: 'var(--erp-text-muted)' }}>Payment Status</span>
              <strong style={{ color: isPending50 ? 'var(--erp-warning)' : 'var(--erp-success)' }}>
                {isPending50 ? 'Pending 50% (Wait for Logistics)' : isPaidFull ? 'Paid in Full (100%)' : (order.paymentStatus || 'Pending')}
              </strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, gap: 12 }}>
              <span style={{ color: 'var(--erp-text-muted)' }}>Workflow Status</span>
              <strong style={{ color: 'var(--erp-text)', textTransform: 'capitalize' }}>
                {(order.orderStatus || 'Unknown').replace(/_/g, ' ')}
              </strong>
            </div>
            {order.paymentProofUrl && (
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, gap: 12 }}>
                <span style={{ color: 'var(--erp-text-muted)' }}>Attachment</span>
                <strong style={{ color: 'var(--erp-success)' }}>{proofCopy.shortBadge} Attached</strong>
              </div>
            )}
          </div>

          {Array.isArray(order.items) && order.items.length > 0 && (
            <div
              style={{
                borderRadius: 6,
                border: '1px solid var(--erp-border)',
                overflow: 'hidden',
              }}
            >
              <div style={{ padding: '10px 14px', backgroundColor: 'var(--erp-surface-muted)', borderBottom: '1px solid var(--erp-border)', fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--erp-text-muted)' }}>
                Order Line Items ({order.items.length})
              </div>
              {order.items.map((item, idx) => (
                <div
                  key={item.id || idx}
                  style={{
                    padding: '10px 14px',
                    borderBottom: idx < order.items.length - 1 ? '1px solid var(--erp-border)' : 'none',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 12,
                    fontSize: 12.5,
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600, color: 'var(--erp-text)' }}>{item.productName || item.name || 'Roofing Item'}</div>
                    <div style={{ fontSize: 11.5, color: 'var(--erp-text-muted)' }}>
                      Qty: {item.quantity || 1} {item.color ? `· ${item.color}` : ''} {item.thickness ? `· ${item.thickness}` : ''}
                    </div>
                  </div>
                  <div className="erp-tabular" style={{ fontWeight: 600, color: 'var(--erp-text)' }}>
                    {formatPeso(item.subtotal || item.totalPrice || item.price)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div
          style={{
            padding: '14px 20px',
            borderTop: '1px solid var(--erp-border)',
            display: 'grid',
            gridTemplateColumns: needsVerification ? '1fr 1fr' : '1fr',
            gap: 10,
            alignItems: 'stretch',
          }}
        >
          <button
            type="button"
            className="erp-btn-secondary"
            onClick={() => onOpenOfficialReceipt(order)}
            disabled={isProcessing}
            style={{ minHeight: 40, width: '100%' }}
          >
            Open Official Receipt
          </button>

          {needsVerification && (
            <button
              type="button"
              className="erp-btn-primary"
              onClick={() => onVerifyPayment(order)}
              disabled={isProcessing}
              style={{
                minHeight: 40,
                width: '100%',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
              }}
            >
              {isProcessing && <CircularProgress size={14} color="inherit" />}
              <span>{isProcessing ? 'Verifying...' : 'Verify Payment'}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default FinancePaymentDrawer;
