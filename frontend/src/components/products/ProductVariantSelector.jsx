import React from 'react';
import { Box, Button, Tooltip, Typography } from '@mui/material';
import { isCoilInStock } from '../../utils/coilAvailability';

// Thickness selector grid aligned with the Navy & Slate architectural product design
const ProductVariantSelector = ({
  options,
  selectedOption,
  onSelect,
  selectedColor,
  coilInventory,
  numLength = 1,
  isPerMeter = false,
}) => {
  if (!options || options.length === 0) return null;

  return (
    <Box sx={{ py: 2.25, borderBottom: '1px solid #e2e8f0' }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.25 }}>
        <Typography
          sx={{
            fontFamily: '"Roboto", sans-serif',
            fontWeight: 700,
            fontSize: '13px',
            color: '#0f172a',
          }}
        >
          Steel Thickness
        </Typography>
        {selectedOption?.name && (
          <Typography sx={{ fontFamily: '"Roboto", sans-serif', fontSize: '12px', color: '#64748b' }}>
            Selected:{' '}
            <Box component="strong" sx={{ color: '#1e3a8a' }}>
              {selectedOption.name}
            </Box>
          </Typography>
        )}
      </Box>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
          gap: '8px',
        }}
      >
        {options.map((opt) => {
          const optKey = opt.id !== null ? opt.id : '_base';
          const isSelected =
            selectedOption?.id === opt.id &&
            selectedOption?.isBaseProduct === opt.isBaseProduct;
          const optThickness = opt.thickness || opt.name;
          const isCoilStockOut = !isCoilInStock(coilInventory, optThickness, selectedColor);
          const isOutOfStock = opt.status === 'out_of_stock' || isCoilStockOut;
          const optPriceForLength = Number(opt.price || 0) * (isPerMeter ? numLength : 1);

          return (
            <Tooltip
              key={optKey}
              title={
                isCoilStockOut
                  ? `${opt.name} is temporarily out of stock in ${selectedColor}`
                  : ''
              }
              arrow
            >
              <span style={{ display: 'block', width: '100%' }}>
                <Button
                  type="button"
                  fullWidth
                  onClick={() => !isOutOfStock && onSelect(opt)}
                  disabled={isOutOfStock}
                  sx={{
                    height: '100%',
                    minHeight: 50,
                    borderRadius: '6px',
                    textTransform: 'none',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 1,
                    px: '14px',
                    py: '10px',
                    boxShadow: 'none',
                    border: '1px solid',
                    borderColor: isSelected ? '#1e3a8a' : '#cbd5e1',
                    bgcolor: isSelected ? '#1e3a8a' : '#ffffff',
                    color: isSelected ? '#ffffff' : '#0f172a',
                    opacity: isCoilStockOut ? 0.5 : 1,
                    '&:hover': {
                      bgcolor: isSelected ? '#172554' : '#f8fafc',
                      borderColor: isSelected ? '#172554' : '#1e3a8a',
                      boxShadow: 'none',
                    },
                    '&.Mui-disabled': {
                      bgcolor: '#f8fafc',
                      borderColor: '#e2e8f0',
                      color: '#64748b',
                    },
                  }}
                >
                  <Box sx={{ textAlign: 'left', minWidth: 0 }}>
                    <Typography
                      sx={{
                        fontFamily: '"Roboto", sans-serif',
                        fontWeight: 700,
                        fontSize: '13.5px',
                        lineHeight: 1.25,
                      }}
                    >
                      {opt.name}
                    </Typography>
                    {isOutOfStock ? (
                      <Typography
                        sx={{
                          fontFamily: '"Roboto", sans-serif',
                          color: '#b91c1c',
                          fontWeight: 600,
                          fontSize: '11px',
                          display: 'block',
                        }}
                      >
                        Out of Stock
                      </Typography>
                    ) : (
                      isPerMeter &&
                      numLength !== 1 && (
                        <Typography
                          sx={{
                            fontFamily: '"Roboto", sans-serif',
                            color: isSelected ? 'rgba(255,255,255,0.85)' : '#64748b',
                            fontSize: '11px',
                            fontVariantNumeric: 'tabular-nums',
                            display: 'block',
                          }}
                        >
                          ₱{Number(opt.price).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}/m
                        </Typography>
                      )
                    )}
                  </Box>

                  <Typography
                    sx={{
                      fontFamily: '"Roboto", sans-serif',
                      fontWeight: 800,
                      fontSize: '13.5px',
                      fontVariantNumeric: 'tabular-nums',
                      flexShrink: 0,
                    }}
                  >
                    ₱{optPriceForLength.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </Typography>
                </Button>
              </span>
            </Tooltip>
          );
        })}
      </Box>
    </Box>
  );
};

export default ProductVariantSelector;
