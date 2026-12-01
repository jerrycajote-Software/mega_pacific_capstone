import React from 'react';
import { Box, Button, IconButton, Paper, Stack, Typography } from '@mui/material';

// Card placed under the product gallery allowing customers to bundle other roofing profiles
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
        borderRadius: 3,
        border: '1px solid',
        borderColor: additionalItems.length > 0 ? 'primary.light' : 'divider',
        bgcolor: 'background.paper',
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
          <Typography variant="subtitle2" fontWeight={800} color="text.primary">
            Need another profile in this order?
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.25 }}>
            Combine multiple roofing profiles or cut lengths into one order.
          </Typography>
        </Box>

        <Button
          type="button"
          variant="outlined"
          color="primary"
          size="small"
          onClick={onOpenAddProductModal}
          sx={{
            borderRadius: 2,
            fontWeight: 800,
            fontSize: '0.78rem',
            textTransform: 'none',
            px: 2,
            py: 0.75,
            borderStyle: 'dashed',
            borderWidth: '1.5px',
            bgcolor: 'rgba(30, 58, 138, 0.04)',
            '&:hover': {
              borderStyle: 'solid',
              bgcolor: 'rgba(30, 58, 138, 0.1)',
            },
          }}
        >
          Add Another Product
        </Button>
      </Box>

      {additionalItems.length > 0 && (
        <Box sx={{ mt: 2, pt: 1.75, borderTop: '1px solid', borderColor: 'divider' }}>
          <Typography
            variant="caption"
            fontWeight={700}
            color="text.secondary"
            sx={{ textTransform: 'uppercase', letterSpacing: 0.5, display: 'block', mb: 1.25 }}
          >
            Additional Products ({additionalItems.length})
          </Typography>

          <Stack spacing={1.25}>
            {additionalItems.map((item, idx) => (
              <Paper
                key={item.orderItemId || idx}
                variant="outlined"
                sx={{
                  p: 1.25,
                  borderRadius: 2.5,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 1.25,
                  bgcolor: 'grey.50',
                }}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, minWidth: 0 }}>
                  <Box
                    sx={{
                      width: 40,
                      height: 40,
                      borderRadius: 1.5,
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
                      <i className="fi fi-rr-box" style={{ fontSize: 16, color: '#94a3b8' }} />
                    )}
                  </Box>
                  <Box sx={{ minWidth: 0 }}>
                    <Typography variant="body2" fontWeight={800} color="text.primary" noWrap>
                      {item.product?.name || item.name}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                      {item.thickness} • {item.color || 'Standard'}
                      {item.customLength ? ` • ${item.customLength}m` : ''} • Qty: {item.quantity}
                    </Typography>
                  </Box>
                </Box>

                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexShrink: 0 }}>
                  <Typography variant="body2" fontWeight={800} sx={{ color: '#16a34a', fontVariantNumeric: 'tabular-nums' }}>
                    ₱{item.total?.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </Typography>
                  <IconButton
                    size="small"
                    onClick={() => onRemoveAdditionalProduct(idx)}
                    sx={{
                      color: 'error.main',
                      bgcolor: 'rgba(239, 68, 68, 0.08)',
                      '&:hover': { bgcolor: 'rgba(239, 68, 68, 0.16)' },
                    }}
                    title="Remove product"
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
              borderTop: '1px dashed',
              borderColor: 'divider',
            }}
          >
            <Typography variant="caption" fontWeight={700} color="text.secondary">
              Combined Total ({1 + additionalItems.length} products)
            </Typography>
            <Typography variant="subtitle2" fontWeight={900} sx={{ color: '#16a34a', fontVariantNumeric: 'tabular-nums' }}>
              ₱{combinedTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </Typography>
          </Box>
        </Box>
      )}
    </Paper>
  );
};

export default ProductAdditionalItemsCard;
