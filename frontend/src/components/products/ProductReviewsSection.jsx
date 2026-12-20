import React from 'react';
import { Avatar, Box, Rating, Stack, Typography } from '@mui/material';
import { ReviewsListSkeleton } from '../common/CustomerSkeletons';

// Card-free customer reviews section using an Apple/Aesop 2-column hairline editorial layout
const ProductReviewsSection = ({
  reviews = [],
  reviewCount = 0,
  averageRating = 0,
  fetchingReviews = false,
  currentUser,
}) => {
  const totalCount = reviews.length || reviewCount || 0;

  const computedAverage =
    reviews.length > 0
      ? reviews.reduce((sum, item) => sum + (Number(item?.rating) || 0), 0) / reviews.length
      : Number(averageRating) || 0;

  return (
    <Box
      component="section"
      aria-label="Customer Reviews"
      sx={{
        mt: { xs: 5, md: 7 },
        pt: { xs: 4, md: 6 },
        borderTop: '1px solid #e2e8f0',
      }}
    >
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: '4fr 8fr' },
          gap: { xs: 3, md: 6 },
          alignItems: 'start',
        }}
      >
        {/* Left summary column */}
        <Box>
          <Typography
            component="h2"
            sx={{
              fontFamily: '"Roboto", sans-serif',
              fontWeight: 800,
              fontSize: { xs: '1.25rem', sm: '1.4rem' },
              color: '#0f172a',
              letterSpacing: '-0.02em',
              mb: 1.5,
            }}
          >
            Customer Reviews
          </Typography>

          <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1 }}>
            <Typography
              sx={{
                fontFamily: '"Roboto", sans-serif',
                fontWeight: 900,
                fontSize: '2.25rem',
                lineHeight: 1,
                color: '#0f172a',
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {computedAverage.toFixed(1)}
            </Typography>
            <Typography sx={{ fontFamily: '"Roboto", sans-serif', fontSize: '13px', color: '#64748b' }}>
              out of 5
            </Typography>
          </Box>

          <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 1 }}>
            <Rating value={computedAverage} precision={0.1} size="small" readOnly />
            <Typography sx={{ fontFamily: '"Roboto", sans-serif', fontSize: '13px', color: '#64748b', fontVariantNumeric: 'tabular-nums' }}>
              ({totalCount} {totalCount === 1 ? 'review' : 'reviews'})
            </Typography>
          </Stack>

          <Typography sx={{ fontFamily: '"Roboto", sans-serif', fontSize: '13px', color: '#64748b', mt: 1.5, lineHeight: 1.55 }}>
            Verified ratings and project feedback from customers who ordered this roofing profile.
          </Typography>
        </Box>

        {/* Right borderless review stream */}
        <Box>
          {fetchingReviews ? (
            <ReviewsListSkeleton rows={3} />
          ) : reviews.length === 0 ? (
            <Box sx={{ py: { xs: 1, md: 0.5 } }}>
              <Typography
                sx={{
                  fontFamily: '"Roboto", sans-serif',
                  fontWeight: 700,
                  fontSize: '15px',
                  color: '#0f172a',
                  mb: 0.5,
                }}
              >
                No customer reviews yet
              </Typography>
              <Typography
                sx={{
                  fontFamily: '"Roboto", sans-serif',
                  fontSize: '14px',
                  color: '#64748b',
                  lineHeight: 1.6,
                  maxWidth: 520,
                }}
              >
                Reviews will appear here as a clean list once customers have ordered and rated this product.
              </Typography>
            </Box>
          ) : (
            <Box sx={{ borderTop: '1px solid #e2e8f0' }}>
              {reviews.map((review) => {
                const avatarSrc =
                  review.user?.id && currentUser?.id && review.user.id === currentUser.id
                    ? currentUser?.avatarUrl ||
                      review.user?.avatarUrl ||
                      review.user?.customerProfile?.avatarUrl ||
                      '/default-profile.png'
                    : review.user?.avatarUrl ||
                      review.user?.customerProfile?.avatarUrl ||
                      '/default-profile.png';

                return (
                  <Box
                    key={review.id}
                    component="article"
                    sx={{
                      py: 3,
                      borderBottom: '1px solid #e2e8f0',
                    }}
                  >
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1.5, mb: 1.25 }}>
                      <Stack direction="row" spacing={1.25} alignItems="center">
                        <Avatar
                          src={avatarSrc}
                          alt={review.user?.name || 'Customer'}
                          sx={{
                            width: 32,
                            height: 32,
                            bgcolor: '#eff6ff',
                            color: '#1e3a8a',
                            fontFamily: '"Roboto", sans-serif',
                            fontWeight: 700,
                            fontSize: '13px',
                          }}
                        />
                        <Box sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
                          <Typography sx={{ fontFamily: '"Roboto", sans-serif', fontWeight: 700, fontSize: '13.5px', color: '#0f172a' }}>
                            {review.user?.name || 'Verified Customer'}
                          </Typography>
                          <Rating value={review.rating} size="small" readOnly />
                        </Box>
                      </Stack>

                      <Typography sx={{ fontFamily: '"Roboto", sans-serif', fontSize: '12px', color: '#64748b' }}>
                        {new Date(review.createdAt).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                        })}
                      </Typography>
                    </Box>

                    {review.title && (
                      <Typography
                        sx={{
                          fontFamily: '"Roboto", sans-serif',
                          fontWeight: 700,
                          fontSize: '14.5px',
                          color: '#0f172a',
                          mb: 0.75,
                        }}
                      >
                        {review.title}
                      </Typography>
                    )}

                    <Typography
                      sx={{
                        fontFamily: '"Roboto", sans-serif',
                        fontSize: '14px',
                        lineHeight: 1.65,
                        color: '#475569',
                        mb: review.imageUrls?.length ? 1.75 : 0,
                      }}
                    >
                      {review.comment}
                    </Typography>

                    {review.imageUrls && review.imageUrls.length > 0 && (
                      <Stack direction="row" spacing={1} sx={{ mb: review.reply ? 1.75 : 0 }}>
                        {review.imageUrls.map((img, idx) => (
                          <Box
                            key={idx}
                            component="img"
                            src={img}
                            alt={`Review photo ${idx + 1}`}
                            sx={{
                              width: 60,
                              height: 60,
                              objectFit: 'cover',
                              borderRadius: '4px',
                            }}
                          />
                        ))}
                      </Stack>
                    )}

                    {review.reply && (
                      <Box
                        sx={{
                          mt: 2,
                          pt: 1.5,
                          pl: 2,
                          borderTop: '1px solid #f1f5f9',
                          borderLeft: '1px solid #cbd5e1',
                        }}
                      >
                        <Stack direction="row" spacing={1} alignItems="center" mb={0.5} flexWrap="wrap">
                          <Typography sx={{ fontFamily: '"Roboto", sans-serif', fontWeight: 700, fontSize: '12.5px', color: '#0f172a' }}>
                            {review.reply.user?.name || 'Mega Pacific Team'}
                          </Typography>
                          {review.reply.user?.role && (
                            <Typography
                              component="span"
                              sx={{
                                fontFamily: '"Roboto", sans-serif',
                                fontSize: '11px',
                                textTransform: 'uppercase',
                                fontWeight: 700,
                                color: '#1e3a8a',
                              }}
                            >
                              · {review.reply.user.role}
                            </Typography>
                          )}
                          <Typography sx={{ fontFamily: '"Roboto", sans-serif', fontSize: '11.5px', color: '#64748b' }}>
                            ·{' '}
                            {new Date(review.reply.createdAt).toLocaleDateString('en-US', {
                              year: 'numeric',
                              month: 'short',
                              day: 'numeric',
                            })}
                          </Typography>
                        </Stack>
                        <Typography sx={{ fontFamily: '"Roboto", sans-serif', fontSize: '13.5px', lineHeight: 1.55, color: '#475569' }}>
                          {review.reply.comment}
                        </Typography>
                      </Box>
                    )}
                  </Box>
                );
              })}
            </Box>
          )}
        </Box>
      </Box>
    </Box>
  );
};

export default ProductReviewsSection;
