import React, { useState, useEffect } from 'react';
import { Box, Typography, Button, IconButton, Tooltip, Stack, InputBase } from '@mui/material';
import { getColorHex } from '../../constants/roofingSpecs';
import { isCoilInStock } from '../../utils/coilAvailability';

// Bottom customizer bar for thickness, direct sheet input, stock-checked colors, live price estimate, and product link
const StudioCustomizerFooter = ({
  availableThicknesses = [],
  currentThickness,
  onSelectRoofThickness,
  currentQty,
  maxSheets = 999,
  onIncreaseSheets,
  onDecreaseSheets,
  onSetSheetQuantity,
  onSelectFullRoof,
  colorList = [],
  currentColor,
  onSelectRoofColor,
  coilInventory = [],
  activeRoofProduct,
  estimatedPriceData = null,
  onNavigateToSelectedRoofProduct,
}) => {
  const [draftSheetInput, setDraftSheetInput] = useState(null);
  const [outOfStockNoticeState, setOutOfStockNoticeState] = useState(null);

  const displayedSheetText = draftSheetInput !== null ? draftSheetInput : String(currentQty);
  const activeOutOfStockNotice =
    outOfStockNoticeState && outOfStockNoticeState.thickness === currentThickness
      ? outOfStockNoticeState.message
      : '';

  useEffect(() => {
    if (!outOfStockNoticeState) return undefined;
    const timer = setTimeout(() => setOutOfStockNoticeState(null), 3500);
    return () => clearTimeout(timer);
  }, [outOfStockNoticeState]);

  const handleSheetInputFocus = () => {
    setDraftSheetInput(String(currentQty));
  };

  const handleSheetInputChange = (e) => {
    const digitsOnly = e.target.value.replace(/[^0-9]/g, '');
    setDraftSheetInput(digitsOnly);
    if (!digitsOnly) return;
    const parsed = parseInt(digitsOnly, 10);
    if (!Number.isNaN(parsed) && parsed >= 1 && onSetSheetQuantity) {
      onSetSheetQuantity(Math.min(maxSheets, parsed));
    }
  };

  const handleSheetInputBlur = () => {
    const parsed = parseInt(draftSheetInput ?? '', 10);
    setDraftSheetInput(null);
    if (Number.isNaN(parsed) || parsed < 1) {
      return;
    }
    const clamped = Math.max(1, Math.min(maxSheets, parsed));
    if (onSetSheetQuantity) {
      onSetSheetQuantity(clamped);
    }
  };

  const handleSheetInputKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.currentTarget.blur();
    }
  };

  const handleColorSwatchSelect = (colorName, inStock) => {
    if (!inStock) {
      setOutOfStockNoticeState({
        thickness: currentThickness,
        message: `${colorName} is currently out of stock for ${currentThickness}.`,
      });
      return;
    }
    setOutOfStockNoticeState(null);
    onSelectRoofColor(colorName);
  };

  return (
    <Box
      sx={{
        p: { xs: 1.4, md: 2 },
        bgcolor: 'rgba(15, 23, 42, 0.98)',
        borderTop: '1px solid rgba(255, 255, 255, 0.08)',
        display: 'flex',
        flexDirection: { xs: 'column', lg: 'row' },
        alignItems: { xs: 'stretch', lg: 'center' },
        justifyContent: 'space-between',
        gap: { xs: 1.4, md: 2 },
        zIndex: 10,
      }}
    >
      {/* Controls: Thickness, Direct Sheet Input & Coil-Validated Color Swatches */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 1.5, md: 2.5 }, flexWrap: 'wrap' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.9, flexWrap: 'wrap' }}>
          <Typography variant="caption" sx={{ color: '#94a3b8', fontWeight: 700, textTransform: 'uppercase' }}>
            Thickness:
          </Typography>
          <Stack direction="row" spacing={0.6}>
            {availableThicknesses.map((thick) => {
              const isThickSelected = currentThickness.toLowerCase().trim() === thick.toLowerCase().trim();
              return (
                <Button
                  key={thick}
                  size="small"
                  onClick={() => onSelectRoofThickness(thick)}
                  sx={{
                    py: 0.35,
                    px: 1,
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    borderRadius: '6px',
                    minWidth: 0,
                    textTransform: 'none',
                    color: isThickSelected ? '#ffffff' : '#94a3b8',
                    bgcolor: isThickSelected ? '#1e3a8a' : 'rgba(30, 41, 59, 0.8)',
                    border: '1px solid',
                    borderColor: isThickSelected ? '#60a5fa' : 'rgba(255, 255, 255, 0.1)',
                    '&:hover': {
                      bgcolor: isThickSelected ? '#172554' : 'rgba(51, 65, 85, 0.8)',
                    },
                  }}
                >
                  {thick}
                </Button>
              );
            })}
          </Stack>
        </Box>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Typography variant="caption" sx={{ color: '#94a3b8', fontWeight: 700, textTransform: 'uppercase' }}>
            Sheets:
          </Typography>
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              bgcolor: 'rgba(30, 41, 59, 0.8)',
              borderRadius: '8px',
              border: '1px solid rgba(255, 255, 255, 0.14)',
            }}
          >
            <IconButton
              size="small"
              onClick={onDecreaseSheets}
              disabled={currentQty <= 1}
              aria-label="Decrease sheet quantity"
              sx={{ color: '#e2e8f0', p: 0.6 }}
            >
              <i className="fi fi-rr-minus" style={{ fontSize: '11px' }}></i>
            </IconButton>
            <InputBase
              value={displayedSheetText}
              onFocus={handleSheetInputFocus}
              onChange={handleSheetInputChange}
              onBlur={handleSheetInputBlur}
              onKeyDown={handleSheetInputKeyDown}
              inputProps={{
                inputMode: 'numeric',
                'aria-label': 'Sheet quantity',
                style: {
                  textAlign: 'center',
                  color: '#ffffff',
                  fontWeight: 800,
                  fontSize: '0.84rem',
                  width: 36,
                  padding: '2px 0',
                },
              }}
            />
            <IconButton
              size="small"
              onClick={onIncreaseSheets}
              disabled={currentQty >= maxSheets}
              aria-label="Increase sheet quantity"
              sx={{ color: '#e2e8f0', p: 0.6 }}
            >
              <i className="fi fi-rr-plus" style={{ fontSize: '11px' }}></i>
            </IconButton>
          </Box>
          {currentQty < maxSheets && onSelectFullRoof && (
            <Button
              size="small"
              onClick={onSelectFullRoof}
              sx={{
                color: '#bfdbfe',
                bgcolor: 'rgba(30, 58, 138, 0.35)',
                border: '1px solid rgba(96, 165, 250, 0.4)',
                borderRadius: '6px',
                px: 1,
                py: 0.25,
                minWidth: 0,
                fontSize: '0.7rem',
                fontWeight: 700,
                textTransform: 'none',
                '&:hover': { bgcolor: 'rgba(30, 58, 138, 0.55)' },
              }}
            >
              Full ({maxSheets})
            </Button>
          )}
        </Box>

        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.4 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.1, flexWrap: 'wrap' }}>
            <Typography variant="caption" sx={{ color: '#94a3b8', fontWeight: 700, textTransform: 'uppercase' }}>
              Color: <span style={{ color: '#ffffff', textTransform: 'none', fontWeight: 800 }}>{currentColor}</span>
            </Typography>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8, flexWrap: 'wrap' }}>
              {colorList.map((colorName) => {
                const hex = getColorHex(colorName);
                const isSelected = currentColor.toLowerCase().trim() === colorName.toLowerCase().trim();
                const inStock =
                  !coilInventory ||
                  coilInventory.length === 0 ||
                  isCoilInStock(coilInventory, currentThickness, colorName);

                return (
                  <Tooltip
                    key={colorName}
                    title={
                      inStock
                        ? `${colorName} (In stock for ${currentThickness})`
                        : `${colorName} (Out of stock for ${currentThickness})`
                    }
                    arrow
                    placement="top"
                  >
                    <Box
                      role="button"
                      tabIndex={0}
                      aria-label={inStock ? `Select color ${colorName}` : `${colorName} out of stock`}
                      onClick={() => handleColorSwatchSelect(colorName, inStock)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleColorSwatchSelect(colorName, inStock);
                        }
                      }}
                      sx={{
                        width: 28,
                        height: 28,
                        borderRadius: '50%',
                        bgcolor: hex,
                        border: isSelected ? '3px solid #2563eb' : '2px solid rgba(255, 255, 255, 0.25)',
                        boxShadow: isSelected
                          ? '0 0 0 2px rgba(37,99,235,0.4), 0 2px 8px rgba(0,0,0,0.4)'
                          : 'none',
                        opacity: inStock ? 1 : 0.3,
                        cursor: inStock ? 'pointer' : 'not-allowed',
                        flexShrink: 0,
                        transform: isSelected ? 'scale(1.15)' : 'scale(1)',
                        transition: 'all 0.15s ease',
                        position: 'relative',
                        overflow: 'hidden',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        '&:hover': {
                          transform: inStock ? 'scale(1.15)' : 'none',
                        },
                      }}
                    >
                      {!inStock && (
                        <Box
                          sx={{
                            position: 'absolute',
                            width: '140%',
                            height: '2px',
                            bgcolor: '#ef4444',
                            transform: 'rotate(-45deg)',
                            boxShadow: '0 0 2px rgba(0,0,0,0.6)',
                          }}
                        />
                      )}
                      {isSelected && inStock && (
                        <Box
                          sx={{
                            width: 7,
                            height: 7,
                            borderRadius: '50%',
                            bgcolor: '#ffffff',
                            boxShadow: '0 1px 2px rgba(0,0,0,0.6)',
                          }}
                        />
                      )}
                    </Box>
                  </Tooltip>
                );
              })}
            </Box>
          </Box>
          {activeOutOfStockNotice && (
            <Typography variant="caption" sx={{ color: '#fca5a5', fontSize: '0.7rem', fontWeight: 700 }}>
              {activeOutOfStockNotice}
            </Typography>
          )}
        </Box>
      </Box>

      {/* Live Estimated Price & Primary Action */}
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: { xs: 'space-between', lg: 'flex-end' },
          gap: 2,
          flexWrap: 'wrap',
        }}
      >
        {estimatedPriceData && (
          <Box sx={{ textAlign: { xs: 'left', lg: 'right' } }}>
            <Typography variant="caption" sx={{ color: '#94a3b8', display: 'block', fontWeight: 700, fontSize: '0.68rem', textTransform: 'uppercase' }}>
              Estimated Total ({currentQty} {currentQty === 1 ? 'sheet' : 'sheets'}
              {estimatedPriceData.isPerMeter ? ` × ${estimatedPriceData.cutLength}m` : ''})
            </Typography>
            <Typography variant="subtitle1" sx={{ fontFamily: '"Montserrat", sans-serif', color: '#93c5fd', fontWeight: 800, lineHeight: 1.2, fontVariantNumeric: 'tabular-nums' }}>
              ₱{estimatedPriceData.totalEstimatedPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </Typography>
          </Box>
        )}

        {activeRoofProduct?.id && (
          <Button
            variant="contained"
            color="primary"
            onClick={onNavigateToSelectedRoofProduct}
            sx={{
              background: 'none',
              bgcolor: '#1e3a8a',
              fontFamily: '"Montserrat", sans-serif',
              fontWeight: 700,
              borderRadius: '8px',
              px: 3,
              minHeight: 42,
              textTransform: 'none',
              fontSize: '0.88rem',
              whiteSpace: 'nowrap',
              boxShadow: 'none',
              '&:hover': {
                background: 'none',
                bgcolor: '#172554',
                boxShadow: 'none',
              },
            }}
          >
            View Product Page
          </Button>
        )}
      </Box>
    </Box>
  );
};

export default StudioCustomizerFooter;
