import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import CircularProgress from '@mui/material/CircularProgress';
import { toast } from 'react-hot-toast';
import { useAdminTheme } from '../../context/ThemeContext';
import {
  fetchProfitBreakdownReport,
  formatPesoCurrency,
  getDynamicPeriodOptions
} from '../../services/profitBreakdownApi';
import {
  exportProfitBreakdownPdf,
  exportProfitBreakdownExcel
} from '../../utils/profitBreakdownExport';
import OwnerExpenseVoucherModal from '../../components/owner/OwnerExpenseVoucherModal';
import OwnerExpenseLedgerPanel from '../../components/owner/OwnerExpenseLedgerPanel';
import ProfitComputationBreakdown from '../../components/financial/ProfitComputationBreakdown';
import ProductSalesBreakdownTable from '../../components/financial/ProductSalesBreakdownTable';
import ProductSalesOrdersModal from '../../components/financial/ProductSalesOrdersModal';

const TABS = [
  { key: 'breakdown', label: 'Profit Breakdown' },
  { key: 'products', label: 'All Product Sales' },
  { key: 'expenses', label: 'Company Expenses' }
];

const PERIOD_OPTIONS = getDynamicPeriodOptions();

const OwnerExpensesPage = () => {
  const { mode } = useAdminTheme();
  const isDark = mode === 'dark';
  const [searchParams, setSearchParams] = useSearchParams();

  const initialTab = TABS.some((t) => t.key === searchParams.get('tab'))
    ? searchParams.get('tab')
    : 'breakdown';

  const [activeTab, setActiveTab] = useState(initialTab);
  const [period, setPeriod] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reportData, setReportData] = useState(null);
  const [selectedVoucher, setSelectedVoucher] = useState(null);
  const [selectedProductAudit, setSelectedProductAudit] = useState(null);

  useEffect(() => {
    const paramTab = searchParams.get('tab');
    if (paramTab && TABS.some((t) => t.key === paramTab) && paramTab !== activeTab) {
      setActiveTab(paramTab);
    }
  }, [searchParams, activeTab]);

  // Load synchronized profit equation, PayPal gateway fees, all product sales, and operating expenses
  const loadProfitAndExpenses = useCallback(async (targetPeriod = period) => {
    try {
      setError('');
      const res = await fetchProfitBreakdownReport({ portal: 'owner', period: targetPeriod });
      if (res?.success) {
        setReportData(res.data);
      } else {
        setError(res?.message || 'Unable to load profit breakdown and company expenses.');
      }
    } catch (err) {
      console.error('Failed to load Owner profit and expenses page:', err);
      setError(err.response?.data?.message || 'Unable to load profit and expenses right now. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [period]);

  useEffect(() => {
    setLoading(true);
    loadProfitAndExpenses(period);
  }, [period, loadProfitAndExpenses]);

  useEffect(() => {
    const handleWindowFocus = () => loadProfitAndExpenses(period);
    window.addEventListener('focus', handleWindowFocus);
    return () => window.removeEventListener('focus', handleWindowFocus);
  }, [period, loadProfitAndExpenses]);

  const handleSelectTab = (nextTab) => {
    setActiveTab(nextTab);
    setSearchParams({ tab: nextTab }, { replace: true });
  };

  const handleSelectReportingPeriod = (nextPeriod) => {
    setPeriod(nextPeriod);
  };

  const handleExportOwnerPdf = () => {
    if (!reportData) return;
    try {
      exportProfitBreakdownPdf(reportData, 'Owner Financial Audit');
      toast.success('Profit and Product Sales PDF exported.');
    } catch (err) {
      console.error('Owner PDF export failed:', err);
      toast.error('Failed to generate PDF report.');
    }
  };

  const handleExportOwnerExcel = () => {
    if (!reportData) return;
    try {
      exportProfitBreakdownExcel(reportData, 'Owner Financial Audit');
      toast.success('Profit and Product Sales Excel workbook exported.');
    } catch (err) {
      console.error('Owner Excel export failed:', err);
      toast.error('Failed to generate Excel workbook.');
    }
  };

  const rec = reportData?.reconciliation || {};
  const isProfitPositive = (rec.netProfit || 0) >= 0;

  const kpiCards = [
    {
      label: 'Gross Collected Revenue',
      value: formatPesoCurrency(rec.grossCollectedRevenue),
      pill: reportData?.periodLabel || 'All Time',
      accent: '#f59e0b',
      lightColor: '#b45309',
      darkColor: '#fbbf24',
      hoverLight: '#92400e',
      hoverDark: '#fde68a',
      glow: 'rgba(245, 158, 11, 0.34)',
      pillBg: 'rgba(245, 158, 11, 0.12)',
      pillBorder: 'rgba(245, 158, 11, 0.28)'
    },
    {
      label: 'PayPal Gateway Fees',
      value: formatPesoCurrency(rec.totalGatewayFees),
      pill: `${rec.paypalOrdersCount || 0} PayPal ${(rec.paypalOrdersCount || 0) === 1 ? 'Order' : 'Orders'}`,
      accent: '#d97706',
      lightColor: '#b45309',
      darkColor: '#fbbf24',
      hoverLight: '#92400e',
      hoverDark: '#fde68a',
      glow: 'rgba(217, 119, 6, 0.34)',
      pillBg: 'rgba(217, 119, 6, 0.12)',
      pillBorder: 'rgba(217, 119, 6, 0.28)'
    },
    {
      label: 'Operating Expenses',
      value: formatPesoCurrency(rec.totalOperatingExpenses),
      pill: `${rec.operatingExpensesCount || 0} ${(rec.operatingExpensesCount || 0) === 1 ? 'Entry' : 'Entries'}`,
      accent: '#ef4444',
      lightColor: '#dc2626',
      darkColor: '#f87171',
      hoverLight: '#b91c1c',
      hoverDark: '#fca5a5',
      glow: 'rgba(239, 68, 68, 0.34)',
      pillBg: 'rgba(239, 68, 68, 0.12)',
      pillBorder: 'rgba(239, 68, 68, 0.28)'
    },
    {
      label: 'Overall Net Profit',
      value: formatPesoCurrency(rec.netProfit),
      pill: isProfitPositive ? `${rec.profitMargin || 0}% Profit` : 'Net Loss',
      accent: isProfitPositive ? '#10b981' : '#ef4444',
      lightColor: isProfitPositive ? '#047857' : '#dc2626',
      darkColor: isProfitPositive ? '#34d399' : '#f87171',
      hoverLight: isProfitPositive ? '#065f46' : '#b91c1c',
      hoverDark: isProfitPositive ? '#6ee7b7' : '#fca5a5',
      glow: isProfitPositive ? 'rgba(16, 185, 129, 0.34)' : 'rgba(239, 68, 68, 0.34)',
      pillBg: isProfitPositive ? 'rgba(16, 185, 129, 0.12)' : 'rgba(239, 68, 68, 0.12)',
      pillBorder: isProfitPositive ? 'rgba(16, 185, 129, 0.28)' : 'rgba(239, 68, 68, 0.28)'
    }
  ];

  if (loading && !reportData) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '65vh', gap: 14 }}>
        <CircularProgress size={34} color="primary" />
        <span style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>Loading profit breakdown and product sales...</span>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.65rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <h2 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-primary)' }}>
              Expenses &amp; Profit
            </h2>
            <span className="role-identity-pill">
              <span className="role-identity-dot" />
              Read-Only Financial Audit
            </span>
          </div>
          <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
            Inspect how overall profit is calculated from all product sales, delivery fees, PayPal fees, and operating expenses.
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
          <div
            style={{
              display: 'inline-flex',
              flexWrap: 'wrap',
              background: 'var(--bg-secondary)',
              border: '1px solid var(--border-light)',
              borderRadius: 12,
              padding: 4,
              gap: 4
            }}
          >
            {PERIOD_OPTIONS.map((option) => {
              const active = period === option.key;
              return (
                <button
                  key={option.key}
                  type="button"
                  onClick={() => handleSelectReportingPeriod(option.key)}
                  style={{
                    padding: '7px 12px',
                    borderRadius: 9,
                    border: 'none',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    background: active ? 'linear-gradient(135deg, #d97706, #b45309)' : 'transparent',
                    color: active ? '#ffffff' : 'var(--text-muted)'
                  }}
                >
                  {option.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleExportOwnerPdf}
            disabled={!reportData}
            style={{
              padding: '8px 14px',
              borderRadius: 10,
              border: 'none',
              background: '#2563eb',
              color: '#ffffff',
              fontSize: '0.78rem',
              fontWeight: 700,
              cursor: reportData ? 'pointer' : 'not-allowed',
              opacity: reportData ? 1 : 0.5
            }}
          >
            Export PDF
          </button>

          <button
            type="button"
            onClick={handleExportOwnerExcel}
            disabled={!reportData}
            style={{
              padding: '8px 14px',
              borderRadius: 10,
              border: '1px solid #10b981',
              background: 'transparent',
              color: isDark ? '#34d399' : '#047857',
              fontSize: '0.78rem',
              fontWeight: 700,
              cursor: reportData ? 'pointer' : 'not-allowed',
              opacity: reportData ? 1 : 0.5
            }}
          >
            Export Excel
          </button>
        </div>
      </div>

      {error && (
        <div
          style={{
            padding: '1rem 1.25rem',
            borderRadius: 12,
            background: 'rgba(239, 68, 68, 0.1)',
            border: '1px solid rgba(239, 68, 68, 0.3)',
            color: isDark ? '#fca5a5' : '#b91c1c',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
            flexWrap: 'wrap'
          }}
        >
          <span style={{ fontSize: '0.86rem', fontWeight: 600 }}>{error}</span>
          <button
            type="button"
            onClick={() => loadProfitAndExpenses(period)}
            style={{
              padding: '6px 14px',
              borderRadius: 8,
              border: '1px solid rgba(239, 68, 68, 0.4)',
              background: 'transparent',
              color: 'inherit',
              fontSize: '0.78rem',
              fontWeight: 700,
              cursor: 'pointer'
            }}
          >
            Retry Loading Report
          </button>
        </div>
      )}

      {/* Four unified financial KPI summary cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.15rem' }}>
        {kpiCards.map((card) => (
          <div
            key={card.label}
            className="widget mpi-owner-kpi-card"
            style={{
              padding: '1.3rem',
              borderRadius: 16,
              border: '1px solid var(--border-light)',
              background: 'var(--bg-secondary)',
              boxShadow: '0 4px 20px -8px rgba(0,0,0,0.08)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: '0.85rem',
              '--kpi-border': `${card.accent}88`,
              '--kpi-glow': `${card.accent}2e`,
              '--kpi-value-hover': isDark ? card.hoverDark : card.hoverLight,
              '--kpi-value-shadow': isDark ? `0 0 18px ${card.glow}` : `0 2px 12px ${card.glow}`
            }}
          >
            <div>
              <span
                style={{
                  fontSize: '0.7rem',
                  fontWeight: 700,
                  padding: '4px 9px',
                  borderRadius: 8,
                  color: isDark ? card.darkColor : card.lightColor,
                  background: card.pillBg,
                  border: `1px solid ${card.pillBorder}`,
                  letterSpacing: '0.02em',
                  textTransform: 'uppercase'
                }}
              >
                {card.pill}
              </span>
            </div>

            <div
              className="mpi-owner-kpi-value"
              style={{
                fontSize: String(card.value).length > 12 ? '1.38rem' : '1.7rem',
                fontWeight: 800,
                lineHeight: 1.15,
                color: isDark ? card.darkColor : card.lightColor,
                fontVariantNumeric: 'tabular-nums',
                letterSpacing: '-0.02em'
              }}
            >
              {card.value}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8, paddingTop: 11, borderTop: '1px solid var(--border-light)' }}>
              <span style={{ width: 7, height: 7, borderRadius: '50%', background: card.accent, boxShadow: `0 0 8px ${card.accent}`, flexShrink: 0 }} />
              <span style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-muted)' }}>{card.label}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Portal Tabs */}
      <div
        style={{
          display: 'inline-flex',
          flexWrap: 'wrap',
          gap: 6,
          padding: 5,
          borderRadius: 12,
          background: 'var(--bg-secondary)',
          border: '1px solid var(--border-light)',
          alignSelf: 'flex-start'
        }}
      >
        {TABS.map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => handleSelectTab(tab.key)}
              style={{
                padding: '8px 16px',
                borderRadius: 9,
                border: 'none',
                fontSize: '0.82rem',
                fontWeight: 700,
                cursor: 'pointer',
                background: isActive ? 'rgba(245, 158, 11, 0.16)' : 'transparent',
                color: isActive ? (isDark ? '#fbbf24' : '#b45309') : 'var(--text-muted)'
              }}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {activeTab === 'breakdown' && (
        <ProfitComputationBreakdown reportData={reportData} isDark={isDark} />
      )}

      {activeTab === 'products' && (
        <ProductSalesBreakdownTable
          productSales={reportData?.productSales || []}
          productTypes={reportData?.productTypes || []}
          totalCatalogProducts={rec.totalCatalogProducts || 0}
          onInspectProductOrders={(product) => setSelectedProductAudit(product)}
          isDark={isDark}
        />
      )}

      {activeTab === 'expenses' && (
        <OwnerExpenseLedgerPanel
          categoryBreakdown={reportData?.operatingExpenses?.categoryBreakdown || []}
          totalExpenses={rec.totalOperatingExpenses || 0}
          expenses={reportData?.operatingExpenses?.items || []}
          refundAudit={reportData?.refundAudit || { total: 0, count: 0, items: [] }}
          onOpenVoucher={(expense) => setSelectedVoucher(expense)}
          isDark={isDark}
        />
      )}

      <OwnerExpenseVoucherModal expense={selectedVoucher} onClose={() => setSelectedVoucher(null)} />
      <ProductSalesOrdersModal
        product={selectedProductAudit}
        onClose={() => setSelectedProductAudit(null)}
        isDark={isDark}
      />

      <style>{`
        .mpi-owner-kpi-card {
          transition: transform 0.24s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.24s ease, box-shadow 0.24s ease;
        }
        .mpi-owner-kpi-card:hover {
          transform: translateY(-4px);
          border-color: var(--kpi-border) !important;
          box-shadow: 0 14px 28px -8px var(--kpi-glow), 0 4px 12px rgba(0, 0, 0, 0.08) !important;
        }
        .mpi-owner-kpi-value {
          transition: color 0.22s ease, text-shadow 0.22s ease, transform 0.22s ease;
        }
        .mpi-owner-kpi-card:hover .mpi-owner-kpi-value {
          color: var(--kpi-value-hover) !important;
          text-shadow: var(--kpi-value-shadow);
          transform: translateX(2px);
        }
      `}</style>
    </div>
  );
};

export default OwnerExpensesPage;
