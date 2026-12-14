// Modal allowing customers to request a refund while an order is still in Order Placed

import React, { useEffect, useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Box,
  Typography,
  TextField,
  Button,
  Chip,
  IconButton,
  Alert,
  CircularProgress
} from '@mui/material';
import { formatOrderNumber } from '../../utils/orderNumberFormatter';
import { submitOrderRefundRequest } from '../../services/refundRequestApi';

const QUICK_REASON_PRESETS = [
  'Changed my mind',
  'Ordered wrong size or color',
  'Duplicate order',
  'Need to update delivery details'
];

const PAYPAL_PH_PERCENT_RATE = 0.039;
const PAYPAL_PH_FIXED_FEE_PHP = 15.0;

const roundCurrency = (value) => Math.round((Number(value) || 0) * 100) / 100;

const formatCurrency = (value) =>
  `₱${Number(value || 0).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

// Derive gross paid amount, non-refundable PayPal fee, and net refund amount for the modal
const resolveOrderRefundBreakdown = (order) => {
  if (!order) {
    return {
      isPaypal: false,
      grossPaidAmount: 0,
      gatewayFeeDeducted: 0,
      netRefundableAmount: 0
    };
  }

  if (order.refundBreakdown && typeof order.refundBreakdown.netRefundableAmount === 'number') {
    return {
      isPaypal: Boolean(order.refundBreakdown.isPaypal),
      grossPaidAmount: roundCurrency(order.refundBreakdown.grossPaidAmount),
      gatewayFeeDeducted: roundCurrency(order.refundBreakdown.gatewayFeeDeducted),
      netRefundableAmount: roundCurrency(order.refundBreakdown.netRefundableAmount)
    };
  }

  const pStatus = String(order.paymentStatus || '').trim().toLowerCase();
  const pMode = String(order.paymentMode || '').trim().toLowerCase();
  const total = Number(order.total || 0);
  const isPaypal = pMode.includes('paypal');

  let grossPaidAmount = roundCurrency(total);
  if (pStatus === 'unpaid') {
    grossPaidAmount = 0;
  } else if (!order.balanceConfirmedAt && (pStatus.includes('50%') || pStatus === 'pending_50_payment' || (pMode.includes('50%') && pStatus !== 'paid'))) {
    grossPaidAmount = roundCurrency(total * 0.5);
  }

  if (!isPaypal || grossPaidAmount <= 0) {
    return {
      isPaypal,
      grossPaidAmount,
      gatewayFeeDeducted: 0,
      netRefundableAmount: grossPaidAmount
    };
  }

  const gatewayFeeDeducted = roundCurrency(
    Math.min(grossPaidAmount, roundCurrency(grossPaidAmount * PAYPAL_PH_PERCENT_RATE + PAYPAL_PH_FIXED_FEE_PHP))
  );
  const netRefundableAmount = roundCurrency(Math.max(0, grossPaidAmount - gatewayFeeDeducted));

  return {
    isPaypal: true,
    grossPaidAmount,
    gatewayFeeDeducted,
    netRefundableAmount
  };
};

const OrderRefundRequestModal = ({ open, order, token, onClose, onSubmitted }) => {
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (open) {
      setReason('');
      setErrorMessage('');
    }
  }, [open, order?.id]);

  const handleCloseModal = (event, closeReason) => {
    if (closeReason === 'backdropClick' || submitting) {
      return;
    }
    onClose?.();
  };

  const handleSelectQuickReason = (preset) => {
    setErrorMessage('');
    setReason(preset);
  };

  const handleSubmitRefundRequest = async (e) => {
    e.preventDefault();
    if (!order?.id || submitting) return;

    const cleanReason = reason.trim();
    if (!cleanReason) {
      setErrorMessage('Please enter or select a reason for your refund request.');
      return;
    }

    setSubmitting(true);
    setErrorMessage('');
    try {
      const result = await submitOrderRefundRequest(order.id, { reason: cleanReason }, token);
      if (result?.success) {
        onSubmitted?.(result.data, result.message);
      } else {
        setErrorMessage(result?.message || result?.error || 'Could not submit your refund request.');
      }
    } catch (err) {
      const serverMsg =
        err.response?.data?.message ||
        err.response?.data?.error ||
        err.message ||
        'Could not submit your refund request. Please try again.';
      setErrorMessage(serverMsg);
    } finally {
      setSubmitting(false);
    }
  };

  const orderNumber = formatOrderNumber(order?.id);
  const refundBreakdown = resolveOrderRefundBreakdown(order);
  const refundableAmount = refundBreakdown.netRefundableAmount;
  const hasPaypalFeeDeduction = refundBreakdown.isPaypal && refundBreakdown.gatewayFeeDeducted > 0;

  return (
    <Dialog
      open={Boolean(open)}
      onClose={handleCloseModal}
      maxWidth="sm"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: '12px',
          border: '1px solid #e2e8f0',
          boxShadow: '0 20px 44px rgba(15, 23, 42, 0.14)',
          overflow: 'hidden'
        }
      }}
    >
      <DialogTitle
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 2,
          pb: 1.5,
          borderBottom: '1px solid',
          borderColor: 'divider'
        }}
      >
        <Box>
          <Typography variant="h6" fontWeight={800} color="text.primary">
            Request Order Refund
          </Typography>
          <Typography variant="caption" color="text.secondary" fontWeight={600}>
            Order {orderNumber}
          </Typography>
        </Box>
        <IconButton
          onClick={() => {
            if (!submitting) onClose?.();
          }}
          disabled={submitting}
          aria-label="Close refund request dialog"
          size="small"
          sx={{ color: 'text.secondary' }}
        >
          <i className="fi fi-rr-cross" style={{ fontSize: 14 }} />
        </IconButton>
      </DialogTitle>

      <form onSubmit={handleSubmitRefundRequest}>
        <DialogContent sx={{ pt: 2.5 }}>
          <Box
            sx={{
              p: 2,
              mb: 2.5,
              borderRadius: 2.5,
              bgcolor: 'rgba(217, 119, 6, 0.08)',
              border: '1px solid rgba(217, 119, 6, 0.28)'
            }}
          >
            <Box
              sx={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 2,
                flexWrap: 'wrap'
              }}
            >
              <Box>
                <Typography variant="caption" fontWeight={800} color="#b45309" textTransform="uppercase">
                  {hasPaypalFeeDeduction ? 'Estimated Net Refund Amount' : 'Estimated Refund Amount'}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
                  Sales will review your request before your order moves to processing.
                </Typography>
              </Box>
              <Typography variant="h6" fontWeight={900} color="#b45309" sx={{ fontVariantNumeric: 'tabular-nums' }}>
                {formatCurrency(refundableAmount)}
              </Typography>
            </Box>

            {hasPaypalFeeDeduction && (
              <Box sx={{ mt: 1.5, pt: 1.5, borderTop: '1px dashed rgba(180, 83, 9, 0.3)' }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                  <Typography variant="caption" color="text.secondary" fontWeight={600}>
                    Amount Paid via PayPal
                  </Typography>
                  <Typography variant="caption" color="text.primary" fontWeight={700} sx={{ fontVariantNumeric: 'tabular-nums' }}>
                    {formatCurrency(refundBreakdown.grossPaidAmount)}
                  </Typography>
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.75 }}>
                  <Typography variant="caption" color="text.secondary" fontWeight={600}>
                    Less PayPal Processing Fee (3.9% + ₱15.00, non-refundable)
                  </Typography>
                  <Typography variant="caption" color="error.main" fontWeight={700} sx={{ fontVariantNumeric: 'tabular-nums' }}>
                    -{formatCurrency(refundBreakdown.gatewayFeeDeducted)}
                  </Typography>
                </Box>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', lineHeight: 1.45 }}>
                  PayPal does not return its transaction fee on cancelled orders, so your refund returns the exact net payment received by Mega Pacific.
                </Typography>
              </Box>
            )}
          </Box>

          <Typography variant="caption" fontWeight={700} color="text.secondary" sx={{ display: 'block', mb: 1 }}>
            Quick Reasons
          </Typography>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 2 }}>
            {QUICK_REASON_PRESETS.map((preset) => {
              const isSelected = reason.trim() === preset;
              return (
                <Chip
                  key={preset}
                  label={preset}
                  size="small"
                  clickable
                  onClick={() => handleSelectQuickReason(preset)}
                  sx={{
                    fontWeight: 600,
                    fontSize: '0.75rem',
                    bgcolor: isSelected ? '#1e3a8a' : 'action.hover',
                    color: isSelected ? '#ffffff' : 'text.primary',
                    '&:hover': {
                      bgcolor: isSelected ? '#172554' : 'action.selected'
                    }
                  }}
                />
              );
            })}
          </Box>

          <TextField
            label="Reason for Refund Request"
            placeholder="ex. Ordered the wrong sheet length and need to place a corrected order"
            multiline
            rows={3}
            fullWidth
            required
            value={reason}
            onChange={(e) => {
              setReason(e.target.value);
              if (errorMessage) setErrorMessage('');
            }}
            inputProps={{ maxLength: 500 }}
            helperText={`${reason.length}/500 characters`}
            disabled={submitting}
          />

          {errorMessage && (
            <Alert severity="error" sx={{ mt: 2, borderRadius: 2 }}>
              {errorMessage}
            </Alert>
          )}
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 3, pt: 1 }}>
          <Button
            type="submit"
            variant="contained"
            fullWidth
            disabled={submitting}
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
              '&:hover': { background: 'none', bgcolor: '#172554', boxShadow: 'none' }
            }}
          >
            {submitting ? (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <CircularProgress size={18} color="inherit" />
                <span>Submitting Refund Request...</span>
              </Box>
            ) : (
              'Submit Refund Request'
            )}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
};

export default OrderRefundRequestModal;
