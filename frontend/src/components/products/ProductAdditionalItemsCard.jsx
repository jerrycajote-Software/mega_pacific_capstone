import React, { useState } from 'react';
import { Box, Button, Typography } from '@mui/material';
import OrderBundleDrawer from './OrderBundleDrawer';

// Compact hairline order-bundle trigger that opens a slide-over drawer so the page never expands vertically
const ProductAdditionalItemsCard = ({
  primaryItem = null,
  additionalItems = [],
  totalCalculatedPrice = 0,
  canCheckout = true,
  onOpenAddProductModal,
  onRemoveAdditionalProduct,
  onProceedToCheckout,
}) => {
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const additionalCount = additionalItems.length;
  const totalItemsCount = 1 + additionalCount;
  const combinedTotal =
    totalCalculatedPrice +
    additionalItems.reduce((acc, itm) => acc + (itm.total || 0), 0);

  const handleOpenDrawer = () => setIsDrawerOpen(true);
  const handleCloseDrawer = () => setIsDrawerOpen(false);

  const handleAddFromDrawer = () => {
    setIsDrawerOpen(false);
    onOpenAddProductModal?.();
  };

  const handleCheckoutFromDrawer = () => {
    setIsDrawerOpen(false);
    onProceedToCheckout?.();
  };

  return (
    <Box
      sx={{
        pt: 2.5,
        borderTop: '1px solid #e2e8f0',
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
        <Box sx={{ minWidth: 0, flex: '1 1 220px' }}>
          <Typography
            sx={{
              fontFamily: '"Roboto", sans-serif',
              fontWeight: 700,
              fontSize: '14px',
              color: '#0f172a',
            }}
          >
            {additionalCount > 0
              ? `Order Bundle · ${totalItemsCount} Items`
              : 'Need another item in this order?'}
          </Typography>
          <Typography
            sx={{
              fontFamily: '"Roboto", sans-serif',
              fontSize: '12.5px',
              color: '#64748b',
              fontVariantNumeric: 'tabular-nums',
              display: 'block',
              mt: 0.25,
            }}
          >
            {additionalCount > 0
              ? `Includes ${additionalCount} additional ${additionalCount === 1 ? 'item' : 'items'} · Combined total ₱${combinedTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
              : 'Combine multiple roofing profiles, gutters, or cut lengths into one order.'}
          </Typography>
        </Box>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
          {additionalCount > 0 && (
            <Button
              type="button"
              onClick={handleOpenDrawer}
              sx={{
                borderRadius: '6px',
                fontFamily: '"Roboto", sans-serif',
                fontWeight: 700,
                fontSize: '12.5px',
                textTransform: 'none',
                px: 1.75,
                py: 0.85,
                border: '1px solid #cbd5e1',
                bgcolor: '#ffffff',
                color: '#0f172a',
                boxShadow: 'none',
                '&:hover': {
                  bgcolor: '#f8fafc',
                  borderColor: '#1e3a8a',
                  color: '#1e3a8a',
                  boxShadow: 'none',
                },
              }}
            >
              Review Items ({additionalCount})
            </Button>
          )}

          <Button
            type="button"
            onClick={onOpenAddProductModal}
            sx={{
              borderRadius: '6px',
              fontFamily: '"Roboto", sans-serif',
              fontWeight: 700,
              fontSize: '12.5px',
              textTransform: 'none',
              px: 2,
              py: 0.85,
              border: '1px solid #1e3a8a',
              bgcolor: 'transparent',
              color: '#1e3a8a',
              boxShadow: 'none',
              '&:hover': {
                bgcolor: '#eff6ff',
                boxShadow: 'none',
              },
            }}
          >
            Add Another Product
          </Button>
        </Box>
      </Box>

      <OrderBundleDrawer
        open={isDrawerOpen}
        onClose={handleCloseDrawer}
        primaryItem={primaryItem}
        additionalItems={additionalItems}
        combinedTotal={combinedTotal}
        canCheckout={canCheckout}
        onRemoveAdditionalProduct={onRemoveAdditionalProduct}
        onAddAnotherProduct={handleAddFromDrawer}
        onProceedToCheckout={handleCheckoutFromDrawer}
      />
    </Box>
  );
};

export default ProductAdditionalItemsCard;
