import React, { useState, useEffect } from 'react';
import {
  Box,
  Button,
  IconButton,
  InputBase,
  Stack,
  Tab,
  Tabs,
  Tooltip,
  Typography,
} from '@mui/material';
import { Minus, Plus } from 'lucide-react';
import StudioLayersTab from './StudioLayersTab';
import { getColorHex } from '../../constants/roofingSpecs';
import { isCoilInStock } from '../../utils/coilAvailability';
import { CUSTOMER_FONTS } from '../../config/customerThemeTokens';

// Docked right configurator panel (Option A) separating controls from the 3D canvas
const StudioInspectorSidebar = ({
  studioTheme,
  houseArchitectures = [],
  houseSectionLabel = 'House Model',
  showHouseCount = true,
  houseCardSubtext = null,
  selectedHouseId,
  onSelectHouseModel,
  availableRoofs = [],
  showRoofSelector = true,
  selectedRoofId,
  onSelectRoofType,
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
  primaryActionLabel = 'View Product Page',
  onPrimaryAction = null,
  showPrimaryAction = null,
  onNavigateToSelectedRoofProduct,
  layerVisibility,
  showSubstructure,
  xraySheets,
  explodeFactor,
  onToggleLayerVisibility,
  onToggleSubstructure,
  onIsolateInternalStructure,
  onRestoreAllLayers,
  onFocusInternalCamera,
  onToggleXraySheets,
  onChangeExplodeFactor,
}) => {
  const [activeTab, setActiveTab] = useState('customize');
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

  const handleSheetInputChange = (event) => {
    const digitsOnly = event.target.value.replace(/[^0-9]/g, '');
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
    if (Number.isNaN(parsed) || parsed < 1) return;
    onSetSheetQuantity?.(Math.max(1, Math.min(maxSheets, parsed)));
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
      component="aside"
      sx={{
        width: { xs: '100%', md: 360, lg: 390 },
        maxHeight: { xs: '48vh', md: '100%' },
        flexShrink: 0,
        bgcolor: studioTheme.panelBg,
        borderLeft: { xs: 'none', md: `1px solid ${studioTheme.border}` },
        borderTop: { xs: `1px solid ${studioTheme.border}`, md: 'none' },
        display: 'flex',
        flexDirection: 'column',
        minHeight: 0,
        minWidth: 0,
        overflowX: 'hidden',
        zIndex: 15,
      }}
    >
      <Box sx={{ borderBottom: `1px solid ${studioTheme.border}`, bgcolor: studioTheme.panelMutedBg }}>
        <Tabs
          value={activeTab}
          onChange={(_e, nextTab) => setActiveTab(nextTab)}
          variant="fullWidth"
          sx={{
            minHeight: 44,
            '& .MuiTabs-indicator': {
              bgcolor: studioTheme.isLight ? '#1e3a8a' : '#60a5fa',
              height: 2.5,
            },
          }}
        >
          <Tab
            value="customize"
            label="1. Customize Roof"
            sx={{
              minHeight: 44,
              textTransform: 'none',
              fontFamily: CUSTOMER_FONTS.heading,
              fontWeight: 700,
              fontSize: '0.8rem',
              color: studioTheme.inkMuted,
              '&.Mui-selected': {
                color: studioTheme.accentText,
                bgcolor: studioTheme.panelBg,
              },
            }}
          />
          <Tab
            value="layers"
            label="2. Layers & Framing"
            sx={{
              minHeight: 44,
              textTransform: 'none',
              fontFamily: CUSTOMER_FONTS.heading,
              fontWeight: 700,
              fontSize: '0.8rem',
              color: studioTheme.inkMuted,
              '&.Mui-selected': {
                color: studioTheme.accentText,
                bgcolor: studioTheme.panelBg,
              },
            }}
          />
        </Tabs>
      </Box>

      <Box sx={{ flex: 1, overflowY: 'auto', overflowX: 'hidden', minWidth: 0, p: { xs: 2, sm: 2.25 } }}>
        {activeTab === 'customize' ? (
          <Stack spacing={2.25}>
            <Box>
              <Typography
                sx={{
                  fontFamily: CUSTOMER_FONTS.heading,
                  fontWeight: 800,
                  fontSize: '0.73rem',
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                  color: studioTheme.inkMuted,
                  mb: 1,
                }}
              >
                {houseSectionLabel}
                {showHouseCount ? ` (${houseArchitectures.length})` : ''}
              </Typography>
              <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 0.9 }}>
                {houseArchitectures.map((house) => {
                  const isSelected = house.id === selectedHouseId;
                  const subtext =
                    typeof houseCardSubtext === 'function'
                      ? houseCardSubtext(house)
                      : String(house.floorArea || '').split('(')[0].trim();
                  return (
                    <Box
                      key={house.id}
                      component="button"
                      type="button"
                      onClick={() => onSelectHouseModel(house.id)}
                      sx={{
                        width: '100%',
                        minWidth: 0,
                        overflow: 'hidden',
                        p: '9px 11px',
                        borderRadius: '8px',
                        border: '1px solid',
                        borderColor: isSelected ? studioTheme.accentText : studioTheme.border,
                        bgcolor: isSelected ? studioTheme.accentTint : studioTheme.panelBg,
                        textAlign: 'left',
                        cursor: 'pointer',
                        transition: 'border-color 0.15s ease, background-color 0.15s ease',
                        '&:hover': { borderColor: studioTheme.accentText },
                      }}
                    >
                      <Typography
                        noWrap
                        sx={{
                          fontFamily: CUSTOMER_FONTS.body,
                          fontWeight: 700,
                          fontSize: '0.77rem',
                          color: isSelected ? studioTheme.accentText : studioTheme.inkPrimary,
                        }}
                      >
                        {house.shortLabel}
                      </Typography>
                      <Typography
                        noWrap
                        sx={{
                          fontFamily: CUSTOMER_FONTS.body,
                          fontSize: '0.68rem',
                          color: studioTheme.inkMuted,
                          mt: 0.2,
                        }}
                      >
                        {subtext}
                      </Typography>
                    </Box>
                  );
                })}
              </Box>
            </Box>

            {showRoofSelector && availableRoofs.length > 0 && (
              <Box>
                <Typography
                  sx={{
                    fontFamily: CUSTOMER_FONTS.heading,
                    fontWeight: 800,
                    fontSize: '0.73rem',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                    color: studioTheme.inkMuted,
                    mb: 1,
                  }}
                >
                  Roofing Profile
                </Typography>
                <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 0.9 }}>
                  {availableRoofs.map((roof) => {
                    const isSelected = roof.id === selectedRoofId;
                    return (
                      <Box
                        key={roof.id}
                        component="button"
                        type="button"
                        onClick={() => onSelectRoofType(roof.id)}
                        sx={{
                          width: '100%',
                          minWidth: 0,
                          overflow: 'hidden',
                          p: '9px 11px',
                          borderRadius: '8px',
                          border: '1px solid',
                          borderColor: isSelected ? studioTheme.accentText : studioTheme.border,
                          bgcolor: isSelected ? studioTheme.accentTint : studioTheme.panelBg,
                          textAlign: 'left',
                          cursor: 'pointer',
                          transition: 'border-color 0.15s ease, background-color 0.15s ease',
                          '&:hover': { borderColor: studioTheme.accentText },
                        }}
                      >
                        <Typography
                          noWrap
                          sx={{
                            fontFamily: CUSTOMER_FONTS.body,
                            fontWeight: 700,
                            fontSize: '0.78rem',
                            color: isSelected ? studioTheme.accentText : studioTheme.inkPrimary,
                          }}
                        >
                          {roof.name}
                        </Typography>
                        <Typography
                          sx={{
                            fontFamily: CUSTOMER_FONTS.body,
                            fontSize: '0.68rem',
                            lineHeight: 1.35,
                            color: studioTheme.inkMuted,
                            mt: 0.25,
                            display: '-webkit-box',
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: 'vertical',
                            overflow: 'hidden',
                          }}
                        >
                          {roof.profileTagline}
                        </Typography>
                      </Box>
                    );
                  })}
                </Box>
              </Box>
            )}

            <Box>
              <Typography
                sx={{
                  fontFamily: CUSTOMER_FONTS.heading,
                  fontWeight: 800,
                  fontSize: '0.73rem',
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                  color: studioTheme.inkMuted,
                  mb: 1,
                }}
              >
                Steel Thickness &amp; Sheets
              </Typography>
              <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 0.75, mb: 1.25 }}>
                {availableThicknesses.map((thick) => {
                  const isSelected = currentThickness.toLowerCase().trim() === thick.toLowerCase().trim();
                  return (
                    <Button
                      key={thick}
                      size="small"
                      onClick={() => onSelectRoofThickness(thick)}
                      sx={{
                        minWidth: 0,
                        py: 0.65,
                        borderRadius: '8px',
                        textTransform: 'none',
                        fontFamily: CUSTOMER_FONTS.body,
                        fontWeight: 700,
                        fontSize: '0.76rem',
                        bgcolor: isSelected ? '#1e3a8a' : studioTheme.panelMutedBg,
                        color: isSelected ? '#ffffff' : studioTheme.inkSecondary,
                        border: `1px solid ${isSelected ? '#1e3a8a' : studioTheme.borderStrong}`,
                        '&:hover': {
                          bgcolor: isSelected ? '#172554' : studioTheme.accentTint,
                        },
                      }}
                    >
                      {thick}
                    </Button>
                  );
                })}
              </Box>

              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
                <Box
                  sx={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    borderRadius: '8px',
                    border: `1px solid ${studioTheme.borderStrong}`,
                    bgcolor: studioTheme.panelMutedBg,
                    px: 0.5,
                  }}
                >
                  <IconButton
                    size="small"
                    onClick={onDecreaseSheets}
                    disabled={currentQty <= 1}
                    aria-label="Decrease sheet quantity"
                    sx={{ color: studioTheme.inkPrimary }}
                  >
                    <Minus size={14} />
                  </IconButton>
                  <InputBase
                    value={displayedSheetText}
                    onFocus={() => setDraftSheetInput(String(currentQty))}
                    onChange={handleSheetInputChange}
                    onBlur={handleSheetInputBlur}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') e.currentTarget.blur();
                    }}
                    inputProps={{
                      inputMode: 'numeric',
                      'aria-label': 'Sheet quantity',
                      style: {
                        textAlign: 'center',
                        color: studioTheme.inkPrimary,
                        fontWeight: 800,
                        fontSize: '0.86rem',
                        width: 40,
                      },
                    }}
                  />
                  <IconButton
                    size="small"
                    onClick={onIncreaseSheets}
                    disabled={currentQty >= maxSheets}
                    aria-label="Increase sheet quantity"
                    sx={{ color: studioTheme.inkPrimary }}
                  >
                    <Plus size={14} />
                  </IconButton>
                </Box>

                {currentQty < maxSheets && onSelectFullRoof ? (
                  <Button
                    size="small"
                    onClick={onSelectFullRoof}
                    sx={{
                      borderRadius: '8px',
                      px: 1.5,
                      py: 0.6,
                      textTransform: 'none',
                      fontFamily: CUSTOMER_FONTS.heading,
                      fontWeight: 700,
                      fontSize: '0.75rem',
                      bgcolor: studioTheme.accentTint,
                      color: studioTheme.accentText,
                      border: `1px solid ${studioTheme.accentBorder}`,
                    }}
                  >
                    Full Roof ({maxSheets})
                  </Button>
                ) : (
                  <Typography sx={{ fontSize: '0.75rem', fontWeight: 700, color: studioTheme.successText }}>
                    Full Coverage ({maxSheets} sheets)
                  </Typography>
                )}
              </Box>
            </Box>

            <Box>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                <Typography
                  sx={{
                    fontFamily: CUSTOMER_FONTS.heading,
                    fontWeight: 800,
                    fontSize: '0.73rem',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                    color: studioTheme.inkMuted,
                  }}
                >
                  Roof Color
                </Typography>
                <Typography sx={{ fontSize: '0.78rem', fontWeight: 700, color: studioTheme.inkPrimary }}>
                  {currentColor}
                </Typography>
              </Box>

              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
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
                      title={inStock ? `${colorName} (In stock)` : `${colorName} (Out of stock)`}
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
                          width: 30,
                          height: 30,
                          borderRadius: '50%',
                          bgcolor: hex,
                          border: isSelected
                            ? '3px solid #2563eb'
                            : `1.5px solid ${studioTheme.borderStrong}`,
                          boxShadow: isSelected ? '0 0 0 2px rgba(37, 99, 235, 0.28)' : 'none',
                          opacity: inStock ? 1 : 0.32,
                          cursor: inStock ? 'pointer' : 'not-allowed',
                          position: 'relative',
                          overflow: 'hidden',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          transition: 'transform 0.15s ease',
                          '&:hover': { transform: inStock ? 'scale(1.12)' : 'none' },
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
                              boxShadow: '0 1px 2px rgba(0,0,0,0.5)',
                            }}
                          />
                        )}
                      </Box>
                    </Tooltip>
                  );
                })}
              </Box>

              {activeOutOfStockNotice && (
                <Typography sx={{ color: studioTheme.dangerText, fontSize: '0.73rem', fontWeight: 700, mt: 0.75 }}>
                  {activeOutOfStockNotice}
                </Typography>
              )}
            </Box>
          </Stack>
        ) : (
          <StudioLayersTab
            studioTheme={studioTheme}
            productName={activeRoofProduct?.name || ''}
            layerVisibility={layerVisibility}
            showSubstructure={showSubstructure}
            xraySheets={xraySheets}
            explodeFactor={explodeFactor}
            onToggleLayerVisibility={onToggleLayerVisibility}
            onToggleSubstructure={onToggleSubstructure}
            onIsolateInternalStructure={onIsolateInternalStructure}
            onRestoreAllLayers={onRestoreAllLayers}
            onFocusInternalCamera={onFocusInternalCamera}
            onToggleXraySheets={onToggleXraySheets}
            onChangeExplodeFactor={onChangeExplodeFactor}
          />
        )}
      </Box>

      <Box
        sx={{
          p: { xs: 1.75, sm: 2.25 },
          borderTop: `1px solid ${studioTheme.border}`,
          bgcolor: studioTheme.panelMutedBg,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 1.5,
        }}
      >
        {estimatedPriceData && (
          <Box>
            <Typography
              sx={{
                fontFamily: CUSTOMER_FONTS.body,
                color: studioTheme.inkMuted,
                fontWeight: 700,
                fontSize: '0.7rem',
                textTransform: 'uppercase',
              }}
            >
              Estimated ({currentQty} {currentQty === 1 ? 'sheet' : 'sheets'}
              {estimatedPriceData.isPerMeter ? ` × ${estimatedPriceData.cutLength}m` : ''})
            </Typography>
            <Typography
              sx={{
                fontFamily: CUSTOMER_FONTS.heading,
                color: studioTheme.priceColor,
                fontWeight: 900,
                fontSize: '1.15rem',
                lineHeight: 1.25,
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              ₱{estimatedPriceData.totalEstimatedPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </Typography>
          </Box>
        )}

        {(showPrimaryAction ?? Boolean(activeRoofProduct?.id || onPrimaryAction)) && (
          <Button
            variant="contained"
            onClick={onPrimaryAction || onNavigateToSelectedRoofProduct}
            sx={{
              background: 'none',
              bgcolor: '#1e3a8a',
              color: '#ffffff',
              fontFamily: CUSTOMER_FONTS.heading,
              fontWeight: 700,
              borderRadius: '8px',
              px: 2.5,
              minHeight: 42,
              textTransform: 'none',
              fontSize: '0.84rem',
              whiteSpace: 'nowrap',
              boxShadow: 'none',
              ml: 'auto',
              '&:hover': {
                background: 'none',
                bgcolor: '#172554',
                boxShadow: 'none',
              },
            }}
          >
            {primaryActionLabel}
          </Button>
        )}
      </Box>
    </Box>
  );
};

export default StudioInspectorSidebar;
