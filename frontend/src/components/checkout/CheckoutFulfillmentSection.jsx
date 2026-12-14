import React, { useState } from 'react';
import { Box, Button, TextField, Typography } from '@mui/material';
import CheckoutSectionCard from './CheckoutSectionCard';
import ShippingInfoWidget from '../ShippingInfoWidget';
import { CUSTOMER_COLORS, CUSTOMER_FONTS } from '../../config/customerThemeTokens';

// Radio dot matching Stripe-style hairline selector rows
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

// Section 2 inside the split checkout canvas: cardless radio list, typographic address strip, and notes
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

  const handleSelectFulfillmentKeyDown = (event, type) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onSelectFulfillmentType(type);
    }
  };

  const sectionAction =
    isDelivery && hasProfile ? (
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
      {/* Unified hairline radio list (no stacked option cards) */}
      <Box
        role="radiogroup"
        aria-label="Delivery or pick-up option"
        sx={{
          border: `1px solid ${CUSTOMER_COLORS.border}`,
          borderRadius: '8px',
          overflow: 'hidden',
          mb: 2.25,
        }}
      >
        <Box
          role="radio"
          aria-checked={isDelivery}
          tabIndex={0}
          onClick={() => onSelectFulfillmentType('Delivery')}
          onKeyDown={(e) => handleSelectFulfillmentKeyDown(e, 'Delivery')}
          sx={{
            px: 2,
            py: 1.5,
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: 2,
            cursor: 'pointer',
            bgcolor: isDelivery ? '#f8fbff' : '#ffffff',
            borderBottom: `1px solid ${CUSTOMER_COLORS.border}`,
            transition: 'background-color 0.15s ease',
            '&:hover': { bgcolor: '#f8fafc' },
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5 }}>
            <RadioIndicator checked={isDelivery} />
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
                Deliver to My Address
              </Typography>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.25 }}>
                Truck delivery within CALABARZON
              </Typography>
            </Box>
          </Box>
        </Box>

        <Box
          role="radio"
          aria-checked={isPickup}
          tabIndex={0}
          onClick={() => onSelectFulfillmentType('Pickup')}
          onKeyDown={(e) => handleSelectFulfillmentKeyDown(e, 'Pickup')}
          sx={{
            px: 2,
            py: 1.5,
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: 2,
            cursor: 'pointer',
            bgcolor: isPickup ? '#f8fbff' : '#ffffff',
            transition: 'background-color 0.15s ease',
            '&:hover': { bgcolor: '#f8fafc' },
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5 }}>
            <RadioIndicator checked={isPickup} />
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
                Pick Up at Our Store (Imus)
              </Typography>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.25 }}>
                Ready during store hours · No delivery fee
              </Typography>
            </Box>
          </Box>

          <Typography
            sx={{
              fontFamily: CUSTOMER_FONTS.heading,
              fontSize: '0.78rem',
              fontWeight: 800,
              color: CUSTOMER_COLORS.success,
              flexShrink: 0,
              pt: 0.15,
            }}
          >
            Free
          </Typography>
        </Box>
      </Box>

      {isPickup ? (
        <Box
          sx={{
            mb: 1.5,
            pl: 1.75,
            borderLeft: `2px solid ${CUSTOMER_COLORS.borderStrong}`,
          }}
        >
          <Typography sx={{ fontSize: '0.86rem', color: CUSTOMER_COLORS.inkBody, lineHeight: 1.5 }}>
            <Box component="span" sx={{ fontWeight: 700, color: CUSTOMER_COLORS.inkPrimary }}>
              Mega Pacific Store (Imus City, Cavite)
            </Box>
            {' · Monday to Saturday, 8:00 AM - 5:00 PM'}
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.25 }}>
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
        <Box sx={{ mt: 1.75 }}>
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
                borderRadius: '8px',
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
