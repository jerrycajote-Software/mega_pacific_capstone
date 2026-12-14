import React from 'react';
import { Box, Button, Chip, IconButton, Typography } from '@mui/material';

const PRESET_CUT_LENGTHS = [1.0, 2.0, 3.0, 3.8, 4.2, 4.8, 6.0, 8.0, 10.0, 12.0, 18.0, 21.0];

// Cut length & sheet quantity selector aligned with the Navy & Slate architectural product card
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
        border: '1px solid #cbd5e1',
        borderRadius: '8px',
        bgcolor: '#ffffff',
        height: 42,
        px: 0.5,
        width: { xs: '100%', sm: 140 },
      }}
    >
      <IconButton
        onClick={onDecreaseQuantity}
        disabled={quantity <= 1}
        size="small"
        aria-label="Decrease quantity"
        sx={{ color: '#0f172a', '&.Mui-disabled': { color: '#cbd5e1' } }}
      >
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
          width: 52,
          textAlign: 'center',
          fontFamily: '"Montserrat", sans-serif',
          fontWeight: 800,
          fontSize: '15px',
          fontVariantNumeric: 'tabular-nums',
          color: '#0f172a',
          border: 'none',
          outline: 'none',
          bgcolor: 'transparent',
          MozAppearance: 'textfield',
          '&::-webkit-outer-spin-button, &::-webkit-inner-spin-button': {
            WebkitAppearance: 'none',
            margin: 0,
          },
        }}
      />
      <IconButton
        onClick={onIncreaseQuantity}
        size="small"
        aria-label="Increase quantity"
        sx={{ color: '#0f172a' }}
      >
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
          borderRadius: '12px',
          bgcolor: '#f8fafc',
          border: '1px solid #e2e8f0',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 2,
        }}
      >
        <Typography sx={{ fontFamily: '"Inter", sans-serif', fontWeight: 700, fontSize: '13.5px', color: '#0f172a' }}>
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
        borderRadius: '12px',
        bgcolor: '#f8fafc',
        border: '1px solid #e2e8f0',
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
            <Typography sx={{ fontFamily: '"Inter", sans-serif', fontWeight: 700, fontSize: '13px', color: '#0f172a' }}>
              Custom Cut Length
            </Typography>
            <Chip
              label="0.5m – 21.0m"
              size="small"
              sx={{
                bgcolor: '#eff6ff',
                color: '#1e3a8a',
                border: '1px solid #bfdbfe',
                fontFamily: '"Inter", sans-serif',
                fontWeight: 700,
                fontSize: '11px',
                height: 22,
                borderRadius: '6px',
              }}
            />
          </Box>

          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
            <Box
              component="input"
              type="number"
              step="0.1"
              min="0.5"
              max="21.0"
              aria-label="Custom cut length in meters"
              value={customLength}
              onChange={(event) => {
                const val = event.target.value;
                if (val === '') onChangeCustomLength('');
                else {
                  const num = parseFloat(val);
                  if (!Number.isNaN(num)) onChangeCustomLength(Math.min(21.0, Math.max(0.5, num)));
                }
              }}
              onBlur={() => {
                if (!customLength || parseFloat(customLength) < 0.5) onChangeCustomLength(0.5);
              }}
              sx={{
                width: 88,
                height: 42,
                px: 1.25,
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                bgcolor: '#ffffff',
                color: '#0f172a',
                fontFamily: '"Montserrat", sans-serif',
                fontWeight: 800,
                fontSize: '15px',
                fontVariantNumeric: 'tabular-nums',
                textAlign: 'center',
                outline: 'none',
                boxSizing: 'border-box',
                '&:focus': { borderColor: '#1e3a8a' },
              }}
            />
            <Typography sx={{ fontFamily: '"Inter", sans-serif', fontSize: '12px', color: '#475569', fontWeight: 600, lineHeight: 1.35 }}>
              meters per sheet
              <br />
              ({feetEquivalent} ft)
            </Typography>
          </Box>
        </Box>

        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: { xs: 'flex-start', sm: 'flex-end' } }}>
          <Typography sx={{ fontFamily: '"Inter", sans-serif', fontWeight: 700, fontSize: '13px', color: '#0f172a', mb: 0.75 }}>
            Quantity of Sheets
          </Typography>
          {quantityControl}
        </Box>
      </Box>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: 'repeat(4, minmax(0, 1fr))', sm: 'repeat(6, minmax(0, 1fr))' },
          gap: '6px',
        }}
      >
        {PRESET_CUT_LENGTHS.map((len) => {
          const isSelected = parseFloat(customLength) === len;
          return (
            <Button
              key={len}
              type="button"
              size="small"
              onClick={() => onChangeCustomLength(len)}
              sx={{
                py: 0.5,
                px: 0.75,
                minWidth: 0,
                fontFamily: '"Inter", sans-serif',
                fontSize: '12px',
                fontWeight: 700,
                fontVariantNumeric: 'tabular-nums',
                borderRadius: '6px',
                textTransform: 'none',
                boxShadow: 'none',
                border: '1px solid',
                borderColor: isSelected ? '#1e3a8a' : '#cbd5e1',
                bgcolor: isSelected ? '#1e3a8a' : '#ffffff',
                color: isSelected ? '#ffffff' : '#0f172a',
                '&:hover': {
                  bgcolor: isSelected ? '#172554' : '#f1f5f9',
                  borderColor: '#1e3a8a',
                  boxShadow: 'none',
                },
              }}
            >
              {len}m
            </Button>
          );
        })}
      </Box>

      <Typography sx={{ fontFamily: '"Inter", sans-serif', fontSize: '11.5px', color: '#64748b', display: 'block', mt: 1.25, lineHeight: 1.45 }}>
        <Box component="strong" sx={{ color: '#475569' }}>3D House Presets:</Box> 3.8m (Starter 6×6m · 16 sheets) · 4.2m (2-Storey 8×6m · 18 sheets) · 4.8m (Single-Storey 8×8m · 20 sheets) · 6.0m (Large 2-Storey 10×6m · 20 sheets)
      </Typography>
    </Box>
  );
};

export default ProductLengthAndQuantityCard;
