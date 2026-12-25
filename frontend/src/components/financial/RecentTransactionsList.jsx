import React from 'react';
import { CustomChevronRightIcon as ChevronRightIcon } from '../icons';

const formatStatusMeta = (rawStatus) => {
  const key = String(rawStatus || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '_');

  switch (key) {
    case 'completed':
    case 'delivered':
    case 'paid':
    case 'verified':
    case 'approved':
      return {
        label:
          key === 'completed'
            ? 'Completed'
            : key === 'delivered'
              ? 'Delivered'
              : key === 'paid'
                ? 'Paid'
                : key === 'verified'
                  ? 'Verified'
                  : 'Approved',
        bg: 'var(--erp-success-soft)',
        color: 'var(--erp-success)',
      };
    case 'sales_approved':
      return { label: 'Approved', bg: 'var(--erp-accent-soft)', color: 'var(--erp-accent-text)' };
    case 'finance_verified':
      return { label: 'Verified', bg: 'var(--erp-accent-soft)', color: 'var(--erp-accent-text)' };
    case 'processing':
      return { label: 'In Production', bg: 'var(--erp-accent-soft)', color: 'var(--erp-accent-text)' };
    case 'ready_for_pickup':
      return { label: 'Ready for Pick-up', bg: 'var(--erp-accent-soft)', color: 'var(--erp-accent-text)' };
    case 'shipped':
    case 'out_for_delivery':
      return { label: 'Out for Delivery', bg: 'var(--erp-accent-soft)', color: 'var(--erp-accent-text)' };
    case 'pending_50_payment':
    case 'pending_50%_payment':
    case 'partial':
      return { label: 'Pending 50%', bg: 'var(--erp-warning-soft)', color: 'var(--erp-warning)' };
    case 'pending':
    case 'unpaid':
      return { label: key === 'unpaid' ? 'Unpaid' : 'Pending', bg: 'var(--erp-warning-soft)', color: 'var(--erp-warning)' };
    case 'cancelled':
    case 'rejected':
    case 'refunded':
      return {
        label: key === 'cancelled' ? 'Cancelled' : key === 'rejected' ? 'Rejected' : 'Refunded',
        bg: 'var(--erp-danger-soft)',
        color: 'var(--erp-danger)',
      };
    default: {
      const cleanLabel = String(rawStatus || 'Pending')
        .replace(/_/g, ' ')
        .replace(/\b\w/g, (ch) => ch.toUpperCase());
      return { label: cleanLabel, bg: 'var(--erp-surface-muted)', color: 'var(--erp-text-secondary)' };
    }
  }
};

const getTagStyle = (tone) => {
  if (tone === 'expense') return { bg: 'var(--erp-danger-soft)', color: 'var(--erp-danger)' };
  if (tone === 'pickup') return { bg: 'var(--erp-warning-soft)', color: 'var(--erp-warning)' };
  if (tone === 'order' || tone === 'delivery') {
    return { bg: 'var(--erp-accent-soft)', color: 'var(--erp-accent-text)' };
  }
  return { bg: 'var(--erp-surface-muted)', color: 'var(--erp-text-secondary)' };
};

