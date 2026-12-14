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

  const summaryCells = [
    {
      label: 'Gross Collected Revenue',
      value: formatPesoCurrency(rec.grossCollectedRevenue),
      meta: reportData?.periodLabel || 'All Time',
      valueColor: 'var(--erp-accent-text)',
    },
    {
      label: 'PayPal Gateway Fees',
      value: formatPesoCurrency(rec.totalGatewayFees),
      meta: `${rec.paypalOrdersCount || 0} PayPal ${(rec.paypalOrdersCount || 0) === 1 ? 'Order' : 'Orders'}`,
      valueColor: 'var(--erp-warning)',
    },
    {
      label: 'Operating Expenses',
      value: formatPesoCurrency(rec.totalOperatingExpenses),
      meta: `${rec.operatingExpensesCount || 0} ${(rec.operatingExpensesCount || 0) === 1 ? 'Entry' : 'Entries'}`,
      valueColor: 'var(--erp-danger)',
    },
    {
      label: 'Overall Net Profit',
      value: formatPesoCurrency(rec.netProfit),
      meta: isProfitPositive ? `${rec.profitMargin || 0}% Profit` : 'Net Loss',
      valueColor: isProfitPositive ? 'var(--erp-success)' : 'var(--erp-danger)',
    },
  ];

  if (loading && !reportData) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '55vh', gap: 12 }}>
        <CircularProgress size={30} sx={{ color: 'var(--erp-accent)' }} />
        <span style={{ fontSize: 13.5, color: 'var(--erp-text-muted)' }}>Loading profit breakdown and product sales...</span>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 14 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <h1 style={{ margin: 0, fontSize: 20, fontWeight: 800, color: 'var(--erp-text)', letterSpacing: '-0.02em' }}>
              Expenses &amp; Profit
            </h1>
            <span
              style={{
                padding: '2px 8px',
                borderRadius: 4,
                fontSize: 11,
                fontWeight: 700,
                background: 'var(--erp-accent-soft)',
                color: 'var(--erp-accent-text)',
                border: '1px solid var(--erp-accent-border)',
              }}
            >
              Read-Only Financial Audit
            </span>
          </div>
          <p style={{ margin: '3px 0 0', fontSize: 13, color: 'var(--erp-text-muted)' }}>
            Inspect how overall profit is calculated from product sales, delivery fees, PayPal fees, and operating expenses.
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
          <div
            style={{
              display: 'inline-flex',
              flexWrap: 'wrap',
              background: 'var(--erp-surface)',
              border: '1px solid var(--erp-border)',
              borderRadius: 6,
              padding: 3,
              gap: 3,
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
                    padding: '6px 11px',
                    borderRadius: 4,
                    border: 'none',
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: 'pointer',
                    background: active ? 'var(--erp-accent)' : 'transparent',
                    color: active ? '#ffffff' : 'var(--erp-text-muted)',
                  }}
                >
                  {option.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            className="erp-btn-primary"
            onClick={handleExportOwnerPdf}
            disabled={!reportData}
          >
            Export PDF
          </button>

          <button
            type="button"
            className="erp-btn-secondary"
            onClick={handleExportOwnerExcel}
            disabled={!reportData}
          >
            Export Excel
          </button>
        </div>
      </div>

      {error && (
        <div
          className="erp-surface"
          style={{
            padding: '12px 16px',
            borderColor: 'var(--erp-danger)',
            background: 'var(--erp-danger-soft)',
            color: 'var(--erp-danger)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
            flexWrap: 'wrap',
          }}
        >
          <span style={{ fontSize: 13, fontWeight: 600 }}>{error}</span>
          <button
            type="button"
            className="erp-btn-secondary"
            onClick={() => loadProfitAndExpenses(period)}
          >
            Retry Loading Report
          </button>
        </div>
      )}

      {/* Joined 4-column financial summary strip */}
      <div
        className="erp-surface"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
          overflow: 'hidden',
        }}
      >
        {summaryCells.map((cell, index) => (
          <div
            key={cell.label}
            style={{
              padding: '16px 18px',
              borderRight: index < summaryCells.length - 1 ? '1px solid var(--erp-border)' : 'none',
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
            }}
          >
            <div style={{ fontSize: 11.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--erp-text-muted)' }}>
              {cell.label}
            </div>
            <div
              className="erp-tabular"
              style={{
                fontSize: String(cell.value).length > 13 ? 20 : 23,
                fontWeight: 800,
                lineHeight: 1.15,
                color: cell.valueColor,
                letterSpacing: '-0.02em',
              }}
            >
              {cell.value}
            </div>
            <div style={{ fontSize: 12, color: 'var(--erp-text-secondary)' }}>
              {cell.meta}
            </div>
          </div>
        ))}
      </div>

      {/* Bottom-bordered ERP Tabs */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 20,
          borderBottom: '1px solid var(--erp-border)',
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
                padding: '10px 2px',
                border: 'none',
                borderBottom: isActive ? '2px solid var(--erp-accent)' : '2px solid transparent',
                marginBottom: -1,
                background: 'transparent',
                fontSize: 13,
                fontWeight: 700,
                cursor: 'pointer',
                color: isActive ? 'var(--erp-accent-text)' : 'var(--erp-text-muted)',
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
    </div>
  );
};

export default OwnerExpensesPage;
