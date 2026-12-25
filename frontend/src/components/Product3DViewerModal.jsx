import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGLTF } from '@react-three/drei';
import { Dialog, Box } from '@mui/material';
import * as THREE from 'three';
import StudioTopBar from './studio/StudioTopBar';
import StudioViewportCanvas from './studio/StudioViewportCanvas';
import StudioInspectorSidebar from './studio/StudioInspectorSidebar';
import {
  getStudioThemeTokens,
  readStoredStudioTheme,
  saveStoredStudioTheme,
} from './studio/studioThemeTokens';
import { Mobile3DNoticeDialog, Product3DViewerFallback } from './Product3DViewerFallback';
import {
  getAll3DModelPresets,
  getAvailable3DModelsForProduct,
  getCompatibleRoofModel,
  isMegaCurvedRoof,
} from '../services/roofModelRegistry';
import { ROOFING_COLORS, getColorHex } from '../constants/roofingSpecs';
import { DEFAULT_LAYER_VISIBILITY } from '../constants/roofStructureSpecs';
import { isCoilInStock, getFirstInStockColor } from '../utils/coilAvailability';
import { buildProductNavigationFromFixed3D } from '../utils/roof3DNavigation';
import { buildProductOptions, isCustomLengthProfile } from '../pages/customer/buildProductOptions';
import useIsMobileBrowser from '../hooks/useDeviceDetect';

const DEFAULT_THICKNESSES = ['0.35mm', '0.40mm', '0.50mm', '0.60mm'];

