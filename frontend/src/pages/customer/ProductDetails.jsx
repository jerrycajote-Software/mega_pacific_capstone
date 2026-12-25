import React, { useState, useEffect, useCallback, useMemo, useRef, lazy, Suspense } from 'react';
import { Link as RouterLink, useParams, useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { io } from 'socket.io-client';
import { useAuth } from '../../context/AuthContext';
import { buildProductOptions, getDefaultOption, isCustomLengthProfile } from './buildProductOptions';
import AddProductToOrderModal from '../../components/AddProductToOrderModal';
import Product3DOriginBanner from '../../components/products/Product3DOriginBanner';
import ProductDimensionsCard from '../../components/products/ProductDimensionsCard';
import ProductAdditionalItemsCard from '../../components/products/ProductAdditionalItemsCard';
import ProductLengthAndQuantityCard from '../../components/products/ProductLengthAndQuantityCard';
import ProductImageGallery from '../../components/products/ProductImageGallery';
import ProductVariantSelector from '../../components/products/ProductVariantSelector';
import ProductReviewsSection from '../../components/products/ProductReviewsSection';
import SafeProductDescription from '../../components/products/SafeProductDescription';
import { isMegaCurvedRoof } from '../../services/roofModelRegistry';
import {
  VIEWER_ORIGINS,
  resolveProduct3DContext,
  readProduct3DFallbackState,
  buildStudioReturnNavigation,
  matchStudioHouseByLength,
  saveAppliedProductDesignPreview,
  readAppliedProductDesignPreview,
} from '../../utils/roof3DNavigation';
import { doesDesignPreviewMatchSelection } from '../../utils/capture3DDesignPreview';
import {
  Alert,
  Box,
  Button,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Link,
  Paper,
  Rating,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material';
import { ProductDetailsSkeleton } from '../../components/common/CustomerSkeletons';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import {
  ROOFING_COLORS,
  getColorHex,
  MAX_PREORDER_LENGTH_METERS,
  MIN_PREORDER_LENGTH_METERS,
} from '../../constants/roofingSpecs';
import { isCoilInStock, getFirstInStockColor } from '../../utils/coilAvailability';
import { isSameOrderItem, mergeOrderItemIntoList, mergeOrderItems } from '../../utils/orderItemMerger';
import {
  customerPrimaryButtonSx,
  customerSecondaryButtonSx,
} from '../../config/customerThemeTokens';

const Product3DViewerModal = lazy(() => import('../../components/Product3DViewerModal'));

const DEFAULT_SPEC_EXPLANATIONS = {
  effectiveWidth: 'The actual width covered on your roof after overlapping adjacent sheets.',
  nominalWidth: 'The full edge-to-edge width of the metal sheet before overlapping.',
  ribHeight: 'The height of the raised waves or ribs on the sheet, which strengthens the roof and directs rainwater flow.',
};

const extractShortDescription = (htmlStr) => {
  if (!htmlStr) return 'Made-to-order steel roofing profile cut to your exact measurement.';
  const cleanText = htmlStr.replace(/&nbsp;/g, ' ').replace(/<[^>]+>/g, ' ').trim();
  const words = cleanText.split(/\s+/);
  if (words.length > 16) {
    return `${words.slice(0, 16).join(' ')}...`;
  }
  return cleanText;
};

// Customer Product Details & Custom Configuration Page aligned with the Navy & Slate design system
const ProductDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { user, token } = useAuth();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [checkoutWarning, setCheckoutWarning] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [reviews, setReviews] = useState([]);
  const [fetchingReviews, setFetchingReviews] = useState(true);
  const [selectedOption, setSelectedOption] = useState(null);
  const [customLength, setCustomLength] = useState(3.0);
  const [selectedColor, setSelectedColor] = useState('Marshall Dark Gray');
  const [coilInventory, setCoilInventory] = useState([]);

  const longDescRef = useRef(null);
  const applied3DSyncKeyRef = useRef('');

  // Recover incoming 3D configuration from router state or refresh-safe session backup
  const incoming3DState = useMemo(
    () =>
      readProduct3DFallbackState({
        productId: id,
        locationState: location.state,
        searchParams,
      }),
    [id, location.state, searchParams]
  );

  const incoming3DStateRef = useRef(incoming3DState);

  // Keep latest 3D navigation state available during initial product load without re-fetching
  useEffect(() => {
    incoming3DStateRef.current = incoming3DState;
  }, [incoming3DState]);

  const fetchReviews = useCallback(async () => {
    try {
      const API_URL = import.meta.env.VITE_API_URL || '';
      const res = await axios.get(`${API_URL}/api/customer/reviews/product/${id}`);
      if (res.data.success) setReviews(res.data.data);
    } catch (err) {
      console.error('Failed to fetch product reviews', err);
    } finally {
      setFetchingReviews(false);
    }
  }, [id]);

  useEffect(() => {
    const fetchProduct = async () => {
      try {
        const API_URL = import.meta.env.VITE_API_URL || '';
        const res = await axios.get(`${API_URL}/api/customer/products/${id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.data.success) {
          const productData = res.data.data;
          if (productData.isActive === false) {
            setError('This pre-order product is currently unavailable for ordering.');
            setProduct(null);
            return;
          }
          setProduct(productData);

          if (productData.coilInventory && Array.isArray(productData.coilInventory)) {
            setCoilInventory(productData.coilInventory);
          } else {
            axios
              .get(`${API_URL}/api/customer/products/coil-availability`)
              .then((coilRes) => {
                if (coilRes.data?.success) setCoilInventory(coilRes.data.data);
              })
              .catch((err) => console.warn('Coil availability fallback warning:', err));
          }

          const latest3DState = incoming3DStateRef.current;
          const stateColor = latest3DState?.selectedColor || latest3DState?.color;
          if (stateColor) {
            setSelectedColor(stateColor);
          } else if (productData.colors && productData.colors.length > 0) {
            setSelectedColor(productData.colors[0]);
          } else if (productData.color) {
            setSelectedColor(productData.color);
          }

          const stateQty = latest3DState?.selectedQuantity || latest3DState?.quantity;
          if (stateQty && !Number.isNaN(Number(stateQty))) {
            setQuantity(Math.max(1, parseInt(stateQty, 10)));
          }

          const stateLen = latest3DState?.selectedLength || latest3DState?.length;
          if (stateLen && !Number.isNaN(Number(stateLen))) {
            setCustomLength(parseFloat(stateLen));
          } else if (isMegaCurvedRoof(productData?.name)) {
            setCustomLength(8.5);
          }

          const options = buildProductOptions(productData);
          const defaultOpt = getDefaultOption(options);
          const stateThick = (latest3DState?.selectedThickness || latest3DState?.thickness || '')
            .toLowerCase()
            .trim();
          if (stateThick && options.length > 0) {
            const matchedOpt = options.find(
              (opt) =>
                (opt.thickness && opt.thickness.toLowerCase().trim() === stateThick) ||
                (opt.name && opt.name.toLowerCase().includes(stateThick))
            );
            if (matchedOpt) {
              setSelectedOption(matchedOpt);
            } else if (defaultOpt) {
              setSelectedOption(defaultOpt);
            }
          } else if (defaultOpt) {
            setSelectedOption(defaultOpt);
          }
        }
      } catch (err) {
        console.error('Failed to fetch product details', err);
        setError(err.response?.data?.error || err.response?.data?.message || 'Could not load product details.');
      } finally {
        setLoading(false);
      }
    };

    fetchProduct();
    fetchReviews();
  }, [id, token, fetchReviews]);

  useEffect(() => {
    const fetchCoilAvailability = async () => {
      try {
        const API_URL = import.meta.env.VITE_API_URL || '';
        const res = await axios.get(`${API_URL}/api/customer/products/coil-availability`);
        if (res.data?.success) {
          setCoilInventory(res.data.data);
        }
      } catch (err) {
        console.warn('Failed to load coil availability:', err);
      }
    };
    fetchCoilAvailability();
  }, []);

  // Listen for live catalog and discount updates so prices stay current without resetting selections
  useEffect(() => {
    const API_URL = import.meta.env.VITE_API_URL || '';
    const socket = io(API_URL);

    const handleCatalogUpdate = async (payload) => {
      const affectsCurrentProduct =
        !payload?.productId ||
        Number(payload.productId) === Number(id) ||
        payload?.action === 'global_discount_updated';

      if (!affectsCurrentProduct) return;

      try {
        const res = await axios.get(`${API_URL}/api/customer/products/${id}`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        if (!res.data?.success || !res.data?.data) return;

        const refreshedProduct = res.data.data;
        if (refreshedProduct.isActive === false) {
          setError('This pre-order product is currently unavailable for ordering.');
          setProduct(null);
          return;
        }

        setProduct(refreshedProduct);
        if (Array.isArray(refreshedProduct.coilInventory)) {
          setCoilInventory(refreshedProduct.coilInventory);
        }

        const refreshedOptions = buildProductOptions(refreshedProduct);
        setSelectedOption((prevOpt) => {
          if (!prevOpt || refreshedOptions.length === 0) {
            return getDefaultOption(refreshedOptions) || prevOpt;
          }
          const matched = refreshedOptions.find(
            (opt) =>
              (prevOpt.variantId && opt.variantId === prevOpt.variantId) ||
              (prevOpt.thickness &&
                opt.thickness &&
                opt.thickness.toLowerCase() === prevOpt.thickness.toLowerCase()) ||
              (prevOpt.name && opt.name === prevOpt.name)
          );
          return matched || getDefaultOption(refreshedOptions) || prevOpt;
        });
      } catch (err) {
        console.warn('Live product price refresh skipped:', err?.message);
      }
    };

    socket.on('product_catalog_updated', handleCatalogUpdate);
    return () => {
      socket.off('product_catalog_updated', handleCatalogUpdate);
      socket.close();
    };
  }, [id, token]);

  // Apply incoming 3D configuration once per navigation
  useEffect(() => {
    if (!product || !incoming3DState) return;
    const syncKey = `${id}|${location.key}|${searchParams.toString()}`;
    if (applied3DSyncKeyRef.current === syncKey) return;
    applied3DSyncKeyRef.current = syncKey;

    const stateColor = incoming3DState.selectedColor || incoming3DState.color;
    if (stateColor) setSelectedColor(stateColor);

    const stateQty = incoming3DState.selectedQuantity || incoming3DState.quantity;
    if (stateQty && !Number.isNaN(Number(stateQty))) {
      setQuantity(Math.max(1, parseInt(stateQty, 10)));
    }

    const stateLen = incoming3DState.selectedLength || incoming3DState.length;
    if (stateLen && !Number.isNaN(Number(stateLen))) {
      setCustomLength(parseFloat(stateLen));
    }

    const stateThick = (incoming3DState.selectedThickness || incoming3DState.thickness || '')
      .toLowerCase()
      .trim();
    if (stateThick) {
      const options = buildProductOptions(product);
      const matchedOpt = options.find(
        (opt) =>
          (opt.thickness && opt.thickness.toLowerCase().trim() === stateThick) ||
          (opt.name && opt.name.toLowerCase().includes(stateThick))
      );
      if (matchedOpt) setSelectedOption(matchedOpt);
    }
  }, [incoming3DState, product, id, location.key, searchParams]);

  const [additionalItems, setAdditionalItems] = useState([]);
  const [isAddProductModalOpen, setIsAddProductModalOpen] = useState(false);
  const [is3DViewerModalOpen, setIs3DViewerModalOpen] = useState(false);
  const [is3DUnavailableDialogOpen, setIs3DUnavailableDialogOpen] = useState(false);
  const [appliedDesignPreview, setAppliedDesignPreview] = useState(null);

  const viewer3DContext = useMemo(
    () =>
      resolveProduct3DContext({
        locationState: incoming3DState,
        searchParams,
        productName: product?.name,
      }),
    [incoming3DState, searchParams, product?.name]
  );

  const is3DSupported = viewer3DContext.isSupported;

  useEffect(() => {
    if (location.state?.autoOpen3D && viewer3DContext.targetMode === VIEWER_ORIGINS.FIXED) {
      setIs3DViewerModalOpen(true);
    }
  }, [location.state?.autoOpen3D, viewer3DContext.targetMode]);

  const productOptions = useMemo(() => buildProductOptions(product), [product]);
  const availableColorsList = useMemo(() => {
    return product?.colors && product.colors.length > 0
      ? product.colors
      : ROOFING_COLORS.map((c) => c.name);
  }, [product]);

  const productImages = useMemo(() => {
    if (!product) return [];
    let urls = [];
    if (Array.isArray(product.imageUrls) && product.imageUrls.length > 0) {
      urls = [...product.imageUrls];
    } else if (typeof product.imageUrls === 'string' && product.imageUrls.trim()) {
      try {
        const parsed = JSON.parse(product.imageUrls);
        if (Array.isArray(parsed)) urls = parsed;
        else urls = [product.imageUrls];
      } catch {
        urls = [product.imageUrls];
      }
    }
    if (product.imageUrl && !urls.includes(product.imageUrl)) {
      urls = [product.imageUrl, ...urls];
    }
    return urls.filter((url) => typeof url === 'string' && url.trim().length > 0);
  }, [product]);

  const hasOptions = productOptions.length > 0;
  const isCustomLengthEligible = isCustomLengthProfile(product?.type);
  const isPerMeter =
    isCustomLengthEligible &&
    (product?.unit === 'per meter' || !product?.unit || product?.unit?.toLowerCase().includes('meter'));
  const numLength = isPerMeter
    ? Math.max(
        MIN_PREORDER_LENGTH_METERS,
        Math.min(MAX_PREORDER_LENGTH_METERS, parseFloat(customLength) || 1.0)
      )
    : 1.0;

  const activePrice = selectedOption?.price ?? product?.price ?? 0;
  const activeDiscountPct = selectedOption?.discountPercent ?? product?.discountPercent ?? 30;
  const activeOrigPrice =
    activeDiscountPct > 0
      ? selectedOption?.originalPrice ??
        product?.originalPrice ??
        (activePrice && activeDiscountPct < 100
          ? Math.round((activePrice / (1 - activeDiscountPct / 100)) * 100) / 100
          : activePrice)
      : activePrice;
  const hasDiscount = activeDiscountPct > 0 && activeOrigPrice > activePrice;
  const unitSavings = hasDiscount ? Math.max(0, activeOrigPrice - activePrice) : 0;

  const displayedUnitPrice = isPerMeter ? activePrice * numLength : activePrice;
  const displayedOrigUnitPrice = isPerMeter ? activeOrigPrice * numLength : activeOrigPrice;
  const displayedUnitSavings = isPerMeter ? unitSavings * numLength : unitSavings;

  const totalCalculatedPrice = activePrice * numLength * (parseInt(quantity, 10) || 1);
  const totalOrigCalculatedPrice = activeOrigPrice * numLength * (parseInt(quantity, 10) || 1);
  const totalSavings =
    totalOrigCalculatedPrice - totalCalculatedPrice > 0
      ? totalOrigCalculatedPrice - totalCalculatedPrice
      : 0;
  const maxOrderQuantity = 99999;

  const currentThickness = selectedOption?.thickness || selectedOption?.name || product?.thickness || '0.35mm';

  // Pick the newest saved 3D design snapshot for this product across state and refresh fallback
  const activeDesignPreview = useMemo(() => {
    const stateApplied =
      appliedDesignPreview &&
      String(appliedDesignPreview.productId) === String(id) &&
      appliedDesignPreview.preview?.imageUrl
        ? appliedDesignPreview.preview
        : null;
    const storedApplied = readAppliedProductDesignPreview(id);
    const incomingPreview = incoming3DState?.designPreview?.imageUrl
      ? incoming3DState.designPreview
      : null;

    const candidates = [stateApplied, storedApplied, incomingPreview].filter(Boolean);
    if (candidates.length === 0) return null;
    return candidates.reduce((latest, item) =>
      (item.capturedAt || 0) >= (latest.capturedAt || 0) ? item : latest
    );
  }, [appliedDesignPreview, id, incoming3DState]);

  const designPreviewMatch = useMemo(
    () =>
      doesDesignPreviewMatchSelection({
        preview: activeDesignPreview,
        currentColor: selectedColor,
        currentThickness,
        currentQuantity: quantity,
        currentLength: numLength,
        isPerMeter,
      }),
    [activeDesignPreview, selectedColor, currentThickness, quantity, numLength, isPerMeter]
  );

  const previewRefreshHint = viewer3DContext.buttonLabel || 'View in 3D';

  const handleReturnTo3DCustomization = () => {
    const isReturningFromStudio = viewer3DContext.origin === VIEWER_ORIGINS.STUDIO;
    const targetHouseId =
      viewer3DContext.studioHouse?.id || matchStudioHouseByLength(isPerMeter ? customLength : 3.8);
    const activeThickness =
      selectedOption?.thickness || selectedOption?.name || product?.thickness || '0.35mm';
    const parsedQty = parseInt(quantity, 10) || 1;
    const shouldUseFullRoofDefault = !isReturningFromStudio && parsedQty <= 1;

    const studioTarget = buildStudioReturnNavigation({
      houseId: targetHouseId,
      roofId: viewer3DContext.studioRoof?.id,
      color: selectedColor,
      thickness: activeThickness,
      quantity: shouldUseFullRoofDefault ? null : parsedQty,
      viewFullRoof: shouldUseFullRoofDefault ? true : undefined,
      skipMobilePrompt: isReturningFromStudio,
    });
    navigate(studioTarget.to, { state: studioTarget.state });
  };

  const handleOpen3DExperience = () => {
    if (!viewer3DContext.isSupported) {
      setIs3DUnavailableDialogOpen(true);
      return;
    }
    if (viewer3DContext.targetMode === VIEWER_ORIGINS.STUDIO) {
      handleReturnTo3DCustomization();
      return;
    }
    setIs3DViewerModalOpen(true);
  };

  const handleClose3DViewer = () => setIs3DViewerModalOpen(false);
  const handleClose3DUnavailableDialog = () => setIs3DUnavailableDialogOpen(false);

  const handleOpen3DCustomizationFromDialog = () => {
    setIs3DUnavailableDialogOpen(false);
    navigate('/3d-customization');
  };

  const handleBrowseProductsCatalog = () => {
    if (viewer3DContext.origin === VIEWER_ORIGINS.STUDIO) {
      navigate('/products');
      return;
    }
    navigate('/products');
  };

  const handleApply3DChanges = ({
    quantity: newQty,
    color: newColor,
    length: newLen,
    thickness: newThick,
    designPreview = null,
  }) => {
    if (newQty && !Number.isNaN(Number(newQty))) setQuantity(Math.max(1, parseInt(newQty, 10)));
    if (newColor) setSelectedColor(newColor);
    if (newLen && isPerMeter && !Number.isNaN(Number(newLen))) setCustomLength(parseFloat(newLen));
    if (newThick && productOptions.length > 0) {
      const matchOpt = productOptions.find(
        (o) =>
          (o.thickness && o.thickness.toLowerCase().trim() === newThick.toLowerCase().trim()) ||
          (o.name && o.name.toLowerCase().includes(newThick.toLowerCase().trim()))
      );
      if (matchOpt) setSelectedOption(matchOpt);
    }
    if (designPreview?.imageUrl) {
      setAppliedDesignPreview({ productId: String(id), preview: designPreview });
      saveAppliedProductDesignPreview(id, designPreview);
    }
  };

  const handleOptionSelect = (opt) => {
    setCheckoutWarning('');
    setSelectedOption(opt);
    setQuantity(1);
    const newThickness = opt?.thickness || opt?.name;
    if (!isCoilInStock(coilInventory, newThickness, selectedColor)) {
      const fallbackColor = getFirstInStockColor(
        coilInventory,
        newThickness,
        availableColorsList,
        selectedColor
      );
      if (fallbackColor && fallbackColor !== selectedColor) {
        setSelectedColor(fallbackColor);
      }
    }
  };

  useEffect(() => {
    if (coilInventory && coilInventory.length > 0) {
      const activeThick = selectedOption?.thickness || selectedOption?.name || product?.thickness || '0.35mm';
      if (!isCoilInStock(coilInventory, activeThick, selectedColor)) {
        const fallback = getFirstInStockColor(
          coilInventory,
          activeThick,
          availableColorsList,
          selectedColor
        );
        if (fallback && fallback !== selectedColor) {
          setSelectedColor(fallback);
        }
      }
    }
  }, [coilInventory, selectedOption, availableColorsList, selectedColor, product]);

  const buildCurrentItem = () => {
    let variantForCheckout = null;
    if (selectedOption && !selectedOption.isBaseProduct) {
      variantForCheckout = product?.variants?.find((v) => v.id === selectedOption.id) || null;
    }

    return {
      orderItemId: `prod-${product?.id}-${variantForCheckout?.id || 'base'}-${isPerMeter ? numLength : '1'}-${selectedColor || 'def'}-${Date.now()}`,
      name: product?.name,
      type: product?.type,
      product,
      variant: variantForCheckout,
      variantId: variantForCheckout?.id || null,
      quantity,
      customLength: isPerMeter ? numLength : null,
      thickness: selectedOption?.thickness || product?.thickness || '0.35mm',
      color: selectedColor || selectedOption?.color || product?.color || null,
      total: totalCalculatedPrice,
      price: activePrice,
      originalPrice: activeOrigPrice,
    };
  };

  const handleAddAdditionalProduct = (newItem) => {
    const incomingQty = Math.max(1, parseInt(newItem?.quantity, 10) || 1);
    const currentPrimaryItem = buildCurrentItem();

    if (isSameOrderItem(currentPrimaryItem, newItem)) {
      setQuantity((prevQty) => {
        const baseQty = Math.max(0, parseInt(prevQty, 10) || 0);
        return Math.min(maxOrderQuantity, baseQty + incomingQty);
      });
      return;
    }

    const itemWithId = {
      ...newItem,
      orderItemId:
        newItem?.orderItemId || `added-${newItem?.product?.id || Date.now()}-${Date.now()}`,
    };
    setAdditionalItems((prev) => mergeOrderItemIntoList(prev, itemWithId));
  };

  const handleRemoveAdditionalProduct = (indexToRemove) => {
    setAdditionalItems((prev) => prev.filter((_, idx) => idx !== indexToRemove));
  };

  const handleProceedToCheckout = () => {
    setCheckoutWarning('');
    if (hasOptions && !selectedOption) {
      setCheckoutWarning('Please select a thickness option before proceeding to checkout.');
      return;
    }
    const currentThick = selectedOption?.thickness || selectedOption?.name || product?.thickness || '0.35mm';
    if (!isCoilInStock(coilInventory, currentThick, selectedColor)) {
      setCheckoutWarning(
        `This color finish (${selectedColor}) is temporarily out of stock for ${currentThick}. Please choose another thickness or color.`
      );
      return;
    }
    if (quantity > 0 && product) {
      const primaryItem = buildCurrentItem();
      if (additionalItems.length > 0) {
        const allItems = mergeOrderItems([primaryItem, ...additionalItems]);
        const combinedTotal = allItems.reduce((acc, itm) => acc + (itm.total || 0), 0);
        if (allItems.length === 1) {
          navigate('/checkout', { state: allItems[0] });
        } else {
          navigate('/checkout', {
            state: { isBulk: true, items: allItems, total: combinedTotal },
          });
        }
      } else {
        navigate('/checkout', { state: primaryItem });
      }
    }
  };

  const handleDecreaseQuantity = () => {
    if (quantity > 1) setQuantity((q) => q - 1);
  };

  const handleIncreaseQuantity = () => {
    if (quantity < maxOrderQuantity) setQuantity((q) => q + 1);
  };

  const handleQuantityChange = (event) => {
    const val = event.target.value;
    if (val === '') {
      setQuantity('');
      return;
    }
    const num = parseInt(val, 10);
    if (!Number.isNaN(num)) {
      setQuantity(num > maxOrderQuantity ? maxOrderQuantity : num);
    }
  };

  const handleQuantityBlur = () => {
    if (quantity === '' || quantity < 1) setQuantity(1);
  };

  if (loading) {
    return <ProductDetailsSkeleton />;
  }

  if (error || !product) {
    return (
      <Container maxWidth="md" sx={{ py: 8 }}>
        <Paper
          elevation={0}
          sx={{
            p: 4,
            borderRadius: '12px',
            border: '1px solid #e2e8f0',
            bgcolor: '#ffffff',
            textAlign: 'center',
            boxShadow: 'none',
          }}
        >
          <Alert severity="error" sx={{ mb: 3, borderRadius: '8px', textAlign: 'left' }}>
            {error || 'We could not find this product.'}
          </Alert>
          <Button onClick={handleBrowseProductsCatalog} sx={customerPrimaryButtonSx}>
            Browse Product Catalog
          </Button>
        </Paper>
      </Container>
    );
  }

  const isCurrentCoilInStock = isCoilInStock(coilInventory, currentThickness, selectedColor);
  const canBuy = isCurrentCoilInStock && (!hasOptions || selectedOption !== null);

  return (
    <Container
      maxWidth="lg"
      sx={{
        pb: { xs: 10, md: 8 },
        pt: { xs: 1.5, md: 2.5 },
        px: { xs: 1.5, sm: 3, md: 4 },
      }}
    >
      <Box
        component="nav"
        aria-label="Product breadcrumb"
        sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 2.5, flexWrap: 'wrap' }}
      >
        <Link
          component={RouterLink}
          to="/dashboard"
          underline="none"
          sx={{ fontFamily: '"Roboto", sans-serif', fontSize: '13.5px', fontWeight: 500, color: '#64748b', '&:hover': { color: '#1e3a8a' } }}
        >
          Home
        </Link>
        <ChevronRightIcon sx={{ fontSize: 16, color: '#94a3b8' }} />
        <Link
          component={RouterLink}
          to="/products"
          underline="none"
          sx={{ fontFamily: '"Roboto", sans-serif', fontSize: '13.5px', fontWeight: 500, color: '#64748b', '&:hover': { color: '#1e3a8a' } }}
        >
          Products
        </Link>
        <ChevronRightIcon sx={{ fontSize: 16, color: '#94a3b8' }} />
        <Typography
          sx={{
            fontFamily: '"Roboto", sans-serif',
            fontSize: '13.5px',
            fontWeight: 600,
            color: '#0f172a',
          }}
        >
          {product.name}
        </Typography>
      </Box>

      {viewer3DContext.origin === VIEWER_ORIGINS.STUDIO && (
        <Product3DOriginBanner houseShortLabel={viewer3DContext.studioHouse?.shortLabel || ''} />
      )}

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
          gap: { xs: 3.5, md: 4.5, lg: 5.5 },
          alignItems: 'start',
          mb: { xs: 4, md: 6 },
          width: '100%',
        }}
      >
        <Stack spacing={2.25} sx={{ width: '100%', minWidth: 0 }}>
          <ProductImageGallery
            key={`${product.id}-${productImages.join('|')}-${Boolean(product.videoUrl)}-${activeDesignPreview?.capturedAt || ''}`}
            images={productImages}
            productName={product.name}
            videoUrl={product.videoUrl}
            productType={product.type}
            designPreview={activeDesignPreview}
            previewMatch={designPreviewMatch}
            refreshActionHint={previewRefreshHint}
          />

          <ProductDimensionsCard
            product={product}
            defaultExplanations={DEFAULT_SPEC_EXPLANATIONS}
          />

          <ProductAdditionalItemsCard
            primaryItem={{
              name: product?.name,
              product,
              thickness: currentThickness,
              color: selectedColor || selectedOption?.color || product?.color || null,
              customLength: isPerMeter ? numLength : null,
              quantity,
              total: totalCalculatedPrice,
            }}
            additionalItems={additionalItems}
            totalCalculatedPrice={totalCalculatedPrice}
            canCheckout={canBuy}
            onOpenAddProductModal={() => setIsAddProductModalOpen(true)}
            onRemoveAdditionalProduct={handleRemoveAdditionalProduct}
            onProceedToCheckout={handleProceedToCheckout}
          />
        </Stack>

        <Box sx={{ width: '100%', minWidth: 0 }}>
          <Typography
            component="h1"
            sx={{
              fontFamily: '"Roboto", sans-serif',
              fontWeight: 800,
              fontSize: { xs: '1.5rem', sm: '1.95rem', md: '2.2rem' },
              lineHeight: 1.18,
              letterSpacing: '-0.025em',
              color: '#0f172a',
              mb: 1.25,
            }}
          >
            {product.name}
          </Typography>

          <Box
            sx={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 1.25,
              pb: 2.25,
              borderBottom: '1px solid #e2e8f0',
            }}
          >
            <Stack direction="row" spacing={1} alignItems="center">
              <Rating value={product.averageRating || 0} precision={0.1} readOnly size="small" />
              <Typography
                sx={{
                  fontFamily: '"Roboto", sans-serif',
                  fontWeight: 700,
                  fontSize: '13.5px',
                  fontVariantNumeric: 'tabular-nums',
                  color: '#0f172a',
                }}
              >
                {product.averageRating ? Number(product.averageRating).toFixed(1) : '0.0'}
              </Typography>
              <Typography sx={{ fontFamily: '"Roboto", sans-serif', fontSize: '13px', color: '#64748b' }}>
                ({product.reviewCount || 0} reviews)
              </Typography>
            </Stack>

            <Typography
              sx={{
                fontFamily: '"Roboto", sans-serif',
                fontWeight: 700,
                fontSize: '12.5px',
                color: isCurrentCoilInStock ? '#15803d' : '#b91c1c',
              }}
            >
              {isCurrentCoilInStock ? 'Available · Made to Order' : 'Out of Stock'}
            </Typography>
          </Box>

          <Box
            sx={{
              py: 2.25,
              borderBottom: '1px solid #e2e8f0',
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1.25, flexWrap: 'wrap' }}>
              <Typography
                sx={{
                  fontFamily: '"Roboto", sans-serif',
                  fontWeight: 900,
                  fontSize: { xs: '1.65rem', sm: '1.95rem' },
                  color: '#0f172a',
                  fontVariantNumeric: 'tabular-nums',
                  lineHeight: 1.1,
                }}
              >
                ₱{displayedUnitPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </Typography>

              {hasDiscount && (
                <Typography
                  sx={{
                    fontFamily: '"Roboto", sans-serif',
                    fontSize: '15px',
                    textDecoration: 'line-through',
                    color: '#94a3b8',
                    fontWeight: 500,
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  ₱{displayedOrigUnitPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </Typography>
              )}

              {hasDiscount && (
                <Box
                  component="span"
                  sx={{
                    px: '8px',
                    py: '2px',
                    borderRadius: '4px',
                    bgcolor: '#b91c1c',
                    color: '#ffffff',
                    fontFamily: '"Roboto", sans-serif',
                    fontWeight: 700,
                    fontSize: '11.5px',
                  }}
                >
                  Save {activeDiscountPct}%
                </Box>
              )}
            </Box>

            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap', mt: 0.75 }}>
              <Typography sx={{ fontFamily: '"Roboto", sans-serif', fontSize: '13px', fontWeight: 600, color: '#475569' }}>
                {selectedOption ? `${selectedOption.name}` : `Per ${isPerMeter ? `${numLength}m sheet` : product.unit || 'unit'}`}
                {selectedOption && isPerMeter ? ` · ${numLength}m cut` : ''}
                {selectedOption?.color ? ` · ${selectedOption.color}` : ''}
              </Typography>

              {isPerMeter && numLength !== 1 && (
                <Typography sx={{ fontFamily: '"Roboto", sans-serif', fontSize: '12.5px', color: '#64748b', fontVariantNumeric: 'tabular-nums' }}>
                  (₱{activePrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}/m)
                </Typography>
              )}
            </Box>

            {hasDiscount && (
              <Typography sx={{ fontFamily: '"Roboto", sans-serif', fontSize: '12.5px', color: '#1e3a8a', fontWeight: 600, mt: 0.5 }}>
                You save ₱{displayedUnitSavings.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} per {isPerMeter ? `${numLength}m sheet` : 'unit'}.
              </Typography>
            )}

            <Typography
              onClick={() => longDescRef.current?.scrollIntoView({ behavior: 'smooth' })}
              sx={{
                fontFamily: '"Roboto", sans-serif',
                fontSize: '14px',
                lineHeight: 1.6,
                color: '#475569',
                mt: 1.5,
                cursor: 'pointer',
                '&:hover': { color: '#1e3a8a' },
              }}
            >
              {extractShortDescription(product.description)}
            </Typography>
          </Box>

          <ProductVariantSelector
            options={productOptions}
            selectedOption={selectedOption}
            onSelect={handleOptionSelect}
            selectedColor={selectedColor}
            coilInventory={coilInventory}
            numLength={numLength}
            isPerMeter={isPerMeter}
          />

          <Box sx={{ py: 2.25, borderBottom: '1px solid #e2e8f0' }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.25 }}>
              <Typography sx={{ fontFamily: '"Roboto", sans-serif', fontWeight: 700, fontSize: '13px', color: '#0f172a' }}>
                Color Finish:{' '}
                <Box component="span" sx={{ color: '#1e3a8a' }}>
                  {selectedColor}
                </Box>
              </Typography>
              <Typography sx={{ fontFamily: '"Roboto", sans-serif', fontSize: '12px', color: '#64748b' }}>
                {availableColorsList.length} {availableColorsList.length === 1 ? 'color' : 'colors'}
              </Typography>
            </Box>

            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
              {availableColorsList.map((colorName) => {
                const hex = getColorHex(colorName);
                const isColorSelected = selectedColor === colorName;
                const inStock = isCoilInStock(coilInventory, currentThickness, colorName);

                return (
                  <Tooltip
                    key={colorName}
                    title={inStock ? colorName : `${colorName} (Out of stock for ${currentThickness})`}
                    arrow
                  >
                    <Box
                      onClick={() => {
                        if (inStock) {
                          setCheckoutWarning('');
                          setSelectedColor(colorName);
                        }
                      }}
                      sx={{
                        width: 30,
                        height: 30,
                        borderRadius: '50%',
                        bgcolor: hex,
                        border: isColorSelected ? '2.5px solid #1e3a8a' : '1.5px solid #cbd5e1',
                        outline: isColorSelected ? '2px solid #ffffff' : 'none',
                        outlineOffset: '-4px',
                        cursor: inStock ? 'pointer' : 'not-allowed',
                        opacity: inStock ? 1 : 0.3,
                        position: 'relative',
                        overflow: 'hidden',
                        transition: 'transform 0.15s ease',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        filter: inStock ? 'none' : 'grayscale(50%)',
                        '&:hover': {
                          transform: inStock ? 'scale(1.1)' : 'none',
                        },
                      }}
                    >
                      {!inStock && (
                        <Box
                          sx={{
                            position: 'absolute',
                            width: '140%',
                            height: '2px',
                            bgcolor: '#dc2626',
                            transform: 'rotate(-45deg)',
                          }}
                        />
                      )}
                      {isColorSelected && inStock && (
                        <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: '#ffffff', border: '1px solid rgba(15,23,42,0.25)' }} />
                      )}
                    </Box>
                  </Tooltip>
                );
              })}
            </Box>
          </Box>

          <ProductLengthAndQuantityCard
            isPerMeter={isPerMeter}
            customLength={customLength}
            onChangeCustomLength={setCustomLength}
            quantity={quantity}
            onDecreaseQuantity={handleDecreaseQuantity}
            onIncreaseQuantity={handleIncreaseQuantity}
            onQuantityInputChange={handleQuantityChange}
            onQuantityInputBlur={handleQuantityBlur}
          />

          {!isCurrentCoilInStock && (
            <Alert severity="error" sx={{ mt: 2, borderRadius: '6px', fontWeight: 600 }}>
              This color finish ({selectedColor}) is temporarily out of stock for {currentThickness}. Please choose another thickness or color.
            </Alert>
          )}

          {checkoutWarning && (
            <Alert severity="warning" sx={{ mt: 2, borderRadius: '6px', fontWeight: 600 }}>
              {checkoutWarning}
            </Alert>
          )}

          <Box sx={{ pt: 2.5 }}>
            <Box
              sx={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'baseline',
                flexWrap: 'wrap',
                gap: 1,
                mb: 2,
              }}
            >
              <Box>
                <Typography sx={{ fontFamily: '"Roboto", sans-serif', fontWeight: 700, fontSize: '13.5px', color: '#0f172a' }}>
                  Subtotal ({isPerMeter ? `${numLength}m × ` : ''}{quantity}{' '}
                  {quantity === 1 ? (isPerMeter ? 'sheet' : 'piece') : isPerMeter ? 'sheets' : 'pieces'})
                </Typography>
                {hasDiscount && (
                  <Typography sx={{ fontFamily: '"Roboto", sans-serif', fontSize: '12px', color: '#b91c1c', fontWeight: 600, mt: 0.25 }}>
                    You save ₱{totalSavings.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ({activeDiscountPct}% off)
                  </Typography>
                )}
              </Box>

              <Typography
                sx={{
                  fontFamily: '"Roboto", sans-serif',
                  fontWeight: 900,
                  fontSize: '1.75rem',
                  color: '#0f172a',
                  fontVariantNumeric: 'tabular-nums',
                  lineHeight: 1.1,
                }}
              >
                ₱{totalCalculatedPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </Typography>
            </Box>

            {additionalItems.length > 0 && (
              <Box
                sx={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'baseline',
                  mb: 2,
                  pb: 1.5,
                  borderBottom: '1px solid #f1f5f9',
                }}
              >
                <Typography sx={{ fontFamily: '"Roboto", sans-serif', fontSize: '12.5px', fontWeight: 600, color: '#475569' }}>
                  Combined Order ({1 + additionalItems.length} items)
                </Typography>
                <Typography
                  sx={{
                    fontFamily: '"Roboto", sans-serif',
                    fontWeight: 800,
                    fontSize: '14.5px',
                    color: '#1e3a8a',
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  ₱{(totalCalculatedPrice + additionalItems.reduce((acc, itm) => acc + (itm.total || 0), 0)).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </Typography>
              </Box>
            )}

            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
                gap: 1.25,
                alignItems: 'stretch',
              }}
            >
              <Tooltip title={viewer3DContext.tooltipText}>
                <span style={{ display: 'block', width: '100%' }}>
                  <Button
                    fullWidth
                    onClick={handleOpen3DExperience}
                    sx={{
                      ...customerSecondaryButtonSx,
                      borderRadius: '6px',
                      height: '100%',
                      borderColor: '#1e3a8a',
                      color: '#1e3a8a',
                      opacity: !is3DSupported ? 0.85 : 1,
                      '&:hover': {
                        bgcolor: '#eff6ff',
                        borderColor: '#172554',
                        boxShadow: 'none',
                      },
                    }}
                  >
                    {viewer3DContext.buttonLabel}
                  </Button>
                </span>
              </Tooltip>

              <Button
                fullWidth
                onClick={handleProceedToCheckout}
                disabled={!canBuy}
                sx={{ ...customerPrimaryButtonSx, borderRadius: '6px', height: '100%' }}
              >
                {additionalItems.length > 0
                  ? `Continue to Checkout (${1 + additionalItems.length} Items)`
                  : 'Continue to Checkout'}
              </Button>
            </Box>
          </Box>
        </Box>
      </Box>

      {/* Card-free editorial product overview split */}
      <Box
        ref={longDescRef}
        component="section"
        aria-label="Product Overview and Specifications"
        sx={{
          mt: { xs: 5, md: 8 },
          pt: { xs: 4, md: 6 },
          borderTop: '1px solid #e2e8f0',
          scrollMarginTop: 100,
        }}
      >
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', md: '4fr 8fr' },
            gap: { xs: 2.5, md: 6 },
            alignItems: 'start',
          }}
        >
          <Box>
            <Typography
              component="h2"
              sx={{
                fontFamily: '"Roboto", sans-serif',
                fontWeight: 800,
                fontSize: { xs: '1.25rem', sm: '1.4rem' },
                color: '#0f172a',
                letterSpacing: '-0.02em',
                mb: 1,
              }}
            >
              Product Overview &amp; Specifications
            </Typography>
            <Typography
              sx={{
                fontFamily: '"Roboto", sans-serif',
                fontSize: '13px',
                color: '#64748b',
                lineHeight: 1.55,
              }}
            >
              Specifications, materials, and measurement details for this steel roofing profile.
            </Typography>
          </Box>

          <Box>
            <SafeProductDescription
              html={product.description}
              fallbackText="Detailed specifications and descriptions will appear here."
              sx={{
                fontFamily: '"Roboto", sans-serif',
                fontSize: '14.5px',
                lineHeight: 1.75,
                color: '#475569',
                '& ul': { pl: 3, mb: 2, listStyleType: 'disc' },
                '& ol': { pl: 3, mb: 2, listStyleType: 'decimal' },
                '& h1, & h2, & h3, & h4': {
                  mt: 2.5,
                  mb: 1,
                  fontFamily: '"Roboto", sans-serif',
                  color: '#0f172a',
                  fontWeight: 700,
                },
                '& p': { mb: 1.5 },
                '& a': { color: '#1e3a8a', textDecoration: 'none', '&:hover': { color: '#172554', textDecoration: 'none' } },
              }}
            />
          </Box>
        </Box>
      </Box>

      <ProductReviewsSection
        reviews={reviews}
        reviewCount={product.reviewCount}
        averageRating={product.averageRating || 0}
        fetchingReviews={fetchingReviews}
        currentUser={user}
      />

      <AddProductToOrderModal
        open={isAddProductModalOpen}
        onClose={() => setIsAddProductModalOpen(false)}
        onAddProduct={handleAddAdditionalProduct}
        currentItems={[buildCurrentItem(), ...additionalItems]}
        initialProductId={null}
      />

      <Dialog
        open={is3DUnavailableDialogOpen}
        onClose={(_event, reason) => {
          if (reason !== 'backdropClick') handleClose3DUnavailableDialog();
        }}
        maxWidth="xs"
        fullWidth
        slotProps={{
          paper: {
            sx: {
              borderRadius: '12px',
              border: '1px solid #e2e8f0',
              bgcolor: '#ffffff',
              boxShadow: '0 20px 44px rgba(15, 23, 42, 0.14)',
              p: 1,
            },
          },
        }}
      >
        <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', pb: 0.5 }}>
          <Typography sx={{ fontFamily: '"Roboto", sans-serif', fontWeight: 800, fontSize: '1.05rem', color: '#0f172a' }}>
            3D Model Not Available
          </Typography>
          <IconButton
            onClick={handleClose3DUnavailableDialog}
            size="small"
            aria-label="Close dialog"
            sx={{ color: '#475569', bgcolor: '#f1f5f9', '&:hover': { bgcolor: '#e2e8f0' } }}
          >
            <i className="fi fi-rr-cross" style={{ fontSize: '12px' }} />
          </IconButton>
        </DialogTitle>
        <DialogContent sx={{ textAlign: 'center', pt: 2, pb: 2 }}>
          <Box
            sx={{
              width: 54,
              height: 54,
              borderRadius: '12px',
              bgcolor: '#fffbeb',
              border: '1px solid #fde68a',
              color: '#d97706',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              mx: 'auto',
              mb: 1.5,
            }}
          >
            <i className="fi fi-rr-box" style={{ fontSize: '24px' }} />
          </Box>
          <Typography sx={{ fontFamily: '"Roboto", sans-serif', fontSize: '14px', color: '#475569', lineHeight: 1.6, mb: 1.5 }}>
            There is currently no 3D model available for{' '}
            <Box component="span" sx={{ fontWeight: 700, color: '#0f172a' }}>
              {product?.name || 'this item'}
            </Box>
            .
          </Typography>
          <Box
            sx={{
              bgcolor: '#f8fafc',
              p: 1.5,
              borderRadius: '8px',
              border: '1px solid #e2e8f0',
              fontFamily: '"Roboto", sans-serif',
              fontSize: '12px',
              color: '#475569',
              lineHeight: 1.5,
            }}
          >
            Our interactive 3D roof previews currently support <strong>Pico Rib 1220</strong>,{' '}
            <strong>Mega Curved Roof</strong>, <strong>Hermosa Tile</strong>,{' '}
            <strong>Agua Corr 1220</strong>, <strong>Mega Hi-Rib</strong>,{' '}
            <strong>Mega Twin Rib</strong>, <strong>Mega Six Ribs</strong>, and{' '}
            <strong>Mega S-Rib</strong>.
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button fullWidth onClick={handleOpen3DCustomizationFromDialog} sx={customerPrimaryButtonSx}>
            Open 3D Roof Customizer
          </Button>
        </DialogActions>
      </Dialog>

      {is3DViewerModalOpen && (
        <Suspense fallback={null}>
          <Product3DViewerModal
            open={is3DViewerModalOpen}
            onClose={handleClose3DViewer}
            product={product}
            selectedOption={selectedOption}
            productOptions={productOptions}
            coilInventory={coilInventory}
            availableColors={availableColorsList}
            initialColor={selectedColor}
            initialLength={isPerMeter ? customLength : 3.8}
            initialQuantity={quantity}
            onApplyChanges={handleApply3DChanges}
          />
        </Suspense>
      )}
    </Container>
  );
};

export default ProductDetails;
