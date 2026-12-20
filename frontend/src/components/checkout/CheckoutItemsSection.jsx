import React from 'react';
import { Box, Button, Divider } from '@mui/material';
import CheckoutSectionCard from './CheckoutSectionCard';
import CheckoutItemRow from './CheckoutItemRow';
import { CUSTOMER_COLORS, CUSTOMER_FONTS } from '../../config/customerThemeTokens';

// Section 1 inside the unified sheet: compact order item rows and add-product action
const CheckoutItemsSection = ({
  orderItems,
  computeItemUnitPrice,
  computeItemOriginalPrice,
  getItemDiscountPercent,
  onUpdateItemQuantity,
  onRemoveItem,
  onOpenAddProductModal,
  embedded = true,
}) => {
  return (
    <CheckoutSectionCard
      embedded={embedded}
      title={`1. Your Items (${orderItems.length})`}
      action={
        <Button
          type="button"
          size="small"
          variant="text"
          onClick={() => onOpenAddProductModal(null)}
          sx={{
            p: 0,
            minWidth: 'auto',
            textTransform: 'none',
            fontFamily: CUSTOMER_FONTS.heading,
            fontWeight: 700,
            fontSize: '0.84rem',
            color: CUSTOMER_COLORS.navy,
            textDecoration: 'none',
            '&:hover': { bgcolor: 'transparent', color: CUSTOMER_COLORS.navyHover, textDecoration: 'none' },
          }}
        >
          Add Other Products
        </Button>
      }
    >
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
              {idx < orderItems.length - 1 && <Divider sx={{ borderColor: CUSTOMER_COLORS.border }} />}
            </React.Fragment>
          );
        })}
      </Box>
    </CheckoutSectionCard>
  );
};

export default CheckoutItemsSection;
