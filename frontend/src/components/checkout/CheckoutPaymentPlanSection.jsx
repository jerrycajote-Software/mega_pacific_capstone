import React from 'react';
import { Box, Typography } from '@mui/material';
import CheckoutSectionCard from './CheckoutSectionCard';
import { CUSTOMER_COLORS, CUSTOMER_FONTS } from '../../config/customerThemeTokens';
import { formatPeso } from './formatPeso';

const RadioIndicator = ({ checked }) => (
  <Box
    component="span"
    aria-hidden="true"
    sx={{
      width: 16,
      height: 16,
      borderRadius: '50%',
      border: checked ? `5px solid ${CUSTOMER_COLORS.navy}` : '1.5px solid #94a3b8',
      bgcolor: '#ffffff',
      flexShrink: 0,
      mt: 0.25,
      transition: 'border 0.15s ease',
    }}
  />
);

// Section 3 inside the split checkout canvas: cardless Stripe-style payment plan selector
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
    <CheckoutSectionCard embedded={embedded} title="3. Payment Plan">
      <Box
        role="radiogroup"
        aria-label="Payment plan"
        sx={{
          border: `1px solid ${CUSTOMER_COLORS.border}`,
          borderRadius: '8px',
          overflow: 'hidden',
        }}
      >
        <Box
          role="radio"
          aria-checked={isCodPlan}
          tabIndex={0}
          onClick={() => handleSelectPaymentPlan('COD_50')}
          onKeyDown={(e) => handlePaymentPlanKeyDown(e, 'COD_50')}
          sx={{
            px: 2,
            py: 1.5,
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: 2,
            cursor: 'pointer',
            bgcolor: isCodPlan ? '#f8fbff' : '#ffffff',
            borderBottom: `1px solid ${CUSTOMER_COLORS.border}`,
            transition: 'background-color 0.15s ease',
            '&:hover': { bgcolor: '#f8fafc' },
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5 }}>
            <RadioIndicator checked={isCodPlan} />
            <Box>
              <Typography
                sx={{
                  fontFamily: CUSTOMER_FONTS.heading,
                  fontWeight: 700,
                  fontSize: '0.9rem',
                  color: CUSTOMER_COLORS.inkPrimary,
                  lineHeight: 1.3,
                }}
              >
                50% Downpayment Now
              </Typography>
              <Typography
                variant="caption"
                sx={{
                  display: 'block',
                  mt: 0.25,
                  color: CUSTOMER_COLORS.inkMuted,
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                Remaining {formatPeso(balanceAmount)} {isPickup ? 'paid in cash at pick-up' : 'paid in cash on delivery'}
              </Typography>
            </Box>
          </Box>

          <Typography
            sx={{
              fontFamily: CUSTOMER_FONTS.heading,
              fontWeight: 800,
              fontSize: '0.9rem',
              color: CUSTOMER_COLORS.inkPrimary,
              fontVariantNumeric: 'tabular-nums',
              flexShrink: 0,
            }}
          >
            {formatPeso(downpaymentAmount)}
          </Typography>
        </Box>

        <Box
          role="radio"
          aria-checked={isFullPlan}
          tabIndex={0}
          onClick={() => handleSelectPaymentPlan('FULL_PAYMENT')}
          onKeyDown={(e) => handlePaymentPlanKeyDown(e, 'FULL_PAYMENT')}
          sx={{
            px: 2,
            py: 1.5,
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: 2,
            cursor: 'pointer',
            bgcolor: isFullPlan ? '#f8fbff' : '#ffffff',
            transition: 'background-color 0.15s ease',
            '&:hover': { bgcolor: '#f8fafc' },
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5 }}>
            <RadioIndicator checked={isFullPlan} />
            <Box>
              <Typography
                sx={{
                  fontFamily: CUSTOMER_FONTS.heading,
                  fontWeight: 700,
                  fontSize: '0.9rem',
                  color: CUSTOMER_COLORS.inkPrimary,
                  lineHeight: 1.3,
                }}
              >
                Pay in Full Now
              </Typography>
              <Typography
                variant="caption"
                sx={{
                  display: 'block',
                  mt: 0.25,
                  color: CUSTOMER_COLORS.inkMuted,
                }}
              >
                {isPickup ? 'Nothing left to pay on pick-up' : 'Nothing left to pay on delivery'}
              </Typography>
            </Box>
          </Box>

          <Typography
            sx={{
              fontFamily: CUSTOMER_FONTS.heading,
              fontWeight: 800,
              fontSize: '0.9rem',
              color: CUSTOMER_COLORS.inkPrimary,
              fontVariantNumeric: 'tabular-nums',
              flexShrink: 0,
            }}
          >
            {formatPeso(grandTotal)}
          </Typography>
        </Box>
      </Box>

      <Box
        sx={{
          mt: 1.75,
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
