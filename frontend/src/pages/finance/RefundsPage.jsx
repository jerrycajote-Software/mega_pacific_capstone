import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { ErpMuiTableRowsSkeleton } from '../../components/common/AppSkeletons';
import {
  Box,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  IconButton,
  TextField,
  InputAdornment,
  Stack,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Alert
} from '@mui/material';
import {
  CustomSearchIcon as SearchIcon,
  CustomCheckCircleIcon as CheckCircleIcon,
  CustomCloseIcon as CloseIcon,
  CustomCreditCardIcon as CreditCardIcon,
  CustomEWalletIcon as EWalletIcon,
  CustomCashIcon as CashIcon,
  CustomAccountBalanceIcon as AccountBalanceIcon,
  CustomChevronRightIcon as ChevronRightIcon
} from '../../components/icons';
import { toast } from 'react-hot-toast';
import { generateRefundVoucherPDF } from '../../utils/documentGenerator';

const formatCurrency = (amt) =>
  `₱${Number(amt || 0).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const getPaymentChannelIcon = (method) => {
  const m = (method || '').toLowerCase();
  if (m.includes('paypal')) {
    return <CreditCardIcon size={15} color="#1e3a8a" />;
  }
  if (m.includes('gcash') || m.includes('wallet') || m.includes('e-wallet') || m.includes('paymaya') || m.includes('maya')) {
    return <EWalletIcon size={15} color="#0369a1" />;
  }
  if (m.includes('card') || m.includes('visa') || m.includes('mastercard')) {
    return <CreditCardIcon size={15} color="#4338ca" />;
  }
  if (m.includes('cash') || m.includes('cod')) {
    return <CashIcon size={15} color="#15803d" />;
  }
  return <AccountBalanceIcon size={15} color="#15803d" />;
};

const READONLY_FIELD_SX = {
  userSelect: 'none',
  '& .MuiInputBase-root': {
    bgcolor: 'var(--erp-surface-muted)',
    cursor: 'default',
    pointerEvents: 'none',
    '& fieldset': { borderColor: 'var(--erp-border) !important' },
  },
  '& .MuiInputLabel-root': { color: 'var(--erp-text-muted) !important' },
  '& input': { cursor: 'default', caretColor: 'transparent' },
};

const RefundsPage = () => {
  const [refunds, setRefunds] = useState([]);
  const [stats, setStats] = useState({
    pendingCount: 0,
    pendingAmount: 0,
    completedCount: 0,
    completedAmount: 0,
    todayCount: 0,
    todayAmount: 0,
    totalCount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  const [selectedRefund, setSelectedRefund] = useState(null);
  const [processModalOpen, setProcessModalOpen] = useState(false);
  const [receiptModalOpen, setReceiptModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [processForm, setProcessForm] = useState({
    amount: '',
    returnMethod: '',
    transactionReference: '',
    notes: '',
  });

  const API_URL = import.meta.env.VITE_API_URL || '';

  const fetchData = useCallback(async () => {
    try {
      const token = localStorage.getItem('appToken');
      const headers = { Authorization: `Bearer ${token}` };

      const [refundsRes, statsRes] = await Promise.all([
        axios.get(`${API_URL}/api/finance/refunds`, { headers }),
        axios.get(`${API_URL}/api/finance/refunds/stats`, { headers }),
      ]);

      if (refundsRes.data.success) {
        setRefunds(refundsRes.data.data);
      }
      if (statsRes.data.success) {
        setStats(statsRes.data.data);
      }
    } catch (err) {
      console.error('Failed to fetch refunds data', err);
      toast.error('Failed to load refund records');
    } finally {
      setLoading(false);
    }
  }, [API_URL]);

  useEffect(() => {
    fetchData();
    const handleFocus = () => fetchData();
    window.addEventListener('focus', handleFocus);
    return () => {
      window.removeEventListener('focus', handleFocus);
    };
  }, [fetchData]);

  const handleOpenProcessModal = (refund) => {
    setSelectedRefund(refund);
    const paypalMatch = (refund.paymentMethod || '').match(/Capture ID:\s*([A-Za-z0-9_-]+)/i);
    const paymongoMatch = (refund.paymentMethod || '').match(/(pay_[A-Za-z0-9]+|pi_[A-Za-z0-9]+)/);
    setProcessForm({
      amount: refund.amount,
      returnMethod: refund.paymentMethod,
      transactionReference: paypalMatch
        ? `AUTO-PAYPAL (${paypalMatch[1]})`
        : paymongoMatch
          ? `AUTO-PAYMONGO (${paymongoMatch[1]})`
          : `REF-${Date.now().toString(36).toUpperCase()}`,
      notes: paypalMatch
        ? `Automated refund via PayPal Refund API (${paypalMatch[1]})`
        : paymongoMatch
          ? `Automated GCash reversal via PayMongo Refund API (${paymongoMatch[1]})`
          : `Returned via ${refund.paymentMethod} by Finance team`,
    });
    setProcessModalOpen(true);
  };

  const handleOpenReceiptModal = (refund) => {
    setSelectedRefund(refund);
    setReceiptModalOpen(true);
  };

  const handleProcessRefund = async (e) => {
    e.preventDefault();
    if (!selectedRefund) return;

    if (!processForm.transactionReference.trim()) {
      toast.error('Please enter or generate a Transaction Reference Number');
      return;
    }

    setSubmitting(true);
    try {
      const token = localStorage.getItem('appToken');
      const res = await axios.patch(
        `${API_URL}/api/finance/refunds/${selectedRefund.rawId}/process`,
        {
          transactionReference: processForm.transactionReference.trim(),
          returnMethod: processForm.returnMethod,
          amount: parseFloat(processForm.amount),
          notes: processForm.notes,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (res.data.success) {
        const processedAmount = res.data?.data?.amount ?? processForm.amount;
        toast.success(`Refund of ${formatCurrency(processedAmount)} processed! Customer has been notified.`);
        setProcessModalOpen(false);
        fetchData();
      }
    } catch (err) {
      console.error('Failed to process refund', err);
      toast.error(err.response?.data?.error || 'Failed to process refund');
    } finally {
      setSubmitting(false);
    }
  };

  const filteredRefunds = refunds.filter((r) => {
    const matchesStatus =
      statusFilter === 'all' ||
      (statusFilter === 'pending' && r.status === 'pending') ||
      (statusFilter === 'completed' && r.status === 'completed');

    if (!matchesStatus) return false;

    if (!searchTerm.trim()) return true;
    const q = searchTerm.toLowerCase();
    return (
      r.id.toLowerCase().includes(q) ||
      r.orderId.toLowerCase().includes(q) ||
      r.customerName.toLowerCase().includes(q) ||
      r.customerEmail.toLowerCase().includes(q) ||
      r.paymentMethod.toLowerCase().includes(q) ||
      (r.transactionReference && r.transactionReference.toLowerCase().includes(q))
    );
  });

  const metricCells = [
    {
      label: 'Pending Action',
      value: stats.pendingCount,
      sub: `${formatCurrency(stats.pendingAmount)} awaiting return`,
      color: stats.pendingCount > 0 ? 'var(--erp-warning)' : 'var(--erp-text)',
    },
    {
      label: 'Refunded Today',
      value: stats.todayCount,
      sub: `${formatCurrency(stats.todayAmount)} processed today`,
      color: 'var(--erp-accent-text)',
    },
    {
      label: 'Total Refunded',
      value: stats.completedCount,
      sub: `${formatCurrency(stats.completedAmount)} returned to buyers`,
      color: 'var(--erp-success)',
    },
    {
      label: 'Total Records',
      value: stats.totalCount || refunds.length,
      sub: 'All recorded refund requests',
      color: 'var(--erp-text)',
    },
  ];

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      <div>
        <h1 style={{ margin: 0, fontSize: 20, fontWeight: 700, letterSpacing: '-0.02em', color: 'var(--erp-text)' }}>
          Refund Processing Queue
        </h1>
        <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--erp-text-muted)' }}>
          Release approved customer refunds through original payment channels and issue official refund records.
        </p>
      </div>

      {/* Joined 4-column open refund summary strip */}
      <Box
        className="erp-kpi-strip"
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', lg: 'repeat(4, 1fr)' },
        }}
      >
        {metricCells.map((cell, idx) => (
          <Box
            key={cell.label}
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
              {cell.label}
            </div>
            <div className="erp-tabular" style={{ fontSize: 22, fontWeight: 700, color: cell.color, marginTop: 6 }}>
              {cell.value}
            </div>
            <div className="erp-tabular" style={{ fontSize: 12, color: 'var(--erp-text-muted)', marginTop: 6 }}>
              {cell.sub}
            </div>
          </Box>
        ))}
      </Box>

      {/* Bottom-bordered tabs + search bar */}
      <div
        className="erp-section"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12,
          borderBottom: '1px solid var(--erp-border)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>
          {[
            { id: 'all', label: `All Refunds (${refunds.length})` },
            { id: 'pending', label: `Pending Action (${stats.pendingCount})` },
            { id: 'completed', label: `Completed (${stats.completedCount})` },
          ].map((tab) => {
            const active = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                style={{
                  padding: '10px 14px',
                  fontSize: 13,
                  fontWeight: active ? 600 : 500,
                  border: 'none',
                  borderBottom: active ? '2px solid var(--erp-accent)' : '2px solid transparent',
                  cursor: 'pointer',
                  background: 'transparent',
                  color: active ? 'var(--erp-accent-text)' : 'var(--erp-text-muted)',
                  marginBottom: -1,
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div style={{ position: 'relative', width: 280, maxWidth: '100%', paddingBottom: 8 }}>
          <SearchIcon sx={{ position: 'absolute', left: 10, top: 'calc(50% - 4px)', transform: 'translateY(-50%)', color: 'var(--erp-text-muted)', fontSize: 17, pointerEvents: 'none' }} />
          <input
            type="text"
            placeholder="Search order, customer, ref..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{
              width: '100%',
              height: 36,
              padding: '0 12px 0 34px',
              background: 'var(--erp-surface)',
              border: '1px solid var(--erp-border)',
              borderRadius: 6,
              color: 'var(--erp-text)',
              fontSize: 13,
              outline: 'none',
              boxSizing: 'border-box',
            }}
          />
        </div>
      </div>

      {/* Refund queue flat ledger */}
      <TableContainer className="erp-ledger">
        <Table sx={{ minWidth: 840 }}>
          <TableHead sx={{ bgcolor: 'transparent' }}>
            <TableRow
              sx={{
                '& th': {
                  color: 'var(--erp-text-muted)',
                  fontWeight: 600,
                  fontSize: 11,
                  textTransform: 'uppercase',
                  letterSpacing: '0.06em',
                  borderBottom: '1px solid var(--erp-border)',
                  py: 1.5,
                  '&:first-of-type': { pl: 0 },
                  '&:last-of-type': { pr: 0 },
                },
              }}
            >
              <TableCell>Refund ID</TableCell>
              <TableCell>Order Ref</TableCell>
              <TableCell>Customer</TableCell>
              <TableCell>Payment Channel</TableCell>
              <TableCell align="right">Refund Amount</TableCell>
              <TableCell>Rejection Reason</TableCell>
              <TableCell>Status</TableCell>
              <TableCell align="right">Action</TableCell>
            </TableRow>
          </TableHead>
          <TableBody
            sx={{
              '& td': {
                borderBottom: '1px solid var(--erp-border)',
                py: 1.5,
                color: 'var(--erp-text)',
                '&:first-of-type': { pl: 0 },
                '&:last-of-type': { pr: 0 },
              },
            }}
          >
            {loading ? (
              <ErpMuiTableRowsSkeleton rows={6} columns={8} />
            ) : filteredRefunds.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} align="center" sx={{ py: 6, color: 'var(--erp-text-muted)' }}>
                  No refund records matching your criteria.
                </TableCell>
              </TableRow>
            ) : (
              filteredRefunds.map((r) => {
                const isPending = r.status === 'pending';
                return (
                  <TableRow key={r.id} hover>
                    <TableCell className="erp-mono" sx={{ fontWeight: 700, color: isPending ? 'var(--erp-warning)' : 'var(--erp-success)' }}>
                      {r.id}
                    </TableCell>
                    <TableCell className="erp-mono" sx={{ fontWeight: 600 }}>
                      {r.orderId}
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" sx={{ fontWeight: 600, color: 'var(--erp-text)', fontSize: 13 }}>
                        {r.customerName}
                      </Typography>
                      <Typography variant="caption" sx={{ color: 'var(--erp-text-muted)', display: 'block', fontSize: 11.5 }}>
                        {r.customerEmail} · {r.contactNumber}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 1, bgcolor: 'var(--erp-surface-muted)', px: 1.25, py: 0.4, borderRadius: '4px', border: '1px solid var(--erp-border)' }}>
                        {getPaymentChannelIcon(r.paymentMethod)}
                        <Typography variant="caption" sx={{ fontWeight: 600, color: 'var(--erp-text)', maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {r.paymentMethod}
                        </Typography>
                      </Box>
                    </TableCell>
                    <TableCell align="right">
                      <Typography variant="body2" className="erp-tabular" sx={{ fontWeight: 700, color: isPending ? 'var(--erp-warning)' : 'var(--erp-success)', fontSize: 13.5 }}>
                        {formatCurrency(r.amount)}
                      </Typography>
                      {Number(r.gatewayFeeDeducted || 0) > 0 && (
                        <Typography variant="caption" className="erp-tabular" sx={{ color: 'var(--erp-text-muted)', display: 'block', fontSize: 11, whiteSpace: 'nowrap' }}>
                          Paid {formatCurrency(r.grossPaidAmount)} · -{formatCurrency(r.gatewayFeeDeducted)} fee
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell sx={{ maxWidth: 210 }}>
                      <Typography variant="caption" sx={{ color: 'var(--erp-text-muted)', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                        {r.reason}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          padding: '2px 8px',
                          borderRadius: 4,
                          background: isPending ? 'var(--erp-warning-soft)' : 'var(--erp-success-soft)',
                          color: isPending ? 'var(--erp-warning)' : 'var(--erp-success)',
                          fontSize: 11.5,
                          fontWeight: 600,
                        }}
                      >
                        {isPending ? 'Pending Return' : 'Refunded'}
                      </span>
                    </TableCell>
                    <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                      {isPending ? (
                        <button
                          type="button"
                          className="erp-btn-primary"
                          onClick={() => handleOpenProcessModal(r)}
                          style={{ height: 32, padding: '0 12px', fontSize: 12 }}
                        >
                          Process Refund
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="erp-btn-secondary"
                          onClick={() => handleOpenReceiptModal(r)}
                          style={{ height: 32, padding: '0 10px', fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                        >
                          <span>View Record</span>
                          <ChevronRightIcon sx={{ fontSize: 14 }} />
                        </button>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Process Customer Refund Dialog */}
      <Dialog
        open={processModalOpen}
        onClose={(_, reason) => {
          if (!submitting && reason !== 'backdropClick') {
            setProcessModalOpen(false);
          }
        }}
        maxWidth="sm"
        fullWidth
        slotProps={{
          paper: {
            sx: {
              borderRadius: '8px',
              bgcolor: 'var(--erp-surface)',
              border: '1px solid var(--erp-border)',
              color: 'var(--erp-text)',
              backgroundImage: 'none',
            },
          },
        }}
      >
        <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', py: 2, px: 3, borderBottom: '1px solid var(--erp-border)' }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
            Process Customer Refund
          </Typography>
          <IconButton size="small" onClick={() => !submitting && setProcessModalOpen(false)} disabled={submitting} aria-label="Close refund dialog">
            <CloseIcon sx={{ color: 'var(--erp-text-muted)', fontSize: 18 }} />
          </IconButton>
        </DialogTitle>

        <DialogContent sx={{ pt: 2.5, px: 3 }}>
          {selectedRefund && (
            <Stack spacing={2} sx={{ mt: 0.5 }}>
              <Box sx={{ pb: 2, borderBottom: '1px solid var(--erp-border)' }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                  <Typography variant="caption" sx={{ color: 'var(--erp-text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>
                    Order Reference
                  </Typography>
                  <Typography variant="body2" className="erp-mono" sx={{ fontWeight: 700, color: 'var(--erp-accent-text)' }}>
                    {selectedRefund.orderId} ({selectedRefund.id})
                  </Typography>
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                  <Typography variant="caption" sx={{ color: 'var(--erp-text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>
                    Customer
                  </Typography>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {selectedRefund.customerName} ({selectedRefund.customerEmail})
                  </Typography>
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                  <Typography variant="caption" sx={{ color: 'var(--erp-text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>
                    Original Order Total
                  </Typography>
                  <Typography variant="body2" className="erp-tabular" sx={{ fontWeight: 700 }}>
                    {formatCurrency(selectedRefund.orderTotal)}
                  </Typography>
                </Box>
                {Number(selectedRefund.gatewayFeeDeducted || 0) > 0 && (
                  <Box sx={{ mt: 1, pt: 1, borderTop: '1px dashed var(--erp-border)' }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.75 }}>
                      <Typography variant="caption" sx={{ color: 'var(--erp-text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>
                        Customer Paid (Gross)
                      </Typography>
                      <Typography variant="body2" className="erp-tabular" sx={{ fontWeight: 600 }}>
                        {formatCurrency(selectedRefund.grossPaidAmount)}
                      </Typography>
                    </Box>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.75 }}>
                      <Typography variant="caption" sx={{ color: 'var(--erp-danger)', fontWeight: 600, textTransform: 'uppercase' }}>
                        Less Non-Refundable PayPal Fee
                      </Typography>
                      <Typography variant="body2" className="erp-tabular" sx={{ fontWeight: 700, color: 'var(--erp-danger)' }}>
                        -{formatCurrency(selectedRefund.gatewayFeeDeducted)}
                      </Typography>
                    </Box>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                      <Typography variant="caption" sx={{ color: 'var(--erp-success)', fontWeight: 700, textTransform: 'uppercase' }}>
                        Net Refund to Return
                      </Typography>
                      <Typography variant="body2" className="erp-tabular" sx={{ fontWeight: 700, color: 'var(--erp-success)' }}>
                        {formatCurrency(selectedRefund.amount)}
                      </Typography>
                    </Box>
                  </Box>
                )}
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mt: 1, pt: 1, borderTop: '1px dashed var(--erp-border)' }}>
                  <Typography variant="caption" sx={{ color: 'var(--erp-text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>
                    Original Payment Channel
                  </Typography>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                    {getPaymentChannelIcon(selectedRefund.paymentMethod)}
                    <Typography variant="caption" sx={{ fontWeight: 700, color: 'var(--erp-text)' }}>
                      {selectedRefund.paymentMethod}
                    </Typography>
                  </Box>
                </Box>
              </Box>

              <TextField
                label={Number(selectedRefund.gatewayFeeDeducted || 0) > 0 ? 'Net Refund Amount (₱)' : 'Refund Amount (₱)'}
                type="text"
                value={processForm.amount}
                fullWidth
                size="small"
                helperText={
                  Number(selectedRefund.gatewayFeeDeducted || 0) > 0
                    ? `Net amount received after PayPal's non-refundable ${formatCurrency(selectedRefund.gatewayFeeDeducted)} processing fee`
                    : 'Calculated from order payment status (ex. 50% downpayment or full paid total)'
                }
                slotProps={{
                  input: {
                    readOnly: true,
                    startAdornment: <InputAdornment position="start">₱</InputAdornment>,
                  },
                  htmlInput: { tabIndex: -1, readOnly: true },
                }}
                sx={READONLY_FIELD_SX}
              />

              <TextField
                label="Return Channel / Destination"
                type="text"
                value={processForm.returnMethod}
                fullWidth
                size="small"
                helperText="Payment channel where funds will be returned to the customer"
                slotProps={{
                  input: { readOnly: true },
                  htmlInput: { tabIndex: -1, readOnly: true },
                }}
                sx={READONLY_FIELD_SX}
              />

              <TextField
                label="Transaction Reference / Reversal ID"
                type="text"
                value={processForm.transactionReference}
                fullWidth
                size="small"
                helperText="Audit identifier shown to customer and on company records"
                slotProps={{
                  input: { readOnly: true },
                  htmlInput: { tabIndex: -1, readOnly: true },
                }}
                sx={READONLY_FIELD_SX}
              />

              <TextField
                label="Finance Processing Notes"
                multiline
                rows={2}
                size="small"
                value={processForm.notes}
                onChange={(e) => setProcessForm({ ...processForm, notes: e.target.value })}
                fullWidth
                placeholder="ex. Refund sent via GCash Merchant portal ref #..."
              />

              <Alert severity="info" sx={{ borderRadius: '6px', fontSize: 12.5 }}>
                <strong>Automated Customer Notification:</strong> Confirming sends an official email receipt and browser alert to the customer.
              </Alert>
            </Stack>
          )}
        </DialogContent>

        <DialogActions
          sx={{
            px: 3,
            py: 2,
            borderTop: '1px solid var(--erp-border)',
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: 1.25,
          }}
        >
          <button
            type="button"
            className="erp-btn-secondary"
            onClick={() => setProcessModalOpen(false)}
            disabled={submitting}
            style={{ minHeight: 40, width: '100%' }}
          >
            Keep Pending
          </button>
          <button
            type="button"
            className="erp-btn-primary"
            onClick={handleProcessRefund}
            disabled={submitting}
            style={{ minHeight: 40, width: '100%' }}
          >
            {submitting ? 'Processing & Notifying...' : 'Confirm Refund Return'}
          </button>
        </DialogActions>
      </Dialog>

      {/* Refund Record Receipt Dialog */}
      <Dialog
        open={receiptModalOpen}
        onClose={(_, reason) => {
          if (reason !== 'backdropClick') {
            setReceiptModalOpen(false);
          }
        }}
        maxWidth="sm"
        fullWidth
        slotProps={{
          paper: {
            sx: {
              borderRadius: '8px',
              bgcolor: 'var(--erp-surface)',
              border: '1px solid var(--erp-border)',
              color: 'var(--erp-text)',
              backgroundImage: 'none',
            },
          },
        }}
      >
        <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', py: 2, px: 3, borderBottom: '1px solid var(--erp-border)' }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
            Refund Record
          </Typography>
          <IconButton size="small" onClick={() => setReceiptModalOpen(false)} aria-label="Close refund record dialog">
            <CloseIcon sx={{ color: 'var(--erp-text-muted)', fontSize: 18 }} />
          </IconButton>
        </DialogTitle>

        <DialogContent sx={{ pt: 2.5, px: 3 }}>
          {selectedRefund && (
            <Box sx={{ mt: 0.5 }}>
              <Box sx={{ textAlign: 'center', py: 2, px: 2, bgcolor: 'var(--erp-success-soft)', borderRadius: '6px', mb: 2 }}>
                <CheckCircleIcon sx={{ color: 'var(--erp-success)', fontSize: 30, mb: 0.5 }} />
                <Typography variant="caption" sx={{ fontWeight: 700, color: 'var(--erp-success)', textTransform: 'uppercase', display: 'block', letterSpacing: '0.08em' }}>
                  Refund Completed
                </Typography>
                <Typography variant="h5" className="erp-tabular" sx={{ fontWeight: 700, color: 'var(--erp-success)', my: 0.5 }}>
                  {formatCurrency(selectedRefund.amount)}
                </Typography>
                <Typography variant="caption" sx={{ color: 'var(--erp-text-muted)' }}>
                  Sent on {new Date(selectedRefund.refundedAt || selectedRefund.createdAt).toLocaleString()}
                </Typography>
              </Box>

              <Stack spacing={1.25} sx={{ pt: 0.5 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography variant="caption" sx={{ color: 'var(--erp-text-muted)', fontWeight: 600 }}>REFUND REFERENCE</Typography>
                  <Typography variant="body2" className="erp-mono" sx={{ fontWeight: 700, color: 'var(--erp-success)' }}>{selectedRefund.id}</Typography>
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography variant="caption" sx={{ color: 'var(--erp-text-muted)', fontWeight: 600 }}>ORDER REFERENCE</Typography>
                  <Typography variant="body2" className="erp-mono" sx={{ fontWeight: 600 }}>{selectedRefund.orderId}</Typography>
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography variant="caption" sx={{ color: 'var(--erp-text-muted)', fontWeight: 600 }}>CUSTOMER NAME</Typography>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>{selectedRefund.customerName}</Typography>
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography variant="caption" sx={{ color: 'var(--erp-text-muted)', fontWeight: 600 }}>CUSTOMER EMAIL</Typography>
                  <Typography variant="body2">{selectedRefund.customerEmail}</Typography>
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography variant="caption" sx={{ color: 'var(--erp-text-muted)', fontWeight: 600 }}>RETURN CHANNEL</Typography>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>{selectedRefund.paymentMethod}</Typography>
                </Box>
                {Number(selectedRefund.gatewayFeeDeducted || 0) > 0 && (
                  <>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                      <Typography variant="caption" sx={{ color: 'var(--erp-text-muted)', fontWeight: 600 }}>CUSTOMER PAID (GROSS)</Typography>
                      <Typography variant="body2" className="erp-tabular" sx={{ fontWeight: 600 }}>{formatCurrency(selectedRefund.grossPaidAmount)}</Typography>
                    </Box>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                      <Typography variant="caption" sx={{ color: 'var(--erp-danger)', fontWeight: 600 }}>PAYPAL FEE DEDUCTED</Typography>
                      <Typography variant="body2" className="erp-tabular" sx={{ fontWeight: 700, color: 'var(--erp-danger)' }}>-{formatCurrency(selectedRefund.gatewayFeeDeducted)}</Typography>
                    </Box>
                  </>
                )}
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography variant="caption" sx={{ color: 'var(--erp-text-muted)', fontWeight: 600 }}>TRANSACTION REFERENCE</Typography>
                  <Typography variant="body2" className="erp-mono" sx={{ fontWeight: 700 }}>{selectedRefund.transactionReference || 'N/A'}</Typography>
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography variant="caption" sx={{ color: 'var(--erp-text-muted)', fontWeight: 600 }}>PROCESSED BY</Typography>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>{selectedRefund.processedBy || 'Finance Department'}</Typography>
                </Box>
                {selectedRefund.notes && (
                  <Box sx={{ pt: 1, borderTop: '1px dashed var(--erp-border)' }}>
                    <Typography variant="caption" sx={{ color: 'var(--erp-text-muted)', fontWeight: 600, display: 'block', mb: 0.5 }}>FINANCE NOTES</Typography>
                    <Typography variant="body2" sx={{ color: 'var(--erp-text-secondary)' }}>{selectedRefund.notes}</Typography>
                  </Box>
                )}
              </Stack>
            </Box>
          )}
        </DialogContent>

        <DialogActions sx={{ px: 3, py: 2, borderTop: '1px solid var(--erp-border)', display: 'flex', justifyContent: 'flex-end' }}>
          <button
            type="button"
            className="erp-btn-primary"
            onClick={() => generateRefundVoucherPDF(selectedRefund)}
            style={{ minHeight: 38, padding: '0 16px' }}
          >
            Download Official Refund PDF
          </button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default RefundsPage;
