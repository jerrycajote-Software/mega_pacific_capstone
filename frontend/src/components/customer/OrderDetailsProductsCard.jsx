import React from 'react';
import { Box, Button, Chip, Divider, Paper, Typography } from '@mui/material';
import { getColorHex } from '../../constants/roofingSpecs';
import { formatPeso } from '../checkout/formatPeso';

// Clean invoice-style table of ordered products without nested gray boxes
const OrderDetailsProductsCard = ({
  items = [],
  totalItemsCount = 0,
  calculatedItemsSubtotal = 0,
  isCompleted = false,
  isPickup = false,
  onOpenViewReview,
  onOpenWriteReview,
}) => {
  return (
    <Paper
      elevation={0}
      sx={{
        p: { xs: 2.5, sm: 3 },
        borderRadius: '12px',
        border: '1px solid #e2e8f0',
        bgcolor: '#ffffff',
        boxShadow: 'none',
      }}
    >
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', pb: 2, mb: 1, borderBottom: '1px solid', borderColor: 'divider' }}>
        <Typography variant="h6" fontWeight={800} color="text.primary" sx={{ fontSize: '1.1rem' }}>
          Ordered Products
        </Typography>
        <Chip
          label={`${totalItemsCount} ${totalItemsCount === 1 ? 'Item' : 'Items'}`}
          size="small"
          sx={{ fontWeight: 700, bgcolor: 'action.hover', color: 'text.secondary' }}
        />
      </Box>

      {isCompleted && (
        <Box sx={{ my: 2, p: 1.75, borderRadius: '10px', bgcolor: '#eff6ff', border: '1px solid #bfdbfe', display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Box
            component="img"
            src="/receive_order.png"
            alt={isPickup ? 'Order Received & Picked Up' : 'Order Successfully Delivered'}
            sx={{ width: 40, height: 40, objectFit: 'contain', flexShrink: 0 }}
          />
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography sx={{ fontFamily: '"Montserrat", sans-serif', fontWeight: 700, fontSize: '14px', color: '#1e3a8a', lineHeight: 1.3 }}>
              {isPickup ? 'Order Received & Picked Up' : 'Order Successfully Delivered'}
            </Typography>
            <Typography sx={{ fontFamily: '"Inter", sans-serif', fontSize: '12.5px', color: '#475569', display: 'block', mt: 0.25 }}>
              Share your experience below to help other homeowners and contractors.
            </Typography>
          </Box>
        </Box>
      )}

      {/* Column headers on desktop */}
      <Box sx={{ display: { xs: 'none', sm: 'grid' }, gridTemplateColumns: '64px 1fr 170px 120px', gap: 2, py: 1, borderBottom: '1px solid', borderColor: 'divider' }}>
        <Typography variant="caption" color="text.secondary" fontWeight={700} sx={{ gridColumn: '1 / 3' }}>
          Product & Specifications
        </Typography>
        <Typography variant="caption" color="text.secondary" fontWeight={700} textAlign="right">
          Qty & Rate
        </Typography>
        <Typography variant="caption" color="text.secondary" fontWeight={700} textAlign="right">
          Amount
        </Typography>
      </Box>

      <Box>
        {items.map((item, idx) => {
          const colorHex = getColorHex(item?.color);
          const itemImg = item?.product?.imageUrls?.[0] || item?.product?.imageUrl;
          const unitPrice = Number(item?.price || item?.unitPrice || 0);
          const len = item?.customLength ? Number(item.customLength) : 1;
          const qty = Number(item?.quantity) || 1;
          const itemLineTotal = unitPrice * len * qty;
          const thicknessLabel = item?.thickness || item?.variantName || item?.variant?.name;
          const rateSummary = item?.customLength
            ? `${qty} ${qty === 1 ? 'sheet' : 'sheets'} × ${len}m (${formatPeso(unitPrice)}/m)`
            : `${qty} ${qty === 1 ? 'pc' : 'pcs'} × ${formatPeso(unitPrice)}`;

          return (
            <React.Fragment key={item?.id || idx}>
              <Box
                sx={{
                  py: 2,
                  display: { xs: 'flex', sm: 'grid' },
                  flexDirection: { xs: 'column', sm: 'row' },
                  gridTemplateColumns: { sm: '64px 1fr 170px 120px' },
                  gap: { xs: 1.5, sm: 2 },
                  alignItems: { xs: 'stretch', sm: 'center' },
                }}
              >
                <Box sx={{ display: 'flex', gap: 1.75, alignItems: 'center', gridColumn: { sm: '1 / 3' }, minWidth: 0 }}>
                  <Box
                    sx={{
                      width: 64,
                      height: 64,
                      bgcolor: 'grey.50',
                      borderRadius: 2,
                      overflow: 'hidden',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      border: '1px solid',
                      borderColor: 'divider',
                      flexShrink: 0,
                    }}
                  >
                    {itemImg ? (
                      <Box component="img" src={itemImg} alt={item?.product?.name || 'Roofing Item'} sx={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    ) : (
                      <i className="fi fi-rr-box" style={{ fontSize: 22, color: '#94a3b8' }} />
                    )}
                  </Box>

                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography variant="subtitle2" fontWeight={800} color="text.primary" sx={{ lineHeight: 1.3 }}>
                      {item?.product?.name || 'Metal Roofing Profile'}
                    </Typography>

                    <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', columnGap: 1, rowGap: 0.5, mt: 0.5 }}>
                      <Typography variant="caption" color="text.secondary" fontWeight={600}>
                        {item?.product?.type || 'Pre-Engineered Steel'}
                      </Typography>

                      {item?.customLength && (
                        <>
                          <Typography variant="caption" color="text.disabled">•</Typography>
                          <Chip
                            label={`${item.customLength}m Cut`}
                            size="small"
                            variant="outlined"
                            sx={{ height: 20, fontSize: '0.7rem', fontWeight: 700, color: 'primary.main', borderColor: 'primary.main' }}
                          />
                        </>
                      )}

                      {thicknessLabel && (
                        <>
                          <Typography variant="caption" color="text.disabled">•</Typography>
                          <Typography variant="caption" color="text.secondary" fontWeight={600}>
                            {thicknessLabel}
                          </Typography>
                        </>
                      )}

                      {item?.color && (
                        <>
                          <Typography variant="caption" color="text.disabled">•</Typography>
                          <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5 }}>
                            {colorHex && (
                              <Box sx={{ width: 9, height: 9, borderRadius: '50%', bgcolor: colorHex, border: '1px solid rgba(15, 23, 42, 0.2)', flexShrink: 0 }} />
                            )}
                            <Typography variant="caption" color="text.secondary" fontWeight={600}>
                              {item.color}
                            </Typography>
                          </Box>
                        </>
                      )}
                    </Box>

                    {isCompleted && (
                      <Box sx={{ mt: 1 }}>
                        <Button
                          type="button"
                          variant="outlined"
                          size="small"
                          onClick={() => (item?.isReviewed ? onOpenViewReview(item) : onOpenWriteReview(item))}
                          sx={{
                            borderRadius: '6px',
                            textTransform: 'none',
                            py: 0.35,
                            px: 1.5,
                            fontFamily: '"Inter", sans-serif',
                            fontWeight: 700,
                            fontSize: '0.75rem',
                            borderColor: item?.isReviewed ? '#bfdbfe' : '#cbd5e1',
                            color: item?.isReviewed ? '#1e3a8a' : '#0f172a',
                            bgcolor: item?.isReviewed ? '#eff6ff' : '#ffffff',
                            '&:hover': {
                              bgcolor: item?.isReviewed ? '#dbeafe' : '#f8fafc',
                              borderColor: '#1e3a8a',
                            },
                          }}
                        >
                          {item?.isReviewed ? 'View Review' : 'Write Review'}
                        </Button>
                      </Box>
                    )}
                  </Box>
                </Box>

                {/* Desktop quantity/rate and line amount columns */}
                <Typography variant="caption" color="text.secondary" sx={{ display: { xs: 'none', sm: 'block' }, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
                  {rateSummary}
                </Typography>

                <Typography variant="subtitle1" fontWeight={800} color="text.primary" sx={{ display: { xs: 'none', sm: 'block' }, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
                  {formatPeso(itemLineTotal)}
                </Typography>

                {/* Mobile quantity/rate + total row */}
                <Box sx={{ display: { xs: 'flex', sm: 'none' }, justifyContent: 'space-between', alignItems: 'baseline', pt: 0.5 }}>
                  <Typography variant="caption" color="text.secondary">{rateSummary}</Typography>
                  <Typography variant="subtitle2" fontWeight={800} sx={{ fontVariantNumeric: 'tabular-nums' }}>
                    {formatPeso(itemLineTotal)}
                  </Typography>
                </Box>
              </Box>

              {idx < items.length - 1 && <Divider />}
            </React.Fragment>
          );
        })}
      </Box>

      <Box sx={{ mt: 1, pt: 2, borderTop: '1px solid', borderColor: 'divider', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography variant="body2" fontWeight={700} color="text.secondary">
          Items Subtotal
        </Typography>
        <Typography variant="h6" fontWeight={900} color="text.primary" sx={{ fontVariantNumeric: 'tabular-nums' }}>
          {formatPeso(calculatedItemsSubtotal)}
        </Typography>
      </Box>
    </Paper>
  );
};

export default OrderDetailsProductsCard;
