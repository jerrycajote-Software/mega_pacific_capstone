import React from 'react';
import { Box, Paper, Tooltip, Typography } from '@mui/material';
import { CustomInfoIcon, CustomStraightenIcon as StraightenIcon } from '../icons';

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
        borderRadius: 3,
        bgcolor: 'background.paper',
        border: '1px solid',
        borderColor: 'divider',
      }}
    >
      <Typography
        variant="caption"
        sx={{
          fontWeight: 800,
          textTransform: 'uppercase',
          letterSpacing: '0.06em',
          color: 'text.secondary',
          display: 'flex',
          alignItems: 'center',
          gap: 0.75,
          mb: 1.5,
        }}
      >
        <StraightenIcon sx={{ fontSize: 15 }} /> Profile Dimensions & Specifications
      </Typography>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: `repeat(${specs.length}, 1fr)` },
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
                <Typography variant="subtitle2" sx={{ fontWeight: 700, fontSize: '0.8rem', color: '#ffffff', mb: 0.5 }}>
                  {spec.label}
                </Typography>
                <Typography variant="caption" sx={{ fontSize: '0.75rem', lineHeight: 1.45, color: 'rgba(255,255,255,0.92)', display: 'block' }}>
                  {spec.description}
                </Typography>
              </Box>
            }
          >
            <Box
              sx={{
                p: 1.25,
                borderRadius: 2,
                bgcolor: 'grey.50',
                border: '1px solid',
                borderColor: 'divider',
                cursor: 'pointer',
                transition: 'border-color 0.2s ease, box-shadow 0.2s ease',
                '&:hover': {
                  borderColor: 'primary.main',
                  boxShadow: '0 2px 8px rgba(0, 0, 0, 0.06)',
                },
              }}
            >
              <Typography
                variant="caption"
                color="text.secondary"
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 0.5,
                  fontWeight: 600,
                  lineHeight: 1.2,
                }}
              >
                <span>{spec.label}</span>
                <CustomInfoIcon size={13} color="var(--primary-color, #16a34a)" style={{ opacity: 0.85 }} />
              </Typography>
              <Typography variant="body2" fontWeight={800} sx={{ mt: 0.5 }}>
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
