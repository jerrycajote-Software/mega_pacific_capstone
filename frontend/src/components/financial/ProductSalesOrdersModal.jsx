import React from 'react';
import { CustomCloseIcon as CloseIcon } from '../icons';
import { formatPesoCurrency, formatQuantityNumber } from '../../services/profitBreakdownApi';

// Backdrop-locked audit modal showing every order line item contributing to a product's sales total
const ProductSalesOrdersModal = ({ product, onClose, isDark = false }) => {
  if (!product) return null;

  const lineItems = Array.isArray(product.orderLineItems) ? product.orderLineItems : [];
  const greenColor = isDark ? '#34d399' : '#047857';
  const amberColor = isDark ? '#fbbf24' : '#b45309';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-sales-audit-modal-title"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1300,
        background: 'rgba(0, 0, 0, 0.72)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1.25rem'
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 920,
          maxHeight: '88vh',
          display: 'flex',
          flexDirection: 'column',
          background: 'var(--bg-secondary)',
          border: '1px solid var(--border-light)',
          borderRadius: 18,
          boxShadow: '0 24px 64px rgba(0, 0, 0, 0.45)',
          overflow: 'hidden'
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '1.15rem 1.4rem',
            borderBottom: '1px solid var(--border-light)',
            gap: 12
          }}
        >
          <div>
            <h3
              id="product-sales-audit-modal-title"
              style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-primary)' }}
            >
              {product.name} — Order Line-Item Audit
            </h3>
            <p style={{ margin: '3px 0 0', fontSize: '0.76rem', color: 'var(--text-muted)' }}>
              {product.type} • {lineItems.length} order {lineItems.length === 1 ? 'entry' : 'entries'} included in collected sales
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close product sales audit modal"
            style={{
              background: 'transparent',
              border: '1px solid var(--border-light)',
              borderRadius: 9,
              padding: 6,
              color: 'var(--text-muted)',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <CloseIcon sx={{ fontSize: 16 }} />
          </button>
        </div>

        <div
          style={{
            padding: '1rem 1.4rem',
            borderBottom: '1px solid var(--border-light)',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(135px, 1fr))',
            gap: '0.75rem'
          }}
        >
          <div style={{ padding: '0.7rem 0.85rem', borderRadius: 10, background: 'var(--bg-primary)', border: '1px solid var(--border-light)' }}>
            <div style={{ fontSize: '0.68rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)' }}>Units Sold</div>
            <div style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--text-primary)', marginTop: 2 }}>
              {formatQuantityNumber(product.unitsSold)}
            </div>
          </div>
          <div style={{ padding: '0.7rem 0.85rem', borderRadius: 10, background: 'var(--bg-primary)', border: '1px solid var(--border-light)' }}>
            <div style={{ fontSize: '0.68rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)' }}>Total Meters</div>
            <div style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--text-primary)', marginTop: 2 }}>
              {product.totalMeters > 0 ? `${formatQuantityNumber(product.totalMeters, 2)} m` : '—'}
            </div>
          </div>
          <div style={{ padding: '0.7rem 0.85rem', borderRadius: 10, background: 'var(--bg-primary)', border: '1px solid var(--border-light)' }}>
            <div style={{ fontSize: '0.68rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)' }}>Billed Subtotal</div>
            <div style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--text-primary)', marginTop: 2 }}>
              {formatPesoCurrency(product.billedSubtotal)}
            </div>
          </div>
          <div style={{ padding: '0.7rem 0.85rem', borderRadius: 10, background: 'var(--bg-primary)', border: '1px solid var(--border-light)' }}>
            <div style={{ fontSize: '0.68rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)' }}>Collected Sales</div>
            <div style={{ fontSize: '1rem', fontWeight: 900, color: greenColor, marginTop: 2 }}>
              {formatPesoCurrency(product.collectedRevenue)}
            </div>
          </div>
          <div style={{ padding: '0.7rem 0.85rem', borderRadius: 10, background: 'var(--bg-primary)', border: '1px solid var(--border-light)' }}>
            <div style={{ fontSize: '0.68rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)' }}>Pending 50%</div>
            <div style={{ fontSize: '1rem', fontWeight: 800, color: amberColor, marginTop: 2 }}>
              {formatPesoCurrency(product.pendingBalance)}
            </div>
          </div>
        </div>

        <div style={{ overflow: 'auto', flex: 1 }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr>
                {['Order ID', 'Date', 'Customer', 'Specifications', 'Qty', 'Unit Price', 'Billed Subtotal', 'Payment Status', 'Collected', 'Pending 50%'].map((headLabel, idx) => (
                  <th
                    key={headLabel}
                    style={{
                      padding: '0.75rem 0.9rem',
                      fontSize: '0.68rem',
                      fontWeight: 700,
                      textTransform: 'uppercase',
                      letterSpacing: '0.05em',
                      color: 'var(--text-muted)',
                      borderBottom: '1px solid var(--border-light)',
                      textAlign: idx >= 4 && idx !== 7 ? 'right' : 'left',
                      whiteSpace: 'nowrap',
                      position: 'sticky',
                      top: 0,
                      background: 'var(--bg-secondary)'
                    }}
                  >
                    {headLabel}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {lineItems.length === 0 ? (
                <tr>
                  <td colSpan={10} style={{ padding: '2.5rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.84rem' }}>
                    No order line items recorded for this product.
                  </td>
                </tr>
              ) : (
                lineItems.map((line, idx) => {
                  const specs = [
                    line.customLength ? `${line.customLength}m` : null,
                    line.thickness || line.variantName,
                    line.color
                  ]
                    .filter(Boolean)
                    .join(' · ') || 'Standard';

                  return (
                    <tr key={`${line.orderCode}-${idx}`} style={{ borderBottom: '1px solid var(--border-light)' }}>
                      <td className="erp-mono" style={{ padding: '0.75rem 0.9rem', fontFamily: 'var(--font-mono, ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace)', fontWeight: 700, color: amberColor, fontSize: '0.8rem', whiteSpace: 'nowrap' }}>
                        {line.orderCode}
                      </td>
                      <td style={{ padding: '0.75rem 0.9rem', fontSize: '0.78rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                        {line.createdAt ? new Date(line.createdAt).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' }) : 'N/A'}
                      </td>
                      <td style={{ padding: '0.75rem 0.9rem', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                        {line.customerName}
                      </td>
                      <td style={{ padding: '0.75rem 0.9rem', fontSize: '0.77rem', color: 'var(--text-muted)' }}>
                        {specs}
                      </td>
                      <td style={{ padding: '0.75rem 0.9rem', fontSize: '0.8rem', fontWeight: 700, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
                        {line.quantity}
                      </td>
                      <td style={{ padding: '0.75rem 0.9rem', fontSize: '0.8rem', textAlign: 'right', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
                        {formatPesoCurrency(line.unitPrice)}
                      </td>
                      <td style={{ padding: '0.75rem 0.9rem', fontSize: '0.8rem', fontWeight: 600, textAlign: 'right', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
                        {formatPesoCurrency(line.billedSubtotal)}
                      </td>
                      <td style={{ padding: '0.75rem 0.9rem', fontSize: '0.74rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                        {line.paymentStatus}
                      </td>
                      <td style={{ padding: '0.75rem 0.9rem', fontSize: '0.8rem', fontWeight: 800, color: greenColor, textAlign: 'right', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
                        {formatPesoCurrency(line.collectedAmount)}
                      </td>
                      <td style={{ padding: '0.75rem 0.9rem', fontSize: '0.8rem', fontWeight: 600, color: line.pendingBalance > 0 ? amberColor : 'var(--text-muted)', textAlign: 'right', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
                        {formatPesoCurrency(line.pendingBalance)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div style={{ padding: '0.85rem 1.4rem', borderTop: '1px solid var(--border-light)', fontSize: '0.74rem', color: 'var(--text-muted)' }}>
          Per-meter roofing formula: Unit Price × Cut Length × Quantity. Orders on 50% downpayment count 50% as Collected until Logistics confirms the final balance.
        </div>
      </div>
    </div>
  );
};

export default ProductSalesOrdersModal;
