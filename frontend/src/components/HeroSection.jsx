import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Button, Tooltip, Typography } from '@mui/material';
import { ROOFING_COLORS } from '../constants/roofingSpecs';
import { isPicoRib1220 } from '../services/roofModelRegistry';
import { buildProductOptions, getDefaultOption } from '../pages/customer/buildProductOptions';
import HeroStudioViewportPreview from './home/HeroStudioViewportPreview';

const FEATURED_COILS = ROOFING_COLORS.slice(0, 8);
const EXTRA_COIL_COUNT = Math.max(0, ROOFING_COLORS.length - FEATURED_COILS.length);

// Full-width architectural Navy Hero and 3D Roof Studio split stage
const HeroSection = ({
  availableProducts = [],
  onOpen3DCustomization,
  onBrowseAllProducts,
}) => {
  const navigate = useNavigate();
  const [selectedCoilName, setSelectedCoilName] = useState(FEATURED_COILS[0]?.name || 'Marshall Dark Gray');

  const estimatedPriceLabel = useMemo(() => {
    const picoProd = Array.isArray(availableProducts)
      ? availableProducts.find((p) => isPicoRib1220(p?.name) || String(p?.name || '').toLowerCase() === 'pico rib')
      : null;
    if (!picoProd) return '₱257.60 / meter';
    const defOpt = getDefaultOption(buildProductOptions(picoProd));
    const amount = Number(defOpt?.price ?? picoProd.price ?? 257.6);
    return `₱${amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} / meter`;
  }, [availableProducts]);

  const handleOpen3DCustomizer = () => {
    if (onOpen3DCustomization) {
      onOpen3DCustomization();
      return;
    }
    navigate('/3d-customization');
  };

  const handleBrowseAllRoofProfiles = () => {
    if (onBrowseAllProducts) {
      onBrowseAllProducts();
      return;
    }
    navigate('/products');
  };

  const handleSelectHeroCoilColor = (coilName) => {
    setSelectedCoilName(coilName);
  };

  return (
    <Box
      component="section"
      aria-label="Custom-Cut Metal Roofing and 3D Roof Customizer"
      sx={{
        width: '100%',
        bgcolor: '#0b1528',
        px: { xs: 2.5, sm: 4, lg: '80px' },
        py: { xs: 5, md: '64px' },
      }}
    >
      <Box
        sx={{
          maxWidth: 1280,
          mx: 'auto',
          display: 'grid',
          gridTemplateColumns: {
            xs: '1fr',
            lg: 'minmax(0, 568px) minmax(0, 656px)',
          },
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: { xs: 4, lg: '56px' },
        }}
      >
        {/* Left Column: Value Proposition, Primary Actions, and Real Coil Swatches */}
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
            <Typography
              component="h1"
              sx={{
                fontFamily: '"Roboto", sans-serif',
                fontWeight: 800,
                fontSize: { xs: '1.9rem', sm: '2.35rem', md: '44px' },
                lineHeight: { xs: 1.2, md: '52px' },
                letterSpacing: '-1.1px',
                color: '#ffffff',
              }}
            >
              Custom-Cut Metal Roofing, Previewed on Your House in 3D
            </Typography>

            <Typography
              sx={{
                fontFamily: '"Roboto", sans-serif',
                fontWeight: 400,
                fontSize: { xs: '0.95rem', md: '16px' },
                lineHeight: '26px',
                color: '#cbd5e1',
              }}
            >
              Compare 7 steel roof profiles across 6 house layouts, test 14 pre-painted coil colors in 360°, and order exact cut lengths from 0.5m to 21m for store pick-up in Imus, Cavite or direct site delivery.
            </Typography>
          </Box>

          <Box sx={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
            <Button
              onClick={handleOpen3DCustomizer}
              sx={{
                background: 'none',
                bgcolor: '#2563eb',
                color: '#ffffff',
                px: '26px',
                py: '14px',
                borderRadius: '8px',
                fontFamily: '"Roboto", sans-serif',
                fontWeight: 700,
                fontSize: '14px',
                lineHeight: '20px',
                textTransform: 'none',
                boxShadow: 'none',
                '&:hover': {
                  background: 'none',
                  bgcolor: '#1d4ed8',
                  boxShadow: 'none',
                },
              }}
            >
              Open 3D Roof Customizer
            </Button>

            <Button
              variant="outlined"
              onClick={handleBrowseAllRoofProfiles}
              sx={{
                bgcolor: 'transparent',
                color: '#ffffff',
                border: '1px solid #334155',
                px: '24px',
                py: '14px',
                borderRadius: '8px',
                fontFamily: '"Roboto", sans-serif',
                fontWeight: 700,
                fontSize: '14px',
                lineHeight: '20px',
                textTransform: 'none',
                boxShadow: 'none',
                '&:hover': {
                  bgcolor: 'rgba(255, 255, 255, 0.06)',
                  borderColor: '#60a5fa',
                  color: '#ffffff',
                  boxShadow: 'none',
                },
              }}
            >
              Browse All Roof Profiles
            </Button>
          </Box>

          <Box
            sx={{
              pt: '20px',
              borderTop: '1px solid #334155',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
            }}
          >
            <Typography
              sx={{
                fontFamily: '"Roboto", sans-serif',
                fontWeight: 500,
                fontSize: '12px',
                lineHeight: '16px',
                color: '#cbd5e1',
              }}
            >
              In-stock pre-painted steel coils · 0.35mm, 0.40mm, 0.50mm, and 0.60mm gauges
            </Typography>

            <Box sx={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              {FEATURED_COILS.map((coil) => {
                const isSelected = selectedCoilName === coil.name;
                return (
                  <Tooltip key={coil.name} title={coil.name} arrow>
                    <Box
                      component="button"
                      type="button"
                      aria-label={`Select ${coil.name} coil color preview`}
                      aria-pressed={isSelected}
                      onClick={() => handleSelectHeroCoilColor(coil.name)}
                      sx={{
                        width: 26,
                        height: 26,
                        p: 0,
                        borderRadius: '6px',
                        bgcolor: coil.hex,
                        border: isSelected ? '2px solid #60a5fa' : '1px solid #475569',
                        cursor: 'pointer',
                        transition: 'transform 0.15s ease, border-color 0.15s ease',
                        '&:hover': {
                          transform: 'translateY(-1px)',
                          borderColor: '#93c5fd',
                        },
                      }}
                    />
                  </Tooltip>
                );
              })}

              {EXTRA_COIL_COUNT > 0 && (
                <Box
                  component="button"
                  type="button"
                  onClick={handleOpen3DCustomizer}
                  sx={{
                    border: 'none',
                    bgcolor: 'transparent',
                    p: 0,
                    cursor: 'pointer',
                    fontFamily: '"Roboto", sans-serif',
                    fontWeight: 600,
                    fontSize: '12px',
                    color: '#93c5fd',
                    textDecoration: 'none',
                    '&:hover': { color: '#bfdbfe', textDecoration: 'none' },
                  }}
                >
                  +{EXTRA_COIL_COUNT} more colors
                </Box>
              )}
            </Box>
          </Box>
        </Box>

        {/* Right Column: Live 3D Roof Studio Preview Stage */}
        <HeroStudioViewportPreview
          activeColorName={selectedCoilName}
          estimatedPriceLabel={estimatedPriceLabel}
          onOpen3DCustomizer={handleOpen3DCustomizer}
        />
      </Box>
    </Box>
  );
};

export default HeroSection;
