import React from 'react';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import ClearIcon from '@mui/icons-material/Clear';
import SearchIcon from '@mui/icons-material/Search';
import {
  Box,
  Button,
  IconButton,
  InputAdornment,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import { formatOrderNumber } from '../../utils/orderNumberFormatter';
import { CUSTOMER_COLORS, CUSTOMER_FONTS } from '../../config/customerThemeTokens';

export const ORDER_FILTER_TABS = [
  { id: 'all', label: 'All Orders' },
  { id: 'in_progress', label: 'In Progress' },
  { id: 'ready_for_pickup', label: 'Ready for Pick-up' },
  { id: 'completed', label: 'Completed' },
  { id: 'cancelled', label: 'Cancelled' },
];

export const getOrderStatusMeta = (status, fulfillmentType, paymentStatus) => {
  const s = (status || '').toLowerCase();
  const ps = (paymentStatus || '').toLowerCase();
  const isPickup = (fulfillmentType || '').toLowerCase() === 'pickup';

  if (s === 'cancelled' || s === 'rejected') {
    if (ps === 'refunded') {
      return {
        label: s === 'cancelled' ? 'Cancelled · Refunded' : 'Rejected · Refunded',
        dotColor: '#16a34a',
        textColor: '#15803d',
        category: 'cancelled',
      };
    }
    if (ps === 'refund_pending') {
      return {
        label: s === 'cancelled' ? 'Cancelled · Refund Pending' : 'Rejected · Refund Pending',
        dotColor: '#ea580c',
        textColor: '#c2410c',
        category: 'cancelled',
      };
    }
    return {
      label: s === 'rejected' ? 'Order Rejected' : 'Cancelled',
      dotColor: '#dc2626',
      textColor: '#b91c1c',
      category: 'cancelled',
    };
  }

  if (s === 'completed' || (isPickup && s === 'delivered')) {
    return {
      label: isPickup ? 'Picked Up' : 'Completed',
      dotColor: '#16a34a',
      textColor: '#15803d',
      category: 'completed',
    };
  }

  if (s === 'delivered') {
    return {
      label: 'Delivered',
      dotColor: '#16a34a',
      textColor: '#15803d',
      category: 'completed',
    };
  }

  if (isPickup && s === 'ready_for_pickup') {
    return {
      label: 'Ready for Pick-up',
      dotColor: '#7c3aed',
      textColor: '#6d28d9',
      category: 'in_progress',
    };
  }

  if (!isPickup && (s === 'out_for_delivery' || s === 'shipped')) {
    return {
      label: 'Out for Delivery',
      dotColor: '#2563eb',
      textColor: '#1d4ed8',
      category: 'in_progress',
    };
  }

  if (s === 'processing' || s === 'finance_verified' || s === 'sales_approved') {
    return {
      label: isPickup ? 'Preparing for Pick-up' : 'Preparing for Delivery',
      dotColor: '#d97706',
      textColor: '#b45309',
      category: 'in_progress',
    };
  }

  return {
    label: 'Order Placed',
    dotColor: '#0284c7',
    textColor: '#0369a1',
    category: 'in_progress',
  };
};

export const formatPaymentMode = (rawMode) => {
  if (!rawMode) return { primary: 'Standard Checkout', secondary: null };
  const mode = String(rawMode);
  const lower = mode.toLowerCase();

  if (lower.includes('50% downpayment')) {
    let depositChannel = 'Online Payment';
    if (lower.includes('paypal')) depositChannel = 'PayPal';
    else if (lower.includes('gcash')) depositChannel = 'GCash';
    else if (lower.includes('card')) depositChannel = 'Card';
    else if (lower.includes('bank')) depositChannel = 'Bank Transfer';

    return {
      primary: '50/50 Downpayment',
      secondary:
        lower.includes('cash on pick-up') || lower.includes('pickup')
          ? `Deposit via ${depositChannel} · 50% at Pick-up`
          : lower.includes('cash on delivery')
            ? `Deposit via ${depositChannel} · 50% on Delivery`
            : `Deposit via ${depositChannel}`,
    };
  }

  if (lower.includes('paypal')) {
    return { primary: 'PayPal', secondary: 'Paid Online in Full' };
  }
  if (lower.includes('gcash')) {
    return { primary: 'GCash', secondary: 'Digital Wallet Transfer' };
  }
  if (lower.includes('card') || lower.includes('credit')) {
    return { primary: 'Credit / Debit Card', secondary: 'Online Payment' };
  }
  if (lower.includes('cash on pick-up') || lower.includes('pay at store')) {
    return { primary: 'Cash at Store Pick-up', secondary: 'Pay on Handover' };
  }
  if (lower.includes('cash on delivery') || lower.includes('cod')) {
    return { primary: 'Cash on Delivery', secondary: 'Pay on Handover' };
  }

  return {
    primary: mode.length > 28 ? `${mode.slice(0, 25)}...` : mode,
    secondary: null,
  };
};

const formatOrderDate = (dateStr) =>
  new Date(dateStr).toLocaleString('en-US', {
    timeZone: 'Asia/Manila',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });

const formatCurrency = (amount) =>
  `₱${Number(amount || 0).toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const buildOrderItemSummary = (items = []) => {
  const names = items
    .map((item) =>
      item.product?.name
        ? `${item.product.name}${item.customLength ? ` (${item.customLength}m)` : ''}`
        : ''
    )
    .filter(Boolean);

  const totalQty = items.reduce((acc, item) => acc + (item.quantity || 1), 0);
  const firstThumb = items
    .map((item) => item.product?.imageUrls?.[0] || item.product?.imageUrl)
    .find(Boolean);

  return {
    title: names.join(', ') || 'Custom Roofing Order',
    cutCount: items.length,
    totalQty,
    firstThumb,
  };
};

const OrdersHistoryLedger = ({
  orders,
  totalOrderCount,
  activeTab,
  tabCounts,
  searchTerm,
  onTabChange,
  onSearchChange,
  onClearFilters,
  onSelectOrder,
  onDownloadReceipt,
}) => {
  return (
    <Paper
      elevation={0}
      sx={{
        bgcolor: '#ffffff',
        border: `1px solid ${CUSTOMER_COLORS.border}`,
        borderRadius: '10px',
        overflow: 'hidden',
        boxShadow: 'none',
      }}
    >
      {/* Unified filter tabs and search toolbar */}
      <Box
        sx={{
          display: 'flex',
          flexDirection: { xs: 'column', md: 'row' },
          alignItems: { xs: 'stretch', md: 'center' },
          justifyContent: 'space-between',
          gap: 1.5,
          px: { xs: 2, sm: 3 },
          pt: { xs: 1.5, md: 0 },
          pb: { xs: 1.5, md: 0 },
          borderBottom: `1px solid ${CUSTOMER_COLORS.border}`,
        }}
      >
        <Box
          role="tablist"
          aria-label="Filter orders by status"
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: { xs: 2, sm: 3 },
            overflowX: 'auto',
            scrollbarWidth: 'none',
            '&::-webkit-scrollbar': { display: 'none' },
          }}
        >
          {ORDER_FILTER_TABS.map((tab) => {
            const count = tabCounts[tab.id] ?? 0;
            const isActive = activeTab === tab.id;
            return (
              <Box
                key={tab.id}
                component="button"
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onTabChange(tab.id)}
                sx={{
                  appearance: 'none',
                  background: 'none',
                  border: 'none',
                  borderBottom: '2px solid',
                  borderColor: isActive ? CUSTOMER_COLORS.navy : 'transparent',
                  py: { xs: 1.25, md: 2 },
                  px: 0.25,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 0.75,
                  whiteSpace: 'nowrap',
                  fontFamily: CUSTOMER_FONTS.heading,
                  fontSize: '0.82rem',
                  fontWeight: isActive ? 700 : 600,
                  color: isActive ? CUSTOMER_COLORS.navy : CUSTOMER_COLORS.textSecondary,
                  transition: 'color 0.15s ease, border-color 0.15s ease',
                  '&:hover': {
                    color: CUSTOMER_COLORS.navy,
                  },
                }}
              >
                <span>{tab.label}</span>
                <Box
                  component="span"
                  sx={{
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    color: isActive ? CUSTOMER_COLORS.navy : '#94a3b8',
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  ({count})
                </Box>
              </Box>
            );
          })}
        </Box>

        <TextField
          placeholder="Search order # or roofing profile..."
          value={searchTerm}
          onChange={(e) => onSearchChange(e.target.value)}
          size="small"
          sx={{
            width: { xs: '100%', md: 290 },
            flexShrink: 0,
            '& .MuiOutlinedInput-root': {
              borderRadius: '8px',
              bgcolor: '#f8fafc',
              fontSize: '0.83rem',
              '& fieldset': { borderColor: CUSTOMER_COLORS.border },
              '&:hover fieldset': { borderColor: '#cbd5e1' },
              '&.Mui-focused': {
                bgcolor: '#ffffff',
                '& fieldset': { borderColor: CUSTOMER_COLORS.navy, borderWidth: '1.5px' },
              },
            },
          }}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon sx={{ fontSize: 18, color: '#64748b' }} />
                </InputAdornment>
              ),
              endAdornment: searchTerm ? (
                <InputAdornment position="end">
                  <IconButton
                    size="small"
                    aria-label="Clear search query"
                    onClick={() => onSearchChange('')}
                  >
                    <ClearIcon sx={{ fontSize: 16 }} />
                  </IconButton>
                </InputAdornment>
              ) : null,
            },
          }}
        />
      </Box>

      {/* Sub-header result counter */}
      <Box
        sx={{
          px: { xs: 2, sm: 3 },
          py: 1.25,
          borderBottom: `1px solid ${CUSTOMER_COLORS.border}`,
          bgcolor: '#fcfcfd',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 1,
        }}
      >
        <Typography sx={{ fontSize: '0.78rem', color: CUSTOMER_COLORS.textSecondary, fontWeight: 500 }}>
          Showing <strong style={{ color: '#0f172a' }}>{orders.length}</strong> of{' '}
          <strong style={{ color: '#0f172a' }}>{totalOrderCount}</strong>{' '}
          {totalOrderCount === 1 ? 'order' : 'orders'}
        </Typography>
      </Box>

      {orders.length === 0 ? (
        <Box sx={{ py: 7, px: 3, textAlign: 'center' }}>
          <Typography
            sx={{
              fontFamily: CUSTOMER_FONTS.heading,
              fontWeight: 700,
              fontSize: '1rem',
              color: CUSTOMER_COLORS.textPrimary,
              mb: 0.75,
            }}
          >
            No matching orders found
          </Typography>
          <Typography sx={{ fontSize: '0.85rem', color: CUSTOMER_COLORS.textSecondary, mb: 2.5 }}>
            No orders match your selected status filter or search query.
          </Typography>
          <Button
            variant="outlined"
            onClick={onClearFilters}
            sx={{
              textTransform: 'none',
              fontFamily: CUSTOMER_FONTS.heading,
              fontWeight: 700,
              fontSize: '0.82rem',
              color: CUSTOMER_COLORS.navy,
              borderColor: '#cbd5e1',
              borderRadius: '8px',
              px: 2.5,
              '&:hover': { borderColor: CUSTOMER_COLORS.navy, bgcolor: '#f8fafc' },
            }}
          >
            Reset Order Filters
          </Button>
        </Box>
      ) : (
        <>
          {/* Desktop Shopify-style flat tabular ledger */}
          <TableContainer sx={{ display: { xs: 'none', md: 'block' } }}>
            <Table sx={{ minWidth: 820 }}>
              <TableHead>
                <TableRow
                  sx={{
                    bgcolor: '#f8fafc',
                    '& th': {
                      py: 1.4,
                      px: 2,
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      textTransform: 'uppercase',
                      letterSpacing: '0.05em',
                      color: CUSTOMER_COLORS.textSecondary,
                      borderBottom: `1px solid ${CUSTOMER_COLORS.border}`,
                      whiteSpace: 'nowrap',
                    },
                  }}
                >
                  <TableCell sx={{ pl: 3 }}>Order</TableCell>
                  <TableCell>Items &amp; Specifications</TableCell>
                  <TableCell>Handover &amp; Payment</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell align="right">Total</TableCell>
                  <TableCell align="right" sx={{ pr: 3 }}>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {orders.map((order) => {
                  const isPickup = (order.fulfillmentType || '').toLowerCase() === 'pickup';
                  const statusMeta = getOrderStatusMeta(
                    order.status,
                    order.fulfillmentType,
                    order.paymentStatus
                  );
                  const isCompleted = ['delivered', 'completed'].includes(
                    (order.status || '').toLowerCase()
                  );
                  const isPending50Payment = Boolean(
                    order.paymentSummary?.isPending50Payment ||
                      (order.paymentStatus || '').toLowerCase().includes('50%')
                  );
                  const allItemsReviewed = Boolean(
                    order.items && order.items.length > 0 && order.items.every((item) => item.isReviewed)
                  );
                  const paymentInfo = formatPaymentMode(order.paymentMode);
                  const itemSummary = buildOrderItemSummary(order.items);
                  const formattedId = formatOrderNumber(order.id);

                  return (
                    <TableRow
                      key={order.id}
                      onClick={() => onSelectOrder(order.id)}
                      sx={{
                        cursor: 'pointer',
                        transition: 'background-color 0.15s ease',
                        '&:hover': { bgcolor: '#f8fafc' },
                        '& td': {
                          py: 2.25,
                          px: 2,
                          verticalAlign: 'top',
                          borderBottom: `1px solid ${CUSTOMER_COLORS.border}`,
                        },
                        '&:last-child td': { borderBottom: 'none' },
                      }}
                    >
                      <TableCell sx={{ pl: 3, whiteSpace: 'nowrap', width: '16%' }}>
                        <Typography
                          sx={{
                            fontFamily: CUSTOMER_FONTS.heading,
                            fontWeight: 800,
                            fontSize: '0.9rem',
                            color: '#0f172a',
                            mb: 0.35,
                          }}
                        >
                          {formattedId}
                        </Typography>
                        <Typography sx={{ fontSize: '0.75rem', color: CUSTOMER_COLORS.textSecondary }}>
                          {formatOrderDate(order.createdAt)}
                        </Typography>
                      </TableCell>

                      <TableCell sx={{ width: '31%' }}>
                        <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5 }}>
                          {itemSummary.firstThumb && (
                            <Box
                              component="img"
                              src={itemSummary.firstThumb}
                              alt=""
                              sx={{
                                width: 42,
                                height: 42,
                                borderRadius: '6px',
                                objectFit: 'cover',
                                border: `1px solid ${CUSTOMER_COLORS.border}`,
                                flexShrink: 0,
                                mt: 0.25,
                              }}
                            />
                          )}
                          <Box sx={{ minWidth: 0 }}>
                            <Typography
                              sx={{
                                fontSize: '0.86rem',
                                fontWeight: 700,
                                color: '#0f172a',
                                lineHeight: 1.35,
                                display: '-webkit-box',
                                WebkitLineClamp: 2,
                                WebkitBoxOrient: 'vertical',
                                overflow: 'hidden',
                              }}
                            >
                              {itemSummary.title}
                            </Typography>
                            <Typography sx={{ fontSize: '0.75rem', color: CUSTOMER_COLORS.textSecondary, mt: 0.35 }}>
                              {itemSummary.cutCount} {itemSummary.cutCount === 1 ? 'profile cut' : 'profile cuts'} ·{' '}
                              {itemSummary.totalQty} {itemSummary.totalQty === 1 ? 'sheet / unit' : 'sheets / units'}
                            </Typography>
                            {isCompleted && (
                              <Button
                                size="small"
                                variant="text"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onSelectOrder(order.id);
                                }}
                                sx={{
                                  p: 0,
                                  mt: 0.5,
                                  minWidth: 'auto',
                                  textTransform: 'none',
                                  fontSize: '0.75rem',
                                  fontWeight: 700,
                                  color: allItemsReviewed ? '#15803d' : CUSTOMER_COLORS.navy,
                                  textDecoration: 'none',
                                  '&:hover': { bgcolor: 'transparent', opacity: 0.8, textDecoration: 'none' },
                                }}
                              >
                                {allItemsReviewed ? 'View Submitted Reviews' : 'Write Item Review'}
                              </Button>
                            )}
                          </Box>
                        </Box>
                      </TableCell>

                      <TableCell sx={{ width: '19%' }}>
                        <Typography sx={{ fontSize: '0.84rem', fontWeight: 700, color: '#0f172a', mb: 0.25 }}>
                          {isPickup ? 'Store Pick-up' : 'Truck Delivery'}
                        </Typography>
                        <Typography sx={{ fontSize: '0.78rem', fontWeight: 600, color: '#334155' }}>
                          {paymentInfo.primary}
                        </Typography>
                        {paymentInfo.secondary && (
                          <Typography sx={{ fontSize: '0.73rem', color: CUSTOMER_COLORS.textSecondary, lineHeight: 1.3 }}>
                            {paymentInfo.secondary}
                          </Typography>
                        )}
                        {isPending50Payment && (
                          <Typography sx={{ fontSize: '0.72rem', fontWeight: 700, color: '#b45309', mt: 0.4 }}>
                            50% balance due on handover
                          </Typography>
                        )}
                      </TableCell>

                      <TableCell sx={{ width: '14%' }}>
                        <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.9 }}>
                          <Box
                            sx={{
                              width: 8,
                              height: 8,
                              borderRadius: '50%',
                              bgcolor: statusMeta.dotColor,
                              flexShrink: 0,
                            }}
                          />
                          <Typography sx={{ fontSize: '0.82rem', fontWeight: 700, color: statusMeta.textColor }}>
                            {statusMeta.label}
                          </Typography>
                        </Box>
                        {order.refundRequest?.status === 'pending' && (
                          <Typography sx={{ fontSize: '0.72rem', fontWeight: 700, color: '#b45309', mt: 0.4 }}>
                            Refund requested
                          </Typography>
                        )}
                        {order.refundRequest?.status === 'rejected' && (
                          <Typography sx={{ fontSize: '0.72rem', fontWeight: 600, color: '#64748b', mt: 0.4 }}>
                            Refund declined
                          </Typography>
                        )}
                      </TableCell>

                      <TableCell align="right" sx={{ whiteSpace: 'nowrap', width: '10%' }}>
                        <Typography
                          sx={{
                            fontFamily: CUSTOMER_FONTS.heading,
                            fontWeight: 800,
                            fontSize: '0.92rem',
                            color: '#0f172a',
                            fontVariantNumeric: 'tabular-nums',
                          }}
                        >
                          {formatCurrency(order.total)}
                        </Typography>
                      </TableCell>

                      <TableCell align="right" sx={{ pr: 3, whiteSpace: 'nowrap', width: '10%' }}>
                        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 0.75 }}>
                          <Box
                            sx={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 0.25,
                              fontFamily: CUSTOMER_FONTS.heading,
                              fontWeight: 700,
                              fontSize: '0.8rem',
                              color: CUSTOMER_COLORS.navy,
                            }}
                          >
                            <span>View Details</span>
                            <ChevronRightIcon sx={{ fontSize: 16 }} />
                          </Box>
                          <Button
                            size="small"
                            variant="text"
                            onClick={(e) => onDownloadReceipt(e, order)}
                            sx={{
                              p: 0,
                              minWidth: 'auto',
                              textTransform: 'none',
                              fontSize: '0.76rem',
                              fontWeight: 600,
                              color: CUSTOMER_COLORS.textSecondary,
                              '&:hover': { bgcolor: 'transparent', color: CUSTOMER_COLORS.navy },
                            }}
                          >
                            Download Receipt (PDF)
                          </Button>
                        </Box>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>

          {/* Mobile hairline-divided rows inside the unified sheet */}
          <Box sx={{ display: { xs: 'block', md: 'none' } }}>
            {orders.map((order, idx) => {
              const isPickup = (order.fulfillmentType || '').toLowerCase() === 'pickup';
              const statusMeta = getOrderStatusMeta(
                order.status,
                order.fulfillmentType,
                order.paymentStatus
              );
              const isCompleted = ['delivered', 'completed'].includes(
                (order.status || '').toLowerCase()
              );
              const isPending50Payment = Boolean(
                order.paymentSummary?.isPending50Payment ||
                  (order.paymentStatus || '').toLowerCase().includes('50%')
              );
              const allItemsReviewed = Boolean(
                order.items && order.items.length > 0 && order.items.every((item) => item.isReviewed)
              );
              const paymentInfo = formatPaymentMode(order.paymentMode);
              const itemSummary = buildOrderItemSummary(order.items);
              const formattedId = formatOrderNumber(order.id);

              return (
                <Box
                  key={order.id}
                  onClick={() => onSelectOrder(order.id)}
                  sx={{
                    p: 2,
                    cursor: 'pointer',
                    borderBottom: idx === orders.length - 1 ? 'none' : `1px solid ${CUSTOMER_COLORS.border}`,
                    '&:hover': { bgcolor: '#f8fafc' },
                  }}
                >
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                    <Typography
                      sx={{
                        fontFamily: CUSTOMER_FONTS.heading,
                        fontWeight: 800,
                        fontSize: '0.95rem',
                        color: '#0f172a',
                      }}
                    >
                      {formattedId}
                    </Typography>
                    <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75 }}>
                      <Box
                        sx={{
                          width: 8,
                          height: 8,
                          borderRadius: '50%',
                          bgcolor: statusMeta.dotColor,
                        }}
                      />
                      <Typography sx={{ fontSize: '0.78rem', fontWeight: 700, color: statusMeta.textColor }}>
                        {statusMeta.label}
                      </Typography>
                    </Box>
                  </Box>

                  <Typography sx={{ fontSize: '0.75rem', color: CUSTOMER_COLORS.textSecondary, mb: 1.25 }}>
                    {formatOrderDate(order.createdAt)} · {isPickup ? 'Store Pick-up' : 'Truck Delivery'}
                  </Typography>

                  <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5, mb: 1.25 }}>
                    {itemSummary.firstThumb && (
                      <Box
                        component="img"
                        src={itemSummary.firstThumb}
                        alt=""
                        sx={{
                          width: 44,
                          height: 44,
                          borderRadius: '6px',
                          objectFit: 'cover',
                          border: `1px solid ${CUSTOMER_COLORS.border}`,
                          flexShrink: 0,
                        }}
                      />
                    )}
                    <Box sx={{ minWidth: 0, flex: 1 }}>
                      <Typography sx={{ fontSize: '0.85rem', fontWeight: 700, color: '#0f172a', lineHeight: 1.35 }}>
                        {itemSummary.title}
                      </Typography>
                      <Typography sx={{ fontSize: '0.75rem', color: CUSTOMER_COLORS.textSecondary, mt: 0.25 }}>
                        {itemSummary.cutCount} {itemSummary.cutCount === 1 ? 'profile cut' : 'profile cuts'} ·{' '}
                        {itemSummary.totalQty} {itemSummary.totalQty === 1 ? 'sheet / unit' : 'sheets / units'}
                      </Typography>
                    </Box>
                  </Box>

                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 1, mb: 1.25 }}>
                    <Box>
                      <Typography sx={{ fontSize: '0.78rem', fontWeight: 600, color: '#334155' }}>
                        {paymentInfo.primary}
                      </Typography>
                      {paymentInfo.secondary && (
                        <Typography sx={{ fontSize: '0.72rem', color: CUSTOMER_COLORS.textSecondary }}>
                          {paymentInfo.secondary}
                        </Typography>
                      )}
                      {isPending50Payment && (
                        <Typography sx={{ fontSize: '0.72rem', fontWeight: 700, color: '#b45309' }}>
                          50% balance due on handover
                        </Typography>
                      )}
                    </Box>

                    <Typography
                      sx={{
                        fontFamily: CUSTOMER_FONTS.heading,
                        fontWeight: 800,
                        fontSize: '1rem',
                        color: '#0f172a',
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      {formatCurrency(order.total)}
                    </Typography>
                  </Box>

                  <Box
                    sx={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: 1,
                      pt: 1.25,
                      borderTop: `1px solid ${CUSTOMER_COLORS.border}`,
                    }}
                  >
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                      <Button
                        size="small"
                        variant="text"
                        onClick={(e) => onDownloadReceipt(e, order)}
                        sx={{
                          p: 0,
                          minWidth: 'auto',
                          textTransform: 'none',
                          fontSize: '0.78rem',
                          fontWeight: 700,
                          color: CUSTOMER_COLORS.textSecondary,
                        }}
                      >
                        Download Receipt (PDF)
                      </Button>
                      {isCompleted && (
                        <Button
                          size="small"
                          variant="text"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectOrder(order.id);
                          }}
                          sx={{
                            p: 0,
                            minWidth: 'auto',
                            textTransform: 'none',
                            fontSize: '0.78rem',
                            fontWeight: 700,
                            color: allItemsReviewed ? '#15803d' : CUSTOMER_COLORS.navy,
                          }}
                        >
                          {allItemsReviewed ? 'View Reviews' : 'Write Review'}
                        </Button>
                      )}
                    </Box>

                    <Box
                      sx={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 0.25,
                        fontFamily: CUSTOMER_FONTS.heading,
                        fontWeight: 700,
                        fontSize: '0.8rem',
                        color: CUSTOMER_COLORS.navy,
                      }}
                    >
                      <span>View Details</span>
                      <ChevronRightIcon sx={{ fontSize: 16 }} />
                    </Box>
                  </Box>
                </Box>
              );
            })}
          </Box>
        </>
      )}
    </Paper>
  );
};

export default OrdersHistoryLedger;
