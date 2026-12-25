import React, { Suspense, lazy, useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Box } from '@mui/material';
import HeroSection from '../../components/HeroSection';
import Home3DModelsShowcase from '../../components/Home3DModelsShowcase';
import CustomerCatalogSection from '../../components/customer/CustomerCatalogSection';
import ProductQuickViewPopover from '../../components/products/ProductQuickViewPopover';
import ProductQuickViewDrawer from '../../components/products/ProductQuickViewDrawer';
import { useCustomerCatalogData } from '../../hooks/useCustomerCatalogData';
import { useProductQuickPreview } from '../../hooks/useProductQuickPreview';
import { buildProductOptions } from './buildProductOptions';
import {
  isPicoRib1220,
  isMegaCurvedRoof,
  isHermosaTile,
  isAguaCorr1220,
  getAvailable3DModelsForProduct,
  getStudioRoofProfileByName,
} from '../../services/roofModelRegistry';
import {
  buildProductNavigationFromFixed3D,
  buildStudioReturnNavigation,
} from '../../utils/roof3DNavigation';

const Product3DViewerModal = lazy(() => import('../../components/Product3DViewerModal'));

const matchProfileProduct = (products, profileName) => {
  if (!profileName || !Array.isArray(products)) return null;
  if (isMegaCurvedRoof(profileName)) return products.find((p) => isMegaCurvedRoof(p?.name)) || null;
  if (isHermosaTile(profileName)) return products.find((p) => isHermosaTile(p?.name)) || null;
  if (isAguaCorr1220(profileName)) {
    return (
      products.find(
        (p) => isAguaCorr1220(p?.name) || String(p?.name || '').trim().toLowerCase() === 'agua corr'
      ) || null
    );
  }
  return (
    products.find(
      (p) => isPicoRib1220(p?.name) || String(p?.name || '').trim().toLowerCase() === 'pico rib'
    ) || null
  );
};

