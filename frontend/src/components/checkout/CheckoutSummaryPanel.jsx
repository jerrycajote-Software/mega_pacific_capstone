import React from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Divider,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import DeliveryFeeBreakdown from './DeliveryFeeBreakdown';
import { formatPeso } from './formatPeso';

// Sticky right-hand receipt with totals, alerts, primary Pay action, and PDF quotation export
const CheckoutSummaryPanel = ({
  itemCount,
  originalItemsTotal,
  orderTotal,
  totalSavings,
  shippingFee,
  isCalculatingShipping,
  shippingCalculation,
  fulfillmentType,
  city,
  paymentPlan,
  grandTotal,
  downpaymentAmount,
  balanceAmount,
  isSubmitting,
  isRefreshingPrices,
  priceUpdateNotice,
  modalClosedDueToPriceChange,
  onDismissPriceUpdateNotice,
  isOffline,
  recoveringPendingPayment,
  submitError,
  onExportProjectQuotationPdf,
}) => {
  const isPickup = fulfillmentType === 'Pickup';
  const isCodPlan = paymentPlan === 'COD_50';
  const isBusy = Boolean(isSubmitting || isRefreshingPrices);

  const primaryButtonLabel = isSubmitting
    ? 'Processing Order...'
    : isCodPlan
      ? `Pay ${formatPeso(downpaymentAmount)} Downpayment`
      : `Pay ${formatPeso(grandTotal)} in Full`;

  return (
    <Paper
      elevation={0}
      sx={{
        p: 3,
        borderRadius: 3.5,
        border: '1px solid',
        borderColor: 'divider',
        bgcolor: 'background.paper',
        boxShadow: '0 6px 24px -10px rgba(0, 0, 0, 0.06)',
        maxHeight: { xs: 'none', md: 'calc(100vh - 104px)' },
        overflowY: { xs: 'visible', md: 'auto' },
        scrollbarWidth: 'thin',
      }}
    >
      <Typography variant="h6" fontWeight={800} sx={{ mb: 2, letterSpacing: '-0.01em' }}>
        Order Summary
      </Typography>

      <Stack spacing={1.25} sx={{ mb: 2 }}>
        {totalSavings > 0 ? (
          <>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Typography variant="body2" color="text.secondary">
                Items ({itemCount})
              </Typography>
              <Typography variant="body2" fontWeight={700} sx={{ fontVariantNumeric: 'tabular-nums' }}>
                {formatPeso(originalItemsTotal)}
              </Typography>
            </Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Typography variant="body2" sx={{ color: '#dc2626', fontWeight: 600 }}>
                Discount savings
              </Typography>
              <Typography variant="body2" sx={{ color: '#dc2626', fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>
                -{formatPeso(totalSavings)}
              </Typography>
            </Box>
          </>
        ) : (
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography variant="body2" color="text.secondary">
              Items ({itemCount})
            </Typography>
            <Typography variant="body2" fontWeight={700} sx={{ fontVariantNumeric: 'tabular-nums' }}>
              {formatPeso(orderTotal)}
            </Typography>
          </Box>
        )}

        <Box>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
              <Typography variant="body2" color="text.secondary">
                Delivery fee
              </Typography>
              {isCalculatingShipping && <CircularProgress size={12} />}
            </Box>
            {isPickup ? (
              <Chip
                label="FREE"
                size="small"
                color="success"
                sx={{ height: 20, fontWeight: 800, fontSize: '0.68rem' }}
              />
            ) : (
              <Typography variant="body2" fontWeight={700} sx={{ fontVariantNumeric: 'tabular-nums' }}>
                {formatPeso(shippingFee)}
              </Typography>
            )}
          </Box>

          {!isPickup && shippingCalculation && (
            <Box
              sx={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 1,
                mt: 0.5,
                flexWrap: 'wrap',
              }}
            >
              <Typography variant="caption" color="text.secondary">
                {shippingCalculation.vehicleType} · {shippingCalculation.destination?.distanceKm || 0} km
              </Typography>
              <DeliveryFeeBreakdown shippingCalculation={shippingCalculation} />
            </Box>
          )}
        </Box>
      </Stack>

      <Divider sx={{ mb: 2 }} />

      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', mb: 2 }}>
        <Box>
          <Typography variant="subtitle1" fontWeight={800} color="text.primary" sx={{ lineHeight: 1.2 }}>
            Total
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {isPickup ? 'Free store pick-up' : `Delivering to ${city || 'CALABARZON'}`}
          </Typography>
        </Box>
        <Typography
          variant="h5"
          fontWeight={900}
          color="primary.main"
          sx={{ fontVariantNumeric: 'tabular-nums', letterSpacing: '-0.02em' }}
        >
          {formatPeso(grandTotal)}
        </Typography>
      </Box>

      {isCodPlan && (
        <Box sx={{ bgcolor: '#f0fdf4', border: '1px solid #bbf7d0', p: 1.5, borderRadius: 2, mb: 2 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
            <Typography variant="caption" fontWeight={700} color="#166534">
              Pay now (50%)
            </Typography>
            <Typography variant="caption" fontWeight={900} color="#166534" sx={{ fontVariantNumeric: 'tabular-nums' }}>
              {formatPeso(downpaymentAmount)}
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
            <Typography variant="caption" fontWeight={700} color="#9a3412">
              {isPickup ? 'Pay on pick-up' : 'Pay on delivery'}
            </Typography>
            <Typography variant="caption" fontWeight={900} color="#9a3412" sx={{ fontVariantNumeric: 'tabular-nums' }}>
              {formatPeso(balanceAmount)}
            </Typography>
          </Box>
        </Box>
      )}

      {priceUpdateNotice && (
        <Alert
          severity={priceUpdateNotice.direction === 'decreased' ? 'success' : 'info'}
          onClose={onDismissPriceUpdateNotice}
          sx={{ mb: 2, borderRadius: 2 }}
        >
          {priceUpdateNotice.direction === 'decreased' ? (
            <>
              <strong>Discount updated — your price dropped!</strong> Your item subtotal updated from{' '}
              <strong>{formatPeso(priceUpdateNotice.previousTotal)}</strong> to{' '}
              <strong>{formatPeso(priceUpdateNotice.updatedTotal)}</strong>.
            </>
          ) : (
            <>
              <strong>Prices or discounts were just updated.</strong> Your item subtotal changed from{' '}
              <strong>{formatPeso(priceUpdateNotice.previousTotal)}</strong> to{' '}
              <strong>{formatPeso(priceUpdateNotice.updatedTotal)}</strong>.
            </>
          )}
          {modalClosedDueToPriceChange
            ? ' Your previous PayPal window was closed so the next checkout uses the updated amount.'
            : ' Please review the updated summary before paying.'}
        </Alert>
      )}

      {isOffline && (
        <Alert severity="warning" sx={{ mb: 2, borderRadius: 2 }}>
          <strong>No internet connection.</strong> Please reconnect before submitting payment. Any completed PayPal payment will be recovered automatically once you are back online.
        </Alert>
      )}

      {recoveringPendingPayment && (
        <Alert severity="info" sx={{ mb: 2, borderRadius: 2 }}>
          Checking your recent PayPal payment after reconnecting...
        </Alert>
      )}

      {submitError && (
        <Alert severity="error" sx={{ mb: 2, borderRadius: 2 }}>
          {submitError}
        </Alert>
      )}

      <Button
        type="submit"
        form="checkout-form"
        variant="contained"
        color="primary"
        fullWidth
        size="large"
        disabled={isBusy}
        startIcon={isBusy ? <CircularProgress size={18} color="inherit" /> : undefined}
        sx={{
          py: 1.6,
          borderRadius: 2.5,
          fontWeight: 800,
          fontSize: '0.95rem',
          textTransform: 'none',
          mb: 1.25,
          boxShadow: '0 6px 20px -4px rgba(30, 58, 138, 0.35)',
        }}
      >
        {primaryButtonLabel}
      </Button>

      <Button
        type="button"
        variant="text"
        color="inherit"
        fullWidth
        onClick={onExportProjectQuotationPdf}
        sx={{
          py: 1,
          borderRadius: 2,
          fontWeight: 700,
          fontSize: '0.84rem',
          textTransform: 'none',
          mb: 1.25,
          color: 'text.primary',
          '&:hover': { bgcolor: 'rgba(30, 58, 138, 0.05)', color: '#1e3a8a' },
        }}
      >
        Download Quotation (PDF)
      </Button>

      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', textAlign: 'center', fontSize: '0.72rem' }}>
        Secure payment through PayPal.
      </Typography>
    </Paper>
  );
};

export default CheckoutSummaryPanel;
