import React, { useState } from 'react';
import { Box, Button, Divider, Stack, Typography } from '@mui/material';
import { formatPeso } from '../checkout/formatPeso';
import { getOrderProofCopy } from '../../utils/orderProofLabels';
import { computeVatInclusiveBreakdown } from '../../utils/vatCalculator';
import ProofImagePreviewModal from '../ProofImagePreviewModal';

const formatManilaTimestamp = (dateValue) =>
  new Date(dateValue).toLocaleString('en-US', {
    timeZone: 'Asia/Manila',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });

// Extract clean payment plan label and PayPal Capture ID from raw paymentMode strings
const parsePaymentMethodDetails = (rawPaymentMode, isPickup, isPartial50Method) => {
  const modeStr = String(rawPaymentMode || '');
  const captureMatch = modeStr.match(/Capture ID:\s*([A-Za-z0-9-]+)/i);
  const captureId = captureMatch ? captureMatch[1] : null;

  if (isPartial50Method || modeStr.toLowerCase().includes('50%')) {
    return {
      planLabel: isPickup ? '50% PayPal + 50% at Pick-up' : '50% PayPal + 50% on Delivery',
      captureId,
    };
  }
  if (modeStr.toLowerCase().includes('paypal')) {
    return { planLabel: '100% Full Payment via PayPal', captureId };
  }
  const strippedMode = modeStr.replace(/\s*\(Capture ID:[^)]+\)/i, '').trim();
  return { planLabel: strippedMode || 'Standard Checkout', captureId };
};