// Reusable hairline-divided Recent Transactions ledger shared across Sales, Finance, Logistics, and Owner overviews
const RecentTransactionsList = ({
  title = 'Recent Transactions',
  subtitle = '',
  badge = null,
  actionLabel = '',
  onAction = null,
  items = [],
  partyHeader = 'Customer / Category',
  detailHeader = 'Details',
  amountHeader = 'Amount',
  emptyMessage = 'No recent transactions recorded yet.',
  showTypeColumn = false,
  typeHeader = 'Type',
}) => {
  const thStyle = {
    padding: '10px 12px',
    fontSize: 11,
    fontWeight: 600,
    textTransform: 'uppercase',
    letterSpacing: '0.06em',
    color: 'var(--erp-text-muted)',
    borderBottom: '1px solid var(--erp-border)',
    textAlign: 'left',
    whiteSpace: 'nowrap',
  };

  const tdStyle = {
    padding: '12px 12px',
    fontSize: 13,
    color: 'var(--erp-text)',
    borderBottom: '1px solid var(--erp-border)',
    verticalAlign: 'middle',
  };

  const colSpan = showTypeColumn ? 6 : 5;

  return (
    <div className="erp-section">
      <div
        style={{
          padding: '0 0 12px',
          borderBottom: '1px solid var(--erp-border)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 12,
          flexWrap: 'wrap',
        }}
      >
        <div>
          <h3 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: 'var(--erp-text)' }}>
            {title}
          </h3>
          {subtitle && (
            <p style={{ margin: '2px 0 0', fontSize: 12, color: 'var(--erp-text-muted)' }}>
              {subtitle}
            </p>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {badge}
          {actionLabel && typeof onAction === 'function' && (
            <button
              type="button"
              onClick={onAction}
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
              <span>{actionLabel}</span>
              <ChevronRightIcon sx={{ fontSize: 15 }} />
            </button>
          )}
        </div>
      </div>

      <div className="erp-ledger" style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', minWidth: 640, borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              <th style={{ ...thStyle, paddingLeft: 0 }}>Reference</th>
              <th style={thStyle}>{partyHeader}</th>
              {showTypeColumn && <th style={thStyle}>{typeHeader}</th>}
              <th style={thStyle}>{detailHeader}</th>
              <th style={thStyle}>Status</th>
              <th style={{ ...thStyle, textAlign: 'right', paddingRight: 0 }}>{amountHeader}</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr>
                <td
                  colSpan={colSpan}
                  style={{
                    padding: '28px 12px',
                    textAlign: 'center',
                    color: 'var(--erp-text-muted)',
                    fontSize: 13,
                  }}
                >
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              items.map((item, idx) => {
                const statusMeta = formatStatusMeta(item.statusLabel || item.status);
                const tagStyle = getTagStyle(item.typeTone);
                const isLast = idx === items.length - 1;
                const rowBorder = isLast ? 'none' : '1px solid var(--erp-border)';
                const isClickable = typeof item.onClick === 'function';

                return (
                  <tr
                    key={item.key || `${item.reference}-${idx}`}
                    onClick={isClickable ? item.onClick : undefined}
                    style={{
                      cursor: isClickable ? 'pointer' : 'default',
                    }}
                  >
                    <td
                      className="erp-mono"
                      style={{
                        ...tdStyle,
                        borderBottom: rowBorder,
                        paddingLeft: 0,
                        fontWeight: 700,
                        color: 'var(--erp-accent-text)',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      <div>{item.reference}</div>
                      {item.date && (
                        <div
                          className="erp-tabular"
                          style={{
                            fontSize: 11,
                            fontWeight: 500,
                            color: 'var(--erp-text-muted)',
                            marginTop: 2,
                          }}
                        >
                          {item.date}
                        </div>
                      )}
                    </td>

                    <td style={{ ...tdStyle, borderBottom: rowBorder, fontWeight: 600 }}>
                      {item.party || '—'}
                    </td>

                    {showTypeColumn && (
                      <td style={{ ...tdStyle, borderBottom: rowBorder, whiteSpace: 'nowrap' }}>
                        <span
                          style={{
                            display: 'inline-block',
                            padding: '2px 7px',
                            borderRadius: 4,
                            fontSize: 11,
                            fontWeight: 700,
                            background: tagStyle.bg,
                            color: tagStyle.color,
                          }}
                        >
                          {item.typeLabel || 'Order'}
                        </span>
                      </td>
                    )}

                    <td
                      style={{
                        ...tdStyle,
                        borderBottom: rowBorder,
                        color: 'var(--erp-text-secondary)',
                        fontSize: 12.5,
                        maxWidth: 260,
                      }}
                    >
                      {item.detail || '—'}
                    </td>

                    <td style={{ ...tdStyle, borderBottom: rowBorder, whiteSpace: 'nowrap' }}>
                      <span
                        style={{
                          display: 'inline-block',
                          padding: '2px 8px',
                          borderRadius: 4,
                          fontSize: 11.5,
                          fontWeight: 700,
                          background: statusMeta.bg,
                          color: statusMeta.color,
                        }}
                      >
                        {statusMeta.label}
                      </span>
                    </td>

                    <td
                      className="erp-tabular"
                      style={{
                        ...tdStyle,
                        borderBottom: rowBorder,
                        paddingRight: 0,
                        textAlign: 'right',
                        fontWeight: 700,
                        whiteSpace: 'nowrap',
                        color:
                          item.amountTone === 'outflow'
                            ? 'var(--erp-danger)'
                            : item.amountTone === 'inflow'
                              ? 'var(--erp-success)'
                              : 'var(--erp-text)',
                      }}
                    >
                      {item.amount || '—'}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default RecentTransactionsList;
