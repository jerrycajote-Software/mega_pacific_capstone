import React from 'react';
import { CustomCloseIcon as CloseIcon } from '../icons';
import { computeVatInclusiveBreakdown } from '../../utils/vatCalculator';

const PICKUP_ADDRESS = 'Mega Pacific Metal and Steel — 379 Aguinaldo Highway, Anabu 1-C, Imus City, Cavite';

const formatPeso = (amount) =>
  `₱${Number(amount || 0).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

// Compact status tag shared by the Sales Orders table and Slide-Over Drawer
export const SalesOrderStatusBadge = ({ status }) => {
  const s = (status || '').toLowerCase();
  let color = '#1d4ed8';
  let bg = 'rgba(37, 99, 235, 0.1)';
  if (s === 'pending') { color = '#b45309'; bg = 'rgba(245, 158, 11, 0.14)'; }
  else if (s === 'sales_approved' || s === 'finance_verified') { color = '#6d28d9'; bg = 'rgba(139, 92, 246, 0.12)'; }
  else if (s === 'completed' || s === 'delivered') { color = '#15803d'; bg = 'rgba(22, 163, 74, 0.12)'; }
  else if (s === 'rejected' || s === 'cancelled' || s === 'canceled') { color = '#b91c1c'; bg = 'rgba(239, 68, 68, 0.12)'; }

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        padding: '3px 8px',
        borderRadius: 4,
        backgroundColor: bg,
        color,
        fontSize: '12px',
        fontWeight: 600,
        textTransform: 'capitalize',
        whiteSpace: 'nowrap',
      }}
    >
      {(status || 'Unknown').replace(/_/g, ' ')}
    </span>
  );
};

// Refund request tag shared by the Sales Orders table and Slide-Over Drawer
export const SalesRefundRequestBadge = ({ refundRequest }) => {
  if (!refundRequest?.status) return null;
  const status = String(refundRequest.status).toLowerCase();

  if (status === 'pending') {
    return (
      <span style={{ display: 'inline-flex', alignItems: 'center', padding: '3px 8px', borderRadius: 4, backgroundColor: 'rgba(234, 88, 12, 0.14)', color: '#c2410c', fontSize: '11.5px', fontWeight: 600, whiteSpace: 'nowrap' }}>
        Refund Requested
      </span>
    );
  }
  if (status === 'rejected') {
    return (
      <span style={{ display: 'inline-flex', alignItems: 'center', padding: '3px 8px', borderRadius: 4, backgroundColor: 'var(--erp-subtle)', color: 'var(--erp-text-muted)', fontSize: '11.5px', fontWeight: 600, whiteSpace: 'nowrap' }}>
        Refund Declined
      </span>
    );
  }
  if (status === 'approved') {
    return (
      <span style={{ display: 'inline-flex', alignItems: 'center', padding: '3px 8px', borderRadius: 4, backgroundColor: 'rgba(22, 163, 74, 0.12)', color: '#15803d', fontSize: '11.5px', fontWeight: 600, whiteSpace: 'nowrap' }}>
        Refund Approved
      </span>
    );
  }
  return null;
};

// Non-blocking right-side Slide-Over Order Detail Drawer for inspecting and approving/rejecting orders
const SalesOrderDrawer = ({
  order,
  processingId,
  onClose,
  onViewOfficialReceipt,
  onDownloadReceiptPdf,
  onApproveOrder,
  onRejectOrder,
  onApproveRefundRequest,
  onRejectRefundRequest,
}) => {
  if (!order) return null;

  const isPickup = String(order.fulfillmentType || '').trim().toLowerCase() === 'pickup';
  const cleanedCityProvince = (order.cityProvince || '').replace(/^,\s*/, '').trim();
  const secondaryLocation = [cleanedCityProvince, order.zipCode].filter(Boolean).join(' ');
  const isBusy = Boolean(processingId);
  const isProcessingThisOrder = processingId === order.rawId;

  const items = order.items || [];
  const itemsSubtotal = items.reduce((sum, item) => {
    const len = item.customLength ? parseFloat(item.customLength) : 1;
    const unitPrice = parseFloat(item.price ?? item.unitPrice ?? 0);
    const qty = Number(item.quantity) || 1;
    return sum + (unitPrice * len * qty);
  }, 0);
  const totalAmount = Number(order.totalAmount ?? order.total) || itemsSubtotal;
  const deliveryFee = isPickup ? 0 : Math.max(0, Math.round((totalAmount - itemsSubtotal) * 100) / 100);
  const { vatableSales, vatAmount } = computeVatInclusiveBreakdown(totalAmount);
  const isPending50Balance = Boolean(
    order.isPending50Payment ||
    order.paymentSummary?.isPending50Payment ||
    (order.paymentStatus || '').toLowerCase().includes('50%')
  );
  const isPaidFull = (order.paymentStatus || '').toLowerCase() === 'paid';
  const amountPaid = isPending50Balance
    ? Math.round(totalAmount * 0.5 * 100) / 100
    : (isPaidFull ? totalAmount : 0);
  const balanceRemaining = isPending50Balance ? Math.max(0, totalAmount - amountPaid) : 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Order details for ${order.id}`}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 110,
        backgroundColor: 'rgba(15, 23, 42, 0.35)',
        display: 'flex',
        justifyContent: 'flex-end',
      }}
    >
      <div
        className="erp-drawer-enter"
        style={{
          width: '100%',
          maxWidth: 500,
          height: '100%',
          backgroundColor: 'var(--erp-surface)',
          borderLeft: '1px solid var(--erp-border)',
          boxShadow: '-12px 0 36px rgba(15, 23, 42, 0.14)',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {/* Drawer Header with single X close button */}
        <div
          style={{
            height: 56,
            padding: '0 20px',
            borderBottom: '1px solid var(--erp-border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            flexShrink: 0,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', minWidth: 0 }}>
            <span className="erp-mono" style={{ fontSize: '14px', fontWeight: 700, color: 'var(--erp-text)' }}>
              {order.id}
            </span>
            <SalesOrderStatusBadge status={order.orderStatus} />
            <SalesRefundRequestBadge refundRequest={order.refundRequest} />
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close order details"
            style={{
              width: 32,
              height: 32,
              borderRadius: 6,
              border: '1px solid var(--erp-border)',
              backgroundColor: 'var(--erp-surface)',
              color: 'var(--erp-text-secondary)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              flexShrink: 0,
            }}
          >
            <CloseIcon sx={{ fontSize: 16 }} />
          </button>
        </div>

        {/* Scrollable Body */}
        <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: '20px', display: 'flex', flexDirection: 'column', gap: '18px', fontSize: '12.5px' }}>
          {order.refundRequest && (
            <div
              style={{
                padding: '12px 14px',
                borderRadius: 6,
                flexShrink: 0,
                border: order.refundRequest.status === 'pending'
                  ? '1px solid rgba(234, 88, 12, 0.35)'
                  : order.refundRequest.status === 'approved'
                    ? '1px solid rgba(22, 163, 74, 0.35)'
                    : '1px solid var(--erp-border)',
                backgroundColor: order.refundRequest.status === 'pending'
                  ? 'rgba(234, 88, 12, 0.08)'
                  : order.refundRequest.status === 'approved'
                    ? 'rgba(22, 163, 74, 0.08)'
                    : 'var(--erp-subtle)',
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: 8 }}>
                <span style={{ fontWeight: 700, color: 'var(--erp-text)' }}>Customer Refund Request</span>
                <span className="erp-tabular" style={{ fontWeight: 700, color: '#c2410c' }}>
                  Net Refund: ₱{Number(order.refundRequest.requestedAmount || 0).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>

              {Number(order.refundRequest.gatewayFeeDeducted || 0) > 0 && (
                <div className="erp-tabular" style={{ fontSize: '12px', color: 'var(--erp-text-muted)' }}>
                  Paid ₱{Number(order.refundRequest.grossPaidAmount || 0).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} less ₱{Number(order.refundRequest.gatewayFeeDeducted || 0).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} PayPal fee
                </div>
              )}

              <div style={{ color: 'var(--erp-text)', lineHeight: 1.5 }}>
                <strong>Customer Reason:</strong> {order.refundRequest.reason}
              </div>

              {order.refundRequest.createdAt && (
                <div style={{ fontSize: '11.5px', color: 'var(--erp-text-muted)' }}>
                  Submitted: {new Date(order.refundRequest.createdAt).toLocaleString('en-US', {
                    timeZone: 'Asia/Manila',
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                    hour12: true,
                  })} PHT
                </div>
              )}

              {order.refundRequest.status !== 'pending' && (
                <div style={{ marginTop: 4, paddingTop: 8, borderTop: '1px dashed var(--erp-border)', color: 'var(--erp-text)' }}>
                  <div>
                    <strong>Decision:</strong> {order.refundRequest.status === 'approved' ? 'Approved' : 'Rejected'}
                    {order.refundRequest.reviewedByName ? ` by ${order.refundRequest.reviewedByName}` : ''}
                  </div>
                  {order.refundRequest.salesNotes && (
                    <div style={{ marginTop: 4 }}>
                      <strong>Sales Note:</strong> {order.refundRequest.salesNotes}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Customer & Handover Ledger */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', flexShrink: 0 }}>
            <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--erp-text)' }}>
              Customer &amp; Handover
            </div>
            <div style={{ border: '1px solid var(--erp-border)', borderRadius: 6, overflow: 'hidden' }}>
              {[
                { label: 'Customer', value: order.customerName || 'N/A' },
                { label: 'Email', value: order.customerEmail || 'N/A', breakAll: true },
                { label: 'Method', value: order.fulfillmentType || 'Delivery' },
                {
                  label: isPickup ? 'Pick-up Location' : 'Delivery Address',
                  value: isPickup
                    ? PICKUP_ADDRESS
                    : [order.address || 'No delivery address provided', secondaryLocation].filter(Boolean).join(' · '),
                },
              ].map((row, idx, arr) => (
                <div
                  key={row.label}
                  style={{
                    padding: '10px 12px',
                    borderBottom: idx < arr.length - 1 ? '1px solid var(--erp-border)' : 'none',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    gap: 16,
                  }}
                >
                  <span style={{ color: 'var(--erp-text-muted)', flexShrink: 0 }}>{row.label}</span>
                  <span
                    style={{
                      color: 'var(--erp-text)',
                      fontWeight: 500,
                      textAlign: 'right',
                      wordBreak: row.breakAll ? 'break-all' : 'normal',
                      lineHeight: 1.45,
                    }}
                  >
                    {row.value}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Products & Cutting Specifications */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', flexShrink: 0 }}>
            <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--erp-text)' }}>
              Cutting Specifications ({(order.items || []).length} {(order.items || []).length === 1 ? 'item' : 'items'})
            </div>
            <div style={{ border: '1px solid var(--erp-border)', borderRadius: 6, overflow: 'hidden' }}>
              {items.map((item, idx) => {
                const spec = [
                  item.customLength ? `${item.customLength}m length` : null,
                  item.thickness || item.variantName,
                  item.color,
                ].filter(Boolean).join(' · ');
                const len = item.customLength ? parseFloat(item.customLength) : 1;
                const unitPrice = parseFloat(item.price ?? item.unitPrice ?? 0);
                const qty = Number(item.quantity) || 1;
                const lineTotal = unitPrice * len * qty;

                return (
                  <div
                    key={item.id || item.productName || idx}
                    style={{
                      padding: '10px 12px',
                      borderBottom: idx < items.length - 1 ? '1px solid var(--erp-border)' : 'none',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 12,
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 600, color: 'var(--erp-text)' }}>{item.productName}</div>
                      {spec && (
                        <div style={{ fontSize: '12px', color: 'var(--erp-accent-text)', marginTop: 2 }}>
                          {spec}
                        </div>
                      )}
                      <div style={{ fontSize: '11.5px', color: 'var(--erp-text-muted)', marginTop: 2 }}>
                        {formatPeso(unitPrice)} × {qty} {item.customLength ? (qty === 1 ? 'sheet' : 'sheets') : (qty === 1 ? 'unit' : 'units')}
                      </div>
                    </div>
                    <span className="erp-tabular" style={{ fontWeight: 700, color: 'var(--erp-text)', whiteSpace: 'nowrap' }}>
                      {formatPeso(lineTotal)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Complete VAT-Inclusive Order Receipt Summary */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', flexShrink: 0 }}>
            <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--erp-text)' }}>
              Order Receipt &amp; Payment Breakdown
            </div>
            <div style={{ border: '1px solid var(--erp-border)', borderRadius: 6, overflow: 'hidden' }}>
              <div style={{ padding: '9px 12px', borderBottom: '1px solid var(--erp-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                <span style={{ color: 'var(--erp-text-muted)' }}>Payment Method</span>
                <span style={{ fontWeight: 500, color: 'var(--erp-text)', textAlign: 'right' }}>{order.paymentMode || 'Standard Payment'}</span>
              </div>
              <div style={{ padding: '9px 12px', borderBottom: '1px solid var(--erp-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: 'var(--erp-text-muted)' }}>Items Subtotal</span>
                <span className="erp-tabular" style={{ fontWeight: 600, color: 'var(--erp-text)' }}>{formatPeso(itemsSubtotal)}</span>
              </div>
              <div style={{ padding: '9px 12px', borderBottom: '1px solid var(--erp-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: 'var(--erp-text-muted)' }}>{isPickup ? 'Store Pick-up Fee' : 'Truck Delivery Fee'}</span>
                <span className="erp-tabular" style={{ fontWeight: 600, color: isPickup ? '#15803d' : 'var(--erp-text)' }}>
                  {isPickup ? 'FREE (₱0.00)' : formatPeso(deliveryFee)}
                </span>
              </div>
              <div style={{ padding: '9px 12px', borderBottom: '1px solid var(--erp-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: 'var(--erp-text-muted)' }}>VATable Sales</span>
                <span className="erp-tabular" style={{ fontWeight: 600, color: 'var(--erp-text)' }}>{formatPeso(vatableSales)}</span>
              </div>
              <div style={{ padding: '9px 12px', borderBottom: '1px solid var(--erp-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: 'var(--erp-text-muted)' }}>VAT (12% Included)</span>
                <span className="erp-tabular" style={{ fontWeight: 600, color: 'var(--erp-text)' }}>{formatPeso(vatAmount)}</span>
              </div>
              <div style={{ padding: '10px 12px', backgroundColor: 'var(--erp-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontWeight: 700, color: 'var(--erp-text)' }}>Total (VAT-Inclusive)</span>
                <span className="erp-tabular" style={{ fontSize: '15px', fontWeight: 700, color: 'var(--erp-text)' }}>
                  {formatPeso(totalAmount)}
                </span>
              </div>
              {isPending50Balance ? (
                <>
                  <div style={{ padding: '9px 12px', borderTop: '1px solid var(--erp-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: '#15803d' }}>
                    <span style={{ fontWeight: 600 }}>50% Downpayment (Paid)</span>
                    <span className="erp-tabular" style={{ fontWeight: 700 }}>{formatPeso(amountPaid)}</span>
                  </div>
                  <div style={{ padding: '9px 12px', borderTop: '1px solid var(--erp-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: '#b45309' }}>
                    <span style={{ fontWeight: 600 }}>{isPickup ? 'Balance on Pick-up (50%)' : 'Balance on Delivery (50%)'}</span>
                    <span className="erp-tabular" style={{ fontWeight: 700 }}>{formatPeso(balanceRemaining)}</span>
                  </div>
                </>
              ) : (
                <div style={{ padding: '9px 12px', borderTop: '1px solid var(--erp-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ color: 'var(--erp-text-muted)' }}>Payment Status</span>
                  <span style={{ fontWeight: 700, color: isPaidFull ? '#15803d' : '#b45309' }}>
                    {isPaidFull ? 'Paid in Full (100%)' : (order.paymentStatus || 'Pending')}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Drawer Footer Actions (Equal-size paired buttons, text-only CTAs) */}
        <div
          style={{
            padding: '14px 20px',
            borderTop: '1px solid var(--erp-border)',
            backgroundColor: 'var(--erp-subtle)',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
            flexShrink: 0,
          }}
        >
          {order.refundRequest?.status === 'pending' && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', alignItems: 'stretch' }}>
              <button
                type="button"
                disabled={isBusy}
                onClick={() => onRejectRefundRequest(order)}
                className="erp-btn-secondary"
                style={{ minHeight: 40, color: '#dc2626', borderColor: 'rgba(220, 38, 38, 0.35)' }}
              >
                {isProcessingThisOrder ? 'Processing...' : 'Reject Refund'}
              </button>
              <button
                type="button"
                disabled={isBusy}
                onClick={() => onApproveRefundRequest(order)}
                className="erp-btn-primary"
                style={{ minHeight: 40 }}
              >
                {isProcessingThisOrder ? 'Approving...' : 'Approve Refund'}
              </button>
            </div>
          )}

          {order.refundRequest?.status !== 'pending' && order.orderStatus === 'pending' && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', alignItems: 'stretch' }}>
              <button
                type="button"
                disabled={isBusy}
                onClick={() => onRejectOrder(order.rawId)}
                className="erp-btn-secondary"
                style={{ minHeight: 40, color: '#dc2626', borderColor: 'rgba(220, 38, 38, 0.35)' }}
              >
                {isProcessingThisOrder ? 'Processing...' : 'Reject / Cancel'}
              </button>
              <button
                type="button"
                disabled={isBusy}
                onClick={() => onApproveOrder(order)}
                className="erp-btn-primary"
                style={{ minHeight: 40 }}
              >
                {isProcessingThisOrder ? 'Approving...' : 'Approve & Forward'}
              </button>
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', alignItems: 'stretch' }}>
            <button
              type="button"
              onClick={() => onViewOfficialReceipt && onViewOfficialReceipt(order)}
              className="erp-btn-secondary"
              style={{ width: '100%', minHeight: 38 }}
            >
              View Official Receipt
            </button>
            <button
              type="button"
              onClick={() => onDownloadReceiptPdf(order)}
              className={
                order.refundRequest?.status !== 'pending' && order.orderStatus !== 'pending'
                  ? 'erp-btn-primary'
                  : 'erp-btn-secondary'
              }
              style={{ width: '100%', minHeight: 38 }}
            >
              Download Receipt (PDF)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SalesOrderDrawer;
