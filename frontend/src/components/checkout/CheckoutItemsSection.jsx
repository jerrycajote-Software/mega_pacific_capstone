import React from 'react';
import { Box, Button, Divider, Typography } from '@mui/material';
import CheckoutSectionCard from './CheckoutSectionCard';
import CheckoutItemRow from './CheckoutItemRow';

// Section 1: full-width list of order items with quantity and product actions
const CheckoutItemsSection = ({
  orderItems,
  computeItemUnitPrice,
  computeItemOriginalPrice,
  getItemDiscountPercent,
  onUpdateItemQuantity,
  onRemoveItem,
  onOpenAddProductModal,
}) => {
  return (
    <CheckoutSectionCard
      stepNumber={1}
      title={`Your Items (${orderItems.length})`}
      subtitle="Check your items, quantities, and cut lengths before paying."
      action={
        <Button
          type="button"
          variant="outlined"
          color="primary"
          size="small"
          onClick={() => onOpenAddProductModal(null)}
          sx={{
            borderRadius: 2,
            fontWeight: 700,
            textTransform: 'none',
            px: 2,
            py: 0.75,
          }}
        >
          Add Other Products
        </Button>
      }
    >
      <Box
        sx={{
          display: { xs: 'none', md: 'grid' },
          gridTemplateColumns: '72px 1fr 120px 128px 120px 40px',
          gap: 2,
          pb: 1,
          borderBottom: '1px solid',
          borderColor: 'divider',
        }}
      >
        <Typography variant="caption" color="text.secondary" fontWeight={700} sx={{ gridColumn: '1 / 3' }}>
          Product
        </Typography>
        <Typography variant="caption" color="text.secondary" fontWeight={700}>
          Price
        </Typography>
        <Typography variant="caption" color="text.secondary" fontWeight={700} textAlign="center">
          Quantity
        </Typography>
        <Typography variant="caption" color="text.secondary" fontWeight={700} textAlign="right">
          Total
        </Typography>
        <Box />
      </Box>

      <Box>
        {orderItems.map((item, idx) => {
          const itemKey = item.orderItemId || idx;
          const unitPrice = computeItemUnitPrice(item);
          const originalPrice = computeItemOriginalPrice(item);
          const discountPercent = getItemDiscountPercent(item);

          return (
            <React.Fragment key={itemKey}>
              <CheckoutItemRow
                item={item}
                unitPrice={unitPrice}
                originalPrice={originalPrice}
                discountPercent={discountPercent}
                onDecreaseQuantity={() => onUpdateItemQuantity(item.orderItemId, (item.quantity || 1) - 1)}
                onIncreaseQuantity={() => onUpdateItemQuantity(item.orderItemId, (item.quantity || 1) + 1)}
                onRemoveItem={() => onRemoveItem(item.orderItemId)}
                onAddAnotherLength={() => onOpenAddProductModal(item.product?.id)}
              />
              {idx < orderItems.length - 1 && <Divider />}
            </React.Fragment>
          );
        })}
      </Box>
    </CheckoutSectionCard>
  );
};

export default CheckoutItemsSection;
