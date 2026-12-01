import React from 'react';
import { Box, Button, Chip, IconButton, Stack, Typography } from '@mui/material';
import { CustomAddIcon, CustomDeleteIcon, CustomInventory2Icon, CustomRemoveIcon } from '../icons';
import { isCustomLengthProfile } from '../../pages/customer/buildProductOptions';
import { getColorHex } from '../../constants/roofingSpecs';
import { formatPeso } from './formatPeso';

// Single order line item row for the wide checkout items section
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
      spacing={0.5}
      alignItems="center"
      sx={{
        bgcolor: 'grey.50',
        borderRadius: 2,
        p: 0.25,
        border: '1px solid',
        borderColor: 'divider',
        width: 'fit-content',
      }}
    >
      <IconButton
        size="small"
        onClick={onDecreaseQuantity}
        aria-label="Decrease quantity"
        title="Decrease quantity"
        sx={{ width: 32, height: 32, p: 0 }}
      >
        <CustomRemoveIcon size={12} color="#64748b" />
      </IconButton>
      <Typography
        variant="body2"
        fontWeight={800}
        sx={{ minWidth: 28, textAlign: 'center', fontVariantNumeric: 'tabular-nums' }}
      >
        {quantity}
      </Typography>
      <IconButton
        size="small"
        onClick={onIncreaseQuantity}
        aria-label="Increase quantity"
        title="Increase quantity"
        sx={{ width: 32, height: 32, p: 0 }}
      >
        <CustomAddIcon size={12} color="#16a34a" />
      </IconButton>
    </Stack>
  );

  const unitPriceBlock = (
    <Box>
      <Typography variant="body2" fontWeight={700} sx={{ fontVariantNumeric: 'tabular-nums' }}>
        {formatPeso(unitPrice)}
      </Typography>
      {hasItemDiscount && (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, flexWrap: 'wrap', mt: 0.25 }}>
          <Typography
            variant="caption"
            sx={{ textDecoration: 'line-through', color: 'text.secondary', fontSize: '0.72rem' }}
          >
            {formatPeso(originalPrice)}
          </Typography>
          <Chip
            label={`-${discountPercent}%`}
            size="small"
            sx={{
              height: 18,
              fontSize: '0.7rem',
              fontWeight: 800,
              bgcolor: 'rgba(239, 68, 68, 0.1)',
              color: '#dc2626',
              borderRadius: 1,
            }}
          />
        </Box>
      )}
    </Box>
  );

  return (
    <Box
      sx={{
        py: 2,
        display: { xs: 'flex', md: 'grid' },
        flexDirection: { xs: 'column', md: 'row' },
        gridTemplateColumns: { md: '72px 1fr 120px 128px 120px 40px' },
        alignItems: { xs: 'stretch', md: 'center' },
        gap: { xs: 1.5, md: 2 },
      }}
    >
      <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'flex-start', gridColumn: { md: '1 / 3' }, minWidth: 0 }}>
        <Box
          sx={{
            width: 72,
            height: 72,
            bgcolor: 'grey.100',
            borderRadius: 2,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
            flexShrink: 0,
            border: '1px solid',
            borderColor: 'divider',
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
            <CustomInventory2Icon size={24} color="#94a3b8" />
          )}
        </Box>

        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 1 }}>
            <Typography
              variant="body1"
              fontWeight={700}
              sx={{
                display: '-webkit-box',
                WebkitLineClamp: 2,
                WebkitBoxOrient: 'vertical',
                overflow: 'hidden',
                lineHeight: 1.35,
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
                display: { xs: 'inline-flex', md: 'none' },
                color: '#94a3b8',
                '&:hover': { color: '#ef4444' },
              }}
            >
              <CustomDeleteIcon size={16} />
            </IconButton>
          </Box>

          <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1, mt: 0.5 }}>
            {showCustomLength && (
              <Chip
                label={`${item.customLength}m Cut`}
                size="small"
                variant="outlined"
                sx={{
                  height: 22,
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  color: 'primary.main',
                  borderColor: 'primary.main',
                }}
              />
            )}
            {showThickness && (
              <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.82rem' }}>
                {thicknessLabel}
              </Typography>
            )}
            {item?.color && (
              <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.6 }}>
                <Box
                  sx={{
                    width: 10,
                    height: 10,
                    borderRadius: '50%',
                    bgcolor: getColorHex(item.color),
                    border: '1px solid rgba(15, 23, 42, 0.18)',
                    flexShrink: 0,
                  }}
                />
                <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.82rem' }}>
                  {item.color}
                </Typography>
              </Box>
            )}
          </Box>

          <Box sx={{ mt: 0.75 }}>
            <Button
              type="button"
              size="small"
              variant="text"
              onClick={onAddAnotherLength}
              sx={{
                fontSize: '0.8rem',
                fontWeight: 700,
                textTransform: 'none',
                p: 0,
                minWidth: 'auto',
                color: 'primary.main',
                '&:hover': { bgcolor: 'transparent', textDecoration: 'underline' },
              }}
            >
              Add Another Cut Length
            </Button>
          </Box>
        </Box>
      </Box>

      {/* Desktop aligned columns for price, quantity, total, and remove */}
      <Box sx={{ display: { xs: 'none', md: 'block' } }}>{unitPriceBlock}</Box>
      <Box sx={{ display: { xs: 'none', md: 'flex' }, justifyContent: 'center' }}>{quantityControl}</Box>
      <Box sx={{ display: { xs: 'none', md: 'block' }, textAlign: 'right' }}>
        <Typography variant="body1" fontWeight={800} sx={{ fontVariantNumeric: 'tabular-nums' }}>
          {formatPeso(unitPrice * quantity)}
        </Typography>
      </Box>
      <Box sx={{ display: { xs: 'none', md: 'flex' }, justifyContent: 'flex-end' }}>
        <IconButton
          size="small"
          onClick={onRemoveItem}
          aria-label="Remove from order"
          title="Remove from order"
          sx={{ color: '#94a3b8', '&:hover': { color: '#ef4444' } }}
        >
          <CustomDeleteIcon size={16} />
        </IconButton>
      </Box>

      {/* Mobile bottom row for unit price, quantity, and line total */}
      <Box
        sx={{
          display: { xs: 'flex', md: 'none' },
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 1.5,
          pt: 0.5,
        }}
      >
        {unitPriceBlock}
        {quantityControl}
        <Typography variant="body1" fontWeight={800} sx={{ fontVariantNumeric: 'tabular-nums' }}>
          {formatPeso(unitPrice * quantity)}
        </Typography>
      </Box>
    </Box>
  );
};

export default CheckoutItemRow;
