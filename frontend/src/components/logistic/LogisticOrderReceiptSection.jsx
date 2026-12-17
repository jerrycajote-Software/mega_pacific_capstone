import React from 'react';
import { computeVatInclusiveBreakdown } from '../../utils/vatCalculator';

const formatPeso = (amount) =>
  `₱${Number(amount || 0).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

// Displays the VAT-inclusive order receipt summary and payment balance inside the Logistics drawer
const LogisticOrderReceiptSection = ({ order }) => {
  if (!order) return null;

  const isPickup = String(order.fulfillmentType || '').trim().toLowerCase() === 'pickup';
  const items = Array.isArray(order.items) ? order.items : [];
  const itemsSubtotal = items.reduce((sum, item) => {
    const len = item.customLength ? parseFloat(item.customLength) : 1;
    const unitPrice = parseFloat(item.price ?? item.unitPrice ?? 0);
    const qty = Number(item.quantity) || 1;
    return sum + unitPrice * len * qty;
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
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, flexShrink: 0 }}>
      <div style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--erp-text-muted)', fontWeight: 600 }}>
        Order Receipt &amp; Payment Breakdown
      </div>
      <div style={{ border: '1px solid var(--erp-border)', borderRadius: 6, overflow: 'hidden', fontSize: 12.5 }}>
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
          <span className="erp-tabular" style={{ fontWeight: 600, color: isPickup ? 'var(--erp-success)' : 'var(--erp-text)' }}>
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
          <span className="erp-tabular" style={{ fontSize: 14.5, fontWeight: 700, color: 'var(--erp-text)' }}>
            {formatPeso(totalAmount)}
          </span>
        </div>
        {isPending50Balance ? (
          <>
            <div style={{ padding: '9px 12px', borderTop: '1px solid var(--erp-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: 'var(--erp-success)' }}>
              <span style={{ fontWeight: 600 }}>50% Downpayment (Paid)</span>
              <span className="erp-tabular" style={{ fontWeight: 700 }}>{formatPeso(amountPaid)}</span>
            </div>
            <div style={{ padding: '9px 12px', borderTop: '1px solid var(--erp-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: 'var(--erp-warning)' }}>
              <span style={{ fontWeight: 600 }}>{isPickup ? 'Balance on Pick-up (50%)' : 'Balance on Delivery (50%)'}</span>
              <span className="erp-tabular" style={{ fontWeight: 700 }}>{formatPeso(balanceRemaining)}</span>
            </div>
          </>
        ) : (
          <div style={{ padding: '9px 12px', borderTop: '1px solid var(--erp-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ color: 'var(--erp-text-muted)' }}>Payment Status</span>
            <span style={{ fontWeight: 700, color: isPaidFull ? 'var(--erp-success)' : 'var(--erp-warning)' }}>
              {isPaidFull ? 'Paid in Full (100%)' : (order.paymentStatus || 'Pending')}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};

export default LogisticOrderReceiptSection;
