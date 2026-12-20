import React from 'react';
import { Box, Tooltip, Typography } from '@mui/material';
import { CustomInfoIcon } from '../icons';

// Displays Effective Width, Nominal Width, and Rib Height as a card-free hairline specification row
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
    <Box
      sx={{
        pt: 2.5,
        borderTop: '1px solid #e2e8f0',
      }}
    >
      <Typography
        sx={{
          fontFamily: '"Roboto", sans-serif',
          fontWeight: 700,
          fontSize: '12px',
          textTransform: 'uppercase',
          letterSpacing: '0.06em',
          color: '#64748b',
          mb: 1.75,
        }}
      >
        Profile Dimensions
      </Typography>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: `repeat(${specs.length}, minmax(0, 1fr))` },
        }}
      >
        {specs.map((spec, index) => {
          const isLast = index === specs.length - 1;
          return (
            <Tooltip
              key={spec.key}
              arrow
              placement="top"
              title={
                <Box sx={{ p: 0.5, maxWidth: 260 }}>
                  <Typography sx={{ fontFamily: '"Roboto", sans-serif', fontWeight: 700, fontSize: '12.5px', color: '#ffffff', mb: 0.5 }}>
                    {spec.label}
                  </Typography>
                  <Typography sx={{ fontFamily: '"Roboto", sans-serif', fontSize: '12px', lineHeight: 1.45, color: 'rgba(255,255,255,0.92)', display: 'block' }}>
                    {spec.description}
                  </Typography>
                </Box>
              }
            >
              <Box
                sx={{
                  py: { xs: 1.25, sm: 0 },
                  pr: { xs: 0, sm: isLast ? 0 : 2 },
                  pl: { xs: 0, sm: index === 0 ? 0 : 2 },
                  borderBottom: { xs: isLast ? 'none' : '1px solid #e2e8f0', sm: 'none' },
                  borderRight: { xs: 'none', sm: isLast ? 'none' : '1px solid #e2e8f0' },
                  cursor: 'help',
                  '&:hover .spec-label': {
                    color: '#1e3a8a',
                  },
                }}
              >
                <Box
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 0.75,
                  }}
                >
                  <Typography
                    className="spec-label"
                    sx={{
                      fontFamily: '"Roboto", sans-serif',
                      fontWeight: 500,
                      fontSize: '12.5px',
                      color: '#64748b',
                      lineHeight: 1.25,
                      transition: 'color 0.15s ease',
                    }}
                  >
                    {spec.label}
                  </Typography>
                  <CustomInfoIcon size={13} color="#1e3a8a" />
                </Box>
                <Typography
                  sx={{
                    mt: 0.5,
                    fontFamily: '"Roboto", sans-serif',
                    fontWeight: 800,
                    fontSize: '1.1rem',
                    color: '#0f172a',
                    fontVariantNumeric: 'tabular-nums',
                    lineHeight: 1.2,
                  }}
                >
                  {spec.value}
                </Typography>
              </Box>
            </Tooltip>
          );
        })}
      </Box>
    </Box>
  );
};

export default ProductDimensionsCard;
