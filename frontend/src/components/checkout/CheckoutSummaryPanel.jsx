import React from 'react';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Divider,
  Stack,
  Typography,
} from '@mui/material';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import DeliveryFeeBreakdown from './DeliveryFeeBreakdown';
import { formatPeso } from './formatPeso';
import { computeVatInclusiveBreakdown } from '../../utils/vatCalculator';
import {
  CUSTOMER_COLORS,
  CUSTOMER_FONTS,
  customerPrimaryButtonSx,
  customerSecondaryButtonSx,
} from '../../config/customerThemeTokens';

// Right-hand order summary rail with a compact item-count drawer trigger and clean financial breakdown
const CheckoutSummaryPanel = ({
  orderItems = [],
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
  defenseTestCheckoutEnabled = false,
  defenseTestCheckoutAmountPhp = 20,
  isSubmitting,
  isRefreshingPrices,
  priceUpdateNotice,
  modalClosedDueToPriceChange,
  onDismissPriceUpdateNotice,
  isOffline,
  recoveringPendingPayment,
  submitError,
  onOpenItemsDrawer,
  onOpenAddProductModal,
  onExportProjectQuotationPdf,
}) => {
  const isPickup = fulfillmentType === 'Pickup';
  const isCodPlan = paymentPlan === 'COD_50';
  const isBusy = Boolean(isSubmitting || isRefreshingPrices);
  const totalSheetsCount = orderItems.reduce((sum, item) => sum + (Number(item?.quantity) || 1), 0);

  const destinationCaption = isPickup
    ? 'Pick-up at Imus Store'
    : city
      ? `Delivering to ${city}`
      : 'Truck delivery within CALABARZON';

  const distanceKm = shippingCalculation?.destination?.distanceKm;
  const deliveryLabel = !isPickup && distanceKm ? `Delivery fee (${distanceKm} km)` : 'Delivery fee';
  const { vatableSales, vatAmount } = computeVatInclusiveBreakdown(grandTotal);

  const primaryButtonLabel = isSubmitting
    ? 'Processing Order...'
    : defenseTestCheckoutEnabled
      ? `Pay ${formatPeso(defenseTestCheckoutAmountPhp)} via PayPal (Payment Test)`
      : isCodPlan
        ? `Pay ${formatPeso(downpaymentAmount)} Downpayment`
        : `Pay ${formatPeso(grandTotal)} in Full`;

  return (
    <Box
      sx={{
        p: { xs: 2.25, sm: 2.5, md: 2.75 },
      }}
    >
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 1.5,
          mb: 1.5,
        }}
      >
        <Typography
          component="h2"
          sx={{
            fontFamily: CUSTOMER_FONTS.heading,
            fontWeight: 800,
            fontSize: '1.08rem',
            color: CUSTOMER_COLORS.inkPrimary,
            letterSpacing: '-0.015em',
          }}
        >
          Order Summary
        </Typography>

        {typeof onOpenItemsDrawer === 'function' && (
          <Button
            type="button"
            size="small"
            variant="text"
            onClick={onOpenItemsDrawer}
            sx={{
              p: 0,
              minWidth: 'auto',
              textTransform: 'none',
              fontFamily: CUSTOMER_FONTS.heading,
              fontWeight: 700,
              fontSize: '0.82rem',
              color: CUSTOMER_COLORS.navy,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 0.25,
              textDecoration: 'none',
              '&:hover': { bgcolor: 'transparent', color: CUSTOMER_COLORS.navyHover, textDecoration: 'none' },
            }}
          >
            <span>
              View / Edit {itemCount} {itemCount === 1 ? 'Item' : 'Items'}
            </span>
            <ChevronRightIcon sx={{ fontSize: 16 }} />
          </Button>
        )}
      </Box>

      {/* Single compact items recap bar replacing the duplicate scrolling item box */}
      <Box
        sx={{
          py: 1.15,
          px: 1.5,
          mb: 1.75,
          borderRadius: '8px',
          bgcolor: '#ffffff',
          border: `1px solid ${CUSTOMER_COLORS.border}`,
        }}
      >
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1 }}>
          <Typography
            sx={{
              fontFamily: CUSTOMER_FONTS.body,
              fontSize: '0.82rem',
              color: CUSTOMER_COLORS.inkPrimary,
            }}
          >
            <Box component="strong">{itemCount}</Box> {itemCount === 1 ? 'product' : 'products'}{' '}
            <Box component="span" sx={{ color: CUSTOMER_COLORS.inkMuted }}>
              ({totalSheetsCount} {totalSheetsCount === 1 ? 'sheet' : 'sheets'})
            </Box>
          </Typography>
          <Typography
            sx={{
              fontFamily: CUSTOMER_FONTS.heading,
              fontWeight: 800,
              fontSize: '0.85rem',
              color: CUSTOMER_COLORS.inkPrimary,
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {formatPeso(orderTotal)}
          </Typography>
        </Box>

        {typeof onOpenAddProductModal === 'function' && (
          <Box sx={{ mt: 0.75, pt: 0.75, borderTop: `1px solid ${CUSTOMER_COLORS.surfaceMuted}` }}>
            <Button
              type="button"
              size="small"
              variant="text"
              onClick={onOpenAddProductModal}
              sx={{
                p: 0,
                minWidth: 'auto',
                textTransform: 'none',
                fontFamily: CUSTOMER_FONTS.heading,
                fontWeight: 700,
                fontSize: '0.78rem',
                color: CUSTOMER_COLORS.navy,
                textDecoration: 'none',
                '&:hover': { bgcolor: 'transparent', color: CUSTOMER_COLORS.navyHover, textDecoration: 'none' },
              }}
            >
              Add Other Products
            </Button>
          </Box>
        )}
      </Box>

      <Stack spacing={1}>
        {totalSavings > 0 ? (
          <>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Typography variant="body2" color="text.secondary">
                Original Items Price
              </Typography>
              <Typography
                variant="body2"
                fontWeight={700}
                sx={{ color: CUSTOMER_COLORS.inkPrimary, fontVariantNumeric: 'tabular-nums' }}
              >
                {formatPeso(originalItemsTotal)}
              </Typography>
            </Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Typography variant="body2" sx={{ color: CUSTOMER_COLORS.success, fontWeight: 600 }}>
                Discount savings
              </Typography>
              <Typography
                variant="body2"
                sx={{ color: CUSTOMER_COLORS.success, fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}
              >
                -{formatPeso(totalSavings)}
              </Typography>
            </Box>
          </>
        ) : (
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography variant="body2" color="text.secondary">
              Items ({itemCount})
            </Typography>
            <Typography
              variant="body2"
              fontWeight={700}
              sx={{ color: CUSTOMER_COLORS.inkPrimary, fontVariantNumeric: 'tabular-nums' }}
            >
              {formatPeso(orderTotal)}
            </Typography>
          </Box>
        )}

        <Box>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
              <Typography variant="body2" color="text.secondary">
                {deliveryLabel}
              </Typography>
              {isCalculatingShipping && <CircularProgress size={12} />}
            </Box>
            {isPickup ? (
              <Typography
                variant="body2"
                fontWeight={800}
                sx={{ color: CUSTOMER_COLORS.success }}
              >
                Free
              </Typography>
            ) : (
              <Typography
                variant="body2"
                fontWeight={700}
                sx={{ color: CUSTOMER_COLORS.inkPrimary, fontVariantNumeric: 'tabular-nums' }}
              >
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
                mt: 0.4,
                flexWrap: 'wrap',
              }}
            >
              <Typography variant="caption" color="text.secondary">
                {shippingCalculation.vehicleType}
              </Typography>
              <DeliveryFeeBreakdown shippingCalculation={shippingCalculation} />
            </Box>
          )}
        </Box>

        <Box>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography variant="body2" color="text.secondary">
              VATable Sales
            </Typography>
            <Typography
              variant="body2"
              fontWeight={600}
              sx={{ color: CUSTOMER_COLORS.inkPrimary, fontVariantNumeric: 'tabular-nums' }}
            >
              {formatPeso(vatableSales)}
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mt: 1 }}>
            <Typography variant="body2" color="text.secondary">
              VAT (12% Included)
            </Typography>
            <Typography
              variant="body2"
              fontWeight={600}
              sx={{ color: CUSTOMER_COLORS.inkPrimary, fontVariantNumeric: 'tabular-nums' }}
            >
              {formatPeso(vatAmount)}
            </Typography>
          </Box>
        </Box>
      </Stack>

      <Divider sx={{ my: 1.5, borderColor: CUSTOMER_COLORS.border }} />

      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: isCodPlan ? 1.5 : 2 }}>
        <Box>
          <Typography
            sx={{
              fontFamily: CUSTOMER_FONTS.heading,
              fontWeight: 800,
              fontSize: '1rem',
              color: CUSTOMER_COLORS.inkPrimary,
              lineHeight: 1.2,
              whiteSpace: 'nowrap',
            }}
          >
            Total (VAT-Inclusive)
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.3 }}>
            {destinationCaption}
          </Typography>
        </Box>

        <Typography
          sx={{
            fontFamily: CUSTOMER_FONTS.heading,
            fontWeight: 900,
            fontSize: '1.45rem',
            color: CUSTOMER_COLORS.inkPrimary,
            fontVariantNumeric: 'tabular-nums',
            letterSpacing: '-0.02em',
            lineHeight: 1.15,
          }}
        >
          {formatPeso(grandTotal)}
        </Typography>
      </Box>

      {isCodPlan && (
        <Box
          sx={{
            pt: 1.25,
            pb: 1.25,
            mb: 1.75,
            borderTop: `1px solid ${CUSTOMER_COLORS.border}`,
            borderBottom: `1px solid ${CUSTOMER_COLORS.border}`,
          }}
        >
          <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
            <Typography sx={{ fontFamily: CUSTOMER_FONTS.body, fontSize: '0.8rem', fontWeight: 700, color: CUSTOMER_COLORS.navy }}>
              Pay now (50%)
            </Typography>
            <Typography sx={{ fontFamily: CUSTOMER_FONTS.heading, fontSize: '0.82rem', fontWeight: 800, color: CUSTOMER_COLORS.navy, fontVariantNumeric: 'tabular-nums' }}>
              {formatPeso(downpaymentAmount)}
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
            <Typography sx={{ fontFamily: CUSTOMER_FONTS.body, fontSize: '0.8rem', fontWeight: 700, color: '#9a3412' }}>
              {isPickup ? 'Pay on pick-up (50%)' : 'Pay on delivery (50%)'}
            </Typography>
            <Typography sx={{ fontFamily: CUSTOMER_FONTS.heading, fontSize: '0.82rem', fontWeight: 800, color: '#9a3412', fontVariantNumeric: 'tabular-nums' }}>
              {formatPeso(balanceAmount)}
            </Typography>
          </Box>
        </Box>
      )}

      {defenseTestCheckoutEnabled && (
        <Alert severity="info" sx={{ mb: 1.5, py: 0.6, borderRadius: '8px', fontSize: '0.78rem' }}>
          <strong>Payment Test Mode:</strong> Your official receipt keeps the real total ({formatPeso(grandTotal)}), while PayPal only charges{' '}
          <strong>{formatPeso(defenseTestCheckoutAmountPhp)}</strong> now.
        </Alert>
      )}

      {priceUpdateNotice && (
        <Alert
          severity={priceUpdateNotice.direction === 'decreased' ? 'success' : 'info'}
          onClose={onDismissPriceUpdateNotice}
          sx={{ mb: 1.5, borderRadius: '8px' }}
        >
          {priceUpdateNotice.direction === 'decreased' ? (
            <>
              <strong>Discount updated - your price dropped!</strong> Your item subtotal updated from{' '}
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
        <Alert severity="warning" sx={{ mb: 2, borderRadius: '8px' }}>
          <strong>No internet connection.</strong> Please reconnect before submitting payment. Any completed PayPal payment will be recovered automatically once you are back online.
        </Alert>
      )}

      {recoveringPendingPayment && (
        <Alert severity="info" sx={{ mb: 2, borderRadius: '8px' }}>
          Checking your recent PayPal payment after reconnecting...
        </Alert>
      )}

      {submitError && (
        <Alert severity="error" sx={{ mb: 2, borderRadius: '8px' }}>
          {submitError}
        </Alert>
      )}

      <Button
        type="submit"
        form="checkout-form"
        variant="contained"
        fullWidth
        size="large"
        disabled={isBusy}
        startIcon={isBusy ? <CircularProgress size={18} color="inherit" /> : undefined}
        sx={{
          ...customerPrimaryButtonSx,
          minHeight: 44,
          fontSize: '0.92rem',
          mb: 1,
          boxShadow: 'none',
          '&:hover': { bgcolor: CUSTOMER_COLORS.navyHover, boxShadow: 'none' },
        }}
      >
        {primaryButtonLabel}
      </Button>

      <Button
        type="button"
        variant="outlined"
        fullWidth
        onClick={onExportProjectQuotationPdf}
        sx={{
          ...customerSecondaryButtonSx,
          minHeight: 40,
          fontSize: '0.84rem',
          bgcolor: '#ffffff',
        }}
      >
        Download Quotation (PDF)
      </Button>
    </Box>
  );
};

export default CheckoutSummaryPanel;
