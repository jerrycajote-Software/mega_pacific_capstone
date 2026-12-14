import React from 'react';
import { Box, Button, Chip, Divider, Slider, Stack, Switch, Typography } from '@mui/material';
import { getRoofStructuralLayers } from '../../constants/roofStructureSpecs';
import { CUSTOMER_FONTS } from '../../config/customerThemeTokens';

// Docked tab inside the right sidebar for exploring internal framing, X-Ray mode, exploded assembly, and 7 structural layers
const StudioLayersTab = ({
  studioTheme,
  productName = '',
  layerVisibility = {},
  showSubstructure = true,
  xraySheets = false,
  explodeFactor = 0,
  onToggleLayerVisibility,
  onToggleSubstructure,
  onIsolateInternalStructure,
  onRestoreAllLayers,
  onFocusInternalCamera,
  onToggleXraySheets,
  onChangeExplodeFactor,
}) => {
  const structuralLayers = getRoofStructuralLayers(productName);
  const explodePercent = Math.round((Number(explodeFactor) || 0) * 100);

  const handleExplodeSliderChange = (_event, nextVal) => {
    const val = Array.isArray(nextVal) ? nextVal[0] : nextVal;
    onChangeExplodeFactor(val / 100);
  };

  return (
    <Stack spacing={2} sx={{ minWidth: 0, overflowX: 'hidden' }}>
      <Box>
        <Typography
          sx={{
            fontFamily: CUSTOMER_FONTS.heading,
            fontWeight: 800,
            fontSize: '0.74rem',
            textTransform: 'uppercase',
            letterSpacing: '0.05em',
            color: studioTheme.inkMuted,
            mb: 1,
          }}
        >
          Quick Framing Views
        </Typography>
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 0.9 }}>
          <Button
            size="small"
            onClick={onIsolateInternalStructure}
            sx={{
              py: 0.75,
              borderRadius: '8px',
              textTransform: 'none',
              fontFamily: CUSTOMER_FONTS.heading,
              fontWeight: 700,
              fontSize: '0.74rem',
              color: studioTheme.warningText,
              bgcolor: studioTheme.warningBg,
              border: `1px solid ${studioTheme.warningBorder}`,
            }}
          >
            Show Framing Only
          </Button>
          <Button
            size="small"
            onClick={onFocusInternalCamera}
            sx={{
              py: 0.75,
              borderRadius: '8px',
              textTransform: 'none',
              fontFamily: CUSTOMER_FONTS.heading,
              fontWeight: 700,
              fontSize: '0.74rem',
              color: studioTheme.accentText,
              bgcolor: studioTheme.accentTint,
              border: `1px solid ${studioTheme.accentBorder}`,
            }}
          >
            Look Inside Attic
          </Button>
          <Button
            size="small"
            onClick={onToggleSubstructure}
            sx={{
              py: 0.7,
              borderRadius: '8px',
              textTransform: 'none',
              fontFamily: CUSTOMER_FONTS.body,
              fontWeight: 700,
              fontSize: '0.74rem',
              color: studioTheme.inkPrimary,
              bgcolor: studioTheme.panelMutedBg,
              border: `1px solid ${studioTheme.borderStrong}`,
            }}
          >
            {showSubstructure ? 'Hide Timber Framing' : 'Show Timber Framing'}
          </Button>
          <Button
            size="small"
            onClick={onRestoreAllLayers}
            sx={{
              py: 0.7,
              borderRadius: '8px',
              textTransform: 'none',
              fontFamily: CUSTOMER_FONTS.body,
              fontWeight: 700,
              fontSize: '0.74rem',
              color: studioTheme.inkSecondary,
              bgcolor: studioTheme.panelMutedBg,
              border: `1px solid ${studioTheme.borderStrong}`,
            }}
          >
            Reset All Layers
          </Button>
        </Box>
      </Box>

      <Box
        sx={{
          p: 1.5,
          borderRadius: '10px',
          bgcolor: studioTheme.panelMutedBg,
          border: `1px solid ${studioTheme.border}`,
        }}
      >
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
          <Box>
            <Typography sx={{ fontWeight: 700, fontSize: '0.8rem', color: studioTheme.inkPrimary }}>
              See-Through Roof Mode
            </Typography>
            <Typography sx={{ fontSize: '0.72rem', color: studioTheme.inkMuted }}>
              See purlins &amp; trusses through installed sheets
            </Typography>
          </Box>
          <Switch
            size="small"
            checked={Boolean(xraySheets)}
            onChange={onToggleXraySheets}
            inputProps={{ 'aria-label': 'Toggle See-Through Roof Mode' }}
          />
        </Box>

        <Divider sx={{ borderColor: studioTheme.border, my: 1 }} />

        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography sx={{ fontWeight: 700, fontSize: '0.8rem', color: studioTheme.inkPrimary }}>
            Separate Roof Layers
          </Typography>
          <Typography sx={{ fontWeight: 800, fontSize: '0.78rem', color: studioTheme.accentText }}>
            {explodePercent}%
          </Typography>
        </Box>

        <Slider
          size="small"
          value={explodePercent}
          min={0}
          max={100}
          step={1}
          onChange={handleExplodeSliderChange}
          aria-label="Explode 3D Roof Assembly Slider"
          sx={{
            color: studioTheme.isLight ? '#1e3a8a' : '#38bdf8',
            py: 0.8,
          }}
        />

        <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
          <Typography sx={{ color: studioTheme.inkMuted, fontSize: '0.68rem' }}>
            Assembled (0%)
          </Typography>
          <Typography sx={{ color: studioTheme.inkMuted, fontSize: '0.68rem' }}>
            Separated (100%)
          </Typography>
        </Box>
      </Box>

      <Box>
        <Typography
          sx={{
            fontFamily: CUSTOMER_FONTS.heading,
            fontWeight: 800,
            fontSize: '0.74rem',
            textTransform: 'uppercase',
            letterSpacing: '0.05em',
            color: studioTheme.inkMuted,
            mb: 1,
          }}
        >
          Roof Assembly Layers ({structuralLayers.length})
        </Typography>
        <Stack spacing={0.75}>
          {structuralLayers.map((layer) => {
            const isVisible = layerVisibility?.[layer.id] !== false;
            return (
              <Box
                key={layer.id}
                onClick={() => onToggleLayerVisibility(layer.id)}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  px: 1.35,
                  py: 0.85,
                  borderRadius: '8px',
                  cursor: 'pointer',
                  bgcolor: isVisible ? studioTheme.panelBg : studioTheme.panelMutedBg,
                  border: `1px solid ${isVisible ? studioTheme.borderStrong : studioTheme.border}`,
                  opacity: isVisible ? 1 : 0.6,
                  transition: 'border-color 0.15s ease',
                  '&:hover': { borderColor: studioTheme.accentText },
                }}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: 0, flex: 1, pr: 1 }}>
                  <Box
                    sx={{
                      width: 9,
                      height: 9,
                      borderRadius: '50%',
                      bgcolor: layer.badgeColor,
                      flexShrink: 0,
                    }}
                  />
                  <Typography noWrap sx={{ fontWeight: 600, fontSize: '0.78rem', color: studioTheme.inkPrimary }}>
                    {layer.label}
                  </Typography>
                </Box>
                <Chip
                  label={isVisible ? 'Visible' : 'Hidden'}
                  size="small"
                  sx={{
                    height: 20,
                    fontSize: '0.66rem',
                    fontWeight: 700,
                    bgcolor: isVisible ? studioTheme.successBg : studioTheme.panelSubtleBg,
                    color: isVisible ? studioTheme.successText : studioTheme.inkMuted,
                  }}
                />
              </Box>
            );
          })}
        </Stack>
      </Box>
    </Stack>
  );
};

export default StudioLayersTab;
