import React from 'react';
import { Box, Button, Chip, IconButton, Stack, Typography } from '@mui/material';
import { CustomAddIcon, CustomDeleteIcon, CustomInventory2Icon, CustomRemoveIcon } from '../icons';
import { isCustomLengthProfile } from '../../pages/customer/buildProductOptions';
import { getColorHex } from '../../constants/roofingSpecs';
import { CUSTOMER_COLORS, CUSTOMER_FONTS } from '../../config/customerThemeTokens';
import { formatPeso } from './formatPeso';

// Single linear order line item row for the Option C unified checkout sheet
const CheckoutItemRow = ({
  item,
  unitPrice,
  originalPrice,
  discountPercent,
  onIncreaseQuantity,
  onDecreaseQuantity,
  onRemoveItem,
  onAddAnotherLength,
}) => {
  const productImage = item?.product?.imageUrls?.[0] || item?.product?.imageUrl;
  const hasItemDiscount = originalPrice > unitPrice;
  const quantity = item?.quantity || 1;
  const showCustomLength = Boolean(
    item?.customLength && isCustomLengthProfile(item?.product?.type || item?.type)
  );
  const showThickness = Boolean(
    item?.thickness || (item?.variant && !item?.variant?.isBaseProduct)
  );
  const thicknessLabel = item?.thickness || item?.variant?.name;

  const quantityControl = (
    <Stack
      direction="row"
      spacing={0.25}
      alignItems="center"
      sx={{
        bgcolor: '#f8fafc',
        borderRadius: '999px',
        px: 0.5,
        py: 0.2,
        border: '1px solid #cbd5e1',
        width: 'fit-content',
        flexShrink: 0,
      }}
    >
      <IconButton
        size="small"
        onClick={onDecreaseQuantity}
        aria-label="Decrease quantity"
        title="Decrease quantity"
        sx={{ width: 28, height: 28, p: 0 }}
      >
        <CustomRemoveIcon size={11} color="#64748b" />
      </IconButton>
      <Typography
        variant="body2"
        fontWeight={800}
        sx={{ minWidth: 24, textAlign: 'center', fontSize: '0.84rem', fontVariantNumeric: 'tabular-nums' }}
      >
        {quantity}
      </Typography>
      <IconButton
        size="small"
        onClick={onIncreaseQuantity}
        aria-label="Increase quantity"
        title="Increase quantity"
        sx={{ width: 28, height: 28, p: 0 }}
      >
        <CustomAddIcon size={11} color="#1e3a8a" />
      </IconButton>
    </Stack>
  );

  return (
    <Box
      sx={{
        py: 1.5,
        display: 'flex',
        flexDirection: { xs: 'column', sm: 'row' },
        alignItems: { xs: 'stretch', sm: 'center' },
        justifyContent: 'space-between',
        gap: 1.5,
      }}
    >
      <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center', minWidth: 0, flex: 1 }}>
        <Box
          sx={{
            width: 54,
            height: 54,
            bgcolor: CUSTOMER_COLORS.surfaceMuted,
            borderRadius: '10px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
            flexShrink: 0,
            border: `1px solid ${CUSTOMER_COLORS.border}`,
          }}
        >
          {productImage ? (
            <Box
              component="img"
              src={productImage}
              alt={item?.product?.name || 'Roofing item'}
              sx={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
          ) : (
            <CustomInventory2Icon size={22} color="#94a3b8" />
          )}
        </Box>

        <Box sx={{ minWidth: 0, flex: 1 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 1 }}>
            <Typography
              sx={{
                fontFamily: CUSTOMER_FONTS.heading,
                fontWeight: 700,
                fontSize: '0.96rem',
                color: CUSTOMER_COLORS.inkPrimary,
                lineHeight: 1.3,
              }}
            >
              {item?.product?.name || 'Roofing Item'}
            </Typography>
            <IconButton
              size="small"
              onClick={onRemoveItem}
              aria-label="Remove from order"
              title="Remove from order"
              sx={{
                display: { xs: 'inline-flex', sm: 'none' },
                color: '#94a3b8',
                p: 0.25,
                '&:hover': { color: '#ef4444' },
              }}
            >
              <CustomDeleteIcon size={16} />
            </IconButton>
          </Box>

          <Box
            sx={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              gap: 0.75,
              mt: 0.45,
              color: CUSTOMER_COLORS.inkMuted,
              fontSize: '0.8rem',
            }}
          >
            {showCustomLength && (
              <Typography component="span" sx={{ fontSize: '0.8rem', fontWeight: 600, color: CUSTOMER_COLORS.inkBody }}>
                {item.customLength}m Cut
              </Typography>
            )}
            {showCustomLength && (showThickness || item?.color) && (
              <Typography component="span" sx={{ color: CUSTOMER_COLORS.inkDisabled }}>
                ·
              </Typography>
            )}
            {showThickness && (
              <Typography component="span" sx={{ fontSize: '0.8rem', color: CUSTOMER_COLORS.inkMuted }}>
                {thicknessLabel}
              </Typography>
            )}
            {showThickness && item?.color && (
              <Typography component="span" sx={{ color: CUSTOMER_COLORS.inkDisabled }}>
                ·
              </Typography>
            )}
            {item?.color && (
              <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5 }}>
                <Box
                  sx={{
                    width: 9,
                    height: 9,
                    borderRadius: '50%',
                    bgcolor: getColorHex(item.color),
                    border: '1px solid rgba(15, 23, 42, 0.18)',
                    flexShrink: 0,
                  }}
                />
                <Typography component="span" sx={{ fontSize: '0.8rem', color: CUSTOMER_COLORS.inkMuted }}>
                  {item.color}
                </Typography>
              </Box>
            )}
            <Typography component="span" sx={{ color: CUSTOMER_COLORS.inkDisabled }}>
              ·
            </Typography>
            <Button
              type="button"
              size="small"
              variant="text"
              onClick={onAddAnotherLength}
              sx={{
                fontSize: '0.78rem',
                fontWeight: 700,
                textTransform: 'none',
                p: 0,
                minWidth: 'auto',
                lineHeight: 1.2,
                color: CUSTOMER_COLORS.navy,
                textDecoration: 'none',
                '&:hover': { bgcolor: 'transparent', color: CUSTOMER_COLORS.navyHover, textDecoration: 'none' },
              }}
            >
              Add Another Cut Length
            </Button>
          </Box>
        </Box>
      </Box>

      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: { xs: 'space-between', sm: 'flex-end' },
          gap: 1.5,
          flexShrink: 0,
          pl: { xs: 0, sm: 1 },
        }}
      >
        {quantityControl}

        <Box sx={{ textAlign: 'right', minWidth: 88 }}>
          <Typography
            sx={{
              fontFamily: CUSTOMER_FONTS.heading,
              fontWeight: 800,
              fontSize: '0.96rem',
              color: CUSTOMER_COLORS.inkPrimary,
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {formatPeso(unitPrice * quantity)}
          </Typography>
          {hasItemDiscount && (
            <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5, justifyContent: 'flex-end' }}>
              <Typography
                variant="caption"
                sx={{ textDecoration: 'line-through', color: 'text.secondary', fontSize: '0.7rem' }}
              >
                {formatPeso(originalPrice * quantity)}
              </Typography>
              <Chip
                label={`-${discountPercent}%`}
                size="small"
                sx={{
                  height: 17,
                  fontSize: '0.66rem',
                  fontWeight: 800,
                  bgcolor: 'rgba(239, 68, 68, 0.1)',
                  color: '#dc2626',
                  borderRadius: 1,
                }}
              />
            </Box>
          )}
        </Box>

        <IconButton
          size="small"
          onClick={onRemoveItem}
          aria-label="Remove from order"
          title="Remove from order"
          sx={{
            display: { xs: 'none', sm: 'inline-flex' },
            color: '#94a3b8',
            '&:hover': { color: '#ef4444' },
          }}
        >
          <CustomDeleteIcon size={16} />
        </IconButton>
      </Box>
    </Box>
  );
};

export default CheckoutItemRow;
