import React from 'react';
import { Box, Typography } from '@mui/material';
import CheckoutSectionCard from './CheckoutSectionCard';
import { CUSTOMER_COLORS, CUSTOMER_FONTS } from '../../config/customerThemeTokens';
import { formatPeso } from './formatPeso';

// Section 2 inside the forms-first checkout canvas: 2-column payment plan selector
const CheckoutPaymentPlanSection = ({
  paymentPlan,
  fulfillmentType,
  grandTotal,
  downpaymentAmount,
  balanceAmount,
  paypalMode,
  paypalConfigured,
  defenseTestCheckoutEnabled = false,
  defenseTestCheckoutAmountPhp = 20,
  onInputChange,
  embedded = true,
  stepTitle = '2. Payment Plan',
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

  const handlePaymentPlanKeyDown = (event, planValue) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      handleSelectPaymentPlan(planValue);
    }
  };

  return (
    <CheckoutSectionCard embedded={embedded} title={stepTitle}>
      <Box
        role="radiogroup"
        aria-label="Payment plan"
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
          gap: 1.25,
          alignItems: 'stretch',
        }}
      >
        <Box
          role="radio"
          aria-checked={isCodPlan}
          tabIndex={0}
          onClick={() => handleSelectPaymentPlan('COD_50')}
          onKeyDown={(e) => handlePaymentPlanKeyDown(e, 'COD_50')}
          sx={{
            px: 1.75,
            py: 1.35,
            borderRadius: '6px',
            border: '1px solid',
            borderColor: isCodPlan ? CUSTOMER_COLORS.navy : CUSTOMER_COLORS.borderStrong,
            bgcolor: isCodPlan ? '#f0f5ff' : '#ffffff',
            cursor: 'pointer',
            transition: 'border-color 0.15s ease, background-color 0.15s ease',
            '&:hover': {
              borderColor: isCodPlan ? CUSTOMER_COLORS.navy : CUSTOMER_COLORS.borderHover,
              bgcolor: isCodPlan ? '#f0f5ff' : '#f8fafc',
            },
          }}
        >
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 1 }}>
            <Typography
              sx={{
                fontFamily: CUSTOMER_FONTS.heading,
                fontWeight: 700,
                fontSize: '0.88rem',
                color: CUSTOMER_COLORS.inkPrimary,
                lineHeight: 1.3,
              }}
            >
              50% Downpayment
            </Typography>
            <Typography
              sx={{
                fontFamily: CUSTOMER_FONTS.heading,
                fontWeight: 800,
                fontSize: '0.88rem',
                color: isCodPlan ? CUSTOMER_COLORS.navy : CUSTOMER_COLORS.inkPrimary,
                fontVariantNumeric: 'tabular-nums',
                flexShrink: 0,
              }}
            >
              {formatPeso(downpaymentAmount)}
            </Typography>
          </Box>
          <Typography
            variant="caption"
            sx={{
              display: 'block',
              mt: 0.4,
              color: CUSTOMER_COLORS.inkMuted,
              fontVariantNumeric: 'tabular-nums',
              lineHeight: 1.4,
            }}
          >
            Pay 50% now via PayPal, {formatPeso(balanceAmount)} on {isPickup ? 'pick-up' : 'delivery'}.
          </Typography>
        </Box>

        <Box
          role="radio"
          aria-checked={isFullPlan}
          tabIndex={0}
          onClick={() => handleSelectPaymentPlan('FULL_PAYMENT')}
          onKeyDown={(e) => handlePaymentPlanKeyDown(e, 'FULL_PAYMENT')}
          sx={{
            px: 1.75,
            py: 1.35,
            borderRadius: '6px',
            border: '1px solid',
            borderColor: isFullPlan ? CUSTOMER_COLORS.navy : CUSTOMER_COLORS.borderStrong,
            bgcolor: isFullPlan ? '#f0f5ff' : '#ffffff',
            cursor: 'pointer',
            transition: 'border-color 0.15s ease, background-color 0.15s ease',
            '&:hover': {
              borderColor: isFullPlan ? CUSTOMER_COLORS.navy : CUSTOMER_COLORS.borderHover,
              bgcolor: isFullPlan ? '#f0f5ff' : '#f8fafc',
            },
          }}
        >
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 1 }}>
            <Typography
              sx={{
                fontFamily: CUSTOMER_FONTS.heading,
                fontWeight: 700,
                fontSize: '0.88rem',
                color: CUSTOMER_COLORS.inkPrimary,
                lineHeight: 1.3,
              }}
            >
              Pay in Full (100%)
            </Typography>
            <Typography
              sx={{
                fontFamily: CUSTOMER_FONTS.heading,
                fontWeight: 800,
                fontSize: '0.88rem',
                color: isFullPlan ? CUSTOMER_COLORS.navy : CUSTOMER_COLORS.inkPrimary,
                fontVariantNumeric: 'tabular-nums',
                flexShrink: 0,
              }}
            >
              {formatPeso(grandTotal)}
            </Typography>
          </Box>
          <Typography
            variant="caption"
            sx={{
              display: 'block',
              mt: 0.4,
              color: CUSTOMER_COLORS.inkMuted,
              lineHeight: 1.4,
            }}
          >
            Settle the full VAT-inclusive total now via PayPal.
          </Typography>
        </Box>
      </Box>

      <Box
        sx={{
          mt: 1.5,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 1,
        }}
      >
        <Typography variant="caption" color="text.secondary" sx={{ lineHeight: 1.45 }}>
          {defenseTestCheckoutEnabled
            ? `Payment test mode active: Your receipt keeps the real order total, while PayPal charges ${formatPeso(defenseTestCheckoutAmountPhp)} at checkout.`
            : 'Pay securely through PayPal or debit/credit card. A PayPal window opens when you click Pay.'}
        </Typography>

        {defenseTestCheckoutEnabled ? (
          <Typography sx={{ fontSize: '0.72rem', fontWeight: 700, color: '#b45309' }}>
            Payment Test: {formatPeso(defenseTestCheckoutAmountPhp)}
          </Typography>
        ) : isTestMode && (
          <Typography sx={{ fontSize: '0.72rem', fontWeight: 700, color: CUSTOMER_COLORS.navy }}>
            PayPal Test Mode
          </Typography>
        )}
      </Box>
    </CheckoutSectionCard>
  );
};

export default CheckoutPaymentPlanSection;
