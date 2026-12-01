import React from 'react';
import { Box, Button, Chip, IconButton, Typography } from '@mui/material';

const PRESET_CUT_LENGTHS = [1.0, 2.0, 3.0, 3.8, 4.2, 4.8, 6.0, 8.0, 10.0, 12.0, 18.0, 21.0];

// Compact card combining Custom Cut Length (Meters) and Quantity of Sheets side by side
const ProductLengthAndQuantityCard = ({
  isPerMeter = false,
  customLength = 3.0,
  onChangeCustomLength,
  quantity = 1,
  onDecreaseQuantity,
  onIncreaseQuantity,
  onQuantityInputChange,
  onQuantityInputBlur,
}) => {
  const feetEquivalent = ((parseFloat(customLength) || 1) * 3.28084).toFixed(1);

  const quantityControl = (
    <Box
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        border: '1px solid',
        borderColor: 'divider',
        borderRadius: 2,
        bgcolor: 'background.paper',
        height: 40,
        px: 0.5,
        width: { xs: '100%', sm: 136 },
      }}
    >
      <IconButton onClick={onDecreaseQuantity} disabled={quantity <= 1} size="small" aria-label="Decrease quantity">
        <i className="fi fi-rr-minus" style={{ fontSize: '12px' }} />
      </IconButton>
      <Box
        component="input"
        type="number"
        value={quantity}
        onChange={onQuantityInputChange}
        onBlur={onQuantityInputBlur}
        aria-label="Quantity"
        sx={{
          width: 48,
          textAlign: 'center',
          fontWeight: 800,
          fontSize: '0.95rem',
          color: 'text.primary',
          border: 'none',
          outline: 'none',
          bgcolor: 'transparent',
          fontFamily: 'inherit',
          MozAppearance: 'textfield',
          '&::-webkit-outer-spin-button, &::-webkit-inner-spin-button': {
            WebkitAppearance: 'none',
            margin: 0,
          },
        }}
      />
      <IconButton onClick={onIncreaseQuantity} size="small" aria-label="Increase quantity">
        <i className="fi fi-rr-plus" style={{ fontSize: '12px' }} />
      </IconButton>
    </Box>
  );

  if (!isPerMeter) {
    return (
      <Box
        sx={{
          mb: 2.5,
          p: 2,
          borderRadius: 3,
          bgcolor: 'background.default',
          border: '1px solid',
          borderColor: 'divider',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 2,
        }}
      >
        <Typography variant="subtitle2" fontWeight={800}>
          Quantity
        </Typography>
        {quantityControl}
      </Box>
    );
  }

  return (
    <Box
      sx={{
        mb: 2.5,
        p: 2.25,
        borderRadius: 3,
        bgcolor: 'background.default',
        border: '1px solid',
        borderColor: 'divider',
      }}
    >
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: '1.35fr 1fr' },
          gap: 2,
          alignItems: 'end',
          mb: 1.75,
        }}
      >
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, mb: 0.75 }}>
            <Typography variant="subtitle2" fontWeight={800}>
              Custom Cut Length
            </Typography>
            <Chip
              label="Max 21.0m"
              size="small"
              color="primary"
              variant="outlined"
              sx={{ fontWeight: 700, fontSize: '0.68rem', height: 20 }}
            />
          </Box>

          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
            <Box
              component="input"
              type="number"
              step="0.1"
              min="0.5"
              max="21.0"
              value={customLength}
              onChange={(e) => {
                const val = e.target.value;
                if (val === '') onChangeCustomLength('');
                else {
                  const num = parseFloat(val);
                  if (!isNaN(num)) onChangeCustomLength(Math.min(21.0, Math.max(0.5, num)));
                }
              }}
              onBlur={() => {
                if (!customLength || parseFloat(customLength) < 0.5) onChangeCustomLength(0.5);
              }}
              sx={{
                width: 86,
                height: 40,
                px: 1.25,
                borderRadius: 2,
                border: '1px solid',
                borderColor: 'divider',
                bgcolor: 'background.paper',
                color: 'text.primary',
                fontWeight: 800,
                fontSize: '0.95rem',
                textAlign: 'center',
                outline: 'none',
                boxSizing: 'border-box',
              }}
            />
            <Typography variant="caption" color="text.secondary" fontWeight={600} sx={{ lineHeight: 1.3 }}>
              meters / sheet
              <br />
              ({feetEquivalent} ft)
            </Typography>
          </Box>
        </Box>

        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: { xs: 'flex-start', sm: 'flex-end' } }}>
          <Typography variant="subtitle2" fontWeight={800} sx={{ mb: 0.75 }}>
            Quantity of Sheets
          </Typography>
          {quantityControl}
        </Box>
      </Box>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: 'repeat(4, 1fr)', sm: 'repeat(6, 1fr)' },
          gap: 0.75,
        }}
      >
        {PRESET_CUT_LENGTHS.map((len) => {
          const isSelected = parseFloat(customLength) === len;
          return (
            <Button
              key={len}
              type="button"
              size="small"
              variant={isSelected ? 'contained' : 'outlined'}
              onClick={() => onChangeCustomLength(len)}
              sx={{
                py: 0.35,
                px: 0.75,
                minWidth: 0,
                fontSize: '0.74rem',
                fontWeight: 700,
                borderRadius: 1.5,
                textTransform: 'none',
              }}
            >
              {len}m
            </Button>
          );
        })}
      </Box>

      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1.25, fontSize: '0.72rem', lineHeight: 1.45 }}>
        <strong>3D House Presets:</strong> 3.8m (Starter 6×6m • 16 sheets) • 4.2m (2-Storey 8×6m • 18 sheets) • 4.8m (Single-Storey 8×8m • 20 sheets) • 6.0m (Large 2-Storey 10×6m • 20 sheets)
      </Typography>
    </Box>
  );
};

export default ProductLengthAndQuantityCard;