// Customer Home Page (showHero=true) and Full Product Catalog Page (showHero=false)
const DashboardPage = ({ showHero = true }) => {
  const navigate = useNavigate();
  const { safeProducts, coilInventory, loading, error } = useCustomerCatalogData();
  const {
    hoveredPreview,
    mobilePreviewProduct,
    handleCloseHoverPreview,
    handleCardHoverEnter,
    handleCardHoverLeave,
    handlePopoverMouseEnter,
    handleOpenMobilePreview,
    handleCloseMobilePreview,
  } = useProductQuickPreview();

  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selected3DModel, setSelected3DModel] = useState(null);
  const [is3DViewerModalOpen, setIs3DViewerModalOpen] = useState(false);

  const active3DProduct = matchProfileProduct(safeProducts, selected3DModel?.profileName);

  const handleCustomizeIn3D = (houseModel) => {
    setSelected3DModel(houseModel);
    setIs3DViewerModalOpen(true);
  };

  const handleClose3DViewer = () => {
    setIs3DViewerModalOpen(false);
    setSelected3DModel(null);
  };

  const handleNavigateToFullCatalog = () => {
    handleCloseHoverPreview();
    handleCloseMobilePreview();
    navigate('/products');
  };

  const handleOpen3DCustomization = () => {
    handleCloseHoverPreview();
    handleCloseMobilePreview();
    navigate('/3d-customization');
  };

  const handleSelectCatalogCategory = (category) => {
    handleCloseHoverPreview();
    setSelectedCategory(category);
  };

  const handleNavigateToProductDetail = useCallback(
    (product) => {
      if (!product?.id) return;
      handleCloseHoverPreview();
      handleCloseMobilePreview();
      navigate(`/product/${product.id}`);
    },
    [handleCloseHoverPreview, handleCloseMobilePreview, navigate]
  );

  const handleOpenProduct3DPreview = useCallback(
    (product) => {
      if (!product) return;
      handleCloseHoverPreview();
      handleCloseMobilePreview();

      const studioRoof = getStudioRoofProfileByName(product.name);
      if (studioRoof) {
        const studioTarget = buildStudioReturnNavigation({ roofId: studioRoof.id });
        navigate(studioTarget.to, { state: studioTarget.state });
        return;
      }

      const availableModels = getAvailable3DModelsForProduct(product.name);
      if (availableModels.length > 0) {
        setSelected3DModel(availableModels[0]);
        setIs3DViewerModalOpen(true);
        return;
      }

      if (product.id) {
        navigate(`/product/${product.id}`, { state: { autoOpen3D: true } });
      }
    },
    [handleCloseHoverPreview, handleCloseMobilePreview, navigate]
  );

  const displayedProducts = showHero
    ? safeProducts.filter((p) => p.isBestSeller)
    : safeProducts;

  const categories = ['All', ...new Set(safeProducts.map((p) => p.type).filter(Boolean))];
  const filteredProducts = displayedProducts.filter(
    (product) => selectedCategory === 'All' || product.type === selectedCategory
  );
  const activePreviewProductId = hoveredPreview.product?.id || mobilePreviewProduct?.id || null;

  return (
    <Box sx={{ width: '100%' }}>
      {showHero && (
        <HeroSection
          availableProducts={safeProducts}
          onOpen3DCustomization={handleOpen3DCustomization}
          onBrowseAllProducts={handleNavigateToFullCatalog}
        />
      )}

      {showHero && !loading && (
        <Home3DModelsShowcase
          availableProducts={safeProducts}
          onCustomizeIn3D={handleCustomizeIn3D}
        />
      )}

      <CustomerCatalogSection
        showHero={showHero}
        loading={loading}
        error={error}
        categories={categories}
        selectedCategory={selectedCategory}
        filteredProducts={filteredProducts}
        activePreviewProductId={activePreviewProductId}
        onSelectCategory={handleSelectCatalogCategory}
        onNavigateToFullCatalog={handleNavigateToFullCatalog}
        onNavigateToProduct={handleNavigateToProductDetail}
        onCardHoverEnter={handleCardHoverEnter}
        onCardHoverLeave={handleCardHoverLeave}
        onCardMobileLongPress={handleOpenMobilePreview}
      />

      <ProductQuickViewPopover
        open={Boolean(hoveredPreview.product && hoveredPreview.anchorEl)}
        product={hoveredPreview.product}
        anchorEl={hoveredPreview.anchorEl}
        coilInventory={coilInventory}
        onMouseEnter={handlePopoverMouseEnter}
        onMouseLeave={handleCardHoverLeave}
        onClose={handleCloseHoverPreview}
        onNavigateToProduct={handleNavigateToProductDetail}
        onOpen3DViewer={handleOpenProduct3DPreview}
      />

      <ProductQuickViewDrawer
        open={Boolean(mobilePreviewProduct)}
        product={mobilePreviewProduct}
        coilInventory={coilInventory}
        onClose={handleCloseMobilePreview}
        onNavigateToProduct={handleNavigateToProductDetail}
        onOpen3DViewer={handleOpenProduct3DPreview}
      />

      {is3DViewerModalOpen && active3DProduct && (
        <Suspense fallback={null}>
          <Product3DViewerModal
            open={is3DViewerModalOpen}
            onClose={handleClose3DViewer}
            product={active3DProduct}
            productOptions={buildProductOptions(active3DProduct)}
            coilInventory={coilInventory}
            availableColors={active3DProduct.colors || []}
            initialColor={active3DProduct.colors?.[0] || 'Marshall Dark Gray'}
            initialLength={selected3DModel?.recommendedLength || 3.8}
            initialQuantity={selected3DModel?.totalSheets || 16}
            initialHouseModelId={selected3DModel?.id}
            onNavigateToProduct={(prod, config, targetUrl) => {
              handleClose3DViewer();
              const fallbackNav = buildProductNavigationFromFixed3D({
                productId: prod.id,
                fixedModelId: config?.fixedHouseModelId || selected3DModel?.id || null,
                color: config?.selectedColor || config?.color,
                thickness: config?.selectedThickness || config?.thickness,
                length: config?.selectedLength || config?.length,
                quantity: config?.selectedQuantity || config?.quantity,
                designPreview: config?.designPreview || null,
              });
              navigate(targetUrl || fallbackNav.to, { state: config || fallbackNav.state });
            }}
          />
        </Suspense>
      )}
    </Box>
  );
};

export default DashboardPage;
