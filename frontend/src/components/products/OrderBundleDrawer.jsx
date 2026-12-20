import React from 'react';
import { Box, Button, Drawer, IconButton, Typography } from '@mui/material';
import {
  customerPrimaryButtonSx,
  customerSecondaryButtonSx,
} from '../../config/customerThemeTokens';

const formatCurrency = (amount) =>
  `₱${Number(amount || 0).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const OrderBundleItemThumbnail = ({ product, name }) => {
  const imageSrc = product?.imageUrls?.[0] || product?.imageUrl;
  return (
    <Box
      sx={{
        width: 44,
        height: 44,
        borderRadius: '4px',
        bgcolor: '#f1f5f9',
        overflow: 'hidden',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      {imageSrc ? (
        <Box
          component="img"
          src={imageSrc}
          alt={name || 'Product'}
          sx={{ width: '100%', height: '100%', objectFit: 'cover' }}
        />
      ) : (
        <i className="fi fi-rr-box" style={{ fontSize: 16, color: '#64748b' }} />
      )}
    </Box>
  );
};

// Slide-over drawer showing the current configured product and all additional items in the order
const OrderBundleDrawer = ({
  open,
  onClose,
  primaryItem,
  additionalItems = [],
  combinedTotal = 0,
  canCheckout = true,
  onRemoveAdditionalProduct,
  onAddAnotherProduct,
  onProceedToCheckout,
}) => {
  const totalItemsCount = 1 + additionalItems.length;

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={(_event, reason) => {
        if (reason !== 'backdropClick') onClose();
      }}
      PaperProps={{
        sx: {
          width: { xs: '100%', sm: 440 },
          maxWidth: '100vw',
          bgcolor: '#ffffff',
          boxShadow: '-12px 0 36px rgba(15, 23, 42, 0.12)',
          display: 'flex',
          flexDirection: 'column',
        },
      }}
    >
      {/* Header */}
      <Box
        sx={{
          px: { xs: 2.5, sm: 3 },
          py: 2.25,
          borderBottom: '1px solid #e2e8f0',
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: 2,
        }}
      >
        <Box>
          <Typography
            component="h2"
            sx={{
              fontFamily: '"Roboto", sans-serif',
              fontWeight: 800,
              fontSize: '1.1rem',
              color: '#0f172a',
              lineHeight: 1.25,
            }}
          >
            Order Items ({totalItemsCount})
          </Typography>
          <Typography
            sx={{
              fontFamily: '"Roboto", sans-serif',
              fontSize: '12.5px',
              color: '#64748b',
              mt: 0.4,
            }}
          >
            Review or remove items in this order before checkout.
          </Typography>
        </Box>

        <IconButton
          onClick={onClose}
          size="small"
          aria-label="Close order items drawer"
          sx={{
            color: '#475569',
            bgcolor: '#f1f5f9',
            borderRadius: '6px',
            '&:hover': { bgcolor: '#e2e8f0' },
          }}
        >
          <i className="fi fi-rr-cross" style={{ fontSize: '12px' }} />
        </IconButton>
      </Box>

      {/* Scrollable item list */}
      <Box
        sx={{
          flex: 1,
          overflowY: 'auto',
          px: { xs: 2.5, sm: 3 },
          py: 1,
        }}
      >
        {primaryItem && (
          <Box
            sx={{
              py: 2,
              borderBottom: '1px solid #e2e8f0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 1.5,
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0 }}>
              <OrderBundleItemThumbnail product={primaryItem.product} name={primaryItem.name} />
              <Box sx={{ minWidth: 0 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                  <Typography
                    noWrap
                    sx={{
                      fontFamily: '"Roboto", sans-serif',
                      fontWeight: 700,
                      fontSize: '13.5px',
                      color: '#0f172a',
                    }}
                  >
                    {primaryItem.name}
                  </Typography>
                  <Typography
                    component="span"
                    sx={{
                      px: 0.75,
                      py: 0.15,
                      borderRadius: '4px',
                      bgcolor: '#eff6ff',
                      color: '#1e3a8a',
                      fontFamily: '"Roboto", sans-serif',
                      fontWeight: 700,
                      fontSize: '11px',
                    }}
                  >
                    Current
                  </Typography>
                </Box>
                <Typography
                  sx={{
                    fontFamily: '"Roboto", sans-serif',
                    fontSize: '12px',
                    color: '#64748b',
                    mt: 0.25,
                  }}
                >
                  {primaryItem.thickness} · {primaryItem.color || 'Standard'}
                  {primaryItem.customLength ? ` · ${primaryItem.customLength}m` : ''} · Qty: {primaryItem.quantity}
                </Typography>
              </Box>
            </Box>

            <Typography
              sx={{
                fontFamily: '"Roboto", sans-serif',
                fontWeight: 800,
                fontSize: '13.5px',
                color: '#0f172a',
                fontVariantNumeric: 'tabular-nums',
                flexShrink: 0,
              }}
            >
              {formatCurrency(primaryItem.total)}
            </Typography>
          </Box>
        )}

        {additionalItems.length === 0 ? (
          <Box sx={{ py: 4, textAlign: 'center' }}>
            <Typography
              sx={{
                fontFamily: '"Roboto", sans-serif',
                fontSize: '13.5px',
                color: '#64748b',
                lineHeight: 1.55,
              }}
            >
              No additional items added yet. Use Add Another Product below to combine more roofing profiles into this order.
            </Typography>
          </Box>
        ) : (
          additionalItems.map((item, idx) => (
            <Box
              key={item.orderItemId || idx}
              sx={{
                py: 2,
                borderBottom: '1px solid #e2e8f0',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 1.5,
              }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0 }}>
                <OrderBundleItemThumbnail
                  product={item.product}
                  name={item.product?.name || item.name}
                />
                <Box sx={{ minWidth: 0 }}>
                  <Typography
                    noWrap
                    sx={{
                      fontFamily: '"Roboto", sans-serif',
                      fontWeight: 700,
                      fontSize: '13.5px',
                      color: '#0f172a',
                    }}
                  >
                    {item.product?.name || item.name}
                  </Typography>
                  <Typography
                    sx={{
                      fontFamily: '"Roboto", sans-serif',
                      fontSize: '12px',
                      color: '#64748b',
                      mt: 0.25,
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
                    fontFamily: '"Roboto", sans-serif',
                    fontWeight: 800,
                    fontSize: '13.5px',
                    color: '#0f172a',
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {formatCurrency(item.total)}
                </Typography>
                <IconButton
                  size="small"
                  onClick={() => onRemoveAdditionalProduct(idx)}
                  aria-label={`Remove ${item.product?.name || item.name || 'item'}`}
                  sx={{
                    color: '#b91c1c',
                    borderRadius: '4px',
                    '&:hover': { bgcolor: '#fef2f2' },
                  }}
                  title="Remove item"
                >
                  <i className="fi fi-rr-trash" style={{ fontSize: 13 }} />
                </IconButton>
              </Box>
            </Box>
          ))
        )}
      </Box>

      {/* Footer with combined total and equal-sized action buttons */}
      <Box
        sx={{
          px: { xs: 2.5, sm: 3 },
          py: 2.25,
          borderTop: '1px solid #e2e8f0',
          bgcolor: '#ffffff',
        }}
      >
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'baseline',
            mb: 2,
          }}
        >
          <Typography
            sx={{
              fontFamily: '"Roboto", sans-serif',
              fontWeight: 600,
              fontSize: '13px',
              color: '#475569',
            }}
          >
            Combined Total ({totalItemsCount} {totalItemsCount === 1 ? 'item' : 'items'})
          </Typography>
          <Typography
            sx={{
              fontFamily: '"Roboto", sans-serif',
              fontWeight: 900,
              fontSize: '1.35rem',
              color: '#0f172a',
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {formatCurrency(combinedTotal)}
          </Typography>
        </Box>

        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: 1.25,
            alignItems: 'stretch',
          }}
        >
          <Button
            type="button"
            fullWidth
            onClick={onAddAnotherProduct}
            sx={{
              ...customerSecondaryButtonSx,
              borderRadius: '6px',
              borderColor: '#1e3a8a',
              color: '#1e3a8a',
              height: '100%',
              px: 1.5,
              '&:hover': {
                bgcolor: '#eff6ff',
                borderColor: '#172554',
                boxShadow: 'none',
              },
            }}
          >
            Add Another Product
          </Button>
          <Button
            type="button"
            fullWidth
            disabled={!canCheckout}
            onClick={onProceedToCheckout}
            sx={{
              ...customerPrimaryButtonSx,
              borderRadius: '6px',
              height: '100%',
              px: 1.5,
            }}
          >
            Continue to Checkout
          </Button>
        </Box>
      </Box>
    </Drawer>
  );
};

export default OrderBundleDrawer;
