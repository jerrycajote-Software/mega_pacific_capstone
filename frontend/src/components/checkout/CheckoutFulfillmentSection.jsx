import React, { useState } from 'react';
import { Avatar, Box, Button, Chip, TextField, Typography } from '@mui/material';
import CheckoutSectionCard from './CheckoutSectionCard';
import ShippingInfoWidget from '../ShippingInfoWidget';
import {
  CustomCheckIcon,
  CustomLocalShippingIcon,
  CustomLocationOnIcon,
  CustomStorefrontIcon,
} from '../icons';

// Section 2: delivery or store pick-up toggle, address card/form, and optional notes
const CheckoutFulfillmentSection = ({
  formData,
  onSelectFulfillmentType,
  onInputChange,
  shippingWidgetProps,
}) => {
  const [isNotesFieldOpen, setIsNotesFieldOpen] = useState(Boolean(formData?.notes));
  const isDelivery = formData?.fulfillmentType === 'Delivery';
  const isPickup = formData?.fulfillmentType === 'Pickup';

  const handleToggleNotesField = () => {
    setIsNotesFieldOpen((prev) => !prev);
  };

  return (
    <CheckoutSectionCard
      stepNumber={2}
      title="Delivery or Pick-up"
      subtitle="Choose how you want to receive your order."
    >
      <Box
        role="radiogroup"
        aria-label="Delivery or pick-up option"
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
          gap: 1.5,
          mb: 2.5,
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
            minHeight: 64,
            borderRadius: 2.5,
            border: '2px solid',
            borderColor: isDelivery ? 'primary.main' : 'divider',
            bgcolor: isDelivery ? 'primary.50' : 'background.paper',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 1.5,
            transition: 'border-color 0.2s ease, background-color 0.2s ease',
            '&:hover': {
              borderColor: isDelivery ? 'primary.main' : 'grey.400',
            },
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0 }}>
            <Avatar
              sx={{
                bgcolor: isDelivery ? 'primary.main' : 'grey.100',
                color: isDelivery ? '#ffffff' : 'text.secondary',
                width: 36,
                height: 36,
                flexShrink: 0,
              }}
            >
              <CustomLocalShippingIcon size={18} color={isDelivery ? '#ffffff' : 'inherit'} />
            </Avatar>
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="subtitle2" fontWeight={800} sx={{ lineHeight: 1.25 }}>
                Deliver to My Address
              </Typography>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                Truck delivery within CALABARZON
              </Typography>
            </Box>
          </Box>
          {isDelivery && (
            <Box
              sx={{
                width: 22,
                height: 22,
                borderRadius: '50%',
                bgcolor: 'primary.main',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <CustomCheckIcon size={12} color="#ffffff" />
            </Box>
          )}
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
            minHeight: 64,
            borderRadius: 2.5,
            border: '2px solid',
            borderColor: isPickup ? 'primary.main' : 'divider',
            bgcolor: isPickup ? 'primary.50' : 'background.paper',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 1.5,
            transition: 'border-color 0.2s ease, background-color 0.2s ease',
            '&:hover': {
              borderColor: isPickup ? 'primary.main' : 'grey.400',
            },
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0 }}>
            <Avatar
              sx={{
                bgcolor: isPickup ? 'primary.main' : 'grey.100',
                color: isPickup ? '#ffffff' : 'text.secondary',
                width: 36,
                height: 36,
                flexShrink: 0,
              }}
            >
              <CustomStorefrontIcon size={18} color={isPickup ? '#ffffff' : 'inherit'} />
            </Avatar>
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="subtitle2" fontWeight={800} sx={{ lineHeight: 1.25 }}>
                Pick Up at Our Store (Imus)
              </Typography>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                Free, no delivery fee
              </Typography>
            </Box>
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, flexShrink: 0 }}>
            <Chip
              label="FREE"
              size="small"
              sx={{ bgcolor: '#dcfce7', color: '#166534', fontWeight: 800, fontSize: '0.68rem', height: 22 }}
            />
            {isPickup && (
              <Box
                sx={{
                  width: 22,
                  height: 22,
                  borderRadius: '50%',
                  bgcolor: 'primary.main',
                  color: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <CustomCheckIcon size={12} color="#ffffff" />
              </Box>
            )}
          </Box>
        </Box>
      </Box>

      {isPickup ? (
        <Box
          sx={{
            mb: 2,
            p: 2,
            borderRadius: 2.5,
            bgcolor: '#f0fdf4',
            border: '1px solid #86efac',
            display: 'flex',
            gap: 1.5,
            alignItems: 'flex-start',
          }}
        >
          <Avatar sx={{ bgcolor: '#dcfce7', color: '#16a34a', width: 38, height: 38, flexShrink: 0 }}>
            <CustomLocationOnIcon size={20} color="#16a34a" />
          </Avatar>
          <Box sx={{ flex: 1 }}>
            <Typography variant="subtitle2" fontWeight={800} color="#166534">
              Mega Pacific Store (Imus, Cavite)
            </Typography>
            <Typography variant="body2" color="#166534" sx={{ fontSize: '0.84rem', mt: 0.25 }}>
              Location: <strong>Imus, Cavite</strong> • Store Hours: Monday to Saturday, 8:00 AM – 5:00 PM
            </Typography>
            <Typography variant="caption" color="#15803d" sx={{ display: 'block', mt: 0.5, lineHeight: 1.45 }}>
              We will email you as soon as your roofing materials are ready for pick-up.
            </Typography>
          </Box>
        </Box>
      ) : (
        <Box sx={{ mb: 2 }}>
          <ShippingInfoWidget {...shippingWidgetProps} />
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
            fontSize: '0.84rem',
            color: 'primary.main',
            '&:hover': { bgcolor: 'transparent', textDecoration: 'underline' },
          }}
        >
          {isPickup ? 'Add Pick-up Notes (Optional)' : 'Add Delivery Notes (Optional)'}
        </Button>
      ) : (
        <Box sx={{ mt: 1 }}>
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
                ? 'Provide driver details, plate number, or expected pickup schedule...'
                : 'Provide specific landmarks, gate access instructions, or unloading coordinator contact...'
            }
            sx={{
              '& .MuiOutlinedInput-root': {
                borderRadius: 2.5,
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