// Flat invoice-style payment summary rail matching Tailwind UI and Stripe billing ledgers
const OrderDetailsPaymentSummaryCard = ({
  order,
  totalItemsCount = 0,
  calculatedItemsSubtotal = 0,
  calculatedShippingFee = 0,
  orderTotal = 0,
  isPickup = false,
  isPending50Balance = false,
  isPartial50Method = false,
  downpaymentAmount = 0,
  balanceAmount = 0,
  isEligibleForRefundRequest = false,
  refundRequest = null,
  onDownloadReceiptPdf,
  onOpenRefundRequestModal,
}) => {
  const paymentStatusLabel =
    order?.paymentStatus === 'refunded'
      ? 'Refunded'
      : order?.paymentStatus === 'refund_pending'
        ? 'Refund Pending'
        : order?.paymentStatus === 'paid'
          ? 'Paid in Full'
          : isPending50Balance
            ? '50% Balance Due'
            : 'Pending';

  const [proofPreviewOpen, setProofPreviewOpen] = useState(false);

  const isPaidOrRefunded = order?.paymentStatus === 'paid' || order?.paymentStatus === 'refunded';
  const { planLabel, captureId } = parsePaymentMethodDetails(order?.paymentMode, isPickup, isPartial50Method);
  const proofCopy = order?.paymentProofUrl ? getOrderProofCopy(order) : null;
  const { vatableSales, vatAmount } = computeVatInclusiveBreakdown(orderTotal);

  const handleOpenProofImagePreview = () => {
    setProofPreviewOpen(true);
  };

  const handleCloseProofImagePreview = () => {
    setProofPreviewOpen(false);
  };

  return (
    <Box>
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'baseline',
          gap: 1,
          pb: 1.5,
          mb: 2,
          borderBottom: '1px solid #e2e8f0',
        }}
      >
        <Typography
          component="h2"
          sx={{ fontFamily: '"Montserrat", sans-serif', fontWeight: 700, fontSize: '1rem', color: '#0f172a' }}
        >
          Payment Summary
        </Typography>
        <Typography
          variant="caption"
          sx={{
            fontWeight: 700,
            color: isPaidOrRefunded ? '#15803d' : '#b45309',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 0.75,
          }}
        >
          <Box
            component="span"
            sx={{
              width: 7,
              height: 7,
              borderRadius: '50%',
              bgcolor: isPaidOrRefunded ? '#16a34a' : '#d97706',
            }}
          />
          {paymentStatusLabel}
        </Typography>
      </Box>

      <Stack spacing={1.25} sx={{ mb: 2 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography variant="body2" color="#64748b">Items ({totalItemsCount})</Typography>
          <Typography variant="body2" fontWeight={600} color="#0f172a" sx={{ fontVariantNumeric: 'tabular-nums' }}>
            {formatPeso(calculatedItemsSubtotal)}
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography variant="body2" color="#64748b">{isPickup ? 'Store pick-up' : 'Delivery fee'}</Typography>
          <Typography variant="body2" color={isPickup ? '#15803d' : '#0f172a'} fontWeight={600} sx={{ fontVariantNumeric: 'tabular-nums' }}>
            {isPickup ? 'FREE' : formatPeso(calculatedShippingFee)}
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography variant="body2" color="#64748b">VATable Sales</Typography>
          <Typography variant="body2" fontWeight={500} color="#0f172a" sx={{ fontVariantNumeric: 'tabular-nums' }}>
            {formatPeso(vatableSales)}
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography variant="body2" color="#64748b">VAT (12% Included)</Typography>
          <Typography variant="body2" fontWeight={500} color="#0f172a" sx={{ fontVariantNumeric: 'tabular-nums' }}>
            {formatPeso(vatAmount)}
          </Typography>
        </Box>
      </Stack>

      <Divider sx={{ mb: 2, borderColor: '#e2e8f0' }} />

      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 1.5, mb: 2 }}>
        <Typography
          sx={{
            fontFamily: '"Montserrat", sans-serif',
            fontWeight: 700,
            fontSize: '0.88rem',
            color: '#0f172a',
            whiteSpace: 'nowrap',
          }}
        >
          Total (VAT-Inclusive)
        </Typography>
        <Typography
          sx={{
            fontFamily: '"Montserrat", sans-serif',
            fontWeight: 800,
            fontSize: '1.35rem',
            color: '#0f172a',
            fontVariantNumeric: 'tabular-nums',
            whiteSpace: 'nowrap',
          }}
        >
          {formatPeso(orderTotal)}
        </Typography>
      </Box>

      {/* 50/50 split breakdown separated by crisp hairline borders */}
      {isPending50Balance && (
        <Box sx={{ mb: 2, pt: 1.5, pb: 1.5, borderTop: '1px solid #e2e8f0', borderBottom: '1px solid #e2e8f0' }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.75 }}>
            <Typography variant="caption" fontWeight={600} color="#1e3a8a">Paid via PayPal (50%)</Typography>
            <Typography variant="caption" fontWeight={700} color="#1e3a8a" sx={{ fontVariantNumeric: 'tabular-nums' }}>
              {formatPeso(downpaymentAmount)}
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography variant="caption" fontWeight={600} color="#b45309">
              {isPickup ? 'Balance due at pick-up (50%)' : 'Balance due on delivery (50%)'}
            </Typography>
            <Typography variant="caption" fontWeight={700} color="#b45309" sx={{ fontVariantNumeric: 'tabular-nums' }}>
              {formatPeso(balanceAmount)}
            </Typography>
          </Box>
          <Typography variant="caption" color="#64748b" sx={{ display: 'block', mt: 0.85, fontSize: '0.72rem', lineHeight: 1.4 }}>
            {isPickup
              ? 'Pay the remaining 50% at our store counter upon pick-up.'
              : 'Pay the remaining 50% upon delivery so our team can mark your order Paid in Full.'}
          </Typography>
        </Box>
      )}

      {!isPending50Balance && isPartial50Method && order?.paymentStatus === 'paid' && (
        <Box sx={{ py: 1.25, mb: 2, borderTop: '1px solid #e2e8f0', borderBottom: '1px solid #e2e8f0' }}>
          <Typography variant="caption" fontWeight={700} color="#15803d" display="block">
            Full 100% Payment Confirmed
          </Typography>
          {order?.balanceConfirmedAt && (
            <Typography variant="caption" color="#64748b" display="block" sx={{ fontSize: '0.72rem', mt: 0.25 }}>
              Confirmed on {formatManilaTimestamp(order.balanceConfirmedAt)} PHT
              {order.balanceConfirmedByName ? ` by ${order.balanceConfirmedByName}` : ''}
            </Typography>
          )}
        </Box>
      )}

      {/* Flat key-value payment metadata without nested gray box */}
      <Stack spacing={0.85} sx={{ py: 1.5, mb: 2, borderTop: '1px solid #e2e8f0', borderBottom: '1px solid #e2e8f0' }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1 }}>
          <Typography variant="caption" color="#64748b" fontWeight={600}>Payment Plan</Typography>
          <Typography variant="caption" fontWeight={700} color="#0f172a" textAlign="right">{planLabel}</Typography>
        </Box>
        {captureId && (
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1 }}>
            <Typography variant="caption" color="#64748b" fontWeight={600}>PayPal Ref</Typography>
            <Typography
              variant="caption"
              fontWeight={600}
              color="#0f172a"
              sx={{ fontFamily: 'monospace' }}
            >
              {captureId}
            </Typography>
          </Box>
        )}
      </Stack>

      {proofCopy && (
        <Box
          role="button"
          tabIndex={0}
          onClick={handleOpenProofImagePreview}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              handleOpenProofImagePreview();
            }
          }}
          sx={{
            p: 1.25,
            mb: 2,
            borderRadius: '8px',
            bgcolor: '#ffffff',
            border: '1px solid #e2e8f0',
            display: 'flex',
            alignItems: 'center',
            gap: 1.5,
            cursor: 'pointer',
            transition: 'border-color 0.18s ease',
            '&:hover': {
              borderColor: '#1e3a8a',
            },
          }}
        >
          <img
            src={order.paymentProofUrl}
            alt={proofCopy.customerHeading}
            style={{ width: 48, height: 48, objectFit: 'cover', borderRadius: 6, border: '1px solid #e2e8f0', flexShrink: 0 }}
          />
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="caption" fontWeight={700} color="#15803d" display="block">{proofCopy.customerHeading}</Typography>
            <Typography variant="caption" color="#64748b" display="block" sx={{ fontSize: '0.72rem' }}>{proofCopy.customerHint}</Typography>
            {order.balanceConfirmedAt && (
              <Typography variant="caption" color="#64748b" display="block" sx={{ fontSize: '0.7rem', mt: 0.2 }}>
                Recorded on {formatManilaTimestamp(order.balanceConfirmedAt)} PHT
              </Typography>
            )}
          </Box>
        </Box>
      )}

      {proofCopy && (
        <ProofImagePreviewModal
          open={proofPreviewOpen}
          imageUrl={order.paymentProofUrl}
          title={proofCopy.customerHeading}
          subtitle={
            order.balanceConfirmedAt
              ? `Recorded on ${formatManilaTimestamp(order.balanceConfirmedAt)} PHT`
              : ''
          }
          downloadFileName={`MegaPacific_Proof_ORD-${String(order?.id || 'Order').padStart(4, '0')}.jpg`}
          onClose={handleCloseProofImagePreview}
        />
      )}

      <Button
        type="button"
        variant="contained"
        fullWidth
        onClick={onDownloadReceiptPdf}
        sx={{
          minHeight: 44,
          borderRadius: '8px',
          textTransform: 'none',
          fontFamily: '"Montserrat", sans-serif',
          fontWeight: 700,
          py: 1.15,
          background: 'none',
          bgcolor: '#1e3a8a',
          color: '#ffffff',
          boxShadow: 'none',
          '&:hover': { background: 'none', bgcolor: '#172554', boxShadow: 'none' },
        }}
      >
        Download Official Receipt (PDF)
      </Button>

      {isEligibleForRefundRequest && (
        <Box sx={{ mt: 1.5 }}>
          <Button
            type="button"
            variant="outlined"
            fullWidth
            onClick={onOpenRefundRequestModal}
            sx={{
              borderRadius: '8px',
              textTransform: 'none',
              fontWeight: 700,
              py: 1.05,
              borderColor: '#cbd5e1',
              color: '#b45309',
              bgcolor: '#ffffff',
              '&:hover': { borderColor: '#d97706', bgcolor: '#fffbeb' },
            }}
          >
            Request Refund
          </Button>
          <Typography variant="caption" color="#64748b" sx={{ display: 'block', mt: 0.75, lineHeight: 1.45, textAlign: 'center' }}>
            Available while pending Sales approval. Refund requests can only be approved on the same day placed.
          </Typography>
        </Box>
      )}

      {refundRequest?.status === 'pending' && (
        <Box sx={{ mt: 1.75, pt: 1.5, borderTop: '1px solid #e2e8f0' }}>
          <Typography variant="caption" fontWeight={700} color="#b45309" display="block">Refund Request Pending Review</Typography>
          <Typography variant="body2" color="#0f172a" sx={{ mt: 0.4, fontSize: '0.82rem' }}>Reason: {refundRequest.reason}</Typography>
          {Number(refundRequest.requestedAmount || 0) > 0 && (
            <Typography variant="caption" color="#0f172a" fontWeight={600} display="block" sx={{ mt: 0.4 }}>
              Estimated Net Refund: {formatPeso(refundRequest.requestedAmount)}
              {Number(refundRequest.gatewayFeeDeducted || 0) > 0
                ? ` (less ${formatPeso(refundRequest.gatewayFeeDeducted)} non-refundable PayPal fee)`
                : ''}
            </Typography>
          )}
          {refundRequest.createdAt && (
            <Typography variant="caption" color="#64748b" display="block" sx={{ mt: 0.35 }}>
              Submitted on {formatManilaTimestamp(refundRequest.createdAt)} PHT
            </Typography>
          )}
        </Box>
      )}

      {refundRequest?.status === 'rejected' && (
        <Box sx={{ mt: 1.75, pt: 1.5, borderTop: '1px solid #e2e8f0' }}>
          <Typography variant="caption" fontWeight={700} color="#b91c1c" display="block">Refund Request Not Approved</Typography>
          {refundRequest.salesNotes && (
            <Typography variant="body2" color="#0f172a" sx={{ mt: 0.4, fontSize: '0.82rem' }}>Sales Note: {refundRequest.salesNotes}</Typography>
          )}
          <Typography variant="caption" color="#64748b" display="block" sx={{ mt: 0.35, lineHeight: 1.4 }}>
            Your order is already being processed and remains active.
          </Typography>
        </Box>
      )}
    </Box>
  );
};

export default OrderDetailsPaymentSummaryCard;
