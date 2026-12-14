import { useCallback, useEffect, useRef, useState } from 'react';

const HOVER_OPEN_DELAY_MS = 300;
const HOVER_CLOSE_DELAY_MS = 180;

// Manages desktop hover quick-view popovers and mobile long-press product drawers
export const useProductQuickPreview = () => {
  const [hoveredPreview, setHoveredPreview] = useState({ product: null, anchorEl: null });
  const [mobilePreviewProduct, setMobilePreviewProduct] = useState(null);
  const hoverOpenTimerRef = useRef(null);
  const hoverCloseTimerRef = useRef(null);

  const clearHoverTimers = useCallback(() => {
    if (hoverOpenTimerRef.current) {
      clearTimeout(hoverOpenTimerRef.current);
      hoverOpenTimerRef.current = null;
    }
    if (hoverCloseTimerRef.current) {
      clearTimeout(hoverCloseTimerRef.current);
      hoverCloseTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => clearHoverTimers();
  }, [clearHoverTimers]);

  const handleCloseHoverPreview = useCallback(() => {
    clearHoverTimers();
    setHoveredPreview({ product: null, anchorEl: null });
  }, [clearHoverTimers]);

  const handleCardHoverEnter = useCallback(
    (product, anchorEl) => {
      if (hoverCloseTimerRef.current) {
        clearTimeout(hoverCloseTimerRef.current);
        hoverCloseTimerRef.current = null;
      }
      if (hoverOpenTimerRef.current) {
        clearTimeout(hoverOpenTimerRef.current);
      }

      const delay = hoveredPreview.product ? 140 : HOVER_OPEN_DELAY_MS;
      hoverOpenTimerRef.current = setTimeout(() => {
        setHoveredPreview({ product, anchorEl });
      }, delay);
    },
    [hoveredPreview.product]
  );

  const handleCardHoverLeave = useCallback(() => {
    if (hoverOpenTimerRef.current) {
      clearTimeout(hoverOpenTimerRef.current);
      hoverOpenTimerRef.current = null;
    }
    if (hoverCloseTimerRef.current) {
      clearTimeout(hoverCloseTimerRef.current);
    }

    hoverCloseTimerRef.current = setTimeout(() => {
      setHoveredPreview({ product: null, anchorEl: null });
    }, HOVER_CLOSE_DELAY_MS);
  }, []);

  const handlePopoverMouseEnter = useCallback(() => {
    if (hoverCloseTimerRef.current) {
      clearTimeout(hoverCloseTimerRef.current);
      hoverCloseTimerRef.current = null;
    }
  }, []);

  const handleOpenMobilePreview = useCallback(
    (product) => {
      handleCloseHoverPreview();
      setMobilePreviewProduct(product);
    },
    [handleCloseHoverPreview]
  );

  const handleCloseMobilePreview = useCallback(() => {
    setMobilePreviewProduct(null);
  }, []);

  return {
    hoveredPreview,
    mobilePreviewProduct,
    handleCloseHoverPreview,
    handleCardHoverEnter,
    handleCardHoverLeave,
    handlePopoverMouseEnter,
    handleOpenMobilePreview,
    handleCloseMobilePreview,
  };
};
