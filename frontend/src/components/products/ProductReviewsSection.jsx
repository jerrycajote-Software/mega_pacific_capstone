import React from 'react';
import { Avatar, Box, Chip, CircularProgress, Paper, Rating, Stack, Typography } from '@mui/material';
import { CustomEmptyReviewsIcon } from '../icons';

// Customer reviews section using single-elevation cards and Navy & Slate typography
const ProductReviewsSection = ({ reviews = [], reviewCount = 0, fetchingReviews = false, currentUser }) => {
  const totalCount = reviews.length || reviewCount || 0;

  return (
    <Box sx={{ mt: 6 }}>
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 2,
          mb: 3,
          pb: 1.75,
          borderBottom: '1px solid #e2e8f0',
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Typography
            component="h2"
            sx={{
              fontFamily: '"Montserrat", sans-serif',
              fontWeight: 800,
              fontSize: { xs: '1.25rem', sm: '1.45rem' },
              color: '#0f172a',
              letterSpacing: '-0.02em',
            }}
          >
            Customer Reviews
          </Typography>
          <Chip
            label={totalCount}
            size="small"
            sx={{
              bgcolor: '#f1f5f9',
              color: '#0f172a',
              border: '1px solid #e2e8f0',
              fontFamily: '"Inter", sans-serif',
              fontWeight: 700,
              fontVariantNumeric: 'tabular-nums',
            }}
          />
        </Box>
      </Box>

      {fetchingReviews ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 5 }}>
          <CircularProgress size={32} sx={{ color: '#1e3a8a' }} />
        </Box>
      ) : reviews.length === 0 ? (
        <Paper
          elevation={0}
          sx={{
            p: { xs: 4, sm: 5 },
            textAlign: 'center',
            borderRadius: '12px',
            border: '1px solid #e2e8f0',
            bgcolor: '#ffffff',
            boxShadow: 'none',
          }}
        >
          <Box sx={{ mb: 2, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <CustomEmptyReviewsIcon size={54} />
          </Box>
          <Typography
            sx={{
              fontFamily: '"Montserrat", sans-serif',
              fontWeight: 700,
              fontSize: '1.05rem',
              color: '#0f172a',
              mb: 0.75,
            }}
          >
            No customer reviews yet
          </Typography>
          <Typography
            sx={{
              fontFamily: '"Inter", sans-serif',
              fontSize: '14px',
              color: '#64748b',
              maxWidth: 440,
              mx: 'auto',
            }}
          >
            Reviews will appear here once customers have ordered and rated this product.
          </Typography>
        </Paper>
      ) : (
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2.5 }}>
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
              <Paper
                key={review.id}
                elevation={0}
                sx={{
                  p: 3,
                  borderRadius: '12px',
                  border: '1px solid #e2e8f0',
                  bgcolor: '#ffffff',
                  height: '100%',
                  boxShadow: 'none',
                }}
              >
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 1.5, mb: 2 }}>
                  <Stack direction="row" spacing={1.5} alignItems="center">
                    <Avatar
                      src={avatarSrc}
                      alt={review.user?.name || 'Customer'}
                      sx={{
                        width: 40,
                        height: 40,
                        bgcolor: '#eff6ff',
                        color: '#1e3a8a',
                        border: '1px solid #bfdbfe',
                        fontFamily: '"Montserrat", sans-serif',
                        fontWeight: 700,
                      }}
                    />
                    <Box>
                      <Typography sx={{ fontFamily: '"Inter", sans-serif', fontWeight: 700, fontSize: '14px', color: '#0f172a' }}>
                        {review.user?.name || 'Verified Customer'}
                      </Typography>
                      <Typography sx={{ fontFamily: '"Inter", sans-serif', fontSize: '12px', color: '#64748b' }}>
                        {new Date(review.createdAt).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                        })}
                      </Typography>
                    </Box>
                  </Stack>
                  <Rating value={review.rating} size="small" readOnly />
                </Box>

                {review.title && (
                  <Typography
                    sx={{
                      fontFamily: '"Montserrat", sans-serif',
                      fontWeight: 700,
                      fontSize: '15px',
                      color: '#0f172a',
                      mb: 0.75,
                    }}
                  >
                    {review.title}
                  </Typography>
                )}

                <Typography
                  sx={{
                    fontFamily: '"Inter", sans-serif',
                    fontSize: '14px',
                    lineHeight: 1.6,
                    color: '#475569',
                    mb: review.imageUrls?.length ? 2 : 0,
                  }}
                >
                  {review.comment}
                </Typography>

                {review.imageUrls && review.imageUrls.length > 0 && (
                  <Stack direction="row" spacing={1} sx={{ mb: review.reply ? 2 : 0 }}>
                    {review.imageUrls.map((img, idx) => (
                      <Box
                        key={idx}
                        component="img"
                        src={img}
                        alt={`Review photo ${idx + 1}`}
                        sx={{
                          width: 64,
                          height: 64,
                          objectFit: 'cover',
                          borderRadius: '8px',
                          border: '1px solid #e2e8f0',
                        }}
                      />
                    ))}
                  </Stack>
                )}

                {review.reply && (
                  <Box
                    sx={{
                      mt: 2,
                      p: 1.75,
                      borderRadius: '8px',
                      bgcolor: '#f8fafc',
                      border: '1px solid #e2e8f0',
                    }}
                  >
                    <Stack direction="row" spacing={1} alignItems="center" mb={0.75} flexWrap="wrap">
                      <Avatar
                        sx={{
                          width: 24,
                          height: 24,
                          fontSize: '11px',
                          bgcolor: '#1e3a8a',
                          color: '#ffffff',
                          fontFamily: '"Montserrat", sans-serif',
                          fontWeight: 700,
                        }}
                      >
                        {review.reply.user?.name?.charAt(0).toUpperCase() || 'M'}
                      </Avatar>
                      <Typography sx={{ fontFamily: '"Inter", sans-serif', fontWeight: 700, fontSize: '13px', color: '#0f172a' }}>
                        {review.reply.user?.name || 'Mega Pacific Team'}
                      </Typography>
                      {review.reply.user?.role && (
                        <Chip
                          label={review.reply.user.role}
                          size="small"
                          sx={{
                            height: 20,
                            fontSize: '10px',
                            textTransform: 'uppercase',
                            fontWeight: 700,
                            borderRadius: '4px',
                            bgcolor: '#eff6ff',
                            color: '#1e3a8a',
                            border: '1px solid #bfdbfe',
                          }}
                        />
                      )}
                      <Typography sx={{ fontFamily: '"Inter", sans-serif', fontSize: '11.5px', color: '#64748b' }}>
                        {new Date(review.reply.createdAt).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                        })}
                      </Typography>
                    </Stack>
                    <Typography sx={{ fontFamily: '"Inter", sans-serif', fontSize: '13.5px', lineHeight: 1.55, color: '#475569' }}>
                      {review.reply.comment}
                    </Typography>
                  </Box>
                )}
              </Paper>
            );
          })}
        </Box>
      )}
    </Box>
  );
};

export default ProductReviewsSection;
