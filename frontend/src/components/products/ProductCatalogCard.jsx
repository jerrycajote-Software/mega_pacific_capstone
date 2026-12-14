import React, { useRef } from 'react';
import { Box, Button, Card, CardMedia, Typography } from '@mui/material';
import { useLongPress } from '../../hooks/useLongPress';
import { getColorHex } from '../../constants/roofingSpecs';
import ProductProfileCadArtwork from './ProductProfileCadArtwork';
import {
  DEFAULT_SWATCH_NAMES,
  deriveProductCardPricing,
  formatCategoryAndSpec,
} from './productCardFormatting';

// Clean architectural steel catalog card supporting desktop hover quick-view and mobile long-press preview
const ProductCatalogCard = ({
  product,
  isPreviewActive = false,
  onNavigateToProduct,
  onHoverEnter,
  onHoverLeave,
  onMobileLongPress,
}) => {
  const cardRef = useRef(null);
  const lastTouchTimestampRef = useRef(0);

  const {
    discountPct,
    displayPrice,
    displayOrigPrice,
    hasDiscount,
    unitLabel,
    thicknessNote,
  } = deriveProductCardPricing(product);

  const productColors = Array.isArray(product?.colors) && product.colors.length > 0 ? product.colors : DEFAULT_SWATCH_NAMES;
  const visibleSwatches = productColors.slice(0, 5);
  const remainingColors = Math.max(0, productColors.length - visibleSwatches.length);
  const primaryImage = product?.imageUrls?.[0] || product?.imageUrl || '';

  const handleTriggerMobileLongPress = () => {
    if (onMobileLongPress) onMobileLongPress(product);
  };

  const { isPressing, longPressTriggeredRef, handlers: longPressHandlers } = useLongPress(
    handleTriggerMobileLongPress,
    { delay: 450, moveThreshold: 10, enabled: true }
  );

  const handleCardTouchStart = (event) => {
    lastTouchTimestampRef.current = Date.now();
    longPressHandlers.onTouchStart(event);
  };

  const handleCardMouseEnter = () => {
    if (Date.now() - lastTouchTimestampRef.current < 700) return;
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(hover: none)').matches) {
      return;
    }
    if (onHoverEnter && cardRef.current) onHoverEnter(product, cardRef.current);
  };

  const handleCardMouseLeave = () => {
    if (Date.now() - lastTouchTimestampRef.current < 700) return;
    if (onHoverLeave) onHoverLeave();
  };

  const handleOpenProductPage = () => {
    if (longPressTriggeredRef.current) return;
    if (onNavigateToProduct) onNavigateToProduct(product);
  };

  const handleSelectProductOptions = (event) => {
    event.stopPropagation();
    if (onNavigateToProduct) onNavigateToProduct(product);
  };

  return (
    <Card
      ref={cardRef}
      elevation={0}
      onClick={handleOpenProductPage}
      onMouseEnter={handleCardMouseEnter}
      onMouseLeave={handleCardMouseLeave}
      onTouchStart={handleCardTouchStart}
      onTouchMove={longPressHandlers.onTouchMove}
      onTouchEnd={longPressHandlers.onTouchEnd}
      onTouchCancel={longPressHandlers.onTouchCancel}
      onContextMenu={longPressHandlers.onContextMenu}
      sx={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        cursor: 'pointer',
        borderRadius: '12px',
        bgcolor: '#ffffff',
        border: '1px solid',
        borderColor: isPressing || isPreviewActive ? '#1e3a8a' : '#e2e8f0',
        boxShadow: 'none',
        overflow: 'hidden',
        userSelect: 'none',
        WebkitUserSelect: 'none',
        WebkitTouchCallout: 'none',
        transform: isPressing ? 'scale(0.985)' : isPreviewActive ? 'translateY(-2px)' : 'none',
        transition: 'transform 0.2s ease, border-color 0.2s ease',
        '@media (hover: hover)': {
          '&:hover': { transform: 'translateY(-2px)', borderColor: '#1e3a8a' },
        },
      }}
    >
      <Box
        sx={{
          position: 'relative',
          height: { xs: 148, sm: 172 },
          bgcolor: '#f1f5f9',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
          flexShrink: 0,
        }}
      >
        {primaryImage ? (
          <CardMedia
            component="img"
            image={primaryImage}
            alt={product?.name || 'Product'}
            draggable={false}
            sx={{
              objectFit: 'cover',
              width: '100%',
              height: '100%',
              transition: 'transform 0.35s ease',
              '@media (hover: hover)': { '&:hover': { transform: 'scale(1.03)' } },
            }}
          />
        ) : (
          <ProductProfileCadArtwork product={product} />
        )}

        {hasDiscount && (
          <Box
            sx={{
              position: 'absolute',
              top: 12,
              left: 12,
              px: '9px',
              py: '4px',
              borderRadius: '6px',
              bgcolor: '#b91c1c',
              color: '#ffffff',
              fontFamily: '"Inter", sans-serif',
              fontWeight: 700,
              fontSize: '11px',
              lineHeight: '14px',
            }}
          >
            Save {discountPct}%
          </Box>
        )}
      </Box>

      <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '12px', p: { xs: '14px', sm: '18px' } }}>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <Typography
            sx={{
              fontFamily: '"Inter", sans-serif',
              fontWeight: 500,
              fontSize: '12px',
              lineHeight: '16px',
              color: '#64748b',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {formatCategoryAndSpec(product)}
          </Typography>

          <Typography
            component="h3"
            title={product?.name}
            sx={{
              fontFamily: '"Montserrat", sans-serif',
              fontWeight: 700,
              fontSize: { xs: '15px', sm: '17px' },
              lineHeight: '22px',
              color: '#0f172a',
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
            }}
          >
            {product?.name}
          </Typography>
        </Box>

        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: '5px', minWidth: 0 }}>
            {visibleSwatches.map((colorName) => (
              <Box
                key={colorName}
                title={colorName}
                sx={{
                  width: 12,
                  height: 12,
                  borderRadius: '50%',
                  bgcolor: getColorHex(colorName),
                  border: '1px solid #cbd5e1',
                  flexShrink: 0,
                }}
              />
            ))}
            {remainingColors > 0 && (
              <Typography sx={{ fontFamily: '"Inter", sans-serif', fontWeight: 500, fontSize: '11px', color: '#64748b' }}>
                +{remainingColors}
              </Typography>
            )}
          </Box>

          <Typography sx={{ fontFamily: '"Inter", sans-serif', fontWeight: 600, fontSize: '12px', color: '#475569', flexShrink: 0 }}>
            ★ {product?.averageRating ? Number(product.averageRating).toFixed(1) : '0.0'} ({product?.reviewCount || 0})
          </Typography>
        </Box>

        <Box sx={{ height: '1px', width: '100%', bgcolor: '#f1f5f9', mt: 'auto' }} />

        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, flexWrap: { xs: 'wrap', sm: 'nowrap' } }}>
          <Box sx={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: '2px' }}>
            <Box sx={{ display: 'flex', alignItems: 'baseline', gap: '3px', flexWrap: 'wrap' }}>
              <Typography sx={{ fontFamily: '"Montserrat", sans-serif', fontWeight: 800, fontSize: { xs: '16px', sm: '18px' }, lineHeight: '22px', color: '#0f172a' }}>
                ₱{Number(displayPrice || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </Typography>
              <Typography sx={{ fontFamily: '"Inter", sans-serif', fontWeight: 500, fontSize: '12px', color: '#64748b' }}>
                {unitLabel}
              </Typography>
            </Box>

            {(hasDiscount || thicknessNote) && (
              <Typography sx={{ fontFamily: '"Inter", sans-serif', fontWeight: 400, fontSize: '11px', lineHeight: '15px', color: '#64748b' }}>
                {hasDiscount && (
                  <Box component="span" sx={{ textDecoration: 'line-through' }}>
                    ₱{Number(displayOrigPrice || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </Box>
                )}
                {hasDiscount && thicknessNote ? ' · ' : ''}
                {thicknessNote}
              </Typography>
            )}
          </Box>

          <Button
            onClick={handleSelectProductOptions}
            sx={{
              flexShrink: 0,
              background: 'none',
              bgcolor: '#1e3a8a',
              color: '#ffffff',
              px: { xs: '12px', sm: '16px' },
              py: '9px',
              borderRadius: '8px',
              fontFamily: '"Montserrat", sans-serif',
              fontWeight: 700,
              fontSize: { xs: '12px', sm: '13px' },
              lineHeight: '18px',
              textTransform: 'none',
              boxShadow: 'none',
              minWidth: 'auto',
              '&:hover': { background: 'none', bgcolor: '#172554', boxShadow: 'none' },
            }}
          >
            Select Options
          </Button>
        </Box>
      </Box>
    </Card>
  );
};

export default ProductCatalogCard;
