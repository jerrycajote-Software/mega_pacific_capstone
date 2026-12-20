import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Box,
  Typography,
  Grid,
  Stack,
  TextField,
  MenuItem,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tabs,
  Tab,
  useTheme
} from '@mui/material';
import { toast } from 'react-hot-toast';
import { ErpDetailSplitSkeleton } from '../../components/common/AppSkeletons';
import {
  fetchProfitBreakdownReport,
  formatPesoCurrency,
  getDynamicPeriodOptions
} from '../../services/profitBreakdownApi';
import {
  exportProfitBreakdownPdf,
  exportProfitBreakdownExcel
} from '../../utils/profitBreakdownExport';
import ProfitComputationBreakdown from '../../components/financial/ProfitComputationBreakdown';
import ProductSalesBreakdownTable from '../../components/financial/ProductSalesBreakdownTable';
import ProductSalesOrdersModal from '../../components/financial/ProductSalesOrdersModal';
import FinanceOrderSettlementTable from '../../components/finance/FinanceOrderSettlementTable';

const TAB_KEYS = ['breakdown', 'products', 'expenses', 'settlements'];
const PERIOD_OPTIONS = getDynamicPeriodOptions();

const ReportsPage = () => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const [searchParams, setSearchParams] = useSearchParams();

  const initialTabKey = TAB_KEYS.includes(searchParams.get('tab')) ? searchParams.get('tab') : 'breakdown';
  const [activeTab, setActiveTab] = useState(TAB_KEYS.indexOf(initialTabKey));
  const [period, setPeriod] = useState('month');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reportData, setReportData] = useState(null);
  const [selectedProductAudit, setSelectedProductAudit] = useState(null);

  useEffect(() => {
    const paramTab = searchParams.get('tab');
    const idx = TAB_KEYS.indexOf(paramTab);
    if (idx !== -1 && idx !== activeTab) {
      setActiveTab(idx);
    }
  }, [searchParams, activeTab]);

  const fetchReports = useCallback(async (selectedPeriod = period) => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchProfitBreakdownReport({ portal: 'finance', period: selectedPeriod });
      if (res?.success) {
        setReportData(res.data);
      } else {
        setError(res?.message || 'Failed to load report data.');
      }
    } catch (err) {
      console.error('Failed to load financial reports:', err);
      setError('Failed to load financial reports right now. Please try again.');
      toast.error('Failed to load report data');
    } finally {
      setLoading(false);
    }
  }, [period]);

  useEffect(() => {
    fetchReports(period);
    const handleFocus = () => fetchReports(period);
    window.addEventListener('focus', handleFocus);
    return () => {
      window.removeEventListener('focus', handleFocus);
    };
  }, [period, fetchReports]);

  const handlePeriodChange = (e) => {
    setPeriod(e.target.value);
  };

  const handleSelectReportTab = (_, nextIndex) => {
    setActiveTab(nextIndex);
    const nextKey = TAB_KEYS[nextIndex] || 'breakdown';
    setSearchParams({ tab: nextKey }, { replace: true });
  };

  const handleExportPDF = () => {
    if (!reportData) return;
    try {
      exportProfitBreakdownPdf(reportData, 'Finance Official Statement');
      toast.success('Financial PDF Report exported successfully');
    } catch (err) {
      console.error('Export PDF error:', err);
      toast.error('Failed to generate PDF');
    }
  };

  const handleExportExcel = () => {
    if (!reportData) return;
    try {
      exportProfitBreakdownExcel(reportData, 'Finance Official Statement');
      toast.success('Financial Excel Report exported successfully');
    } catch (err) {
      console.error('Export Excel error:', err);
      toast.error('Failed to generate Excel report');
    }
  };

  const rec = reportData?.reconciliation || {};
  const categoryBreakdown = reportData?.operatingExpenses?.categoryBreakdown || [];
  const operatingItems = reportData?.operatingExpenses?.items || [];
  const refundAudit = reportData?.refundAudit || { total: 0, count: 0, items: [] };
  const totalDeductedCosts = (rec.totalOperatingExpenses || 0) + (rec.totalGatewayFees || 0);

  const reportMetrics = [
    {
      label: 'Gross Collected Revenue',
      value: formatPesoCurrency(rec.grossCollectedRevenue),
      color: 'var(--erp-success)',
      sub: `From ${rec.validOrdersCount || 0} valid orders (${rec.soldProductsCount || 0} products)`,
    },
    {
      label: 'Operating Costs & Fees',
      value: formatPesoCurrency(totalDeductedCosts),
      color: 'var(--erp-danger)',
      sub: `Expenses ${formatPesoCurrency(rec.totalOperatingExpenses)} + PayPal ${formatPesoCurrency(rec.totalGatewayFees)}`,
    },
    {
      label: 'Overall Net Profit',
      value: formatPesoCurrency(rec.netProfit),
      color: (rec.netProfit || 0) >= 0 ? 'var(--erp-accent-text)' : 'var(--erp-danger)',
      sub: `Profit Margin: ${rec.profitMargin || 0}%`,
    },
    {
      label: 'Est. 12% Value Added Tax',
      value: formatPesoCurrency(rec.vat12),
      color: 'var(--erp-warning)',
      sub: `BIR Ref · Net of Tax: ${formatPesoCurrency(rec.netSales)}`,
    },
  ];

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      <Box
        sx={{
          display: 'flex',
          flexDirection: { xs: 'column', md: 'row' },
          justifyContent: 'space-between',
          alignItems: { xs: 'flex-start', md: 'center' },
          gap: 2,
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <h1 style={{ margin: 0, fontSize: 20, fontWeight: 700, letterSpacing: '-0.02em', color: 'var(--erp-text)' }}>
              Financial Reports &amp; Statements
            </h1>
            <span
              style={{
                display: 'inline-flex',
                padding: '2px 8px',
                borderRadius: 4,
                background: 'var(--erp-accent-soft)',
                border: '1px solid var(--erp-accent-border)',
                color: 'var(--erp-accent-text)',
                fontSize: 11,
                fontWeight: 600,
              }}
            >
              {reportData?.periodLabel || 'Loading...'}
            </span>
          </div>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--erp-text-muted)' }}>
            Reconciled profit breakdown, product sales ledger, PayPal fees, and BIR 12% VAT reference.
          </p>
        </div>

        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} alignItems="center" sx={{ width: { xs: '100%', sm: 'auto' } }}>
          <TextField
            select
            size="small"
            value={period}
            onChange={handlePeriodChange}
            sx={{
              minWidth: 215,
              '& .MuiOutlinedInput-root': {
                borderRadius: '6px',
                fontWeight: 600,
                fontSize: 13,
                bgcolor: 'var(--erp-surface)',
                '& fieldset': { borderColor: 'var(--erp-border)' },
              },
            }}
          >
            {PERIOD_OPTIONS.map((opt) => (
              <MenuItem key={opt.key} value={opt.key}>
                {opt.fullLabel}
              </MenuItem>
            ))}
          </TextField>

          <button
            type="button"
            className="erp-btn-secondary"
            onClick={handleExportExcel}
            disabled={loading || !reportData}
          >
            Export Excel
          </button>

          <button
            type="button"
            className="erp-btn-primary"
            onClick={handleExportPDF}
            disabled={loading || !reportData}
          >
            Export Official PDF
          </button>
        </Stack>
      </Box>

      {error && (
        <Box
          sx={{
            p: 2,
            borderRadius: '6px',
            border: '1px solid rgba(220, 38, 38, 0.35)',
            bgcolor: 'var(--erp-danger-soft)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 2,
            flexWrap: 'wrap',
          }}
        >
          <Typography variant="body2" sx={{ color: 'var(--erp-danger)', fontWeight: 600 }}>{error}</Typography>
          <button type="button" className="erp-btn-secondary" onClick={() => fetchReports(period)}>
            Retry Loading Reports
          </button>
        </Box>
      )}

      {loading ? (
        <ErpDetailSplitSkeleton label="Compiling profit reconciliation and product sales..." />
      ) : (
        <>
          {/* Joined 4-column open report summary strip */}
          <Box
            className="erp-kpi-strip"
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', lg: 'repeat(4, 1fr)' },
            }}
          >
            {reportMetrics.map((metric, idx) => (
              <Box
                key={metric.label}
                sx={{
                  py: '18px',
                  pl: { xs: 0, sm: idx % 2 === 0 ? 0 : '20px', lg: idx === 0 ? 0 : '20px' },
                  pr: { xs: 0, sm: idx % 2 === 0 ? '20px' : 0, lg: idx === 3 ? 0 : '20px' },
                  borderBottom: {
                    xs: idx < 3 ? '1px solid var(--erp-border)' : 'none',
                    sm: idx < 2 ? '1px solid var(--erp-border)' : 'none',
                    lg: 'none',
                  },
                  borderRight: {
                    xs: 'none',
                    sm: idx % 2 === 0 ? '1px solid var(--erp-border)' : 'none',
                    lg: idx < 3 ? '1px solid var(--erp-border)' : 'none',
                  },
                }}
              >
                <div style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--erp-text-muted)' }}>
                  {metric.label}
                </div>
                <div className="erp-tabular" style={{ fontSize: 22, fontWeight: 700, color: metric.color, marginTop: 6 }}>
                  {metric.value}
                </div>
                <div className="erp-tabular" style={{ fontSize: 12, color: 'var(--erp-text-muted)', marginTop: 6 }}>
                  {metric.sub}
                </div>
              </Box>
            ))}
          </Box>

          <Box component="section" className="erp-section">
            <Box sx={{ borderBottom: '1px solid var(--erp-border)' }}>
              <Tabs
                value={activeTab}
                onChange={handleSelectReportTab}
                variant="scrollable"
                scrollButtons="auto"
                sx={{
                  '& .MuiTab-root': {
                    textTransform: 'none',
                    fontWeight: 600,
                    fontSize: 13,
                    minHeight: 46,
                    color: 'var(--erp-text-muted)',
                  },
                  '& .Mui-selected': {
                    color: 'var(--erp-accent-text) !important',
                  },
                  '& .MuiTabs-indicator': {
                    backgroundColor: 'var(--erp-accent)',
                  },
                }}
              >
                <Tab label="Profit Breakdown (P&L)" />
                <Tab label="All Product Sales" />
                <Tab label="Expenses by Category" />
                <Tab label="Order Settlement Records" />
              </Tabs>
            </Box>

            {activeTab === 0 && (
              <Box sx={{ py: 3 }}>
                <ProfitComputationBreakdown reportData={reportData} isDark={isDark} />
              </Box>
            )}

            {activeTab === 1 && (
              <Box sx={{ py: 3 }}>
                <ProductSalesBreakdownTable
                  productSales={reportData?.productSales || []}
                  productTypes={reportData?.productTypes || []}
                  totalCatalogProducts={rec.totalCatalogProducts || 0}
                  onInspectProductOrders={(product) => setSelectedProductAudit(product)}
                  isDark={isDark}
                />
              </Box>
            )}

            {activeTab === 2 && (
              <Box sx={{ py: 3 }}>
                {refundAudit.count > 0 && (
                  <Box sx={{ p: 1.75, mb: 3, borderRadius: '6px', bgcolor: 'var(--erp-warning-soft)' }}>
                    <Typography variant="body2" sx={{ color: 'var(--erp-text)' }}>
                      <strong>Refund Audit Logs ({refundAudit.count}):</strong> Customer refunds totaling{' '}
                      <strong className="erp-tabular">{formatPesoCurrency(refundAudit.total)}</strong> are listed separately because refunded orders are excluded from Gross Collected Revenue.
                    </Typography>
                  </Box>
                )}

                <Grid container spacing={4}>
                  <Grid size={{ xs: 12, md: 6 }}>
                    <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 1.5, color: 'var(--erp-text)' }}>
                      Category Operating Expenses Summary
                    </Typography>
                    {categoryBreakdown.length === 0 ? (
                      <Typography variant="body2" sx={{ color: 'var(--erp-text-muted)' }}>
                        No approved operating expenses recorded for this period.
                      </Typography>
                    ) : (
                      <Stack
                        sx={{ borderTop: '1px solid var(--erp-border)' }}
                        divider={<Box sx={{ borderBottom: '1px solid var(--erp-border)' }} />}
                      >
                        {categoryBreakdown.map((cat) => (
                          <Box
                            key={cat.name}
                            sx={{ py: 1.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
                          >
                            <Stack direction="row" spacing={1.5} alignItems="center">
                              <Box sx={{ width: 9, height: 9, borderRadius: '2px', bgcolor: 'var(--erp-accent)' }} />
                              <Typography variant="body2" fontWeight={600} sx={{ color: 'var(--erp-text)' }}>
                                {cat.name} ({cat.count})
                              </Typography>
                            </Stack>
                            <Typography variant="body2" fontWeight={700} className="erp-tabular" sx={{ color: 'var(--erp-text)' }}>
                              {formatPesoCurrency(cat.amount)}
                            </Typography>
                          </Box>
                        ))}
                      </Stack>
                    )}
                  </Grid>

                  <Grid size={{ xs: 12, md: 6 }}>
                    <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 1.5, color: 'var(--erp-text)' }}>
                      Operating Expense Records
                    </Typography>
                    <TableContainer className="erp-ledger">
                      <Table size="small">
                        <TableHead sx={{ bgcolor: 'transparent' }}>
                          <TableRow
                            sx={{
                              '& th': {
                                borderBottom: '1px solid var(--erp-border)',
                                color: 'var(--erp-text-muted)',
                                fontWeight: 600,
                                fontSize: 11,
                                textTransform: 'uppercase',
                                '&:first-of-type': { pl: 0 },
                                '&:last-of-type': { pr: 0 },
                              },
                            }}
                          >
                            <TableCell>Ref</TableCell>
                            <TableCell>Category</TableCell>
                            <TableCell align="right">Amount</TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody
                          sx={{
                            '& td': {
                              borderBottom: '1px solid var(--erp-border)',
                              color: 'var(--erp-text)',
                              '&:first-of-type': { pl: 0 },
                              '&:last-of-type': { pr: 0 },
                            },
                          }}
                        >
                          {operatingItems.length === 0 ? (
                            <TableRow>
                              <TableCell colSpan={3} align="center" sx={{ py: 3, color: 'var(--erp-text-muted)' }}>
                                No operating expense entries in this period.
                              </TableCell>
                            </TableRow>
                          ) : (
                            operatingItems.map((e) => (
                              <TableRow key={e.id || e.reference}>
                                <TableCell className="erp-mono" sx={{ fontSize: 12.5, fontWeight: 600, color: 'var(--erp-danger)' }}>{e.reference}</TableCell>
                                <TableCell sx={{ fontSize: 12.5 }}>{e.category}</TableCell>
                                <TableCell align="right" className="erp-tabular" sx={{ fontSize: 12.5, fontWeight: 700 }}>
                                  {formatPesoCurrency(e.amount)}
                                </TableCell>
                              </TableRow>
                            ))
                          )}
                        </TableBody>
                      </Table>
                    </TableContainer>
                  </Grid>
                </Grid>
              </Box>
            )}

            {activeTab === 3 && (
              <FinanceOrderSettlementTable orders={reportData?.settledOrders || []} />
            )}
          </Box>
        </>
      )}

      <ProductSalesOrdersModal
        product={selectedProductAudit}
        onClose={() => setSelectedProductAudit(null)}
        isDark={isDark}
      />
    </Box>
  );
};

export default ReportsPage;
