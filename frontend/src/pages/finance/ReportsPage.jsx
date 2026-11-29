import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Box,
  Typography,
  Paper,
  Button,
  Grid,
  Stack,
  TextField,
  MenuItem,
  Chip,
  CircularProgress,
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

  return (
    <Box sx={{ p: { xs: 2.5, md: 4 }, animation: 'fadeIn 0.4s ease-in-out' }}>
      <Box
        sx={{
          display: 'flex',
          flexDirection: { xs: 'column', md: 'row' },
          justifyContent: 'space-between',
          alignItems: { xs: 'flex-start', md: 'center' },
          gap: 2,
          mb: 4
        }}
      >
        <Box>
          <Stack direction="row" alignItems="center" spacing={1.5} sx={{ mb: 0.5, flexWrap: 'wrap', gap: 1 }}>
            <Typography variant="h4" fontWeight={800} sx={{ color: 'text.primary', letterSpacing: '-0.02em' }}>
              Financial Reports
            </Typography>
            <Chip
              label={reportData?.periodLabel || 'Loading...'}
              size="small"
              sx={{ bgcolor: 'rgba(37, 99, 235, 0.1)', color: '#2563EB', fontWeight: 700, fontSize: '0.72rem' }}
            />
          </Stack>
          <Typography variant="body2" color="text.secondary">
            Reconciled profit breakdown, all product sales, PayPal gateway fees, and BIR 12% VAT reference.
          </Typography>
        </Box>

        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems="center" sx={{ width: { xs: '100%', sm: 'auto' } }}>
          <TextField
            select
            size="small"
            value={period}
            onChange={handlePeriodChange}
            sx={{
              minWidth: 225,
              '& .MuiOutlinedInput-root': {
                borderRadius: 2.5,
                fontWeight: 600,
                fontSize: '0.85rem',
                bgcolor: isDark ? '#141d2e' : '#ffffff',
                '& fieldset': { borderColor: isDark ? '#334155' : '#e2e8f0' },
                '&:hover fieldset': { borderColor: isDark ? '#475569' : '#cbd5e1' }
              }
            }}
          >
            {PERIOD_OPTIONS.map((opt) => (
              <MenuItem key={opt.key} value={opt.key}>
                {opt.fullLabel}
              </MenuItem>
            ))}
          </TextField>

          <Button
            variant="contained"
            color="primary"
            onClick={handleExportPDF}
            disabled={loading || !reportData}
            sx={{ borderRadius: 2.5, textTransform: 'none', fontWeight: 700, px: 2.5, py: 1, boxShadow: 'none' }}
          >
            Export PDF
          </Button>

          <Button
            variant="outlined"
            color="success"
            onClick={handleExportExcel}
            disabled={loading || !reportData}
            sx={{ borderRadius: 2.5, textTransform: 'none', fontWeight: 700, px: 2.5, py: 1, borderColor: 'success.main' }}
          >
            Export Excel
          </Button>
        </Stack>
      </Box>

      {error && (
        <Paper elevation={0} sx={{ p: 2, mb: 3, borderRadius: 3, border: '1px solid', borderColor: 'error.main', bgcolor: 'rgba(239, 68, 68, 0.08)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 2 }}>
          <Typography variant="body2" color="error.main" fontWeight={600}>{error}</Typography>
          <Button size="small" variant="outlined" color="error" onClick={() => fetchReports(period)}>
            Retry Loading Reports
          </Button>
        </Paper>
      )}

      {loading ? (
        <Box sx={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', minHeight: '60vh', gap: 2 }}>
          <CircularProgress size={44} thickness={4} />
          <Typography variant="body2" color="text.secondary">
            Compiling profit reconciliation and product sales...
          </Typography>
        </Box>
      ) : (
        <>
          <Grid container spacing={2.5} sx={{ mb: 4 }}>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <Paper elevation={0} sx={{ p: 2.5, borderRadius: 3.5, border: '1px solid', borderColor: 'divider', bgcolor: 'background.paper', height: '100%' }}>
                <Typography variant="caption" color="text.secondary" fontWeight={700} sx={{ textTransform: 'uppercase', letterSpacing: 0.5 }}>
                  Gross Collected Revenue
                </Typography>
                <Typography variant="h5" fontWeight={900} sx={{ my: 0.5, color: '#047857', fontVariantNumeric: 'tabular-nums' }}>
                  {formatPesoCurrency(rec.grossCollectedRevenue)}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  From {rec.validOrdersCount || 0} valid orders ({rec.soldProductsCount || 0} products)
                </Typography>
              </Paper>
            </Grid>

            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <Paper elevation={0} sx={{ p: 2.5, borderRadius: 3.5, border: '1px solid', borderColor: 'divider', bgcolor: 'background.paper', height: '100%' }}>
                <Typography variant="caption" color="text.secondary" fontWeight={700} sx={{ textTransform: 'uppercase', letterSpacing: 0.5 }}>
                  Operating Costs &amp; Fees
                </Typography>
                <Typography variant="h5" fontWeight={900} sx={{ my: 0.5, color: '#DC2626', fontVariantNumeric: 'tabular-nums' }}>
                  {formatPesoCurrency(totalDeductedCosts)}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Expenses {formatPesoCurrency(rec.totalOperatingExpenses)} + PayPal Fees {formatPesoCurrency(rec.totalGatewayFees)}
                </Typography>
              </Paper>
            </Grid>

            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <Paper elevation={0} sx={{ p: 2.5, borderRadius: 3.5, border: '1px solid', borderColor: 'divider', bgcolor: 'background.paper', height: '100%' }}>
                <Typography variant="caption" color="text.secondary" fontWeight={700} sx={{ textTransform: 'uppercase', letterSpacing: 0.5 }}>
                  Overall Net Profit
                </Typography>
                <Typography variant="h5" fontWeight={900} sx={{ my: 0.5, color: (rec.netProfit || 0) >= 0 ? '#1D4ED8' : '#DC2626', fontVariantNumeric: 'tabular-nums' }}>
                  {formatPesoCurrency(rec.netProfit)}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Profit Margin: <strong style={{ color: '#2563EB' }}>{rec.profitMargin || 0}%</strong>
                </Typography>
              </Paper>
            </Grid>

            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <Paper elevation={0} sx={{ p: 2.5, borderRadius: 3.5, border: '1px solid', borderColor: 'divider', bgcolor: 'background.paper', height: '100%' }}>
                <Typography variant="caption" color="text.secondary" fontWeight={700} sx={{ textTransform: 'uppercase', letterSpacing: 0.5 }}>
                  Est. 12% Value Added Tax
                </Typography>
                <Typography variant="h5" fontWeight={900} sx={{ my: 0.5, color: '#B45309', fontVariantNumeric: 'tabular-nums' }}>
                  {formatPesoCurrency(rec.vat12)}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  BIR Tax Ref • Net of Tax: {formatPesoCurrency(rec.netSales)}
                </Typography>
              </Paper>
            </Grid>
          </Grid>

          <Paper elevation={0} sx={{ borderRadius: 3.5, border: '1px solid', borderColor: 'divider', overflow: 'hidden' }}>
            <Box sx={{ borderBottom: '1px solid', borderColor: 'divider', px: 3, pt: 1.5 }}>
              <Tabs
                value={activeTab}
                onChange={handleSelectReportTab}
                variant="scrollable"
                scrollButtons="auto"
                sx={{
                  '& .MuiTab-root': {
                    textTransform: 'none',
                    fontWeight: 700,
                    fontSize: '0.85rem',
                    minHeight: 48
                  }
                }}
              >
                <Tab label="Profit Breakdown (P&L)" />
                <Tab label="All Product Sales" />
                <Tab label="Expenses by Category" />
                <Tab label="Order Settlement Records" />
              </Tabs>
            </Box>

            {activeTab === 0 && (
              <Box sx={{ p: { xs: 2, md: 3 } }}>
                <ProfitComputationBreakdown reportData={reportData} isDark={isDark} />
              </Box>
            )}

            {activeTab === 1 && (
              <Box sx={{ p: { xs: 2, md: 3 } }}>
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
              <Box sx={{ p: 3 }}>
                {refundAudit.count > 0 && (
                  <Box sx={{ p: 2, mb: 2.5, borderRadius: 2, bgcolor: 'rgba(245, 158, 11, 0.08)', border: '1px solid rgba(245, 158, 11, 0.28)' }}>
                    <Typography variant="body2" color="text.primary">
                      <strong>Refund Audit Logs ({refundAudit.count}):</strong> Customer refunds totaling{' '}
                      <strong>{formatPesoCurrency(refundAudit.total)}</strong> are shown separately from operating expenses because refunded orders are already excluded from Gross Collected Revenue.
                    </Typography>
                  </Box>
                )}

                <Grid container spacing={3}>
                  <Grid size={{ xs: 12, md: 6 }}>
                    <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 2 }}>
                      Category Operating Expenses Summary
                    </Typography>
                    <Stack spacing={2}>
                      {categoryBreakdown.length === 0 ? (
                        <Typography variant="body2" color="text.secondary">
                          No approved operating expenses recorded for this period.
                        </Typography>
                      ) : (
                        categoryBreakdown.map((cat) => (
                          <Box
                            key={cat.name}
                            sx={{ p: 2, borderRadius: 2, border: '1px solid', borderColor: 'divider', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
                          >
                            <Stack direction="row" spacing={1.5} alignItems="center">
                              <Box sx={{ width: 12, height: 12, borderRadius: '50%', bgcolor: 'error.main' }} />
                              <Typography variant="body2" fontWeight={600}>
                                {cat.name} ({cat.count})
                              </Typography>
                            </Stack>
                            <Typography variant="body2" fontWeight={800} sx={{ fontVariantNumeric: 'tabular-nums' }}>
                              {formatPesoCurrency(cat.amount)}
                            </Typography>
                          </Box>
                        ))
                      )}
                    </Stack>
                  </Grid>

                  <Grid size={{ xs: 12, md: 6 }}>
                    <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 2 }}>
                      Operating Expense Records
                    </Typography>
                    <TableContainer sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 2 }}>
                      <Table size="small">
                        <TableHead sx={{ bgcolor: isDark ? '#141d2e' : '#f8fafc' }}>
                          <TableRow sx={{ '& th': { borderBottom: '1px solid', borderColor: 'divider', color: 'text.secondary' } }}>
                            <TableCell sx={{ fontWeight: 700, fontSize: '0.75rem' }}>Ref</TableCell>
                            <TableCell sx={{ fontWeight: 700, fontSize: '0.75rem' }}>Category</TableCell>
                            <TableCell sx={{ fontWeight: 700, fontSize: '0.75rem', textAlign: 'right' }}>Amount</TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {operatingItems.length === 0 ? (
                            <TableRow>
                              <TableCell colSpan={3} align="center" sx={{ py: 3, color: 'text.secondary' }}>
                                No operating expense entries in this period.
                              </TableCell>
                            </TableRow>
                          ) : (
                            operatingItems.map((e) => (
                              <TableRow key={e.id || e.reference}>
                                <TableCell sx={{ fontSize: '0.8rem', fontWeight: 600, color: 'error.main' }}>{e.reference}</TableCell>
                                <TableCell sx={{ fontSize: '0.8rem' }}>{e.category}</TableCell>
                                <TableCell sx={{ fontSize: '0.8rem', fontWeight: 700, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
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
          </Paper>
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
