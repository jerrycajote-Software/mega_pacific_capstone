import React from 'react';
import { formatPesoCurrency } from '../../services/profitBreakdownApi';

// Display the step-by-step profit calculation, PayPal gateway fees, BIR 12% VAT reference, and excluded order audit
const ProfitComputationBreakdown = ({ reportData, isDark = false }) => {
  if (!reportData) return null;

  const rec = reportData.reconciliation || {};
  const equationRows = Array.isArray(reportData.equationRows) ? reportData.equationRows : [];
  const revenueByMethod = reportData.revenueByMethod || { deliveryRevenue: 0, pickupRevenue: 0 };
  const excludedOrders = reportData.excludedOrders || { buckets: [], totalExcludedOrders: 0 };
  const refundAudit = reportData.refundAudit || { total: 0, count: 0 };

  const positiveColor = isDark ? '#34d399' : '#047857';
  const negativeColor = isDark ? '#f87171' : '#dc2626';
  const amberColor = isDark ? '#fbbf24' : '#b45309';
  const blueColor = isDark ? '#60a5fa' : '#1d4ed8';

  const getRowAmountColor = (row) => {
    if (row.type === 'gross_revenue') return positiveColor;
    if (row.type === 'net_after_gateway') return blueColor;
    if (row.type === 'gateway_fee') return amberColor;
    if (row.type === 'expense' || row.type === 'total_expense') return negativeColor;
    if (row.type === 'net_profit') return Number(row.amount) >= 0 ? positiveColor : negativeColor;
    return 'var(--erp-text)';
  };

  const getRowBackground = (row) => {
    if (row.type === 'gross_revenue') return 'rgba(16, 185, 129, 0.07)';
    if (row.type === 'net_after_gateway') return 'rgba(37, 99, 235, 0.06)';
    if (row.type === 'total_expense') return 'rgba(239, 68, 68, 0.06)';
    if (row.type === 'net_profit') {
      return Number(row.amount) >= 0 ? 'rgba(16, 185, 129, 0.11)' : 'rgba(239, 68, 68, 0.11)';
    }
    return 'transparent';
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
      {/* Step-by-Step Profit Equation Table */}
      <div className="erp-section">
        <div
          style={{
            padding: '0 0 12px',
            borderBottom: '1px solid var(--erp-border)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 10
          }}
        >
          <div>
            <h3 style={{ margin: 0, fontSize: '1.02rem', fontWeight: 800, color: 'var(--erp-text)' }}>
              How Overall Net Profit Is Calculated
            </h3>
            <p style={{ margin: '3px 0 0', fontSize: '0.78rem', color: 'var(--erp-text-muted)' }}>
              Every peso reconciles from individual product sales and delivery fees down to final net profit.
            </p>
          </div>
          <span
            style={{
              fontSize: '0.72rem',
              fontWeight: 700,
              padding: '4px 10px',
              borderRadius: 6,
              background: rec.isBalanced ? 'rgba(16, 185, 129, 0.12)' : 'rgba(245, 158, 11, 0.12)',
              color: rec.isBalanced ? positiveColor : amberColor,
              border: `1px solid ${rec.isBalanced ? 'rgba(16, 185, 129, 0.3)' : 'rgba(245, 158, 11, 0.3)'}`
            }}
          >
            {rec.isBalanced ? 'Verified Balanced (₱0.00 variance)' : `Variance: ${formatPesoCurrency(rec.reconciliationDiff)}`}
          </span>
        </div>

        <div className="erp-ledger">
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr>
                <th style={{ padding: '10px 12px', fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--erp-text-muted)', background: 'transparent', borderBottom: '1px solid var(--erp-border)', width: 52 }}>
                  Step
                </th>
                <th style={{ padding: '10px 12px', fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--erp-text-muted)', background: 'transparent', borderBottom: '1px solid var(--erp-border)' }}>
                  Classification
                </th>
                <th style={{ padding: '10px 12px', fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--erp-text-muted)', background: 'transparent', borderBottom: '1px solid var(--erp-border)' }}>
                  Account &amp; Calculation Basis
                </th>
                <th style={{ padding: '10px 12px', fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--erp-text-muted)', background: 'transparent', borderBottom: '1px solid var(--erp-border)', textAlign: 'right' }}>
                  Amount (PHP)
                </th>
              </tr>
            </thead>
            <tbody>
              {equationRows.map((row) => {
                const isDeduct = row.sign === '-';
                const displayValue = isDeduct && row.amount > 0 ? -Math.abs(row.amount) : row.amount;
                return (
                  <tr
                    key={row.key}
                    style={{
                      background: getRowBackground(row),
                      borderBottom: row.isBold ? '2px solid var(--erp-border-strong)' : '1px solid var(--erp-border)'
                    }}
                  >
                    <td className="erp-mono" style={{ padding: '12px', fontWeight: 800, fontSize: '0.92rem', color: getRowAmountColor(row), fontFamily: 'var(--font-mono, ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace)' }}>
                      {row.sign}
                    </td>
                    <td style={{ padding: '12px', fontSize: '0.78rem', fontWeight: row.isBold ? 700 : 600, color: 'var(--erp-text-muted)', whiteSpace: 'nowrap' }}>
                      {row.category}
                    </td>
                    <td style={{ padding: '12px' }}>
                      <div style={{ fontSize: row.isBold ? '0.9rem' : '0.84rem', fontWeight: row.isBold ? 800 : 600, color: 'var(--erp-text)' }}>
                        {row.label}
                      </div>
                      {row.detail && (
                        <div style={{ fontSize: '0.73rem', color: 'var(--erp-text-muted)', marginTop: 2 }}>
                          {row.detail}
                        </div>
                      )}
                    </td>
                    <td className="erp-tabular" style={{ padding: '12px', textAlign: 'right', fontWeight: row.isBold ? 900 : 700, fontSize: row.isBold ? '0.96rem' : '0.86rem', color: getRowAmountColor(row), whiteSpace: 'nowrap' }}>
                      {formatPesoCurrency(displayValue)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Reference Sections: BIR 12% VAT vs PayPal Gateway Fee, Service Mix, and Excluded Orders */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(270px, 1fr))', gap: 28 }}>
        {/* BIR 12% VAT & PayPal Gateway Fee Clarification */}
        <div
          className="erp-section"
          style={{
            borderTop: '1px solid var(--erp-border)',
            padding: '16px 0 0',
            display: 'flex',
            flexDirection: 'column',
            gap: 12
          }}
        >
          <div style={{ fontSize: '0.76rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.06em', color: amberColor }}>
            Gateway Fees &amp; BIR 12% VAT Reference
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: '0.82rem', color: 'var(--erp-text-muted)' }}>PayPal Gateway Fee Rule</span>
            <span style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--erp-text)' }}>3.9% + ₱15.00 / payment</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: '0.82rem', color: 'var(--erp-text-muted)' }}>Deducted PayPal Fees</span>
            <span className="erp-tabular" style={{ fontSize: '0.84rem', fontWeight: 800, color: amberColor }}>
              {formatPesoCurrency(rec.totalGatewayFees)} ({rec.gatewayFeeRatio || 0}%)
            </span>
          </div>
          <div style={{ borderTop: '1px solid var(--erp-border)', paddingTop: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: '0.82rem', color: 'var(--erp-text-muted)' }}>Est. 12% VAT (Included in Price)</span>
            <span className="erp-tabular" style={{ fontSize: '0.84rem', fontWeight: 800, color: 'var(--erp-text)' }}>
              {formatPesoCurrency(rec.vat12)}
            </span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: '0.82rem', color: 'var(--erp-text-muted)' }}>Net Sales (Excluding 12% VAT)</span>
            <span className="erp-tabular" style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--erp-text)' }}>
              {formatPesoCurrency(rec.netSales)}
            </span>
          </div>
          <p style={{ margin: 0, fontSize: '0.73rem', color: 'var(--erp-text-muted)', lineHeight: 1.5 }}>
            PayPal deducts 3.9% plus ₱15.00 only on the PayPal-paid portion (50% downpayment orders pay the remaining 50% in cash on delivery or pick-up). BIR 12% VAT is computed as Gross Revenue × 12 ÷ 112 for tax reporting.
          </p>
        </div>

        {/* Service Mix & Pending 50% Receivables */}
        <div
          className="erp-section"
          style={{
            borderTop: '1px solid var(--erp-border)',
            padding: '16px 0 0',
            display: 'flex',
            flexDirection: 'column',
            gap: 12
          }}
        >
          <div style={{ fontSize: '0.76rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.06em', color: blueColor }}>
            Collections by Service &amp; Pending 50%
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: '0.82rem', color: 'var(--erp-text-muted)' }}>Online Delivery Orders</span>
            <span className="erp-tabular" style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--erp-text)' }}>
              {formatPesoCurrency(revenueByMethod.deliveryRevenue)}
            </span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: '0.82rem', color: 'var(--erp-text-muted)' }}>In-Store Pick-up Orders</span>
            <span className="erp-tabular" style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--erp-text)' }}>
              {formatPesoCurrency(revenueByMethod.pickupRevenue)}
            </span>
          </div>
          <div style={{ borderTop: '1px solid var(--erp-border)', paddingTop: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: '0.82rem', color: 'var(--erp-text-muted)' }}>
              Pending 50% Balance ({rec.pending50OrdersCount || 0} orders)
            </span>
            <span className="erp-tabular" style={{ fontSize: '0.84rem', fontWeight: 800, color: amberColor }}>
              {formatPesoCurrency(rec.pendingBalanceTotal)}
            </span>
          </div>
          <p style={{ margin: 0, fontSize: '0.73rem', color: 'var(--erp-text-muted)', lineHeight: 1.5 }}>
            Pending 50% balances are excluded from Collected Revenue until Logistics confirms cash collection upon delivery or pick-up.
          </p>
        </div>

        {/* Excluded Orders & Completed Refunds Audit */}
        <div
          className="erp-section"
          style={{
            borderTop: '1px solid var(--erp-border)',
            padding: '16px 0 0',
            display: 'flex',
            flexDirection: 'column',
            gap: 10
          }}
        >
          <div style={{ fontSize: '0.76rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.06em', color: negativeColor }}>
            Excluded Orders &amp; Refunds Audit ({excludedOrders.totalExcludedOrders || 0})
          </div>
          {(excludedOrders.buckets || []).map((bucket) => (
            <div key={bucket.key} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
              <span style={{ fontSize: '0.8rem', color: 'var(--erp-text-muted)' }}>
                {bucket.label} ({bucket.count})
              </span>
              <span className="erp-tabular" style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--erp-text)' }}>
                {formatPesoCurrency(bucket.total)}
              </span>
            </div>
          ))}
          <div style={{ borderTop: '1px solid var(--erp-border)', paddingTop: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--erp-text)' }}>
              Refund Audit Logs ({refundAudit.count || 0})
            </span>
            <span className="erp-tabular" style={{ fontSize: '0.82rem', fontWeight: 800, color: negativeColor }}>
              {formatPesoCurrency(refundAudit.total)}
            </span>
          </div>
          <p style={{ margin: 0, fontSize: '0.72rem', color: 'var(--erp-text-muted)', lineHeight: 1.5 }}>
            Refunded and cancelled orders are already excluded from Collected Revenue, so Refund audit logs are kept separate and never subtracted twice.
          </p>
        </div>
      </div>
    </div>
  );
};

export default ProfitComputationBreakdown;
