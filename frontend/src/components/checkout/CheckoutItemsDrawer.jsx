import React from 'react';
import { Box, Button, Divider, Drawer, IconButton, Typography } from '@mui/material';
import CheckoutItemRow from './CheckoutItemRow';
import {
  CUSTOMER_COLORS,
  CUSTOMER_FONTS,
  customerSecondaryButtonSx,
} from '../../config/customerThemeTokens';
import { formatPeso } from './formatPeso';

// Slide-over drawer for reviewing, adjusting quantities, adding cut lengths, or removing checkout items
const CheckoutItemsDrawer = ({
  open,
  onClose,
  orderItems = [],
  orderTotal = 0,
  computeItemUnitPrice,
  computeItemOriginalPrice,
  getItemDiscountPercent,
  onUpdateItemQuantity,
  onRemoveItem,
  onOpenAddProductModal,
}) => {
  const totalSheetsCount = orderItems.reduce((sum, item) => sum + (Number(item?.quantity) || 1), 0);

  const handleAddOtherProductsFromDrawer = () => {
    onClose();
    onOpenAddProductModal?.(null);
  };

  const handleAddAnotherLengthFromDrawer = (productId) => {
    onClose();
    onOpenAddProductModal?.(productId);
  };

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={(_event, reason) => {
        if (reason !== 'backdropClick') onClose();
      }}
      PaperProps={{
        sx: {
          width: { xs: '100%', sm: 540 },
          maxWidth: '100vw',
          bgcolor: '#ffffff',
          boxShadow: '-12px 0 36px rgba(15, 23, 42, 0.12)',
          display: 'flex',
          flexDirection: 'column',
        },
      }}
    >
      <Box
        sx={{
          px: { xs: 2.5, sm: 3 },
          py: 2.25,
          borderBottom: `1px solid ${CUSTOMER_COLORS.border}`,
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
              fontFamily: CUSTOMER_FONTS.heading,
              fontWeight: 800,
              fontSize: '1.1rem',
              color: CUSTOMER_COLORS.inkPrimary,
              lineHeight: 1.25,
            }}
          >
            Your Items ({orderItems.length})
          </Typography>
          <Typography
            sx={{
              fontFamily: CUSTOMER_FONTS.body,
              fontSize: '12.5px',
              color: CUSTOMER_COLORS.inkMuted,
              mt: 0.4,
            }}
          >
            Adjust sheet quantities, add another cut length, or remove items.
          </Typography>
        </Box>

        <IconButton
          onClick={onClose}
          size="small"
          aria-label="Close items drawer"
          sx={{
            color: CUSTOMER_COLORS.inkBody,
            bgcolor: CUSTOMER_COLORS.surfaceMuted,
            borderRadius: '6px',
            '&:hover': { bgcolor: CUSTOMER_COLORS.border },
          }}
        >
          <i className="fi fi-rr-cross" style={{ fontSize: '12px' }} />
        </IconButton>
      </Box>

      <Box
        sx={{
          flex: 1,
          overflowY: 'auto',
          px: { xs: 2.5, sm: 3 },
          py: 1,
        }}
      >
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
                onAddAnotherLength={() => handleAddAnotherLengthFromDrawer(item.product?.id)}
              />
              {idx < orderItems.length - 1 && <Divider sx={{ borderColor: CUSTOMER_COLORS.border }} />}
            </React.Fragment>
          );
        })}
      </Box>

      <Box
        sx={{
          px: { xs: 2.5, sm: 3 },
          py: 2.25,
          borderTop: `1px solid ${CUSTOMER_COLORS.border}`,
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
          <Box>
            <Typography
              sx={{
                fontFamily: CUSTOMER_FONTS.heading,
                fontWeight: 700,
                fontSize: '13.5px',
                color: CUSTOMER_COLORS.inkPrimary,
              }}
            >
              Items Subtotal
            </Typography>
            <Typography
              sx={{
                fontFamily: CUSTOMER_FONTS.body,
                fontSize: '12px',
                color: CUSTOMER_COLORS.inkMuted,
              }}
            >
              {orderItems.length} {orderItems.length === 1 ? 'product' : 'products'} · {totalSheetsCount}{' '}
              {totalSheetsCount === 1 ? 'sheet' : 'sheets'}
            </Typography>
          </Box>

          <Typography
            sx={{
              fontFamily: CUSTOMER_FONTS.heading,
              fontWeight: 900,
              fontSize: '1.3rem',
              color: CUSTOMER_COLORS.inkPrimary,
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {formatPeso(orderTotal)}
          </Typography>
        </Box>

        <Button
          type="button"
          fullWidth
          onClick={handleAddOtherProductsFromDrawer}
          sx={{
            ...customerSecondaryButtonSx,
            borderRadius: '6px',
            borderColor: CUSTOMER_COLORS.navy,
            color: CUSTOMER_COLORS.navy,
            '&:hover': {
              bgcolor: CUSTOMER_COLORS.navyTint,
              borderColor: CUSTOMER_COLORS.navyHover,
              boxShadow: 'none',
            },
          }}
        >
          Add Other Products
        </Button>
      </Box>
    </Drawer>
  );
};

export default CheckoutItemsDrawer;
