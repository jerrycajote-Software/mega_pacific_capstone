import React from 'react';
import { Box, Paper, Tooltip, Typography } from '@mui/material';
import { CustomInfoIcon } from '../icons';

// Displays Effective Width, Nominal Width, and Rib Height with plain-language tooltips
const ProductDimensionsCard = ({ product, defaultExplanations }) => {
  if (!product?.effectiveWidth && !product?.nominalWidth && !product?.ribHeight) {
    return null;
  }

  const formatWidthValue = (val) =>
    parseFloat(val) > 10 ? `${val} mm` : `${val} m`;

  const specs = [
    product.effectiveWidth && {
      key: 'effectiveWidth',
      label: 'Effective Width',
      value: formatWidthValue(product.effectiveWidth),
      description: product.effectiveWidthDesc || defaultExplanations?.effectiveWidth,
    },
    product.nominalWidth && {
      key: 'nominalWidth',
      label: 'Nominal Width',
      value: formatWidthValue(product.nominalWidth),
      description: product.nominalWidthDesc || defaultExplanations?.nominalWidth,
    },
    product.ribHeight && {
      key: 'ribHeight',
      label: 'Rib Height',
      value: `${product.ribHeight} mm`,
      description: product.ribHeightDesc || defaultExplanations?.ribHeight,
    },
  ].filter(Boolean);

  return (
    <Paper
      elevation={0}
      sx={{
        p: 2.25,
        borderRadius: '12px',
        bgcolor: '#ffffff',
        border: '1px solid #e2e8f0',
        boxShadow: 'none',
      }}
    >
      <Typography
        sx={{
          fontFamily: '"Montserrat", sans-serif',
          fontWeight: 700,
          fontSize: '12.5px',
          textTransform: 'uppercase',
          letterSpacing: '0.06em',
          color: '#475569',
          mb: 1.5,
        }}
      >
        Profile Dimensions &amp; Specifications
      </Typography>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: `repeat(${specs.length}, minmax(0, 1fr))` },
          gap: 1.25,
        }}
      >
        {specs.map((spec) => (
          <Tooltip
            key={spec.key}
            arrow
            placement="top"
            title={
              <Box sx={{ p: 0.5, maxWidth: 260 }}>
                <Typography sx={{ fontFamily: '"Montserrat", sans-serif', fontWeight: 700, fontSize: '12.5px', color: '#ffffff', mb: 0.5 }}>
                  {spec.label}
                </Typography>
                <Typography sx={{ fontFamily: '"Inter", sans-serif', fontSize: '12px', lineHeight: 1.45, color: 'rgba(255,255,255,0.92)', display: 'block' }}>
                  {spec.description}
                </Typography>
              </Box>
            }
          >
            <Box
              sx={{
                p: 1.35,
                borderRadius: '8px',
                bgcolor: '#f8fafc',
                border: '1px solid #e2e8f0',
                cursor: 'help',
                transition: 'border-color 0.15s ease',
                '&:hover': {
                  borderColor: '#1e3a8a',
                },
              }}
            >
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 0.5,
                }}
              >
                <Typography
                  sx={{
                    fontFamily: '"Inter", sans-serif',
                    fontWeight: 600,
                    fontSize: '12px',
                    color: '#64748b',
                    lineHeight: 1.2,
                  }}
                >
                  {spec.label}
                </Typography>
                <CustomInfoIcon size={13} color="#1e3a8a" />
              </Box>
              <Typography
                sx={{
                  mt: 0.6,
                  fontFamily: '"Montserrat", sans-serif',
                  fontWeight: 800,
                  fontSize: '15px',
                  fontVariantNumeric: 'tabular-nums',
                  color: '#0f172a',
                }}
              >
                {spec.value}
              </Typography>
            </Box>
          </Tooltip>
        ))}
      </Box>
    </Paper>
  );
};

export default ProductDimensionsCard;
