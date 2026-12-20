import React from 'react';
import { Box, Typography } from '@mui/material';

// Architectural 3D Roof Studio preview stage displayed on the right side of the Customer Hero
const HeroStudioViewportPreview = ({
  activeColorName = 'Marshall Dark Gray',
  estimatedPriceLabel = '₱257.60 / meter',
  onOpen3DCustomizer,
}) => {
  const hudMetrics = [
    { label: 'Active Color', value: activeColorName },
    { label: 'Roof Coverage', value: '63 sqm (9m × 7m)' },
    { label: 'Required Sheets', value: '18 pcs · 4.2m Cut' },
    { label: 'Est. Sheet Price', value: estimatedPriceLabel },
  ];

  const handleOpenViewportStudio = () => {
    if (onOpen3DCustomizer) {
      onOpen3DCustomizer(activeColorName);
    }
  };

  return (
    <Box
      onClick={handleOpenViewportStudio}
      role="button"
      tabIndex={0}
      aria-label="Open 3D Roof Customizer preview for Typical 2-Storey House"
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          handleOpenViewportStudio();
        }
      }}
      sx={{
        width: '100%',
        maxWidth: 656,
        borderRadius: '16px',
        overflow: 'hidden',
        bgcolor: '#0f172a',
        border: '1px solid #334155',
        cursor: 'pointer',
        transition: 'border-color 0.2s ease, transform 0.2s ease',
        '&:hover': {
          borderColor: '#60a5fa',
          transform: 'translateY(-2px)',
        },
        '&:focus-visible': {
          outline: '2px solid #60a5fa',
          outlineOffset: 2,
        },
      }}
    >
      {/* Viewport Header */}
      <Box
        sx={{
          bgcolor: '#131e33',
          borderBottom: '1px solid #334155',
          px: '20px',
          py: '13px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 1.5,
          flexWrap: 'wrap',
        }}
      >
        <Typography
          sx={{
            fontFamily: '"Roboto", sans-serif',
            fontWeight: 600,
            fontSize: '12px',
            color: '#ffffff',
          }}
        >
          3D Roof Studio · Typical 2-Storey House (8m × 6m)
        </Typography>
        <Typography
          sx={{
            fontFamily: '"Roboto", sans-serif',
            fontWeight: 500,
            fontSize: '12px',
            color: '#93c5fd',
          }}
        >
          360° Orbit · Framing Cutaway
        </Typography>
      </Box>

      {/* Isometric 3D House & Truss Vector Canvas */}
      <Box
        sx={{
          position: 'relative',
          width: '100%',
          aspectRatio: '656 / 292',
          bgcolor: '#0f172a',
          overflow: 'hidden',
        }}
      >
        <Box
          component="img"
          src="/assets/figma-home/hero-isometric-3d-house.svg"
          alt="Isometric 2-storey house with Pico Rib 1220 metal roofing and steel rafters cutaway"
          draggable={false}
          sx={{
            display: 'block',
            width: '100%',
            height: 'auto',
          }}
        />

        <Typography
          sx={{
            position: 'absolute',
            left: '11.58%',
            top: '10.96%',
            fontFamily: '"Roboto", sans-serif',
            fontWeight: 600,
            fontSize: { xs: '9.5px', sm: '11px' },
            color: '#e2e8f0',
            pointerEvents: 'none',
          }}
        >
          Pico Rib 1220 · 0.40mm
        </Typography>

        <Typography
          sx={{
            position: 'absolute',
            left: '69.8%',
            top: '14.38%',
            fontFamily: '"Roboto", sans-serif',
            fontWeight: 600,
            fontSize: { xs: '9.5px', sm: '11px' },
            color: '#bae6fd',
            pointerEvents: 'none',
          }}
        >
          Steel Rafters &amp; Purlins
        </Typography>

        <Typography
          sx={{
            position: 'absolute',
            left: '31.1%',
            top: '88.35%',
            fontFamily: '"Roboto", sans-serif',
            fontWeight: 600,
            fontSize: { xs: '9.5px', sm: '11px' },
            color: '#93c5fd',
            pointerEvents: 'none',
          }}
        >
          9.0m Length
        </Typography>

        <Typography
          sx={{
            position: 'absolute',
            left: '62.2%',
            top: '88.35%',
            fontFamily: '"Roboto", sans-serif',
            fontWeight: 600,
            fontSize: { xs: '9.5px', sm: '11px' },
            color: '#93c5fd',
            pointerEvents: 'none',
          }}
        >
          7.0m Span
        </Typography>
      </Box>

      {/* Viewport Live Specs HUD */}
      <Box
        sx={{
          bgcolor: '#131e33',
          borderTop: '1px solid #334155',
          px: '20px',
          py: '14px',
          display: 'grid',
          gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', sm: 'repeat(4, minmax(0, 1fr))' },
          gap: { xs: 1.5, sm: 2 },
        }}
      >
        {hudMetrics.map((metric) => (
          <Box key={metric.label} sx={{ display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0 }}>
            <Typography
              sx={{
                fontFamily: '"Roboto", sans-serif',
                fontWeight: 500,
                fontSize: '11px',
                color: '#94a3b8',
              }}
            >
              {metric.label}
            </Typography>
            <Typography
              sx={{
                fontFamily: '"Roboto", sans-serif',
                fontWeight: 700,
                fontSize: '13px',
                color: '#ffffff',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {metric.value}
            </Typography>
          </Box>
        ))}
      </Box>
    </Box>
  );
};

export default HeroStudioViewportPreview;
