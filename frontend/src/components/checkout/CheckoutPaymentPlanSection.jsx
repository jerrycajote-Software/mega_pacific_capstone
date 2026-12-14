import React from 'react';
import { Box, Chip, Typography } from '@mui/material';
import CheckoutSectionCard from './CheckoutSectionCard';
import { CustomInfoIcon } from '../icons';
import { CUSTOMER_COLORS, CUSTOMER_FONTS } from '../../config/customerThemeTokens';
import { formatPeso } from './formatPeso';

// Section 3 inside the unified sheet: compact payment plan cards with peso amounts
const CheckoutPaymentPlanSection = ({
  paymentPlan,
  fulfillmentType,
  grandTotal,
  downpaymentAmount,
  balanceAmount,
  paypalMode,
  paypalConfigured,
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

  return (
    <CheckoutSectionCard
      embedded={embedded}
      title="3. Payment Plan"
    >
      <Box
        role="radiogroup"
        aria-label="Payment plan"
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
          gap: 1.5,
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
            px: 2,
            py: 1.5,
            borderRadius: '10px',
            border: isCodPlan ? `1.5px solid ${CUSTOMER_COLORS.navy}` : `1px solid ${CUSTOMER_COLORS.border}`,
            bgcolor: isCodPlan ? CUSTOMER_COLORS.navyTint : CUSTOMER_COLORS.surface,
            cursor: 'pointer',
            transition: 'border-color 0.2s ease, background-color 0.2s ease',
            '&:hover': {
              borderColor: CUSTOMER_COLORS.navy,
            },
          }}
        >
          <Typography
            sx={{
              fontFamily: CUSTOMER_FONTS.heading,
              fontWeight: 800,
              fontSize: '0.92rem',
              color: CUSTOMER_COLORS.inkPrimary,
              fontVariantNumeric: 'tabular-nums',
              lineHeight: 1.3,
            }}
          >
            Pay 50% Now ({formatPeso(downpaymentAmount)})
          </Typography>
          <Typography
            variant="caption"
            sx={{
              display: 'block',
              mt: 0.35,
              color: CUSTOMER_COLORS.inkMuted,
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {formatPeso(balanceAmount)} {isPickup ? 'cash at pick-up' : 'cash on delivery'}
          </Typography>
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
            px: 2,
            py: 1.5,
            borderRadius: '10px',
            border: isFullPlan ? `1.5px solid ${CUSTOMER_COLORS.navy}` : `1px solid ${CUSTOMER_COLORS.border}`,
            bgcolor: isFullPlan ? CUSTOMER_COLORS.navyTint : CUSTOMER_COLORS.surface,
            cursor: 'pointer',
            transition: 'border-color 0.2s ease, background-color 0.2s ease',
            '&:hover': {
              borderColor: CUSTOMER_COLORS.navy,
            },
          }}
        >
          <Typography
            sx={{
              fontFamily: CUSTOMER_FONTS.heading,
              fontWeight: 800,
              fontSize: '0.92rem',
              color: CUSTOMER_COLORS.inkPrimary,
              fontVariantNumeric: 'tabular-nums',
              lineHeight: 1.3,
            }}
          >
            Pay in Full Now ({formatPeso(grandTotal)})
          </Typography>
          <Typography
            variant="caption"
            sx={{
              display: 'block',
              mt: 0.35,
              color: CUSTOMER_COLORS.inkMuted,
            }}
          >
            {isPickup ? 'Nothing left to pay on pick-up' : 'Nothing left to pay on delivery'}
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
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, minWidth: 0, flex: 1 }}>
          <CustomInfoIcon size={15} color={CUSTOMER_COLORS.navy} />
          <Typography variant="caption" color="text.secondary" sx={{ lineHeight: 1.45 }}>
            Pay securely through PayPal or debit/credit card. A PayPal window opens when you click Pay.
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
