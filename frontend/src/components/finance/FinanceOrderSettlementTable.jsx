import React, { useMemo, useState } from 'react';
import {
  Box,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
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
        pendingBalance: acc.pendingBalance + (Number(ord.pendingBalance) || 0)
      }),
      {
        productSubtotal: 0,
        deliveryFee: 0,
        billedTotal: 0,
        collectedAmount: 0,
        gatewayFee: 0,
        netReceivedAmount: 0,
        pendingBalance: 0
      }
    );
  }, [filteredOrders]);

  return (
    <Box>
      <Box sx={{ p: 2, borderBottom: '1px solid', borderColor: 'divider', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1.5 }}>
        <TextField
          size="small"
          placeholder="Search order ID, customer, or payment mode..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
              </InputAdornment>
            ),
            sx: { borderRadius: 2, minWidth: { xs: 240, sm: 320 } }
          }}
        />
        <Typography variant="caption" color="text.secondary" fontWeight={600}>
          Showing {filteredOrders.length} {filteredOrders.length === 1 ? 'order' : 'orders'} • Collected Total:{' '}
          <strong style={{ color: '#059669' }}>{formatPesoCurrency(totals.collectedAmount)}</strong>
        </Typography>
      </Box>

      <TableContainer>
        <Table size="small">
          <TableHead sx={{ bgcolor: (theme) => (theme.palette.mode === 'dark' ? '#141d2e' : '#f8fafc') }}>
            <TableRow sx={{ '& th': { borderBottom: '1px solid', borderColor: 'divider', color: 'text.secondary', fontWeight: 700, fontSize: '0.73rem', whiteSpace: 'nowrap', py: 1.4 } }}>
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
          <TableBody>
            {filteredOrders.map((ord) => (
              <TableRow key={ord.id} hover>
                <TableCell sx={{ fontWeight: 700, color: 'primary.main', fontSize: '0.82rem', whiteSpace: 'nowrap', fontFamily: 'monospace' }}>
                  {ord.id}
                </TableCell>
                <TableCell sx={{ fontSize: '0.79rem', color: 'text.secondary', whiteSpace: 'nowrap' }}>
                  {ord.date}
                </TableCell>
                <TableCell sx={{ fontSize: '0.82rem', fontWeight: 600 }}>
                  {ord.customer}
                </TableCell>
                <TableCell sx={{ fontSize: '0.76rem' }}>
                  <Chip label={ord.paymentChannel || ord.paymentMode} size="small" variant="outlined" sx={{ fontSize: '0.68rem', fontWeight: 600 }} />
                </TableCell>
                <TableCell align="right" sx={{ fontSize: '0.8rem', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
                  {formatPesoCurrency(ord.productSubtotal)}
                </TableCell>
                <TableCell align="right" sx={{ fontSize: '0.8rem', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
                  {formatPesoCurrency(ord.deliveryFee)}
                </TableCell>
                <TableCell align="right" sx={{ fontWeight: 800, fontSize: '0.82rem', color: 'success.main', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
                  {formatPesoCurrency(ord.collectedAmount)}
                </TableCell>
                <TableCell align="right" sx={{ fontWeight: 700, fontSize: '0.8rem', color: ord.gatewayFee > 0 ? 'warning.main' : 'text.secondary', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
                  {formatPesoCurrency(ord.gatewayFee)}
                </TableCell>
                <TableCell align="right" sx={{ fontWeight: 800, fontSize: '0.82rem', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
                  {formatPesoCurrency(ord.netReceivedAmount)}
                </TableCell>
                <TableCell align="right" sx={{ fontWeight: 600, fontSize: '0.8rem', color: ord.pendingBalance > 0 ? 'warning.main' : 'text.secondary', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
                  {formatPesoCurrency(ord.pendingBalance)}
                </TableCell>
              </TableRow>
            ))}

            {filteredOrders.length === 0 && (
              <TableRow>
                <TableCell colSpan={10} align="center" sx={{ py: 5, color: 'text.secondary' }}>
                  No settled orders recorded for this period.
                </TableCell>
              </TableRow>
            )}

            {filteredOrders.length > 0 && (
              <TableRow sx={{ bgcolor: 'rgba(16, 185, 129, 0.06)', '& td': { fontWeight: 800, borderTop: '2px solid', borderColor: 'divider', py: 1.5, whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' } }}>
                <TableCell colSpan={4}>Total ({filteredOrders.length} {filteredOrders.length === 1 ? 'Order' : 'Orders'})</TableCell>
                <TableCell align="right">{formatPesoCurrency(totals.productSubtotal)}</TableCell>
                <TableCell align="right">{formatPesoCurrency(totals.deliveryFee)}</TableCell>
                <TableCell align="right" sx={{ color: 'success.main' }}>{formatPesoCurrency(totals.collectedAmount)}</TableCell>
                <TableCell align="right" sx={{ color: 'warning.main' }}>{formatPesoCurrency(totals.gatewayFee)}</TableCell>
                <TableCell align="right">{formatPesoCurrency(totals.netReceivedAmount)}</TableCell>
                <TableCell align="right" sx={{ color: 'warning.main' }}>{formatPesoCurrency(totals.pendingBalance)}</TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
};

export default FinanceOrderSettlementTable;
