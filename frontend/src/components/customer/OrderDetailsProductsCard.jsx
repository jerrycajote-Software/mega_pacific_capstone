import React from 'react';
import { Box, Button, Divider, Typography } from '@mui/material';
import { getColorHex } from '../../constants/roofingSpecs';
import { formatPeso } from '../checkout/formatPeso';

// Clean editorial table of ordered items rendered directly on the document canvas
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
    <Box>
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'baseline',
          flexWrap: 'wrap',
          gap: 1,
          pb: 1.5,
          borderBottom: '1px solid #e2e8f0',
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1.25 }}>
          <Typography
            component="h2"
            sx={{ fontFamily: '"Roboto", sans-serif', fontWeight: 700, fontSize: '1rem', color: '#0f172a' }}
          >
            Ordered Products
          </Typography>
          <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 600 }}>
            {totalItemsCount} {totalItemsCount === 1 ? 'item' : 'items'}
          </Typography>
        </Box>
        {isCompleted && (
          <Typography variant="caption" sx={{ color: '#64748b' }}>
            {isPickup ? 'Picked up' : 'Delivered'} · Share a review on any item below
          </Typography>
        )}
      </Box>

      {/* Column headers on desktop */}
      <Box
        sx={{
          display: { xs: 'none', sm: 'grid' },
          gridTemplateColumns: '56px 1fr 165px 115px',
          gap: 2,
          py: 1.25,
          borderBottom: '1px solid #e2e8f0',
        }}
      >
        <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 600, gridColumn: '1 / 3' }}>
          Product &amp; Specifications
        </Typography>
        <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 600, textAlign: 'right' }}>
          Qty &amp; Rate
        </Typography>
        <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 600, textAlign: 'right' }}>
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
                  gridTemplateColumns: { sm: '56px 1fr 165px 115px' },
                  gap: { xs: 1.5, sm: 2 },
                  alignItems: { xs: 'stretch', sm: 'center' },
                }}
              >
                <Box sx={{ display: 'flex', gap: 1.75, alignItems: 'center', gridColumn: { sm: '1 / 3' }, minWidth: 0 }}>
                  <Box
                    sx={{
                      width: 56,
                      height: 56,
                      bgcolor: '#f8fafc',
                      borderRadius: '8px',
                      overflow: 'hidden',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      border: '1px solid #e2e8f0',
                      flexShrink: 0,
                    }}
                  >
                    {itemImg ? (
                      <Box
                        component="img"
                        src={itemImg}
                        alt={item?.product?.name || 'Roofing Item'}
                        sx={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    ) : (
                      <i className="fi fi-rr-box" style={{ fontSize: 20, color: '#94a3b8' }} />
                    )}
                  </Box>

                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography variant="subtitle2" fontWeight={700} color="#0f172a" sx={{ lineHeight: 1.3 }}>
                      {item?.product?.name || 'Metal Roofing Profile'}
                    </Typography>

                    <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', columnGap: 1, rowGap: 0.4, mt: 0.4 }}>
                      <Typography variant="caption" color="#475569">
                        {item?.product?.type || 'Steel Roofing'}
                      </Typography>

                      {item?.customLength && (
                        <>
                          <Typography variant="caption" color="#cbd5e1">·</Typography>
                          <Typography variant="caption" sx={{ fontWeight: 600, color: '#1e3a8a' }}>
                            {item.customLength}m cut
                          </Typography>
                        </>
                      )}

                      {thicknessLabel && (
                        <>
                          <Typography variant="caption" color="#cbd5e1">·</Typography>
                          <Typography variant="caption" color="#475569">
                            {thicknessLabel}
                          </Typography>
                        </>
                      )}

                      {item?.color && (
                        <>
                          <Typography variant="caption" color="#cbd5e1">·</Typography>
                          <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5 }}>
                            {colorHex && (
                              <Box
                                sx={{
                                  width: 8,
                                  height: 8,
                                  borderRadius: '50%',
                                  bgcolor: colorHex,
                                  border: '1px solid rgba(15, 23, 42, 0.2)',
                                  flexShrink: 0,
                                }}
                              />
                            )}
                            <Typography variant="caption" color="#475569">
                              {item.color}
                            </Typography>
                          </Box>
                        </>
                      )}
                    </Box>

                    {isCompleted && (
                      <Box sx={{ mt: 0.75 }}>
                        <Button
                          type="button"
                          variant="text"
                          size="small"
                          onClick={() => (item?.isReviewed ? onOpenViewReview(item) : onOpenWriteReview(item))}
                          sx={{
                            p: 0,
                            minWidth: 'auto',
                            textTransform: 'none',
                            fontFamily: '"Roboto", sans-serif',
                            fontWeight: 600,
                            fontSize: '0.78rem',
                            color: '#1e3a8a',
                            textDecoration: 'none',
                            '&:hover': { bgcolor: 'transparent', color: '#172554', textDecoration: 'none' },
                          }}
                        >
                          {item?.isReviewed ? 'View Review' : 'Write Review'}
                        </Button>
                      </Box>
                    )}
                  </Box>
                </Box>

                {/* Desktop quantity/rate and line amount columns */}
                <Typography
                  variant="caption"
                  color="#64748b"
                  sx={{ display: { xs: 'none', sm: 'block' }, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}
                >
                  {rateSummary}
                </Typography>

                <Typography
                  variant="subtitle2"
                  fontWeight={700}
                  color="#0f172a"
                  sx={{ display: { xs: 'none', sm: 'block' }, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}
                >
                  {formatPeso(itemLineTotal)}
                </Typography>

                {/* Mobile quantity/rate + total row */}
                <Box sx={{ display: { xs: 'flex', sm: 'none' }, justifyContent: 'space-between', alignItems: 'baseline', pt: 0.5 }}>
                  <Typography variant="caption" color="#64748b" sx={{ fontVariantNumeric: 'tabular-nums' }}>
                    {rateSummary}
                  </Typography>
                  <Typography variant="subtitle2" fontWeight={700} color="#0f172a" sx={{ fontVariantNumeric: 'tabular-nums' }}>
                    {formatPeso(itemLineTotal)}
                  </Typography>
                </Box>
              </Box>

              {idx < items.length - 1 && <Divider sx={{ borderColor: '#f1f5f9' }} />}
            </React.Fragment>
          );
        })}
      </Box>

      <Box sx={{ mt: 1, pt: 2, borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography variant="body2" color="#64748b" fontWeight={600}>
          Items Subtotal
        </Typography>
        <Typography
          sx={{
            fontFamily: '"Roboto", sans-serif',
            fontWeight: 700,
            fontSize: '1rem',
            color: '#0f172a',
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          {formatPeso(calculatedItemsSubtotal)}
        </Typography>
      </Box>
    </Box>
  );
};

export default OrderDetailsProductsCard;
