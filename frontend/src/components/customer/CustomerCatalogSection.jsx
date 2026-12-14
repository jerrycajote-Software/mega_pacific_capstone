import React from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Box, Button, CircularProgress, Paper, Typography } from '@mui/material';
import ProductCatalogCard from '../products/ProductCatalogCard';

// Best-Selling Roofing & Accessories section (Home) or Full Product Catalog section (/products)
const CustomerCatalogSection = ({
  showHero = true,
  loading = false,
  error = '',
  categories = [],
  selectedCategory = 'All',
  filteredProducts = [],
  activePreviewProductId = null,
  onSelectCategory,
  onNavigateToFullCatalog,
  onNavigateToProduct,
  onCardHoverEnter,
  onCardHoverLeave,
  onCardMobileLongPress,
}) => {
  const { t } = useTranslation();

  return (
    <Box
      component="section"
      id="customer-product-catalog"
      aria-label={showHero ? 'Best-Selling Roofing and Accessories' : 'All Roofing and Steel Products'}
      sx={{
        width: '100%',
        bgcolor: showHero ? '#ffffff' : '#f8fafc',
        borderTop: showHero ? '1px solid #e2e8f0' : 'none',
        px: { xs: 2, sm: 4, lg: '80px' },
        pt: { xs: 5, md: showHero ? '64px' : '48px' },
        pb: { xs: 6, md: '72px' },
      }}
    >
      <Box sx={{ maxWidth: 1280, mx: 'auto', display: 'flex', flexDirection: 'column', gap: '28px' }}>
        <Box
          sx={{
            display: 'flex',
            flexDirection: { xs: 'column', md: 'row' },
            justifyContent: 'space-between',
            alignItems: { xs: 'flex-start', md: 'flex-end' },
            gap: 2,
          }}
        >
          <Box sx={{ maxWidth: 640, display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <Typography
              component={showHero ? 'h2' : 'h1'}
              sx={{
                fontFamily: '"Montserrat", sans-serif',
                fontWeight: 800,
                fontSize: { xs: '1.45rem', sm: '1.65rem', md: '28px' },
                lineHeight: { xs: 1.25, md: '36px' },
                letterSpacing: '-0.6px',
                color: '#0f172a',
              }}
            >
              {showHero ? 'Best-Selling Roofing & Accessories' : t('All Roofing & Steel Products')}
            </Typography>
            <Typography sx={{ fontFamily: '"Inter", sans-serif', fontWeight: 400, fontSize: '14px', lineHeight: '21px', color: '#475569' }}>
              {showHero
                ? 'Pre-painted steel roofing cut to your exact length, plus matching ridge rolls, box gutters, and fasteners.'
                : t('Browse our full catalog of custom-cut metal roofing profiles and construction accessories.')}
            </Typography>
          </Box>

          {showHero && (
            <Box
              component="button"
              type="button"
              onClick={onNavigateToFullCatalog}
              sx={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                py: '6px',
                px: 0,
                border: 'none',
                bgcolor: 'transparent',
                cursor: 'pointer',
                fontFamily: '"Montserrat", sans-serif',
                fontWeight: 700,
                fontSize: '14px',
                color: '#1e3a8a',
                '&:hover': { color: '#172554', textDecoration: 'underline' },
              }}
            >
              View All Products
              <Box
                component="img"
                src="/assets/figma-home/icon-chevron-right.svg"
                alt=""
                aria-hidden="true"
                sx={{ width: 16, height: 16, display: 'block' }}
              />
            </Box>
          )}
        </Box>

        {!showHero && categories.length > 1 && (
          <Box
            role="tablist"
            aria-label="Filter products by category"
            sx={{
              display: 'inline-flex',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '4px',
              p: '4px',
              borderRadius: '8px',
              bgcolor: '#f1f5f9',
              border: '1px solid #e2e8f0',
              width: 'fit-content',
              maxWidth: '100%',
            }}
          >
            {categories.map((category) => {
              const isSelected = selectedCategory === category;
              return (
                <Box
                  key={category}
                  component="button"
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => onSelectCategory(category)}
                  sx={{
                    px: '14px',
                    py: '7px',
                    borderRadius: '6px',
                    border: isSelected ? '1px solid #e2e8f0' : '1px solid transparent',
                    bgcolor: isSelected ? '#ffffff' : 'transparent',
                    color: isSelected ? '#0f172a' : '#475569',
                    fontFamily: '"Inter", sans-serif',
                    fontWeight: isSelected ? 600 : 500,
                    fontSize: '13px',
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                    '&:hover': { color: '#0f172a' },
                  }}
                >
                  {category === 'All' ? t('All Products') : category}
                </Box>
              );
            })}
          </Box>
        )}

        {loading ? (
          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', py: 10 }}>
            <CircularProgress color="primary" size={44} sx={{ mb: 2 }} />
            <Typography sx={{ fontFamily: '"Inter", sans-serif', color: '#475569' }}>
              {t('Loading catalog...')}
            </Typography>
          </Box>
        ) : error ? (
          <Alert severity="error" sx={{ borderRadius: '12px' }}>
            {error}
          </Alert>
        ) : filteredProducts.length === 0 ? (
          <Paper
            elevation={0}
            sx={{
              p: { xs: 5, sm: 7 },
              textAlign: 'center',
              borderRadius: '12px',
              bgcolor: '#ffffff',
              border: '1px solid #e2e8f0',
            }}
          >
            <Typography variant="h6" sx={{ fontFamily: '"Montserrat", sans-serif', fontWeight: 700, color: '#0f172a', mb: 1 }}>
              {showHero ? t('No best sellers selected yet') : t('No products found')}
            </Typography>
            <Typography sx={{ fontFamily: '"Inter", sans-serif', fontSize: '14px', color: '#475569', mb: showHero ? 2.5 : 0 }}>
              {selectedCategory !== 'All'
                ? t('Try selecting another category.')
                : showHero
                ? t('Explore our full product catalog to view all custom-cut roofing profiles and steel accessories.')
                : t('Check back later for updated inventory.')}
            </Typography>
            {showHero && (
              <Button
                onClick={onNavigateToFullCatalog}
                sx={{
                  background: 'none',
                  bgcolor: '#1e3a8a',
                  color: '#ffffff',
                  borderRadius: '8px',
                  px: 3,
                  py: 1.1,
                  fontFamily: '"Montserrat", sans-serif',
                  fontWeight: 700,
                  fontSize: '13px',
                  textTransform: 'none',
                  boxShadow: 'none',
                  '&:hover': { background: 'none', bgcolor: '#172554', boxShadow: 'none' },
                }}
              >
                Browse All Products
              </Button>
            )}
          </Paper>
        ) : (
          <>
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: {
                  xs: '1fr',
                  sm: 'repeat(2, minmax(0, 1fr))',
                  md: 'repeat(3, minmax(0, 1fr))',
                  lg: 'repeat(4, minmax(0, 1fr))',
                },
                gap: { xs: 2, sm: '24px' },
                alignItems: 'stretch',
              }}
            >
              {filteredProducts.map((product) => (
                <ProductCatalogCard
                  key={product.id}
                  product={product}
                  isPreviewActive={activePreviewProductId === product.id}
                  onNavigateToProduct={onNavigateToProduct}
                  onHoverEnter={onCardHoverEnter}
                  onHoverLeave={onCardHoverLeave}
                  onMobileLongPress={onCardMobileLongPress}
                />
              ))}
            </Box>

            <Typography sx={{ fontFamily: '"Inter", sans-serif', fontWeight: 400, fontSize: '12px', color: '#64748b' }}>
              Quick preview: Hover over any product card on desktop (or press and hold on mobile) to check real-time coil color availability.
            </Typography>
          </>
        )}
      </Box>
    </Box>
  );
};

export default CustomerCatalogSection;
