import React from 'react';
import { Box, Button, IconButton, Paper, Stack, Typography } from '@mui/material';

// Card under the product gallery allowing customers to combine multiple roofing profiles into one order
const ProductAdditionalItemsCard = ({
  additionalItems = [],
  totalCalculatedPrice = 0,
  onOpenAddProductModal,
  onRemoveAdditionalProduct,
}) => {
  const combinedTotal =
    totalCalculatedPrice +
    additionalItems.reduce((acc, itm) => acc + (itm.total || 0), 0);

  return (
    <Paper
      elevation={0}
      sx={{
        p: 2.25,
        borderRadius: '12px',
        border: '1px solid',
        borderColor: additionalItems.length > 0 ? '#1e3a8a' : '#e2e8f0',
        bgcolor: '#ffffff',
        boxShadow: 'none',
      }}
    >
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 1.5,
        }}
      >
        <Box sx={{ minWidth: 0, flex: 1 }}>
          <Typography
            sx={{
              fontFamily: '"Montserrat", sans-serif',
              fontWeight: 700,
              fontSize: '14px',
              color: '#0f172a',
            }}
          >
            Need another item in this order?
          </Typography>
          <Typography
            sx={{
              fontFamily: '"Inter", sans-serif',
              fontSize: '12.5px',
              color: '#64748b',
              display: 'block',
              mt: 0.25,
            }}
          >
            Combine multiple roofing profiles, gutters, or cut lengths into one order.
          </Typography>
        </Box>

        <Button
          type="button"
          onClick={onOpenAddProductModal}
          sx={{
            borderRadius: '8px',
            fontFamily: '"Montserrat", sans-serif',
            fontWeight: 700,
            fontSize: '12.5px',
            textTransform: 'none',
            px: 2,
            py: 0.9,
            border: '1px solid #1e3a8a',
            bgcolor: '#eff6ff',
            color: '#1e3a8a',
            boxShadow: 'none',
            '&:hover': {
              bgcolor: '#dbeafe',
              boxShadow: 'none',
            },
          }}
        >
          Add Another Product
        </Button>
      </Box>

      {additionalItems.length > 0 && (
        <Box sx={{ mt: 2, pt: 1.75, borderTop: '1px solid #e2e8f0' }}>
          <Typography
            sx={{
              fontFamily: '"Inter", sans-serif',
              fontWeight: 700,
              fontSize: '11.5px',
              color: '#64748b',
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              display: 'block',
              mb: 1.25,
            }}
          >
            Additional Items ({additionalItems.length})
          </Typography>

          <Stack spacing={1.25}>
            {additionalItems.map((item, idx) => (
              <Paper
                key={item.orderItemId || idx}
                elevation={0}
                sx={{
                  p: 1.25,
                  borderRadius: '8px',
                  border: '1px solid #e2e8f0',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 1.25,
                  bgcolor: '#f8fafc',
                  boxShadow: 'none',
                }}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, minWidth: 0 }}>
                  <Box
                    sx={{
                      width: 40,
                      height: 40,
                      borderRadius: '6px',
                      bgcolor: '#ffffff',
                      border: '1px solid #e2e8f0',
                      overflow: 'hidden',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    {item.product?.imageUrls?.[0] || item.product?.imageUrl ? (
                      <Box
                        component="img"
                        src={item.product?.imageUrls?.[0] || item.product?.imageUrl}
                        alt={item.product?.name}
                        sx={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    ) : (
                      <i className="fi fi-rr-box" style={{ fontSize: 16, color: '#64748b' }} />
                    )}
                  </Box>
                  <Box sx={{ minWidth: 0 }}>
                    <Typography
                      noWrap
                      sx={{
                        fontFamily: '"Montserrat", sans-serif',
                        fontWeight: 700,
                        fontSize: '13px',
                        color: '#0f172a',
                      }}
                    >
                      {item.product?.name || item.name}
                    </Typography>
                    <Typography
                      sx={{
                        fontFamily: '"Inter", sans-serif',
                        fontSize: '12px',
                        color: '#64748b',
                        display: 'block',
                      }}
                    >
                      {item.thickness} · {item.color || 'Standard'}
                      {item.customLength ? ` · ${item.customLength}m` : ''} · Qty: {item.quantity}
                    </Typography>
                  </Box>
                </Box>

                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexShrink: 0 }}>
                  <Typography
                    sx={{
                      fontFamily: '"Montserrat", sans-serif',
                      fontWeight: 800,
                      fontSize: '13.5px',
                      color: '#0f172a',
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    ₱{item.total?.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </Typography>
                  <IconButton
                    size="small"
                    onClick={() => onRemoveAdditionalProduct(idx)}
                    aria-label={`Remove ${item.product?.name || 'item'}`}
                    sx={{
                      color: '#b91c1c',
                      bgcolor: '#fef2f2',
                      border: '1px solid #fecaca',
                      borderRadius: '6px',
                      '&:hover': { bgcolor: '#fee2e2' },
                    }}
                    title="Remove item"
                  >
                    <i className="fi fi-rr-trash" style={{ fontSize: 12 }} />
                  </IconButton>
                </Box>
              </Paper>
            ))}
          </Stack>

          <Box
            sx={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              mt: 1.75,
              pt: 1.25,
              borderTop: '1px solid #e2e8f0',
            }}
          >
            <Typography sx={{ fontFamily: '"Inter", sans-serif', fontWeight: 600, fontSize: '12.5px', color: '#475569' }}>
              Combined Total ({1 + additionalItems.length} items)
            </Typography>
            <Typography
              sx={{
                fontFamily: '"Montserrat", sans-serif',
                fontWeight: 800,
                fontSize: '15px',
                color: '#0f172a',
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              ₱{combinedTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </Typography>
          </Box>
        </Box>
      )}
    </Paper>
  );
};

export default ProductAdditionalItemsCard;
