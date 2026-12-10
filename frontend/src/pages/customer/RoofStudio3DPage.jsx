import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import axios from 'axios';
import { useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import { io } from 'socket.io-client';
import { useGLTF } from '@react-three/drei';
import { Box, Typography, Button, Paper, CircularProgress, Alert, Stack } from '@mui/material';
import * as THREE from 'three';
import StudioHouseRoofSelectorBar from '../../components/studio/StudioHouseRoofSelectorBar';
import StudioViewportCanvas from '../../components/studio/StudioViewportCanvas';
import StudioCustomizerFooter from '../../components/studio/StudioCustomizerFooter';
import {
  STUDIO_HOUSE_ARCHITECTURES,
  getAvailableStudioRoofs,
  resolveStudioHouseRoofModel,
} from '../../services/roofModelRegistry';
import { ROOFING_COLORS, getColorHex } from '../../constants/roofingSpecs';
import { DEFAULT_LAYER_VISIBILITY } from '../../constants/roofStructureSpecs';
import { isCoilInStock, getFirstInStockColor } from '../../utils/coilAvailability';
import {
  buildProductNavigationFromStudio,
  readStudioInitialSelection,
  saveStudioSessionSelection,
  markStudioMobileNoticeConfirmed,
} from '../../utils/roof3DNavigation';
import { buildProductOptions, isCustomLengthProfile } from './buildProductOptions';
import useIsMobileBrowser from '../../hooks/useDeviceDetect';

const DEFAULT_THICKNESSES = ['0.35mm', '0.40mm', '0.50mm', '0.60mm'];

const checkWebGLSupport = () => {
  try {
    const testCanvas = document.createElement('canvas');
    return Boolean(testCanvas.getContext('webgl2') || testCanvas.getContext('webgl'));
  } catch {
    return false;
  }
};

const FULLSCREEN_SHELL_SX = {
  position: 'fixed',
  inset: 0,
  zIndex: 1300,
  display: 'flex',
  flexDirection: 'column',
  overflow: 'hidden',
  bgcolor: '#0b1120',
};

const RoofStudio3DPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const isMobile = useIsMobileBrowser();
  const orbitControlsRef = useRef(null);
  const lastFramedHouseRef = useRef('');

  // Read incoming house, roof, and order selections once on mount for seamless return restoration
  const initialSelectionRef = useRef(null);
  if (initialSelectionRef.current === null) {
    initialSelectionRef.current = readStudioInitialSelection({
      locationState: location.state,
      searchParams,
    });
  }
  const initialSelection = initialSelectionRef.current;

  const [products, setProducts] = useState([]);
  const [coilInventory, setCoilInventory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [preloadReady, setPreloadReady] = useState(false);
  const [loadedModelPath, setLoadedModelPath] = useState('');
  const [preloadStatus, setPreloadStatus] = useState('Loading product catalog...');
  const [webglSupported] = useState(() => checkWebGLSupport());
  const [error, setError] = useState('');

  const [confirmedMobileProceed, setConfirmedMobileProceed] = useState(
    () => initialSelection.skipMobilePrompt
  );
  const [selectedHouseId, setSelectedHouseId] = useState(initialSelection.houseId);
  const [selectedRoofId, setSelectedRoofId] = useState(initialSelection.roofId);
  const [currentThickness, setCurrentThickness] = useState(initialSelection.thickness);
  const [currentColor, setCurrentColor] = useState(initialSelection.color);
  const [currentQty, setCurrentQty] = useState(initialSelection.quantity);
  const [viewFullRoof, setViewFullRoof] = useState(initialSelection.viewFullRoof);

  const [showSubstructure, setShowSubstructure] = useState(true);
  const [structurePanelOpen, setStructurePanelOpen] = useState(false);
  const [layerVisibility, setLayerVisibility] = useState(DEFAULT_LAYER_VISIBILITY);
  const [explodeFactor, setExplodeFactor] = useState(0);
  const [xraySheets, setXraySheets] = useState(false);
  const [selectedMeshName, setSelectedMeshName] = useState(null);
  const [touchpadControlsEnabled, setTouchpadControlsEnabled] = useState(true);
  const [isInspectEdgeActive, setIsInspectEdgeActive] = useState(false);
  const [inspectEdgeTrigger, setInspectEdgeTrigger] = useState(0);

  const fetchStudioCatalog = useCallback(async () => {
    try {
      setPreloadStatus('Loading available roofing products...');
      const API_URL = import.meta.env.VITE_API_URL || '';
      const [prodRes, coilRes] = await Promise.all([
        axios.get(`${API_URL}/api/customer/products`),
        axios.get(`${API_URL}/api/customer/products/coil-availability`).catch(() => ({ data: { data: [] } })),
      ]);
      const prodData = Array.isArray(prodRes.data) ? prodRes.data : prodRes.data?.products || prodRes.data?.data || [];
      const coilData = Array.isArray(coilRes.data) ? coilRes.data : coilRes.data?.coils || coilRes.data?.data || [];
      setProducts(prodData);
      setCoilInventory(coilData);
      setError('');
    } catch {
      setError('Failed to load roofing products for 3D Customization. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStudioCatalog();
    const API_URL = import.meta.env.VITE_API_URL || '';
    const socket = io(API_URL);
    socket.on('product_catalog_updated', fetchStudioCatalog);
    return () => socket.close();
  }, [fetchStudioCatalog]);

  // Filter strictly to active Pre-Order products matching Pico Rib 1220, Hermosa Tile, or Agua Corr 1220
  const availableRoofs = useMemo(() => getAvailableStudioRoofs(products), [products]);

  const activeRoofEntry = useMemo(() => {
    if (availableRoofs.length === 0) return null;
    if (selectedRoofId) {
      const matched = availableRoofs.find((r) => r.id === selectedRoofId);
      if (matched) return matched;
    }
    return availableRoofs[0];
  }, [availableRoofs, selectedRoofId]);

  const activeRoofProduct = activeRoofEntry?.product || null;

  const activeModel = useMemo(() => {
    if (!activeRoofEntry) return null;
    return resolveStudioHouseRoofModel(selectedHouseId, activeRoofEntry.id);
  }, [selectedHouseId, activeRoofEntry]);

  // Keep URL query params and session backup in sync so browser Back works normally and refresh keeps selections
  useEffect(() => {
    if (loading || !activeRoofEntry?.id || !selectedHouseId) return;
    saveStudioSessionSelection({
      houseId: selectedHouseId,
      roofId: activeRoofEntry.id,
      color: currentColor,
      thickness: currentThickness,
      quantity: currentQty,
      viewFullRoof,
    });
    const currentHouseParam = searchParams.get('house');
    const currentRoofParam = searchParams.get('roof');
    if (currentHouseParam !== selectedHouseId || currentRoofParam !== activeRoofEntry.id) {
      const nextParams = new URLSearchParams(searchParams);
      nextParams.set('house', selectedHouseId);
      nextParams.set('roof', activeRoofEntry.id);
      setSearchParams(nextParams, { replace: true });
    }
  }, [
    loading,
    selectedHouseId,
    activeRoofEntry?.id,
    currentColor,
    currentThickness,
    currentQty,
    viewFullRoof,
    searchParams,
    setSearchParams,
  ]);

  // Preload initial 3D model GLB asset cleanly before mounting the Three.js Canvas
  useEffect(() => {
    if (loading || !activeModel?.modelPath || preloadReady) return;
    let cancelled = false;

    const preloadInitialModelAsset = async () => {
      try {
        setPreloadStatus(`Loading 3D ${activeModel.shortLabel} (${activeModel.profileName})...`);
        const response = await fetch(activeModel.modelPath);
        if (!response.ok) {
          throw new Error('Could not download initial 3D house model.');
        }
        await response.arrayBuffer();
        useGLTF.preload(activeModel.modelPath);
        if (!cancelled) {
          setPreloadReady(true);
        }
      } catch {
        if (!cancelled) {
          setError('Unable to load the initial 3D house asset. Please check your connection and try again.');
        }
      }
    };

    preloadInitialModelAsset();
    return () => {
      cancelled = true;
    };
  }, [loading, activeModel?.modelPath, activeModel?.shortLabel, activeModel?.profileName, preloadReady]);

  const availableOptions = useMemo(
    () => (activeRoofProduct ? buildProductOptions(activeRoofProduct) : []),
    [activeRoofProduct]
  );

  const availableThicknesses = useMemo(() => {
    const list = [];
    availableOptions.forEach((opt) => {
      const thick = opt.thickness || opt.name;
      if (thick && !list.includes(thick)) list.push(thick);
    });
    return list.length > 0 ? list : DEFAULT_THICKNESSES;
  }, [availableOptions]);

  const colorList = useMemo(() => {
    if (activeRoofProduct?.colors?.length > 0) return activeRoofProduct.colors;
    return ROOFING_COLORS.map((c) => c.name);
  }, [activeRoofProduct]);

  // Keep thickness and color synchronized with active roof product and coil stock
  useEffect(() => {
    if (!activeRoofProduct) return;
    const validThick = availableThicknesses.some((t) => t.toLowerCase().trim() === currentThickness.toLowerCase().trim())
      ? currentThickness
      : availableThicknesses[0];
    if (validThick !== currentThickness) {
      setCurrentThickness(validThick);
    }

    const colorAllowed = colorList.some((c) => c.toLowerCase().trim() === currentColor.toLowerCase().trim());
    const inStock = !coilInventory?.length || isCoilInStock(coilInventory, validThick, currentColor);
    if (!colorAllowed || !inStock) {
      const fallback = getFirstInStockColor(coilInventory, validThick, colorList, colorList[0]);
      if (fallback) setCurrentColor(fallback);
    }
  }, [activeRoofProduct, availableThicknesses, colorList, coilInventory, currentThickness, currentColor]);

  // Re-frame camera cleanly when entering the studio or switching to a different house model
  useEffect(() => {
    if (!preloadReady || !activeModel || loadedModelPath !== activeModel.modelPath) return;
    if (lastFramedHouseRef.current === activeModel.houseId) return;
    lastFramedHouseRef.current = activeModel.houseId;
    const timer = setTimeout(() => {
      const controls = orbitControlsRef.current;
      if (!controls?.object) return;
      const [dx, dy, dz] = activeModel.cameraDefaultPos || [5.6, 3.8, 5.6];
      controls.object.position.set(dx, dy, dz);
      controls.target.set(0, activeModel.cameraTargetY ?? 2.3, 0);
      controls.update();
    }, 80);
    return () => clearTimeout(timer);
  }, [preloadReady, loadedModelPath, activeModel]);

  const handleModelLoaded = useCallback((modelPath) => {
    setLoadedModelPath(modelPath);
  }, []);

  const isModelLoading = Boolean(activeModel?.modelPath && loadedModelPath !== activeModel.modelPath);

  const effectiveSheetQty = activeModel
    ? viewFullRoof
      ? activeModel.totalSheets
      : Math.min(currentQty, activeModel.totalSheets)
    : 1;
  const colorHex = getColorHex(currentColor);

  // Compute live estimated subtotal matching ProductDetails pricing logic
  const estimatedPriceData = useMemo(() => {
    if (!activeRoofProduct || !activeModel) return null;
    const matchedOpt =
      availableOptions.find((opt) => {
        const optLabel = (opt.thickness || opt.name || '').toLowerCase().trim();
        return optLabel === currentThickness.toLowerCase().trim();
      }) || availableOptions[0];
    const unitRate = Number(matchedOpt?.price ?? activeRoofProduct.price ?? 0);
    if (!Number.isFinite(unitRate) || unitRate <= 0) return null;

    const isCustomLength = isCustomLengthProfile(activeRoofProduct?.type);
    const isPerMeter =
      isCustomLength &&
      (activeRoofProduct?.unit === 'per meter' ||
        !activeRoofProduct?.unit ||
        activeRoofProduct?.unit?.toLowerCase().includes('meter'));
    const cutLength = Number(activeModel.recommendedLength) || 1;
    const perSheetPrice = isPerMeter ? unitRate * cutLength : unitRate;
    const totalEstimatedPrice = perSheetPrice * effectiveSheetQty;

    return {
      unitRate,
      isPerMeter,
      cutLength,
      perSheetPrice,
      totalEstimatedPrice,
    };
  }, [activeRoofProduct, activeModel, availableOptions, currentThickness, effectiveSheetQty]);

  const handleExitStudio = () => {
    navigate('/dashboard', { replace: true });
  };

  const handleSelectHouseModel = (houseId) => {
    const nextModel = resolveStudioHouseRoofModel(houseId, activeRoofEntry?.id || 'pico_rib_1220');
    useGLTF.preload(nextModel.modelPath);
    setSelectedHouseId(houseId);
    setIsInspectEdgeActive(false);
    setSelectedMeshName(null);
    setViewFullRoof(true);
    setCurrentQty(nextModel.totalSheets);
  };

  const handleSelectRoofType = (roofId) => {
    const nextModel = resolveStudioHouseRoofModel(selectedHouseId, roofId);
    useGLTF.preload(nextModel.modelPath);
    setSelectedRoofId(roofId);
    setSelectedMeshName(null);
    setIsInspectEdgeActive(false);
    if (viewFullRoof) {
      setCurrentQty(nextModel.totalSheets);
    }
  };

  const handleSelectRoofThickness = (thick) => {
    setCurrentThickness(thick);
    if (coilInventory?.length > 0 && !isCoilInStock(coilInventory, thick, currentColor)) {
      const fallback = getFirstInStockColor(coilInventory, thick, colorList, currentColor);
      if (fallback) setCurrentColor(fallback);
    }
  };

  const handleSelectRoofColor = (colorName) => {
    if (coilInventory?.length > 0 && !isCoilInStock(coilInventory, currentThickness, colorName)) return;
    setCurrentColor(colorName);
  };

  const handleIncreaseSheets = () => {
    if (!activeModel) return;
    const nextQty = Math.min(activeModel.totalSheets, effectiveSheetQty + 1);
    setCurrentQty(nextQty);
    setViewFullRoof(nextQty >= activeModel.totalSheets);
  };

  const handleDecreaseSheets = () => {
    if (!activeModel) return;
    const nextQty = Math.max(1, effectiveSheetQty - 1);
    setCurrentQty(nextQty);
    setViewFullRoof(nextQty >= activeModel.totalSheets);
  };

  const handleSetSheetQuantity = (rawQuantity) => {
    if (!activeModel) return;
    const parsed = parseInt(rawQuantity, 10);
    if (Number.isNaN(parsed)) return;
    const clamped = Math.max(1, Math.min(activeModel.totalSheets, parsed));
    setCurrentQty(clamped);
    setViewFullRoof(clamped >= activeModel.totalSheets);
  };

  const handleSelectFullRoof = () => {
    if (!activeModel) return;
    setCurrentQty(activeModel.totalSheets);
    setViewFullRoof(true);
  };

  const handleToggleFullRoofPreview = () => {
    if (!activeModel) return;
    setViewFullRoof((prev) => {
      const next = !prev;
      if (next) setCurrentQty(activeModel.totalSheets);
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
    if (!camera || !controls || !activeModel) return;

    const targetY = activeModel.cameraTargetY ?? 2.3;
    const [defX, defY, defZ] = activeModel.cameraDefaultPos ?? [5.6, 3.8, 5.6];
    const defaultMaxPolar = layerVisibility?.base_house === false ? Math.PI - 0.1 : Math.PI / 2 + 0.08;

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
      camera.position.set(...(activeModel.roofTopCameraPos || [0, defY + 5.2, 1.4]));
      controls.target.set(...(activeModel.roofTopTarget || [0, targetY, 0]));
    } else if (viewType === 'edge') {
      setIsInspectEdgeActive(true);
      setInspectEdgeTrigger((prev) => prev + 1);
      controls.maxPolarAngle = defaultMaxPolar;
      let targetPos = activeModel.sheetEdgeTarget;
      let cameraPos = activeModel.sheetEdgeCameraPos;
      if (!targetPos && camera.parent) {
        let root = camera.parent;
        while (root.parent) root = root.parent;
        const sheetMesh = root.getObjectByName('RoofSheet_01');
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
      // Allow upward orbit immediately before React re-renders so looking up into trusses is never clamped
      controls.maxPolarAngle = Math.PI - 0.1;
      camera.position.set(...(activeModel.internalTrussCameraPos || [3.6, Math.max(1.2, targetY - 0.4), 3.2]));
      controls.target.set(...(activeModel.internalTrussTarget || [0, targetY + 1.35, 0]));
    }
    controls.update();
  };

  // Navigate straight to the selected roof product page with 3D Customization origin and selection context
  const handleNavigateToSelectedRoofProduct = () => {
    if (!activeRoofProduct?.id || !activeModel) return;
    const productNavigation = buildProductNavigationFromStudio({
      productId: activeRoofProduct.id,
      houseId: selectedHouseId,
      roofId: activeRoofEntry?.id,
      color: currentColor,
      thickness: currentThickness,
      length: activeModel.recommendedLength,
      quantity: effectiveSheetQty,
      viewFullRoof,
    });
    navigate(productNavigation.to, { state: productNavigation.state });
  };

  // Remember mobile notice confirmation so returning from the Product Page does not re-prompt
  const handleConfirmMobileStudioProceed = () => {
    markStudioMobileNoticeConfirmed();
    setConfirmedMobileProceed(true);
  };

  if (!webglSupported) {
    return (
      <Box sx={{ ...FULLSCREEN_SHELL_SX, alignItems: 'center', justifyContent: 'center', p: 3 }}>
        <Paper elevation={0} sx={{ maxWidth: 480, p: 4, textAlign: 'center', borderRadius: 3.5, bgcolor: '#1e293b', color: '#f8fafc' }}>
          <Typography variant="h6" fontWeight={800} gutterBottom>3D Graphics Not Supported</Typography>
          <Typography variant="body2" sx={{ color: '#94a3b8', mb: 3 }}>
            Your browser does not support 3D graphics right now. Please turn on hardware acceleration in your browser settings or open this page on another device.
          </Typography>
          <Button variant="contained" color="primary" onClick={handleExitStudio} sx={{ borderRadius: 2, fontWeight: 700, textTransform: 'none' }}>
            Exit 3D Customization
          </Button>
        </Paper>
      </Box>
    );
  }

  if (error) {
    return (
      <Box sx={{ ...FULLSCREEN_SHELL_SX, alignItems: 'center', justifyContent: 'center', p: 3 }}>
        <Paper elevation={0} sx={{ maxWidth: 520, p: 4, borderRadius: 3.5, bgcolor: '#1e293b', color: '#f8fafc', textAlign: 'center' }}>
          <Alert severity="error" sx={{ borderRadius: 2.5, mb: 2.5, textAlign: 'left' }}>{error}</Alert>
          <Stack direction="row" spacing={1.5} justifyContent="center">
            <Button variant="contained" onClick={() => { setError(''); setLoading(true); fetchStudioCatalog(); }} sx={{ borderRadius: 2, fontWeight: 700, textTransform: 'none' }}>
              Retry Loading 3D Customization
            </Button>
            <Button variant="outlined" onClick={handleExitStudio} sx={{ borderRadius: 2, fontWeight: 700, textTransform: 'none', color: '#cbd5e1', borderColor: 'rgba(255,255,255,0.25)' }}>
              Exit 3D Customization
            </Button>
          </Stack>
        </Paper>
      </Box>
    );
  }

  if (!loading && availableRoofs.length === 0) {
    return (
      <Box sx={{ ...FULLSCREEN_SHELL_SX, alignItems: 'center', justifyContent: 'center', p: 3 }}>
        <Paper elevation={0} sx={{ maxWidth: 560, p: 5, textAlign: 'center', borderRadius: 4, bgcolor: '#1e293b', color: '#f8fafc', border: '1px solid rgba(255,255,255,0.1)' }}>
          <Typography variant="h5" fontWeight={800} gutterBottom>
            No Supported 3D Roof Products Available
          </Typography>
          <Typography variant="body2" sx={{ color: '#94a3b8', mb: 3 }}>
            3D Customization displays Pico Rib 1220, Hermosa Tile, Agua Corr 1220, Mega Hi-Rib, Mega Twin Rib, Mega Six Ribs, and Mega S-Rib once those products are created and active in the catalog.
          </Typography>
          <Button variant="contained" color="primary" onClick={handleExitStudio} sx={{ borderRadius: 2.5, fontWeight: 700, textTransform: 'none' }}>
            Exit 3D Customization
          </Button>
        </Paper>
      </Box>
    );
  }

  if (loading || !preloadReady || !activeModel) {
    return (
      <Box sx={{ ...FULLSCREEN_SHELL_SX, alignItems: 'center', justifyContent: 'center', gap: 2, p: 3 }}>
        <CircularProgress size={48} sx={{ color: '#4ade80' }} />
        <Typography variant="subtitle1" fontWeight={800} sx={{ color: '#f8fafc' }}>
          Preparing 3D Customization
        </Typography>
        <Typography variant="body2" sx={{ color: '#94a3b8' }}>
          {preloadStatus}
        </Typography>
        <Button
          size="small"
          variant="outlined"
          onClick={handleExitStudio}
          sx={{ mt: 1, borderRadius: 2, color: '#cbd5e1', borderColor: 'rgba(255,255,255,0.2)', textTransform: 'none', fontWeight: 700 }}
        >
          Exit 3D Customization
        </Button>
      </Box>
    );
  }

  if (isMobile && !confirmedMobileProceed) {
    return (
      <Box sx={{ ...FULLSCREEN_SHELL_SX, alignItems: 'center', justifyContent: 'center', p: 3 }}>
        <Paper elevation={0} sx={{ maxWidth: 420, p: 4, borderRadius: 3.5, bgcolor: '#1e293b', color: '#f8fafc', textAlign: 'center' }}>
          <Typography variant="h6" fontWeight={800} gutterBottom>Desktop Device Recommended</Typography>
          <Typography variant="body2" sx={{ color: '#94a3b8', mb: 3 }}>
            3D Customization works smoothest on a computer or tablet. Phones can still use it, though 3D movement may feel a little slower.
          </Typography>
          <Stack spacing={1.5}>
            <Button variant="contained" color="primary" fullWidth onClick={handleConfirmMobileStudioProceed} sx={{ fontWeight: 700, borderRadius: 2, textTransform: 'none' }}>
              Continue to 3D Customization
            </Button>
            <Button variant="outlined" fullWidth onClick={handleExitStudio} sx={{ fontWeight: 700, borderRadius: 2, color: '#cbd5e1', borderColor: 'rgba(255,255,255,0.2)', textTransform: 'none' }}>
              Exit 3D Customization
            </Button>
          </Stack>
        </Paper>
      </Box>
    );
  }

  return (
    <Box sx={FULLSCREEN_SHELL_SX}>
      <StudioHouseRoofSelectorBar
        houseArchitectures={STUDIO_HOUSE_ARCHITECTURES}
        selectedHouseId={selectedHouseId}
        onSelectHouseModel={handleSelectHouseModel}
        availableRoofs={availableRoofs}
        selectedRoofId={activeRoofEntry?.id}
        onSelectRoofType={handleSelectRoofType}
        activeModel={activeModel}
        currentThickness={currentThickness}
        onExitStudio={handleExitStudio}
      />

      <StudioViewportCanvas
        activeModel={activeModel}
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
        onIsolateInternalStructure={handleIsolateInternalStructure}
        onRestoreAllLayers={handleRestoreAllLayers}
        structurePanelOpen={structurePanelOpen}
        onToggleStructurePanel={() => setStructurePanelOpen((prev) => !prev)}
        explodeFactor={explodeFactor}
        onChangeExplodeFactor={setExplodeFactor}
        xraySheets={xraySheets}
        onToggleXraySheets={() => setXraySheets((prev) => !prev)}
        selectedMeshName={selectedMeshName}
        onSelectMeshPart={setSelectedMeshName}
        onClearSelectedMesh={() => setSelectedMeshName(null)}
        viewFullRoof={viewFullRoof}
        onToggleFullRoofPreview={handleToggleFullRoofPreview}
        touchpadControlsEnabled={touchpadControlsEnabled}
        onToggleTouchpadControls={() => setTouchpadControlsEnabled((prev) => !prev)}
        isInspectEdgeActive={isInspectEdgeActive}
        inspectEdgeTrigger={inspectEdgeTrigger}
        onSetCameraView={handleSetCameraView}
        onRotateCameraStep={handleRotateCameraStep}
        onZoomIn={handleZoomIn}
        onZoomOut={handleZoomOut}
        onExitStudio={handleExitStudio}
      />

      <StudioCustomizerFooter
        availableThicknesses={availableThicknesses}
        currentThickness={currentThickness}
        onSelectRoofThickness={handleSelectRoofThickness}
        currentQty={effectiveSheetQty}
        maxSheets={activeModel.totalSheets}
        onIncreaseSheets={handleIncreaseSheets}
        onDecreaseSheets={handleDecreaseSheets}
        onSetSheetQuantity={handleSetSheetQuantity}
        onSelectFullRoof={handleSelectFullRoof}
        colorList={colorList}
        currentColor={currentColor}
        onSelectRoofColor={handleSelectRoofColor}
        coilInventory={coilInventory}
        activeRoofProduct={activeRoofProduct}
        estimatedPriceData={estimatedPriceData}
        onNavigateToSelectedRoofProduct={handleNavigateToSelectedRoofProduct}
      />
    </Box>
  );
};

export default RoofStudio3DPage;
