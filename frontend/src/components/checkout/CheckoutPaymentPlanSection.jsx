import React from 'react';
import { Box, Chip, Radio, Typography } from '@mui/material';
import CheckoutSectionCard from './CheckoutSectionCard';
import { CustomInfoIcon } from '../icons';
import { formatPeso } from './formatPeso';

// Section 3: payment plan selection with real peso amounts
const CheckoutPaymentPlanSection = ({
  paymentPlan,
  fulfillmentType,
  grandTotal,
  downpaymentAmount,
  balanceAmount,
  paypalMode,
  paypalConfigured,
  onInputChange,
}) => {
  const isPickup = fulfillmentType === 'Pickup';
  const isCodPlan = paymentPlan === 'COD_50';
  const isFullPlan = paymentPlan === 'FULL_PAYMENT';
  const isTestMode = Boolean(paypalConfigured && String(paypalMode).toLowerCase() !== 'live');

  const handleSelectPaymentPlan = (planValue) => {
    if (!onInputChange) return;
    onInputChange({ target: { name: 'paymentPlan', value: planValue } });
    onInputChange({ target: { name: 'paymentChannel', value: 'PayPal' } });
  };

  return (
    <CheckoutSectionCard
      stepNumber={3}
      title="Payment"
      subtitle="Choose how much you want to pay now."
    >
      <Box
        role="radiogroup"
        aria-label="Payment plan"
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
          gap: 2,
        }}
      >
        <Box
          role="radio"
          aria-checked={isCodPlan}
          tabIndex={0}
          onClick={() => handleSelectPaymentPlan('COD_50')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              handleSelectPaymentPlan('COD_50');
            }
          }}
          sx={{
            p: 2.25,
            borderRadius: 3,
            border: '2px solid',
            borderColor: isCodPlan ? 'primary.main' : 'divider',
            bgcolor: isCodPlan ? 'primary.50' : 'background.paper',
            cursor: 'pointer',
            transition: 'border-color 0.2s ease, background-color 0.2s ease',
            '&:hover': {
              borderColor: isCodPlan ? 'primary.main' : 'grey.400',
            },
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
            <Radio
              checked={isCodPlan}
              onChange={() => handleSelectPaymentPlan('COD_50')}
              value="COD_50"
              name="paymentPlanRadio"
              size="small"
              sx={{ p: 0 }}
            />
            <Typography variant="subtitle1" fontWeight={800}>
              Pay 50% Now
            </Typography>
          </Box>

          <Box sx={{ pl: 3.5 }}>
            <Typography variant="h6" fontWeight={900} color="primary.main" sx={{ fontVariantNumeric: 'tabular-nums', lineHeight: 1.2 }}>
              {formatPeso(downpaymentAmount)}{' '}
              <Typography component="span" variant="body2" fontWeight={700} color="text.secondary">
                today
              </Typography>
            </Typography>

            <Typography variant="body2" fontWeight={700} color="#9a3412" sx={{ mt: 0.75, fontVariantNumeric: 'tabular-nums' }}>
              {formatPeso(balanceAmount)} {isPickup ? 'cash at pick-up' : 'cash on delivery'}
            </Typography>

            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.75, lineHeight: 1.45 }}>
              Pay half now through PayPal and the rest when you receive your order.
            </Typography>
          </Box>
        </Box>

        <Box
          role="radio"
          aria-checked={isFullPlan}
          tabIndex={0}
          onClick={() => handleSelectPaymentPlan('FULL_PAYMENT')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              handleSelectPaymentPlan('FULL_PAYMENT');
            }
          }}
          sx={{
            p: 2.25,
            borderRadius: 3,
            border: '2px solid',
            borderColor: isFullPlan ? 'primary.main' : 'divider',
            bgcolor: isFullPlan ? 'primary.50' : 'background.paper',
            cursor: 'pointer',
            transition: 'border-color 0.2s ease, background-color 0.2s ease',
            '&:hover': {
              borderColor: isFullPlan ? 'primary.main' : 'grey.400',
            },
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
            <Radio
              checked={isFullPlan}
              onChange={() => handleSelectPaymentPlan('FULL_PAYMENT')}
              value="FULL_PAYMENT"
              name="paymentPlanRadio"
              size="small"
              sx={{ p: 0 }}
            />
            <Typography variant="subtitle1" fontWeight={800}>
              Pay in Full Now
            </Typography>
          </Box>

          <Box sx={{ pl: 3.5 }}>
            <Typography variant="h6" fontWeight={900} color="primary.main" sx={{ fontVariantNumeric: 'tabular-nums', lineHeight: 1.2 }}>
              {formatPeso(grandTotal)}{' '}
              <Typography component="span" variant="body2" fontWeight={700} color="text.secondary">
                today
              </Typography>
            </Typography>

            <Typography variant="body2" fontWeight={700} color="#166534" sx={{ mt: 0.75 }}>
              {isPickup ? 'Nothing left to pay on pick-up' : 'Nothing left to pay on delivery'}
            </Typography>

            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.75, lineHeight: 1.45 }}>
              Pay the entire order online now through PayPal.
            </Typography>
          </Box>
        </Box>
      </Box>

      <Box
        sx={{
          mt: 2,
          p: 1.5,
          borderRadius: 2,
          bgcolor: '#f8fafc',
          border: '1px solid',
          borderColor: 'divider',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 1,
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: 0, flex: 1 }}>
          <CustomInfoIcon size={16} color="#1e3a8a" />
          <Typography variant="caption" color="text.secondary" sx={{ lineHeight: 1.45 }}>
            You will pay through PayPal using your PayPal account or a Visa/Mastercard debit or credit card. A secure PayPal window opens when you click Pay.
          </Typography>
        </Box>

        {isTestMode && (
          <Chip
            label="PayPal Test Mode"
            size="small"
            sx={{ bgcolor: '#dbeafe', color: '#1e3a8a', fontWeight: 700, fontSize: '0.7rem', height: 22 }}
          />
        )}
      </Box>
    </CheckoutSectionCard>
  );
};

export default CheckoutPaymentPlanSection;
