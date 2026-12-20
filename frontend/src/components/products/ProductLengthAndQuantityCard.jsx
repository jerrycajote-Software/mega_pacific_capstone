import React from 'react';
import { Box, Button, IconButton, Typography } from '@mui/material';

const PRESET_CUT_LENGTHS = [1.0, 2.0, 3.0, 3.8, 4.2, 4.8, 6.0, 8.0, 10.0, 12.0, 18.0, 21.0];

// Card-free cut length and sheet quantity controls separated by clean hairline dividers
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
        borderRadius: '6px',
        bgcolor: '#ffffff',
        height: 40,
        px: 0.5,
        width: { xs: '100%', sm: 136 },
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
          width: 48,
          textAlign: 'center',
          fontFamily: '"Roboto", sans-serif',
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
          py: 2.25,
          borderBottom: '1px solid #e2e8f0',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 2,
        }}
      >
        <Typography sx={{ fontFamily: '"Roboto", sans-serif', fontWeight: 700, fontSize: '13px', color: '#0f172a' }}>
          Quantity
        </Typography>
        {quantityControl}
      </Box>
    );
  }

  return (
    <Box
      sx={{
        py: 2.25,
        borderBottom: '1px solid #e2e8f0',
      }}
    >
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 1.5,
          mb: 1.5,
        }}
      >
        <Box>
          <Typography sx={{ fontFamily: '"Roboto", sans-serif', fontWeight: 700, fontSize: '13px', color: '#0f172a' }}>
            Cut Length
          </Typography>
          <Typography sx={{ fontFamily: '"Roboto", sans-serif', fontSize: '12px', color: '#64748b' }}>
            0.5m – 21.0m ({feetEquivalent} ft)
          </Typography>
        </Box>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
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
              width: 84,
              height: 40,
              px: 1.25,
              borderRadius: '6px',
              border: '1px solid #cbd5e1',
              bgcolor: '#ffffff',
              color: '#0f172a',
              fontFamily: '"Roboto", sans-serif',
              fontWeight: 800,
              fontSize: '14.5px',
              fontVariantNumeric: 'tabular-nums',
              textAlign: 'center',
              outline: 'none',
              boxSizing: 'border-box',
              '&:focus': { borderColor: '#1e3a8a' },
            }}
          />
          <Typography sx={{ fontFamily: '"Roboto", sans-serif', fontSize: '12.5px', color: '#475569', fontWeight: 500 }}>
            meters
          </Typography>
        </Box>
      </Box>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: 'repeat(4, minmax(0, 1fr))', sm: 'repeat(6, minmax(0, 1fr))' },
          gap: '6px',
          mb: 1.25,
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
                py: 0.45,
                px: 0.75,
                minWidth: 0,
                fontFamily: '"Roboto", sans-serif',
                fontSize: '12px',
                fontWeight: 700,
                fontVariantNumeric: 'tabular-nums',
                borderRadius: '4px',
                textTransform: 'none',
                boxShadow: 'none',
                border: '1px solid',
                borderColor: isSelected ? '#1e3a8a' : '#cbd5e1',
                bgcolor: isSelected ? '#1e3a8a' : '#ffffff',
                color: isSelected ? '#ffffff' : '#0f172a',
                '&:hover': {
                  bgcolor: isSelected ? '#172554' : '#f8fafc',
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

      <Typography sx={{ fontFamily: '"Roboto", sans-serif', fontSize: '11.5px', color: '#64748b', display: 'block', mb: 2, lineHeight: 1.45 }}>
        <Box component="strong" sx={{ color: '#475569' }}>3D House Presets:</Box> 3.8m (Starter 6×6m) · 4.2m (2-Storey 8×6m) · 4.8m (Single-Storey 8×8m) · 6.0m (Large 10×6m)
      </Typography>

      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 2,
          pt: 1.75,
          borderTop: '1px solid #f1f5f9',
        }}
      >
        <Typography sx={{ fontFamily: '"Roboto", sans-serif', fontWeight: 700, fontSize: '13px', color: '#0f172a' }}>
          Quantity of Sheets
        </Typography>
        {quantityControl}
      </Box>
    </Box>
  );
};

export default ProductLengthAndQuantityCard;
