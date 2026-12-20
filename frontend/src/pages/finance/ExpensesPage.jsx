import React, { useState, useEffect, useCallback } from 'react';
import { ErpPageTableSkeleton } from '../../components/common/AppSkeletons';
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
  MenuItem
} from '@mui/material';
import axios from 'axios';
import { toast } from 'react-hot-toast';
import {
  CustomChevronRightIcon as ChevronRightIcon,
  CustomCloseIcon as CloseIcon,
  CustomSearchIcon as SearchIcon
} from '../../components/icons';
import { generateExpenseVoucherPDF } from '../../utils/documentGenerator';

const formatPeso = (amount) =>
  `₱${Number(amount || 0).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const ExpensesPage = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [openAddModal, setOpenAddModal] = useState(false);
  const [selectedExpense, setSelectedExpense] = useState(null);

  const handleViewExpenseRecord = (expense) => {
    setSelectedExpense(expense);
  };

  const handleDownloadRecordPdf = (expense) => {
    generateExpenseVoucherPDF(expense);
  };

  const [formData, setFormData] = useState({
    category: 'Logistics',
    description: '',
    amount: '',
  });

  const API_URL = import.meta.env.VITE_API_URL || '';

  const fetchExpenses = useCallback(async () => {
    try {
      const token = localStorage.getItem('appToken');
      const res = await axios.get(`${API_URL}/api/finance/expenses`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.data.success) {
        setExpenses(res.data.data);
      }
    } catch (error) {
      console.error('Failed to fetch expenses', error);
      toast.error('Failed to fetch expenses');
    } finally {
      setLoading(false);
    }
  }, [API_URL]);

  useEffect(() => {
    fetchExpenses();
    const handleFocus = () => fetchExpenses();
    window.addEventListener('focus', handleFocus);
    return () => {
      window.removeEventListener('focus', handleFocus);
    };
  }, [fetchExpenses]);

  const handleAddExpense = async () => {
    if (!formData.description || !formData.amount) {
      toast.error('Please fill in all required fields');
      return;
    }
    try {
      const token = localStorage.getItem('appToken');
      const res = await axios.post(`${API_URL}/api/finance/expenses`, formData, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.data.success) {
        toast.success('Expense recorded successfully');
        setOpenAddModal(false);
        setFormData({ category: 'Logistics', description: '', amount: '' });
        fetchExpenses();
      }
    } catch (error) {
      console.error('Failed to add expense', error);
      toast.error('Failed to add expense');
    }
  };

  const isRefundAuditEntry = (exp) => {
    const cat = String(exp?.category || '').trim().toLowerCase();
    const ref = String(exp?.reference || '').trim().toUpperCase();
    return cat === 'refund' || ref.startsWith('EXP-REF-');
  };

  const operatingExpenses = expenses.filter((exp) => !isRefundAuditEntry(exp));
  const refundAuditExpenses = expenses.filter(isRefundAuditEntry);
  const totalExpenses = operatingExpenses.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
  const totalRefundAudit = refundAuditExpenses.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);

  const filteredExpenses = expenses.filter((exp) =>
    (exp.description || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (exp.category || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (exp.reference || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return <ErpPageTableSkeleton rows={6} columns={5} showKpis label="Loading expense records..." />;
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 2 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 20, fontWeight: 700, letterSpacing: '-0.02em', color: 'var(--erp-text)' }}>
            Expenses &amp; Audit Ledger
          </h1>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--erp-text-muted)' }}>
            Track company operating expenses and inspect automatic refund audit entries.
          </p>
        </div>

        <button
          type="button"
          className="erp-btn-primary"
          onClick={() => setOpenAddModal(true)}
        >
          Record Operating Expense
        </button>
      </Box>

      {/* Joined 3-column open expense summary strip */}
      <Box
        className="erp-kpi-strip"
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' },
        }}
      >
        <Box sx={{ py: '18px', pl: 0, pr: { xs: 0, md: '20px' }, borderBottom: { xs: '1px solid var(--erp-border)', md: 'none' }, borderRight: { md: '1px solid var(--erp-border)' } }}>
          <div style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--erp-text-muted)' }}>
            Total Operating Expenses
          </div>
          <div className="erp-tabular" style={{ fontSize: 22, fontWeight: 700, color: 'var(--erp-text)', marginTop: 6 }}>
            {formatPeso(totalExpenses)}
          </div>
          <div style={{ fontSize: 12, color: 'var(--erp-text-muted)', marginTop: 6 }}>
            {operatingExpenses.length} operating {operatingExpenses.length === 1 ? 'entry' : 'entries'} deducted from net profit
          </div>
        </Box>

        <Box sx={{ py: '18px', px: { xs: 0, md: '20px' }, borderBottom: { xs: '1px solid var(--erp-border)', md: 'none' }, borderRight: { md: '1px solid var(--erp-border)' } }}>
          <div style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--erp-text-muted)' }}>
            Refund Audit Logs
          </div>
          <div className="erp-tabular" style={{ fontSize: 22, fontWeight: 700, color: refundAuditExpenses.length > 0 ? 'var(--erp-warning)' : 'var(--erp-text)', marginTop: 6 }}>
            {formatPeso(totalRefundAudit)}
          </div>
          <div style={{ fontSize: 12, color: 'var(--erp-text-muted)', marginTop: 6 }}>
            {refundAuditExpenses.length} audit {refundAuditExpenses.length === 1 ? 'log' : 'logs'} (excluded from expense deduction)
          </div>
        </Box>

        <Box sx={{ py: '18px', pl: { xs: 0, md: '20px' }, pr: 0 }}>
          <div style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--erp-text-muted)' }}>
            Recorded Ledger Entries
          </div>
          <div className="erp-tabular" style={{ fontSize: 22, fontWeight: 700, color: 'var(--erp-accent-text)', marginTop: 6 }}>
            {expenses.length}
          </div>
          <div style={{ fontSize: 12, color: 'var(--erp-text-muted)', marginTop: 6 }}>
            Imus Plant Finance &amp; Treasury Division
          </div>
        </Box>
      </Box>

      {/* Search bar and flat ledger table */}
      <Box component="section" className="erp-section">
        <Box sx={{ pb: 2, borderBottom: '1px solid var(--erp-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1.5 }}>
          <TextField
            size="small"
            placeholder="Search reference, category, or description..."
            variant="outlined"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon sx={{ fontSize: 16, color: 'var(--erp-text-muted)' }} />
                  </InputAdornment>
                ),
                sx: { borderRadius: '6px', minWidth: { xs: 240, sm: 320 }, bgcolor: 'var(--erp-surface)' },
              },
            }}
          />
          <Typography variant="caption" sx={{ color: 'var(--erp-text-muted)', fontWeight: 600 }}>
            Showing {filteredExpenses.length} of {expenses.length} entries
          </Typography>
        </Box>

        <TableContainer className="erp-ledger">
          <Table>
            <TableHead sx={{ bgcolor: 'transparent' }}>
              <TableRow
                sx={{
                  '& th': {
                    borderBottom: '1px solid var(--erp-border)',
                    color: 'var(--erp-text-muted)',
                    fontSize: 11,
                    fontWeight: 600,
                    textTransform: 'uppercase',
                    letterSpacing: '0.06em',
                    py: 1.5,
                    '&:first-of-type': { pl: 0 },
                    '&:last-of-type': { pr: 0 },
                  },
                }}
              >
                <TableCell>Reference</TableCell>
                <TableCell>Date</TableCell>
                <TableCell>Category</TableCell>
                <TableCell>Description</TableCell>
                <TableCell align="right">Amount</TableCell>
                <TableCell>Status</TableCell>
                <TableCell align="right">Record</TableCell>
              </TableRow>
            </TableHead>
            <TableBody
              sx={{
                '& td': {
                  borderBottom: '1px solid var(--erp-border)',
                  color: 'var(--erp-text)',
                  py: 1.5,
                  '&:first-of-type': { pl: 0 },
                  '&:last-of-type': { pr: 0 },
                },
              }}
            >
              {filteredExpenses.map((row) => (
                <TableRow key={row.id} hover>
                  <TableCell className="erp-mono" sx={{ fontWeight: 700, color: 'var(--erp-accent-text)', fontSize: 12.5 }}>
                    {row.reference}
                  </TableCell>
                  <TableCell className="erp-tabular" sx={{ fontSize: 12.5, color: 'var(--erp-text-muted)', whiteSpace: 'nowrap' }}>
                    {String(row.date || '').split('T')[0]}
                  </TableCell>
                  <TableCell>
                    <span
                      style={{
                        display: 'inline-flex',
                        padding: '2px 8px',
                        borderRadius: 4,
                        background: 'var(--erp-surface-muted)',
                        border: '1px solid var(--erp-border)',
                        color: 'var(--erp-text-secondary)',
                        fontSize: 11.5,
                        fontWeight: 600,
                      }}
                    >
                      {row.category}
                    </span>
                  </TableCell>
                  <TableCell sx={{ fontSize: 13 }}>{row.description}</TableCell>
                  <TableCell align="right" className="erp-tabular" sx={{ fontWeight: 700, fontSize: 13, whiteSpace: 'nowrap' }}>
                    {formatPeso(row.amount)}
                  </TableCell>
                  <TableCell>
                    <span
                      style={{
                        display: 'inline-flex',
                        padding: '2px 8px',
                        borderRadius: 4,
                        background: row.status === 'Approved' ? 'var(--erp-success-soft)' : 'var(--erp-warning-soft)',
                        color: row.status === 'Approved' ? 'var(--erp-success)' : 'var(--erp-warning)',
                        fontSize: 11.5,
                        fontWeight: 600,
                      }}
                    >
                      {row.status}
                    </span>
                  </TableCell>
                  <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                    <button
                      type="button"
                      className="erp-btn-secondary"
                      onClick={() => handleViewExpenseRecord(row)}
                      style={{ height: 32, padding: '0 10px', fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                    >
                      <span>View Record</span>
                      <ChevronRightIcon sx={{ fontSize: 14 }} />
                    </button>
                  </TableCell>
                </TableRow>
              ))}
              {filteredExpenses.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 5, color: 'var(--erp-text-muted)' }}>
                    No expense entries found.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Box>

      {/* Log New Expense Modal */}
      <Dialog
        open={openAddModal}
        onClose={(_, reason) => {
          if (reason !== 'backdropClick') setOpenAddModal(false);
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
        <DialogTitle sx={{ fontWeight: 700, display: 'flex', justifyContent: 'space-between', alignItems: 'center', py: 2, px: 3, borderBottom: '1px solid var(--erp-border)' }}>
          <span>Record New Operating Expense</span>
          <IconButton size="small" onClick={() => setOpenAddModal(false)} aria-label="Close expense form">
            <CloseIcon sx={{ fontSize: 18, color: 'var(--erp-text-muted)' }} />
          </IconButton>
        </DialogTitle>
        <DialogContent sx={{ p: 3 }}>
          <Stack spacing={2.5} sx={{ mt: 0.5 }}>
            <TextField
              select
              label="Category"
              size="small"
              fullWidth
              value={formData.category}
              onChange={(e) => setFormData({ ...formData, category: e.target.value })}
            >
              <MenuItem value="Logistics">Logistics (Fuel, Tolls, etc.)</MenuItem>
              <MenuItem value="Office">Office Supplies</MenuItem>
              <MenuItem value="Maintenance">Maintenance &amp; Repairs</MenuItem>
              <MenuItem value="Payroll">Payroll</MenuItem>
              <MenuItem value="Other">Other</MenuItem>
            </TextField>
            <TextField
              label="Description"
              size="small"
              fullWidth
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="ex. Diesel refill for Elf Delivery Truck 1"
            />
            <TextField
              label="Amount (₱)"
              size="small"
              type="number"
              fullWidth
              value={formData.amount}
              onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
              placeholder="0.00"
            />
          </Stack>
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
            onClick={() => setOpenAddModal(false)}
            style={{ minHeight: 40, width: '100%' }}
          >
            Discard Entry
          </button>
          <button
            type="button"
            className="erp-btn-primary"
            onClick={handleAddExpense}
            style={{ minHeight: 40, width: '100%' }}
          >
            Save Operating Expense
          </button>
        </DialogActions>
      </Dialog>

      {/* View Expense Record Modal */}
      <Dialog
        open={Boolean(selectedExpense)}
        onClose={(_, reason) => {
          if (reason !== 'backdropClick') setSelectedExpense(null);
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
        {selectedExpense && (
          <>
            <DialogTitle
              sx={{
                fontWeight: 700,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                borderBottom: '1px solid var(--erp-border)',
                py: 2,
                px: 3,
              }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap' }}>
                <Typography variant="subtitle1" fontWeight={700} color="var(--erp-text)">
                  Expense Record <span className="erp-mono">{selectedExpense.reference}</span>
                </Typography>
                <span
                  style={{
                    padding: '2px 8px',
                    borderRadius: 4,
                    background: 'var(--erp-success-soft)',
                    color: 'var(--erp-success)',
                    fontSize: 11,
                    fontWeight: 600,
                  }}
                >
                  {selectedExpense.status || 'Approved'}
                </span>
              </Box>
              <IconButton size="small" onClick={() => setSelectedExpense(null)} aria-label="Close expense record" sx={{ color: 'var(--erp-text-muted)' }}>
                <CloseIcon sx={{ fontSize: 18 }} />
              </IconButton>
            </DialogTitle>

            <DialogContent sx={{ p: 3 }}>
              <Stack spacing={2.5} sx={{ mt: 0.5 }}>
                <Box
                  sx={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(2, 1fr)',
                    borderTop: '1px solid var(--erp-border)',
                    borderBottom: '1px solid var(--erp-border)',
                  }}
                >
                  <Box sx={{ py: 1.5, pr: 2, borderRight: '1px solid var(--erp-border)', borderBottom: '1px solid var(--erp-border)' }}>
                    <Typography variant="caption" sx={{ color: 'var(--erp-text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                      Category
                    </Typography>
                    <Typography variant="body2" fontWeight={600} sx={{ color: 'var(--erp-text)', mt: 0.5 }}>
                      {selectedExpense.category}
                    </Typography>
                  </Box>

                  <Box sx={{ py: 1.5, pl: 2, borderBottom: '1px solid var(--erp-border)' }}>
                    <Typography variant="caption" sx={{ color: 'var(--erp-text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                      Date Logged
                    </Typography>
                    <Typography variant="body2" className="erp-tabular" fontWeight={600} sx={{ color: 'var(--erp-text)', mt: 0.5 }}>
                      {new Date(selectedExpense.date).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
                    </Typography>
                  </Box>

                  <Box sx={{ py: 1.5, pr: 2, borderRight: '1px solid var(--erp-border)' }}>
                    <Typography variant="caption" sx={{ color: 'var(--erp-text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                      Amount Paid
                    </Typography>
                    <Typography variant="subtitle1" className="erp-tabular" fontWeight={700} sx={{ color: 'var(--erp-success)', mt: 0.25 }}>
                      {formatPeso(selectedExpense.amount)}
                    </Typography>
                  </Box>

                  <Box sx={{ py: 1.5, pl: 2 }}>
                    <Typography variant="caption" sx={{ color: 'var(--erp-text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                      Approval Status
                    </Typography>
                    <Typography variant="body2" fontWeight={600} sx={{ color: 'var(--erp-text)', mt: 0.5 }}>
                      Certified &amp; Audited
                    </Typography>
                  </Box>
                </Box>

                <Box sx={{ pb: 2, borderBottom: '1px solid var(--erp-border)' }}>
                  <Typography variant="caption" sx={{ color: 'var(--erp-text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em', display: 'block', mb: 0.75 }}>
                    Description &amp; Details
                  </Typography>
                  <Typography variant="body2" sx={{ color: 'var(--erp-text)', lineHeight: 1.6 }}>
                    {selectedExpense.description}
                  </Typography>
                </Box>

                <Typography variant="caption" sx={{ color: 'var(--erp-text-muted)', display: 'block' }}>
                  Issuer: Mega Pacific Metal and Steel Corp · Finance and Treasury Division, Imus Plant
                </Typography>
              </Stack>
            </DialogContent>

            <DialogActions sx={{ px: 3, py: 2, borderTop: '1px solid var(--erp-border)', display: 'flex', justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="erp-btn-primary"
                onClick={() => handleDownloadRecordPdf(selectedExpense)}
                style={{ minHeight: 38, padding: '0 16px' }}
              >
                Download Expense Record (PDF)
              </button>
            </DialogActions>
          </>
        )}
      </Dialog>
    </Box>
  );
};

export default ExpensesPage;
