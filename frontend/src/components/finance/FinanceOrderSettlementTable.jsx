import React, { useMemo, useState } from 'react';
import {
  Box,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  InputAdornment,
  Typography
} from '@mui/material';
import { CustomSearchIcon as SearchIcon } from '../icons';
import { formatPesoCurrency } from '../../services/profitBreakdownApi';

// Display settled order breakdowns showing product subtotal, delivery fee, collected amount, PayPal fee, and pending 50%
const FinanceOrderSettlementTable = ({ orders = [] }) => {
  const [searchTerm, setSearchTerm] = useState('');

  const filteredOrders = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    return (Array.isArray(orders) ? orders : []).filter((ord) => {
      if (!query) return true;
      return (
        String(ord.id || '').toLowerCase().includes(query) ||
        String(ord.customer || '').toLowerCase().includes(query) ||
        String(ord.paymentMode || '').toLowerCase().includes(query)
      );
    });
  }, [orders, searchTerm]);

  const totals = useMemo(() => {
    return filteredOrders.reduce(
      (acc, ord) => ({
        productSubtotal: acc.productSubtotal + (Number(ord.productSubtotal) || 0),
        deliveryFee: acc.deliveryFee + (Number(ord.deliveryFee) || 0),
        billedTotal: acc.billedTotal + (Number(ord.billedTotal ?? ord.total) || 0),
        collectedAmount: acc.collectedAmount + (Number(ord.collectedAmount) || 0),
        gatewayFee: acc.gatewayFee + (Number(ord.gatewayFee) || 0),
        netReceivedAmount: acc.netReceivedAmount + (Number(ord.netReceivedAmount) || 0),
        pendingBalance: acc.pendingBalance + (Number(ord.pendingBalance) || 0),
      }),
      {
        productSubtotal: 0,
        deliveryFee: 0,
        billedTotal: 0,
        collectedAmount: 0,
        gatewayFee: 0,
        netReceivedAmount: 0,
        pendingBalance: 0,
      }
    );
  }, [filteredOrders]);

  return (
    <Box>
      <Box
        sx={{
          py: 2,
          borderBottom: '1px solid var(--erp-border)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 1.5,
        }}
      >
        <TextField
          size="small"
          placeholder="Search order ID, customer, or payment mode..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon sx={{ fontSize: 16, color: 'var(--erp-text-muted)' }} />
              </InputAdornment>
            ),
            sx: { borderRadius: '6px', minWidth: { xs: 240, sm: 300 }, bgcolor: 'var(--erp-surface)' },
          }}
        />
        <Typography variant="caption" sx={{ color: 'var(--erp-text-muted)', fontWeight: 600 }}>
          Showing {filteredOrders.length} {filteredOrders.length === 1 ? 'order' : 'orders'} · Collected Total:{' '}
          <strong className="erp-tabular" style={{ color: 'var(--erp-success)' }}>
            {formatPesoCurrency(totals.collectedAmount)}
          </strong>
        </Typography>
      </Box>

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
                  letterSpacing: '0.05em',
                  whiteSpace: 'nowrap',
                  py: 1.4,
                  '&:first-of-type': { pl: 0 },
                  '&:last-of-type': { pr: 0 },
                },
              }}
            >
              <TableCell>Order ID</TableCell>
              <TableCell>Date</TableCell>
              <TableCell>Customer</TableCell>
              <TableCell>Payment Mode</TableCell>
              <TableCell align="right">Product Subtotal</TableCell>
              <TableCell align="right">Delivery Fee</TableCell>
              <TableCell align="right">Collected</TableCell>
              <TableCell align="right">PayPal Fee</TableCell>
              <TableCell align="right">Net Received</TableCell>
              <TableCell align="right">Pending 50%</TableCell>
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
            {filteredOrders.map((ord) => (
              <TableRow key={ord.id} hover>
                <TableCell className="erp-mono" sx={{ fontWeight: 700, color: 'var(--erp-accent-text)', fontSize: 12.5, whiteSpace: 'nowrap' }}>
                  {ord.id}
                </TableCell>
                <TableCell className="erp-tabular" sx={{ fontSize: 12.5, color: 'var(--erp-text-muted)', whiteSpace: 'nowrap' }}>
                  {ord.date}
                </TableCell>
                <TableCell sx={{ fontSize: 13, fontWeight: 600 }}>
                  {ord.customer}
                </TableCell>
                <TableCell sx={{ fontSize: 12 }}>
                  <span
                    style={{
                      display: 'inline-flex',
                      padding: '2px 7px',
                      borderRadius: 4,
                      background: 'var(--erp-surface-muted)',
                      border: '1px solid var(--erp-border)',
                      color: 'var(--erp-text-secondary)',
                      fontSize: 11,
                      fontWeight: 600,
                    }}
                  >
                    {ord.paymentChannel || ord.paymentMode}
                  </span>
                </TableCell>
                <TableCell align="right" className="erp-tabular" sx={{ fontSize: 12.5, whiteSpace: 'nowrap' }}>
                  {formatPesoCurrency(ord.productSubtotal)}
                </TableCell>
                <TableCell align="right" className="erp-tabular" sx={{ fontSize: 12.5, whiteSpace: 'nowrap' }}>
                  {formatPesoCurrency(ord.deliveryFee)}
                </TableCell>
                <TableCell align="right" className="erp-tabular" sx={{ fontWeight: 700, fontSize: 12.5, color: 'var(--erp-success)', whiteSpace: 'nowrap' }}>
                  {formatPesoCurrency(ord.collectedAmount)}
                </TableCell>
                <TableCell align="right" className="erp-tabular" sx={{ fontWeight: 600, fontSize: 12.5, color: ord.gatewayFee > 0 ? 'var(--erp-warning)' : 'var(--erp-text-muted)', whiteSpace: 'nowrap' }}>
                  {formatPesoCurrency(ord.gatewayFee)}
                </TableCell>
                <TableCell align="right" className="erp-tabular" sx={{ fontWeight: 700, fontSize: 12.5, whiteSpace: 'nowrap' }}>
                  {formatPesoCurrency(ord.netReceivedAmount)}
                </TableCell>
                <TableCell align="right" className="erp-tabular" sx={{ fontWeight: 600, fontSize: 12.5, color: ord.pendingBalance > 0 ? 'var(--erp-warning)' : 'var(--erp-text-muted)', whiteSpace: 'nowrap' }}>
                  {formatPesoCurrency(ord.pendingBalance)}
                </TableCell>
              </TableRow>
            ))}

            {filteredOrders.length === 0 && (
              <TableRow>
                <TableCell colSpan={10} align="center" sx={{ py: 5, color: 'var(--erp-text-muted)' }}>
                  No settled orders recorded for this period.
                </TableCell>
              </TableRow>
            )}

            {filteredOrders.length > 0 && (
              <TableRow sx={{ bgcolor: 'transparent', '& td': { fontWeight: 700, borderTop: '2px solid var(--erp-border)', borderBottom: '1px solid var(--erp-border)', py: 1.5, whiteSpace: 'nowrap' } }}>
                <TableCell colSpan={4}>Total ({filteredOrders.length} {filteredOrders.length === 1 ? 'Order' : 'Orders'})</TableCell>
                <TableCell align="right" className="erp-tabular">{formatPesoCurrency(totals.productSubtotal)}</TableCell>
                <TableCell align="right" className="erp-tabular">{formatPesoCurrency(totals.deliveryFee)}</TableCell>
                <TableCell align="right" className="erp-tabular" sx={{ color: 'var(--erp-success)' }}>{formatPesoCurrency(totals.collectedAmount)}</TableCell>
                <TableCell align="right" className="erp-tabular" sx={{ color: 'var(--erp-warning)' }}>{formatPesoCurrency(totals.gatewayFee)}</TableCell>
                <TableCell align="right" className="erp-tabular">{formatPesoCurrency(totals.netReceivedAmount)}</TableCell>
                <TableCell align="right" className="erp-tabular" sx={{ color: 'var(--erp-warning)' }}>{formatPesoCurrency(totals.pendingBalance)}</TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
};

export default FinanceOrderSettlementTable;