// Redesigned Fixed 3D Viewer Modal matching the Option A 3D Studio layout (Right Tabbed Sidebar + Light/Dark Toggle)
const Product3DViewerModal = ({
  open,
  onClose,
  product,
  selectedOption = null,
  productOptions = [],
  coilInventory = [],
  availableColors = [],
  initialColor = 'Marshall Dark Gray',
  initialLength = 3.8,
  initialQuantity = 10,
  initialHouseModelId = null,
  onApplyChanges,
  onNavigateToProduct,
}) => {
  const navigate = useNavigate();
  const isMobile = useIsMobileBrowser();
  const orbitControlsRef = useRef(null);
  const snapshotCaptureRef = useRef(null);

  const [studioThemeMode, setStudioThemeMode] = useState(readStoredStudioTheme);
  const studioTheme = useMemo(() => getStudioThemeTokens(studioThemeMode === 'light'), [studioThemeMode]);

  const [confirmedMobileProceed, setConfirmedMobileProceed] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [viewFullRoof, setViewFullRoof] = useState(false);
  const [loadedModelPath, setLoadedModelPath] = useState('');

  const [currentColor, setCurrentColor] = useState(initialColor);
  const [currentQty, setCurrentQty] = useState(initialQuantity);
  const [currentLength, setCurrentLength] = useState(initialLength);
  const [showSubstructure, setShowSubstructure] = useState(true);
  const [layerVisibility, setLayerVisibility] = useState(DEFAULT_LAYER_VISIBILITY);
  const [explodeFactor, setExplodeFactor] = useState(0);
  const [xraySheets, setXraySheets] = useState(false);
  const [selectedMeshName, setSelectedMeshName] = useState(null);
  const [activeCameraView, setActiveCameraView] = useState('default');
  const [isInspectEdgeActive, setIsInspectEdgeActive] = useState(false);
  const [inspectEdgeTrigger, setInspectEdgeTrigger] = useState(0);

  const colorList = useMemo(() => {
    if (availableColors?.length > 0) return availableColors;
    if (product?.colors?.length > 0) return product.colors;
    return ROOFING_COLORS.map((c) => c.name);
  }, [availableColors, product]);

  const resolvedOptions = useMemo(() => {
    if (productOptions?.length > 0) return productOptions;
    return product ? buildProductOptions(product) : [];
  }, [productOptions, product]);

  const availableThicknesses = useMemo(() => {
    const list = [];
    resolvedOptions.forEach((opt) => {
      const thick = opt.thickness || opt.name;
      if (thick && !list.includes(thick)) list.push(thick);
    });
    return list.length > 0 ? list : DEFAULT_THICKNESSES;
  }, [resolvedOptions]);

  const [currentThickness, setCurrentThickness] = useState(
    selectedOption?.thickness || selectedOption?.name || '0.35mm'
  );

  const modelsForProduct = useMemo(() => getAvailable3DModelsForProduct(product?.name), [product?.name]);
  const isCurvedProfile = isMegaCurvedRoof(product?.name);

  // Sync configuration state whenever the modal opens with fresh props
  useEffect(() => {
    if (!open) return undefined;

    const syncTimer = setTimeout(() => {
      const initialThick = selectedOption?.thickness || selectedOption?.name || availableThicknesses[0] || '0.35mm';
      setCurrentThickness(initialThick);

      let targetColor = initialColor;
      if (coilInventory?.length > 0 && !isCoilInStock(coilInventory, initialThick, initialColor)) {
        targetColor = getFirstInStockColor(coilInventory, initialThick, colorList, initialColor);
      }

      let targetLength = parseFloat(initialLength) || modelsForProduct[0]?.recommendedLength || (isCurvedProfile ? 8.5 : 3.8);
      let targetQty = Math.max(1, parseInt(initialQuantity, 10) || 1);
      let targetFullRoof = false;

      if (initialHouseModelId) {
        const modelPreset =
          modelsForProduct.find((m) => m.id === initialHouseModelId) ||
          getAll3DModelPresets().find((m) => m.id === initialHouseModelId);
        if (modelPreset) {
          targetLength = modelPreset.recommendedLength;
          targetQty = modelPreset.totalSheets;
          targetFullRoof = true;
        }
      }

      setCurrentColor(targetColor);
      setCurrentQty(targetQty);
      setCurrentLength(targetLength);
      setViewFullRoof(targetFullRoof);
      setConfirmedMobileProceed(false);
      setIsFullscreen(true);
      setSidebarOpen(true);
      setLayerVisibility(DEFAULT_LAYER_VISIBILITY);
      setExplodeFactor(0);
      setXraySheets(false);
      setSelectedMeshName(null);
      setShowSubstructure(true);
      setActiveCameraView('default');
      setIsInspectEdgeActive(false);
      setInspectEdgeTrigger(0);
    }, 0);

    return () => clearTimeout(syncTimer);
  }, [
    open,
    initialColor,
    initialQuantity,
    initialLength,
    initialHouseModelId,
    selectedOption,
    availableThicknesses,
    coilInventory,
    colorList,
    modelsForProduct,
    isCurvedProfile,
  ]);

  const compatibility = getCompatibleRoofModel(currentLength, product?.name);
  const isProductSupported = compatibility.isProfileSupported;
  const matchedModel = compatibility.model;
  const colorHex = getColorHex(currentColor);

  // Preload the active GLB asset and frame the camera cleanly when switching presets
  useEffect(() => {
    if (!open || !matchedModel?.modelPath) return undefined;
    useGLTF.preload(matchedModel.modelPath);
    const timer = setTimeout(() => {
      const controls = orbitControlsRef.current;
      if (!controls?.object) return;
      const [dx, dy, dz] = matchedModel.cameraDefaultPos || [5.6, 3.8, 5.6];
      controls.object.position.set(dx, dy, dz);
      controls.target.set(0, matchedModel.cameraTargetY ?? 2.3, 0);
      controls.update();
    }, 80);
    return () => clearTimeout(timer);
  }, [open, matchedModel]);

  const handleModelLoaded = useCallback((modelPath) => {
    setLoadedModelPath(modelPath);
  }, []);

  const isModelLoading = Boolean(matchedModel?.modelPath && loadedModelPath !== matchedModel.modelPath);

  const maxModelSheets = matchedModel?.totalSheets || 16;
  const effectiveSheetQty = matchedModel
    ? viewFullRoof
      ? maxModelSheets
      : Math.min(Math.max(1, currentQty), maxModelSheets)
    : 1;

  // Calculate live price preview matching Product Details and 3D Studio rates
  const estimatedPriceData = useMemo(() => {
    if (!product || !matchedModel) return null;
    const matchedOpt =
      resolvedOptions.find((opt) => {
        const optLabel = (opt.thickness || opt.name || '').toLowerCase().trim();
        return optLabel === currentThickness.toLowerCase().trim();
      }) || resolvedOptions[0];
    const unitRate = Number(matchedOpt?.price ?? product.price ?? 0);
    if (!Number.isFinite(unitRate) || unitRate <= 0) return null;

    const isCustomLength = isCustomLengthProfile(product?.type);
    const isPerMeter =
      isCustomLength &&
      (product?.unit === 'per meter' || !product?.unit || product?.unit?.toLowerCase().includes('meter'));
    const cutLength = Number(currentLength) || Number(matchedModel.recommendedLength) || 1;
    const perSheetPrice = isPerMeter ? unitRate * cutLength : unitRate;
    const totalEstimatedPrice = perSheetPrice * effectiveSheetQty;

    return { unitRate, isPerMeter, cutLength, perSheetPrice, totalEstimatedPrice };
  }, [product, matchedModel, resolvedOptions, currentThickness, currentLength, effectiveSheetQty]);

  const handleToggleStudioTheme = () => {
    const nextMode = studioThemeMode === 'light' ? 'dark' : 'light';
    setStudioThemeMode(nextMode);
    saveStoredStudioTheme(nextMode);
  };

  const handleSelectHouseModelById = (houseId) => {
    const nextModel = modelsForProduct.find((m) => m.id === houseId);
    if (!nextModel) return;
    useGLTF.preload(nextModel.modelPath);
    const wasFullRoof = viewFullRoof || effectiveSheetQty >= maxModelSheets;
    setIsInspectEdgeActive(false);
    setActiveCameraView('default');
    setCurrentLength(nextModel.recommendedLength);
    setSelectedMeshName(null);
    if (wasFullRoof) {
      setViewFullRoof(true);
      setCurrentQty(nextModel.totalSheets);
    } else {
      setCurrentQty(Math.min(effectiveSheetQty, nextModel.totalSheets));
    }
  };

  const handleSelectThickness = (thick) => {
    setCurrentThickness(thick);
    if (coilInventory?.length > 0 && !isCoilInStock(coilInventory, thick, currentColor)) {
      const fallbackColor = getFirstInStockColor(coilInventory, thick, colorList, currentColor);
      if (fallbackColor) setCurrentColor(fallbackColor);
    }
  };

  const handleSelectColor = (colorName) => {
    if (coilInventory?.length > 0 && !isCoilInStock(coilInventory, currentThickness, colorName)) return;
    setCurrentColor(colorName);
  };

  const handleIncreaseSheets = () => {
    const nextQty = Math.min(maxModelSheets, effectiveSheetQty + 1);
    setCurrentQty(nextQty);
    setViewFullRoof(nextQty >= maxModelSheets);
  };

  const handleDecreaseSheets = () => {
    const nextQty = Math.max(1, effectiveSheetQty - 1);
    setCurrentQty(nextQty);
    setViewFullRoof(nextQty >= maxModelSheets);
  };

  const handleSetSheetQuantity = (rawQuantity) => {
    const parsed = parseInt(rawQuantity, 10);
    if (Number.isNaN(parsed)) return;
    const clamped = Math.max(1, Math.min(maxModelSheets, parsed));
    setCurrentQty(clamped);
    setViewFullRoof(clamped >= maxModelSheets);
  };

  const handleSelectFullRoof = () => {
    setCurrentQty(maxModelSheets);
    setViewFullRoof(true);
  };

  const handleToggleFullRoofPreview = () => {
    setViewFullRoof((prev) => {
      const next = !prev;
      if (next) setCurrentQty(maxModelSheets);
      return next;
    });
  };

  const handleToggleLayerVisibility = (layerId) => {
    setLayerVisibility((prev) => ({ ...prev, [layerId]: prev?.[layerId] === false }));
  };

  const handleIsolateInternalStructure = () => {
    setShowSubstructure(true);
    setXraySheets(false);
    setLayerVisibility({
      trims_flashing: false,
      roof_sheets: false,
      underlayment: false,
      purlins: true,
      trusses: true,
      top_plate: true,
      base_house: false,
    });
  };

  const handleRestoreAllLayers = () => {
    setShowSubstructure(true);
    setXraySheets(false);
    setExplodeFactor(0);
    setSelectedMeshName(null);
    setLayerVisibility(DEFAULT_LAYER_VISIBILITY);
  };

  const handleZoomIn = () => {
    const controls = orbitControlsRef.current;
    if (!controls?.object || !controls?.target) return;
    controls.object.position.lerp(controls.target, 0.25);
    controls.update();
  };

  const handleZoomOut = () => {
    const controls = orbitControlsRef.current;
    if (!controls?.object || !controls?.target) return;
    controls.object.position.addScaledVector(controls.object.position.clone().sub(controls.target), 0.25);
    controls.update();
  };

  const handleRotateCameraStep = (deltaDegrees) => {
    const controls = orbitControlsRef.current;
    if (!controls) return;
    controls.setAzimuthalAngle(controls.getAzimuthalAngle() + (deltaDegrees * Math.PI) / 180);
    controls.update();
  };

  const handleSetCameraView = (viewType) => {
    const controls = orbitControlsRef.current;
    const camera = controls?.object;
    if (!camera || !controls || !matchedModel) return;

    setActiveCameraView(viewType);
    const targetY = matchedModel.cameraTargetY ?? 2.3;
    const [defX, defY, defZ] = matchedModel.cameraDefaultPos ?? [5.6, 3.8, 5.6];
    const defaultMaxPolar =
      layerVisibility?.base_house === false || isCurvedProfile ? Math.PI - 0.1 : Math.PI / 2 + 0.08;

    if (viewType === 'default') {
      setIsInspectEdgeActive(false);
      controls.maxPolarAngle = defaultMaxPolar;
      camera.position.set(defX, defY, defZ);
      controls.target.set(0, targetY, 0);
    } else if (viewType === 'front') {
      setIsInspectEdgeActive(false);
      controls.maxPolarAngle = defaultMaxPolar;
      camera.position.set(0, defY, defZ + 2.2);
      controls.target.set(0, targetY, 0);
    } else if (viewType === 'top') {
      setIsInspectEdgeActive(false);
      controls.maxPolarAngle = defaultMaxPolar;
      camera.position.set(...(matchedModel.roofTopCameraPos || [0, defY + 5.2, 1.4]));
      controls.target.set(...(matchedModel.roofTopTarget || [0, targetY, 0]));
    } else if (viewType === 'edge') {
      setIsInspectEdgeActive(true);
      setInspectEdgeTrigger((prev) => prev + 1);
      controls.maxPolarAngle = defaultMaxPolar;
      let targetPos = matchedModel.sheetEdgeTarget;
      let cameraPos = matchedModel.sheetEdgeCameraPos;
      if (!targetPos && camera.parent) {
        let sceneRoot = camera.parent;
        while (sceneRoot.parent) sceneRoot = sceneRoot.parent;
        const sheetMesh = sceneRoot.getObjectByName('RoofSheet_01') || sceneRoot.getObjectByName('Hermosa_Tile_01');
        if (sheetMesh) {
          const box = new THREE.Box3().setFromObject(sheetMesh);
          const midX = (box.min.x + box.max.x) / 2;
          targetPos = [midX, box.min.y + 0.01, box.max.z];
          cameraPos = [midX, box.min.y - 0.02, box.max.z + 0.72];
        }
      }
      if (targetPos && cameraPos) {
        camera.position.set(...cameraPos);
        controls.target.set(...targetPos);
      }
    } else if (viewType === 'internal') {
      setIsInspectEdgeActive(false);
      setShowSubstructure(true);
      setLayerVisibility((prev) => ({ ...prev, purlins: true, trusses: true, top_plate: true, base_house: false }));
      controls.maxPolarAngle = Math.PI - 0.1;
      camera.position.set(...(matchedModel.internalTrussCameraPos || [3.6, Math.max(1.2, targetY - 0.4), 3.2]));
      controls.target.set(...(matchedModel.internalTrussTarget || [0, targetY + 1.35, 0]));
    }
    controls.update();
  };

  const handleApplyChangesToOrder = () => {
    const designPreview = snapshotCaptureRef.current ? snapshotCaptureRef.current() : null;
    if (onApplyChanges) {
      onApplyChanges({
        quantity: effectiveSheetQty,
        color: currentColor,
        length: currentLength,
        thickness: currentThickness,
        designPreview,
      });
    }
    onClose();
  };

  const handleNavigateToProductPage = () => {
    const designPreview = snapshotCaptureRef.current ? snapshotCaptureRef.current() : null;
    const fixedNavigation = buildProductNavigationFromFixed3D({
      productId: product?.id,
      fixedModelId: matchedModel?.id || null,
      color: currentColor,
      thickness: currentThickness,
      length: currentLength,
      quantity: effectiveSheetQty,
      designPreview,
    });

    if (onNavigateToProduct) {
      onNavigateToProduct(product, fixedNavigation.state, fixedNavigation.to);
    } else if (product?.id) {
      navigate(fixedNavigation.to, { state: fixedNavigation.state });
    } else {
      navigate('/products');
    }
    onClose?.();
  };

  const handleDialogBackdropClose = (_event, reason) => {
    if (reason === 'backdropClick' || reason === 'escapeKeyDown') return;
    onClose();
  };

  if (isMobile && !confirmedMobileProceed && open) {
    return (
      <Mobile3DNoticeDialog
        open={open}
        studioTheme={studioTheme}
        onBackdropClose={handleDialogBackdropClose}
        onConfirmProceed={() => setConfirmedMobileProceed(true)}
        onClose={onClose}
      />
    );
  }

  return (
    <Dialog
      open={open}
      onClose={handleDialogBackdropClose}
      disableEscapeKeyDown
      maxWidth={false}
      fullScreen={isFullscreen}
      sx={{
        '& .MuiDialog-paper': {
          width: isFullscreen ? '100vw' : { xs: '98vw', md: '94vw', lg: '92vw' },
          maxWidth: isFullscreen ? 'none' : '1550px',
          height: isFullscreen ? '100vh' : { xs: '96vh', md: '92vh' },
          maxHeight: isFullscreen ? '100vh' : '94vh',
          m: isFullscreen ? 0 : 'auto',
          borderRadius: isFullscreen ? 0 : '12px',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          bgcolor: studioTheme.shellBg,
          boxShadow: '0 25px 60px rgba(15, 23, 42, 0.35)',
        },
      }}
    >
      <StudioTopBar
        title={`${product?.name || 'Roofing Sheet'} — 3D View`}
        chipLabel={
          isProductSupported && matchedModel
            ? `${matchedModel.shortLabel} • ${String(matchedModel.floorArea || '').split('(')[0].trim()} • ${currentLength}m Cut • ${currentThickness}`
            : ''
        }
        activeModel={matchedModel}
        currentThickness={currentThickness}
        studioTheme={studioTheme}
        sidebarOpen={sidebarOpen}
        onToggleStudioTheme={handleToggleStudioTheme}
        onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
        showExitButton={false}
        showFullscreenToggle
        isFullscreen={isFullscreen}
        onToggleFullscreen={() => setIsFullscreen((prev) => !prev)}
        showCloseButton
        onClose={onClose}
      />

      {!isProductSupported || !matchedModel ? (
        <Product3DViewerFallback
          studioTheme={studioTheme}
          product={product}
          isProductSupported={isProductSupported}
          isCurvedProfile={isCurvedProfile}
          currentLength={currentLength}
          modelsForProduct={modelsForProduct}
          onSelectHouseModel={handleSelectHouseModelById}
          onClose={onClose}
        />
      ) : (
        <Box
          sx={{
            flex: 1,
            minHeight: 0,
            display: 'flex',
            flexDirection: { xs: 'column', md: 'row' },
            overflow: 'hidden',
          }}
        >
          <StudioViewportCanvas
            studioTheme={studioTheme}
            activeModel={matchedModel}
            isModelLoading={isModelLoading}
            onModelLoaded={handleModelLoaded}
            orbitControlsRef={orbitControlsRef}
            effectiveSheetQty={effectiveSheetQty}
            colorHex={colorHex}
            currentColor={currentColor}
            currentThickness={currentThickness}
            showSubstructure={showSubstructure}
            onToggleSubstructure={() => setShowSubstructure((prev) => !prev)}
            layerVisibility={layerVisibility}
            onToggleLayerVisibility={handleToggleLayerVisibility}
            onRestoreAllLayers={handleRestoreAllLayers}
            explodeFactor={explodeFactor}
            xraySheets={xraySheets}
            selectedMeshName={selectedMeshName}
            onSelectMeshPart={setSelectedMeshName}
            onClearSelectedMesh={() => setSelectedMeshName(null)}
            viewFullRoof={viewFullRoof}
            onToggleFullRoofPreview={handleToggleFullRoofPreview}
            touchpadControlsEnabled
            showTouchpadToggle={false}
            isInspectEdgeActive={isInspectEdgeActive}
            inspectEdgeTrigger={inspectEdgeTrigger}
            activeCameraView={activeCameraView}
            onSetCameraView={handleSetCameraView}
            onRotateCameraStep={handleRotateCameraStep}
            onZoomIn={handleZoomIn}
            onZoomOut={handleZoomOut}
            onExitStudio={onClose}
            snapshotCaptureRef={snapshotCaptureRef}
            snapshotLength={currentLength}
            snapshotSource="fixed-3d"
          />

          {sidebarOpen && (
            <StudioInspectorSidebar
              studioTheme={studioTheme}
              houseArchitectures={modelsForProduct}
              houseSectionLabel={isCurvedProfile ? 'Structure Size' : 'House Model'}
              showHouseCount
              houseCardSubtext={(house) =>
                `${String(house.floorArea || '').split('(')[0].trim()} • ${house.recommendedLength}m cut`
              }
              selectedHouseId={matchedModel.id}
              onSelectHouseModel={handleSelectHouseModelById}
              showRoofSelector={false}
              availableThicknesses={availableThicknesses}
              currentThickness={currentThickness}
              onSelectRoofThickness={handleSelectThickness}
              currentQty={effectiveSheetQty}
              maxSheets={maxModelSheets}
              onIncreaseSheets={handleIncreaseSheets}
              onDecreaseSheets={handleDecreaseSheets}
              onSetSheetQuantity={handleSetSheetQuantity}
              onSelectFullRoof={handleSelectFullRoof}
              colorList={colorList}
              currentColor={currentColor}
              onSelectRoofColor={handleSelectColor}
              coilInventory={coilInventory}
              activeRoofProduct={product}
              estimatedPriceData={estimatedPriceData}
              primaryActionLabel={onApplyChanges ? 'Apply Changes to Order' : 'View Product Page'}
              showPrimaryAction={Boolean(onApplyChanges || product?.id)}
              onPrimaryAction={onApplyChanges ? handleApplyChangesToOrder : handleNavigateToProductPage}
              layerVisibility={layerVisibility}
              showSubstructure={showSubstructure}
              xraySheets={xraySheets}
              explodeFactor={explodeFactor}
              onToggleLayerVisibility={handleToggleLayerVisibility}
              onToggleSubstructure={() => setShowSubstructure((prev) => !prev)}
              onIsolateInternalStructure={handleIsolateInternalStructure}
              onRestoreAllLayers={handleRestoreAllLayers}
              onFocusInternalCamera={() => handleSetCameraView('internal')}
              onToggleXraySheets={() => setXraySheets((prev) => !prev)}
              onChangeExplodeFactor={setExplodeFactor}
            />
          )}
        </Box>
      )}
    </Dialog>
  );
};

export default Product3DViewerModal;
