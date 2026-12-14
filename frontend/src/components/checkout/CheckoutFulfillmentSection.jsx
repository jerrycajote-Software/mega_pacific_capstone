import React, { useState } from 'react';
import { Box, Button, Chip, TextField, Typography } from '@mui/material';
import CheckoutSectionCard from './CheckoutSectionCard';
import ShippingInfoWidget from '../ShippingInfoWidget';
import { CUSTOMER_COLORS, CUSTOMER_FONTS } from '../../config/customerThemeTokens';

// Section 2 inside the unified sheet: delivery or pick-up selector, compact address strip, and notes
const CheckoutFulfillmentSection = ({
  formData,
  onSelectFulfillmentType,
  onInputChange,
  shippingWidgetProps,
  embedded = true,
}) => {
  const [isNotesFieldOpen, setIsNotesFieldOpen] = useState(Boolean(formData?.notes));
  const isDelivery = formData?.fulfillmentType === 'Delivery';
  const isPickup = formData?.fulfillmentType === 'Pickup';
  const hasProfile = Boolean(shippingWidgetProps?.hasProfile);
  const isEditingAddress = Boolean(shippingWidgetProps?.isEditingAddress);

  const handleToggleNotesField = () => {
    setIsNotesFieldOpen((prev) => !prev);
  };

  const sectionAction = isDelivery && hasProfile ? (
    <Button
      type="button"
      size="small"
      variant="text"
      onClick={isEditingAddress ? shippingWidgetProps.onCancelEdit : shippingWidgetProps.onEdit}
      sx={{
        p: 0,
        minWidth: 'auto',
        textTransform: 'none',
        fontFamily: CUSTOMER_FONTS.heading,
        fontWeight: 700,
        fontSize: '0.84rem',
        color: CUSTOMER_COLORS.navy,
        '&:hover': { bgcolor: 'transparent', textDecoration: 'underline' },
      }}
    >
      {isEditingAddress ? 'Cancel Changes' : 'Change Address'}
    </Button>
  ) : null;

  return (
    <CheckoutSectionCard
      embedded={embedded}
      title="2. Delivery or Pick-up"
      action={sectionAction}
    >
      <Box
        role="radiogroup"
        aria-label="Delivery or pick-up option"
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
          gap: 1.5,
          mb: 2,
        }}
      >
        <Box
          role="radio"
          aria-checked={isDelivery}
          tabIndex={0}
          onClick={() => onSelectFulfillmentType('Delivery')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onSelectFulfillmentType('Delivery');
            }
          }}
          sx={{
            px: 2,
            py: 1.5,
            borderRadius: '10px',
            border: isDelivery ? `1.5px solid ${CUSTOMER_COLORS.navy}` : `1px solid ${CUSTOMER_COLORS.border}`,
            bgcolor: isDelivery ? CUSTOMER_COLORS.navyTint : CUSTOMER_COLORS.surface,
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
              lineHeight: 1.3,
            }}
          >
            Deliver to My Address
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.35 }}>
            Truck delivery within CALABARZON
          </Typography>
        </Box>

        <Box
          role="radio"
          aria-checked={isPickup}
          tabIndex={0}
          onClick={() => onSelectFulfillmentType('Pickup')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onSelectFulfillmentType('Pickup');
            }
          }}
          sx={{
            px: 2,
            py: 1.5,
            borderRadius: '10px',
            border: isPickup ? `1.5px solid ${CUSTOMER_COLORS.navy}` : `1px solid ${CUSTOMER_COLORS.border}`,
            bgcolor: isPickup ? CUSTOMER_COLORS.navyTint : CUSTOMER_COLORS.surface,
            cursor: 'pointer',
            transition: 'border-color 0.2s ease, background-color 0.2s ease',
            '&:hover': {
              borderColor: CUSTOMER_COLORS.navy,
            },
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
            <Typography
              sx={{
                fontFamily: CUSTOMER_FONTS.heading,
                fontWeight: 800,
                fontSize: '0.92rem',
                color: CUSTOMER_COLORS.inkPrimary,
                lineHeight: 1.3,
              }}
            >
              Pick Up at Our Store (Imus)
            </Typography>
            <Chip
              label="FREE"
              size="small"
              sx={{
                bgcolor: CUSTOMER_COLORS.successBg,
                color: CUSTOMER_COLORS.success,
                border: `1px solid ${CUSTOMER_COLORS.successBorder}`,
                fontWeight: 700,
                fontSize: '0.68rem',
                height: 20,
                flexShrink: 0,
              }}
            />
          </Box>
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.35 }}>
            No delivery fee · Ready during store hours
          </Typography>
        </Box>
      </Box>

      {isPickup ? (
        <Box
          sx={{
            mb: 1.5,
            px: 2,
            py: 1.5,
            borderRadius: '10px',
            bgcolor: CUSTOMER_COLORS.surfaceSubtle,
            border: `1px solid ${CUSTOMER_COLORS.border}`,
          }}
        >
          <Typography sx={{ fontSize: '0.86rem', color: CUSTOMER_COLORS.inkBody, lineHeight: 1.5 }}>
            <Box component="span" sx={{ fontWeight: 700, color: CUSTOMER_COLORS.inkPrimary }}>
              Mega Pacific Store (Imus City, Cavite)
            </Box>
            {' · Monday to Saturday, 8:00 AM – 5:00 PM'}
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.35 }}>
            We will email you as soon as your roofing order is ready for pick-up.
          </Typography>
        </Box>
      ) : (
        <Box sx={{ mb: 1.5 }}>
          <ShippingInfoWidget
            {...shippingWidgetProps}
            hideHeader={hasProfile}
            compactSavedSummary
          />
        </Box>
      )}

      {!isNotesFieldOpen ? (
        <Button
          type="button"
          size="small"
          variant="text"
          onClick={handleToggleNotesField}
          sx={{
            p: 0,
            minWidth: 'auto',
            textTransform: 'none',
            fontWeight: 700,
            fontSize: '0.82rem',
            color: CUSTOMER_COLORS.navy,
            '&:hover': { bgcolor: 'transparent', textDecoration: 'underline' },
          }}
        >
          {isPickup ? 'Add Pick-up Notes (Optional)' : 'Add Delivery Notes (Optional)'}
        </Button>
      ) : (
        <Box sx={{ mt: 1.5 }}>
          <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 0.75 }}>
            {isPickup ? 'Pick-up Notes (Optional)' : 'Delivery Notes (Optional)'}
          </Typography>
          <TextField
            fullWidth
            name="notes"
            multiline
            rows={3}
            value={formData?.notes || ''}
            onChange={onInputChange}
            placeholder={
              isPickup
                ? 'Provide driver details, plate number, or expected pick-up schedule...'
                : 'Provide specific landmarks, gate access instructions, or unloading coordinator contact...'
            }
            sx={{
              '& .MuiOutlinedInput-root': {
                borderRadius: '10px',
                bgcolor: 'background.paper',
              },
            }}
          />
        </Box>
      )}
    </CheckoutSectionCard>
  );
};

export default CheckoutFulfillmentSection;
