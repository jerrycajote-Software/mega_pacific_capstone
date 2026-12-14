import React, { useState } from 'react';
import { Box, Button, Chip, Divider, Paper, Stack, Typography } from '@mui/material';
import { formatPeso } from '../checkout/formatPeso';
import { getOrderProofCopy } from '../../utils/orderProofLabels';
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

// Structured right-hand payment summary receipt card for Order Details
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
      ? 'REFUNDED'
      : order?.paymentStatus === 'refund_pending'
        ? 'REFUND PENDING'
        : order?.paymentStatus === 'paid'
          ? 'PAID IN FULL'
          : isPending50Balance
            ? '50% BALANCE DUE'
            : 'PENDING';

  const [proofPreviewOpen, setProofPreviewOpen] = useState(false);

  const isPaidOrRefunded = order?.paymentStatus === 'paid' || order?.paymentStatus === 'refunded';
  const { planLabel, captureId } = parsePaymentMethodDetails(order?.paymentMode, isPickup, isPartial50Method);
  const proofCopy = order?.paymentProofUrl ? getOrderProofCopy(order) : null;

  const handleOpenProofImagePreview = () => {
    setProofPreviewOpen(true);
  };

  const handleCloseProofImagePreview = () => {
    setProofPreviewOpen(false);
  };

  return (
    <Paper
      elevation={0}
      sx={{
        p: { xs: 2.5, sm: 3 },
        borderRadius: '12px',
        border: '1px solid #e2e8f0',
        bgcolor: '#ffffff',
        boxShadow: 'none',
      }}
    >
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1, pb: 2, mb: 2, borderBottom: '1px solid', borderColor: 'divider' }}>
        <Typography variant="h6" fontWeight={800} color="text.primary" sx={{ fontSize: '1.1rem' }}>
          Payment Summary
        </Typography>
        <Chip
          label={paymentStatusLabel}
          size="small"
          sx={{
            fontWeight: 800,
            fontSize: '0.7rem',
            height: 22,
            bgcolor: isPaidOrRefunded ? 'rgba(22, 163, 74, 0.1)' : 'rgba(217, 119, 6, 0.1)',
            color: isPaidOrRefunded ? '#16a34a' : '#d97706',
            border: '1px solid',
            borderColor: isPaidOrRefunded ? 'rgba(22, 163, 74, 0.3)' : 'rgba(217, 119, 6, 0.3)',
          }}
        />
      </Box>

      <Stack spacing={1.25} sx={{ mb: 2 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography variant="body2" color="text.secondary">Items ({totalItemsCount})</Typography>
          <Typography variant="body2" fontWeight={700} sx={{ fontVariantNumeric: 'tabular-nums' }}>
            {formatPeso(calculatedItemsSubtotal)}
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography variant="body2" color="text.secondary">{isPickup ? 'Store pick-up' : 'Delivery fee'}</Typography>
          <Typography variant="body2" color={isPickup ? 'success.main' : 'text.primary'} fontWeight={700} sx={{ fontVariantNumeric: 'tabular-nums' }}>
            {isPickup ? 'FREE' : formatPeso(calculatedShippingFee)}
          </Typography>
        </Box>
      </Stack>

      <Divider sx={{ mb: 2 }} />

      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', mb: 2 }}>
        <Typography sx={{ fontFamily: '"Montserrat", sans-serif', fontWeight: 700, fontSize: '15px', color: '#0f172a' }}>Total Amount</Typography>
        <Typography sx={{ fontFamily: '"Montserrat", sans-serif', fontWeight: 900, fontSize: '1.5rem', color: '#0f172a', fontVariantNumeric: 'tabular-nums' }}>
          {formatPeso(orderTotal)}
        </Typography>
      </Box>

      {/* Unified 50/50 split box instead of multiple competing boxes */}
      {isPending50Balance && (
        <Box sx={{ mb: 2, p: 1.5, borderRadius: '8px', bgcolor: '#eff6ff', border: '1px solid #bfdbfe' }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.75 }}>
            <Typography variant="caption" fontWeight={700} color="#1e3a8a">Paid via PayPal (50%)</Typography>
            <Typography variant="caption" fontWeight={800} color="#1e3a8a" sx={{ fontVariantNumeric: 'tabular-nums' }}>
              {formatPeso(downpaymentAmount)}
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', pt: 0.75, borderTop: '1px dashed #93c5fd' }}>
            <Typography variant="caption" fontWeight={700} color="#b45309">
              {isPickup ? 'Balance due at pick-up (50%)' : 'Balance due on delivery (50%)'}
            </Typography>
            <Typography variant="caption" fontWeight={800} color="#b45309" sx={{ fontVariantNumeric: 'tabular-nums' }}>
              {formatPeso(balanceAmount)}
            </Typography>
          </Box>
          <Typography variant="caption" color="#475569" sx={{ display: 'block', mt: 1, fontSize: '0.72rem', lineHeight: 1.4 }}>
            {isPickup
              ? 'Pay the remaining 50% at our store counter upon pick-up.'
              : 'Pay the remaining 50% upon delivery so our team can mark your order Paid in Full.'}
          </Typography>
        </Box>
      )}

      {!isPending50Balance && isPartial50Method && order?.paymentStatus === 'paid' && (
        <Box sx={{ bgcolor: 'rgba(22, 163, 74, 0.08)', p: 1.5, borderRadius: 2, mb: 2, border: '1px solid rgba(22, 163, 74, 0.25)' }}>
          <Typography variant="caption" fontWeight={800} color="success.main" display="block">
            Full 100% Payment Confirmed
          </Typography>
          {order?.balanceConfirmedAt && (
            <Typography variant="caption" color="text.secondary" display="block" sx={{ fontSize: '0.72rem', mt: 0.25 }}>
              Confirmed on {formatManilaTimestamp(order.balanceConfirmedAt)} PHT
              {order.balanceConfirmedByName ? ` by ${order.balanceConfirmedByName}` : ''}
            </Typography>
          )}
        </Box>
      )}

      {/* Clean key-value payment method and PayPal reference rows */}
      <Box sx={{ p: 1.5, mb: 2, borderRadius: 2, bgcolor: 'grey.50', border: '1px solid', borderColor: 'divider' }}>
        <Stack spacing={0.75}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1 }}>
            <Typography variant="caption" color="text.secondary" fontWeight={600}>Payment Plan</Typography>
            <Typography variant="caption" fontWeight={800} color="text.primary" textAlign="right">{planLabel}</Typography>
          </Box>
          {captureId && (
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1 }}>
              <Typography variant="caption" color="text.secondary" fontWeight={600}>PayPal Ref</Typography>
              <Typography
                variant="caption"
                fontWeight={700}
                color="text.primary"
                sx={{ fontFamily: 'monospace', bgcolor: 'background.paper', px: 0.75, py: 0.15, borderRadius: 1, border: '1px solid', borderColor: 'divider' }}
              >
                {captureId}
              </Typography>
            </Box>
          )}
        </Stack>
      </Box>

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
            p: 1.5,
            mb: 2,
            borderRadius: 2,
            bgcolor: 'rgba(22, 163, 74, 0.05)',
            border: '1px solid rgba(22, 163, 74, 0.25)',
            display: 'flex',
            alignItems: 'center',
            gap: 1.5,
            cursor: 'pointer',
            transition: 'background-color 0.18s ease, border-color 0.18s ease',
            '&:hover': {
              bgcolor: 'rgba(22, 163, 74, 0.1)',
              borderColor: 'rgba(22, 163, 74, 0.45)',
            },
          }}
        >
          <img
            src={order.paymentProofUrl}
            alt={proofCopy.customerHeading}
            style={{ width: 56, height: 56, objectFit: 'cover', borderRadius: 8, border: '1px solid rgba(22,163,74,0.35)', flexShrink: 0 }}
          />
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="caption" fontWeight={800} color="success.main" display="block">{proofCopy.customerHeading}</Typography>
            <Typography variant="caption" color="text.secondary" display="block" sx={{ fontSize: '0.72rem' }}>{proofCopy.customerHint}</Typography>
            {order.balanceConfirmedAt && (
              <Typography variant="caption" color="text.secondary" display="block" sx={{ fontSize: '0.7rem', mt: 0.25 }}>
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
          minHeight: 46,
          borderRadius: '8px',
          textTransform: 'none',
          fontFamily: '"Montserrat", sans-serif',
          fontWeight: 700,
          py: 1.25,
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
              borderRadius: 2.5,
              textTransform: 'none',
              fontWeight: 700,
              py: 1.1,
              borderColor: 'rgba(217, 119, 6, 0.55)',
              color: '#b45309',
              bgcolor: 'rgba(217, 119, 6, 0.04)',
              '&:hover': { borderColor: '#d97706', bgcolor: 'rgba(217, 119, 6, 0.12)' },
            }}
          >
            Request Refund
          </Button>
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.75, lineHeight: 1.4, textAlign: 'center' }}>
            Available while your order is still pending review and before Sales approves it.
          </Typography>
          {/* Same-day refund approval policy reminder */}
          <Typography
            variant="caption"
            sx={{
              display: 'block',
              mt: 0.75,
              px: 1.25,
              py: 0.75,
              borderRadius: 1.5,
              bgcolor: (theme) =>
                theme.palette.mode === 'dark' ? 'rgba(245, 158, 11, 0.12)' : '#fffbeb',
              border: '1px solid',
              borderColor: (theme) =>
                theme.palette.mode === 'dark' ? 'rgba(245, 158, 11, 0.3)' : '#fde68a',
              color: (theme) => (theme.palette.mode === 'dark' ? '#fcd34d' : '#92400e'),
              fontWeight: 600,
              lineHeight: 1.4,
              textAlign: 'center',
            }}
          >
            Note: Refund requests can only be approved within the same day the order was placed.
          </Typography>
        </Box>
      )}

      {refundRequest?.status === 'pending' && (
        <Box sx={{ mt: 1.75, p: 1.5, borderRadius: 2, bgcolor: 'rgba(217, 119, 6, 0.08)', border: '1px solid rgba(217, 119, 6, 0.35)' }}>
          <Typography variant="caption" fontWeight={800} color="#b45309" display="block">Refund Request Pending Review</Typography>
          <Typography variant="body2" color="text.primary" sx={{ mt: 0.5, fontSize: '0.82rem' }}>Reason: {refundRequest.reason}</Typography>
          {Number(refundRequest.requestedAmount || 0) > 0 && (
            <Typography variant="caption" color="text.primary" fontWeight={700} display="block" sx={{ mt: 0.5 }}>
              Estimated Net Refund: {formatPeso(refundRequest.requestedAmount)}
              {Number(refundRequest.gatewayFeeDeducted || 0) > 0
                ? ` (less ${formatPeso(refundRequest.gatewayFeeDeducted)} non-refundable PayPal fee)`
                : ''}
            </Typography>
          )}
          {refundRequest.createdAt && (
            <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.5 }}>
              Submitted on {formatManilaTimestamp(refundRequest.createdAt)} PHT
            </Typography>
          )}
        </Box>
      )}

      {refundRequest?.status === 'rejected' && (
        <Box sx={{ mt: 1.75, p: 1.5, borderRadius: 2, bgcolor: 'rgba(220, 38, 38, 0.06)', border: '1px solid rgba(220, 38, 38, 0.28)' }}>
          <Typography variant="caption" fontWeight={800} color="#b91c1c" display="block">Refund Request Not Approved</Typography>
          {refundRequest.salesNotes && (
            <Typography variant="body2" color="text.primary" sx={{ mt: 0.5, fontSize: '0.82rem' }}>Sales Note: {refundRequest.salesNotes}</Typography>
          )}
          <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.5, lineHeight: 1.4 }}>
            Your order is already being processed and remains active.
          </Typography>
        </Box>
      )}
    </Paper>
  );
};

export default OrderDetailsPaymentSummaryCard;
