import React, { useState } from 'react';
import { Box, Button, TextField, Typography } from '@mui/material';
import CheckoutSectionCard from './CheckoutSectionCard';
import ShippingInfoWidget from '../ShippingInfoWidget';
import { CUSTOMER_COLORS, CUSTOMER_FONTS } from '../../config/customerThemeTokens';

const MAX_ORDER_NOTES_LENGTH = 300;

// Section 1 inside the forms-first checkout canvas: 2-column fulfillment selector, saved-address strip, and notes
const CheckoutFulfillmentSection = ({
  formData,
  onSelectFulfillmentType,
  onInputChange,
  shippingWidgetProps,
  embedded = true,
  stepTitle = '1. Delivery or Pick-up',
  notesError = '',
}) => {
  const [isNotesFieldOpen, setIsNotesFieldOpen] = useState(Boolean(formData?.notes));
  const currentNotesValue = formData?.notes || '';
  const notesCount = currentNotesValue.length;
  const isDelivery = formData?.fulfillmentType === 'Delivery';
  const isPickup = formData?.fulfillmentType === 'Pickup';
  const hasProfile = Boolean(shippingWidgetProps?.hasProfile);

  const handleToggleNotesField = () => {
    setIsNotesFieldOpen((prev) => !prev);
  };

  const handleSelectFulfillmentKeyDown = (event, type) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onSelectFulfillmentType(type);
    }
  };

  return (
    <CheckoutSectionCard embedded={embedded} title={stepTitle}>
      {/* Side-by-side 2-column delivery/pick-up selector */}
      <Box
        role="radiogroup"
        aria-label="Delivery or pick-up option"
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
          gap: 1.25,
          alignItems: 'stretch',
          mb: 1.75,
        }}
      >
        <Box
          role="radio"
          aria-checked={isDelivery}
          tabIndex={0}
          onClick={() => onSelectFulfillmentType('Delivery')}
          onKeyDown={(e) => handleSelectFulfillmentKeyDown(e, 'Delivery')}
          sx={{
            px: 1.75,
            py: 1.35,
            borderRadius: '6px',
            border: '1px solid',
            borderColor: isDelivery ? CUSTOMER_COLORS.navy : CUSTOMER_COLORS.borderStrong,
            bgcolor: isDelivery ? '#f0f5ff' : '#ffffff',
            cursor: 'pointer',
            transition: 'border-color 0.15s ease, background-color 0.15s ease',
            '&:hover': {
              borderColor: isDelivery ? CUSTOMER_COLORS.navy : CUSTOMER_COLORS.borderHover,
              bgcolor: isDelivery ? '#f0f5ff' : '#f8fafc',
            },
          }}
        >
          <Typography
            sx={{
              fontFamily: CUSTOMER_FONTS.heading,
              fontWeight: 700,
              fontSize: '0.88rem',
              color: CUSTOMER_COLORS.inkPrimary,
              lineHeight: 1.3,
            }}
          >
            Deliver to My Address
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.3 }}>
            Truck delivery within CALABARZON
          </Typography>
        </Box>

        <Box
          role="radio"
          aria-checked={isPickup}
          tabIndex={0}
          onClick={() => onSelectFulfillmentType('Pickup')}
          onKeyDown={(e) => handleSelectFulfillmentKeyDown(e, 'Pickup')}
          sx={{
            px: 1.75,
            py: 1.35,
            borderRadius: '6px',
            border: '1px solid',
            borderColor: isPickup ? CUSTOMER_COLORS.navy : CUSTOMER_COLORS.borderStrong,
            bgcolor: isPickup ? '#f0f5ff' : '#ffffff',
            cursor: 'pointer',
            transition: 'border-color 0.15s ease, background-color 0.15s ease',
            '&:hover': {
              borderColor: isPickup ? CUSTOMER_COLORS.navy : CUSTOMER_COLORS.borderHover,
              bgcolor: isPickup ? '#f0f5ff' : '#f8fafc',
            },
          }}
        >
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1 }}>
            <Typography
              sx={{
                fontFamily: CUSTOMER_FONTS.heading,
                fontWeight: 700,
                fontSize: '0.88rem',
                color: CUSTOMER_COLORS.inkPrimary,
                lineHeight: 1.3,
              }}
            >
              Pick Up at Our Store (Imus)
            </Typography>
            <Typography
              sx={{
                fontFamily: CUSTOMER_FONTS.heading,
                fontSize: '0.78rem',
                fontWeight: 800,
                color: CUSTOMER_COLORS.success,
                flexShrink: 0,
              }}
            >
              Free
            </Typography>
          </Box>
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.3 }}>
            Ready during store hours · No delivery fee
          </Typography>
        </Box>
      </Box>

      {isPickup ? (
        <Box
          sx={{
            mb: 1.5,
            px: 1.75,
            py: 1.25,
            borderRadius: '6px',
            bgcolor: '#f8fafc',
            border: `1px solid ${CUSTOMER_COLORS.border}`,
          }}
        >
          <Typography sx={{ fontSize: '0.84rem', color: CUSTOMER_COLORS.inkPrimary, fontWeight: 700, lineHeight: 1.4 }}>
            Mega Pacific Store (Imus City, Cavite)
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.25 }}>
            Monday to Saturday, 8:00 AM - 5:00 PM · We will email you when your order is ready for pick-up.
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
            textDecoration: 'none',
            '&:hover': { bgcolor: 'transparent', color: CUSTOMER_COLORS.navyHover, textDecoration: 'none' },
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
            minRows={3}
            maxRows={5}
            value={currentNotesValue}
            onChange={onInputChange}
            error={Boolean(notesError)}
            helperText={notesError || `${notesCount} / ${MAX_ORDER_NOTES_LENGTH} characters`}
            slotProps={{
              htmlInput: {
                maxLength: MAX_ORDER_NOTES_LENGTH,
              },
            }}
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
