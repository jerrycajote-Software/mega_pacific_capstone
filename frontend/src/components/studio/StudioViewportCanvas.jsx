import React, { useEffect, useState, Suspense } from 'react';
import { Box, Typography, Paper, Button } from '@mui/material';
import { StudioLoadingSkeleton } from '../common/CustomerSkeletons';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls, Environment, ContactShadows } from '@react-three/drei';
import ConfigurableRoofModel from '../ConfigurableRoofModel';
import FloatingStructuralMemberInspector from '../FloatingStructuralMemberInspector';
import GuideHiddenObjectsAssistant from '../GuideHiddenObjectsAssistant';
import StudioCameraDock from './StudioCameraDock';
import { CUSTOMER_FONTS } from '../../config/customerThemeTokens';
import { captureExteriorDesignSnapshot } from '../../utils/capture3DDesignPreview';

// Local error boundary isolating WebGL or GLTF loading failures from crashing the entire app
class Studio3DErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch() {
    this.props.onError?.();
  }

  componentDidUpdate(prevProps) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.hasError) {
      this.setState({ hasError: false });
    }
  }

  render() {
    const theme = this.props.studioTheme;
    if (this.state.hasError) {
      return (
        <Box
          sx={{
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            p: 4,
            bgcolor: theme.shellBg,
            color: theme.inkPrimary,
            textAlign: 'center',
            gap: 2,
          }}
        >
          <Typography variant="h6" fontWeight={800}>
            Unable to Load 3D House Model
          </Typography>
          <Typography variant="body2" sx={{ color: theme.inkMuted, maxWidth: 440 }}>
            The 3D view ran into a loading issue. Try loading the model again or go back to the store.
          </Typography>
          <Box sx={{ display: 'flex', gap: 1.5 }}>
            <Button
              variant="contained"
              onClick={() => {
                this.setState({ hasError: false });
                this.props.onRetry?.();
              }}
              sx={{
                background: 'none',
                bgcolor: '#1e3a8a',
                borderRadius: '8px',
                fontWeight: 700,
                textTransform: 'none',
                boxShadow: 'none',
                '&:hover': { background: 'none', bgcolor: '#172554', boxShadow: 'none' },
              }}
            >
              Retry 3D View
            </Button>
            {this.props.onExitStudio && (
              <Button
                variant="outlined"
                onClick={this.props.onExitStudio}
                sx={{
                  borderRadius: '8px',
                  fontWeight: 700,
                  textTransform: 'none',
                  color: theme.inkSecondary,
                  borderColor: theme.borderStrong,
                }}
              >
                Exit 3D Customization
              </Button>
            )}
          </Box>
        </Box>
      );
    }
    return this.props.children;
  }
}

// Silent boundary so remote HDRI CDN hiccups never block the 3D house from rendering
class EnvironmentFallbackBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (this.state.failed) return null;
    return this.props.children;
  }
}

// Fires after the GLB Suspense child mounts and renders onto the WebGL canvas
const ModelReadyNotifier = ({ modelPath, onReady }) => {
  useEffect(() => {
    if (!onReady || !modelPath) return;
    let raf1 = 0;
    let raf2 = 0;
    raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        onReady(modelPath);
      });
    });
    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
    };
  }, [modelPath, onReady]);

  return null;
};

// Exposes an on-demand exterior snapshot capture function to parent 3D screens
const StudioSnapshotBridge = ({
  captureRef,
  activeModel,
  sheetQty,
  currentColor,
  currentThickness,
  currentLength,
  source,
  disabled,
}) => {
  const { gl, scene, camera } = useThree();

  useEffect(() => {
    if (!captureRef) return undefined;

    captureRef.current = () => {
      if (disabled || !activeModel) return null;
      return captureExteriorDesignSnapshot({
        gl,
        scene,
        camera,
        activeModel,
        sheetQty,
        colorName: currentColor,
        thickness: currentThickness,
        length: currentLength ?? activeModel.recommendedLength,
        source,
      });
    };

    return () => {
      captureRef.current = null;
    };
  }, [captureRef, gl, scene, camera, activeModel, sheetQty, currentColor, currentThickness, currentLength, source, disabled]);

  return null;
};

const StudioTouchpadHandler = ({ orbitControlsRef, enabled = true }) => {
  const { gl, camera } = useThree();

  useEffect(() => {
    const domElement = gl?.domElement;
    if (!domElement || !enabled) return;

    const handleWheel = (e) => {
      const controls = orbitControlsRef?.current;
      if (!controls) return;

      e.preventDefault();
      e.stopPropagation();

      if (e.ctrlKey) {
        const zoomDelta = e.deltaY * 0.005;
        const factor = Math.max(0.85, Math.min(1.15, 1 + zoomDelta));
        const target = controls.target;
        const offset = camera.position.clone().sub(target);
        const newDist = offset.length() * factor;
        const minDist = controls.minDistance || 0.35;
        const maxDist = controls.maxDistance || 24;

        if (newDist >= minDist && newDist <= maxDist) {
          offset.multiplyScalar(factor);
          camera.position.copy(target).add(offset);
          controls.update();
        }
        return;
      }

      const currentAzimuth = controls.getAzimuthalAngle();
      const currentPolar = controls.getPolarAngle();
      const newAzimuth = currentAzimuth - e.deltaX * 0.0035;
      const maxPolar = controls.maxPolarAngle || Math.PI / 2 - 0.05;
      const minPolar = controls.minPolarAngle || 0.05;
      const newPolar = Math.max(minPolar, Math.min(maxPolar, currentPolar + e.deltaY * 0.0035));

      controls.setAzimuthalAngle(newAzimuth);
      controls.setPolarAngle(newPolar);
      controls.update();
    };

    domElement.addEventListener('wheel', handleWheel, { passive: false });
    return () => domElement.removeEventListener('wheel', handleWheel);
  }, [gl, camera, orbitControlsRef, enabled]);

  return null;
};

// Uncluttered 3D Canvas Viewport supporting Light & Dark studio themes with floating camera dock
const StudioViewportCanvas = ({
  studioTheme,
  activeModel,
  isModelLoading = false,
  onModelLoaded,
  orbitControlsRef,
  effectiveSheetQty,
  colorHex,
  currentColor,
  currentThickness,
  showSubstructure,
  onToggleSubstructure,
  layerVisibility,
  onToggleLayerVisibility,
  onRestoreAllLayers,
  explodeFactor,
  xraySheets,
  selectedMeshName,
  onSelectMeshPart,
  onClearSelectedMesh,
  viewFullRoof,
  onToggleFullRoofPreview,
  touchpadControlsEnabled,
  showTouchpadToggle = true,
  onToggleTouchpadControls,
  isInspectEdgeActive,
  inspectEdgeTrigger,
  activeCameraView = 'default',
  onSetCameraView,
  onRotateCameraStep,
  onZoomIn,
  onZoomOut,
  onExitStudio,
  snapshotCaptureRef = null,
  snapshotLength = null,
  snapshotSource = '3d-customization',
}) => {
  const [contextLost, setContextLost] = useState(false);
  const [renderErrorModelPath, setRenderErrorModelPath] = useState(null);
  const hasRenderError = renderErrorModelPath === activeModel.modelPath;
  const allowUpwardOrbit = layerVisibility?.base_house === false;
  const coveragePct = Math.min(100, Math.round((effectiveSheetQty / activeModel.totalSheets) * 100));

  return (
    <Box
      sx={{
        flex: 1,
        position: 'relative',
        overflow: 'hidden',
        minHeight: 0,
        background: studioTheme.canvasGradient,
      }}
    >
      {contextLost ? (
        <Box
          sx={{
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            p: 4,
            bgcolor: studioTheme.shellBg,
            color: studioTheme.inkPrimary,
            textAlign: 'center',
            gap: 2,
          }}
        >
          <Typography variant="h6" fontWeight={800}>
            3D View Paused
          </Typography>
          <Typography variant="body2" sx={{ color: studioTheme.inkMuted, maxWidth: 420 }}>
            Your browser paused the 3D view to save memory. Tap Restore 3D View to continue customizing.
          </Typography>
          <Button
            variant="contained"
            onClick={() => setContextLost(false)}
            sx={{
              background: 'none',
              bgcolor: '#1e3a8a',
              borderRadius: '8px',
              fontWeight: 700,
              textTransform: 'none',
              boxShadow: 'none',
            }}
          >
            Restore 3D View
          </Button>
        </Box>
      ) : (
        <Studio3DErrorBoundary
          resetKey={activeModel.modelPath}
          studioTheme={studioTheme}
          onExitStudio={onExitStudio}
          onError={() => setRenderErrorModelPath(activeModel.modelPath)}
          onRetry={() => setRenderErrorModelPath(null)}
        >
          <Canvas
            shadows
            camera={{ position: activeModel.cameraDefaultPos || [5.6, 3.8, 5.6], fov: 35, near: 0.1, far: 100 }}
            style={{ width: '100%', height: '100%', background: studioTheme.canvasGradient }}
            gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
            onCreated={({ gl }) => {
              gl.domElement.addEventListener('webglcontextlost', (e) => {
                e.preventDefault();
                setContextLost(true);
              });
            }}
          >
            <color attach="background" args={[studioTheme.canvasBg]} />
            <ambientLight name="studio_ambient_light" intensity={studioTheme.ambientIntensity} />
            <hemisphereLight name="studio_hemi_light" args={studioTheme.hemisphereArgs} />
            <directionalLight
              position={[12, 18, 12]}
              intensity={1.45}
              castShadow
              shadow-mapSize-width={2048}
              shadow-mapSize-height={2048}
            />
            <directionalLight position={[-8, 10, -8]} intensity={0.65} />

            {/* Keep Environment inside its own Suspense + error boundary so HDRI loading never blocks the house */}
            <EnvironmentFallbackBoundary>
              <Suspense fallback={null}>
                <Environment preset="city" />
              </Suspense>
            </EnvironmentFallbackBoundary>

            <ContactShadows
              position={[0, -0.01, 0]}
              opacity={studioTheme.contactShadowOpacity}
              scale={24}
              blur={2.2}
              far={10}
            />

            <Suspense fallback={null}>
              <group name="roof_preview_root">
                <ConfigurableRoofModel
                  key={activeModel.modelPath}
                  modelPath={activeModel.modelPath}
                  sheetQty={effectiveSheetQty}
                  roofColorHex={colorHex}
                  thickness={currentThickness}
                  showSubstructure={showSubstructure}
                  showSheets={true}
                  layerVisibility={layerVisibility}
                  explodeFactor={explodeFactor}
                  xraySheets={xraySheets}
                  selectedMeshName={selectedMeshName}
                  onSelectMesh={onSelectMeshPart}
                />
              </group>
              <ModelReadyNotifier modelPath={activeModel.modelPath} onReady={onModelLoaded} />
            </Suspense>

            <StudioSnapshotBridge
              captureRef={snapshotCaptureRef}
              activeModel={activeModel}
              sheetQty={effectiveSheetQty}
              currentColor={currentColor}
              currentThickness={currentThickness}
              currentLength={snapshotLength ?? activeModel.recommendedLength}
              source={snapshotSource}
              disabled={isModelLoading || contextLost || hasRenderError}
            />

            <OrbitControls
              ref={orbitControlsRef}
              makeDefault
              enableDamping
              dampingFactor={0.06}
              maxPolarAngle={allowUpwardOrbit ? Math.PI - 0.1 : Math.PI / 2 + 0.08}
              minDistance={0.35}
              maxDistance={activeModel.maxCameraDistance || 24}
            />

            <StudioTouchpadHandler orbitControlsRef={orbitControlsRef} enabled={touchpadControlsEnabled} />
          </Canvas>
        </Studio3DErrorBoundary>
      )}

      {isModelLoading && !contextLost && !hasRenderError && (
        <Box
          sx={{
            position: 'absolute',
            inset: 0,
            zIndex: 30,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            bgcolor: studioTheme.overlayScrim,
            backdropFilter: 'blur(8px)',
            p: 3,
          }}
        >
          <Paper
            elevation={0}
            sx={{
              px: 4,
              py: 3,
              borderRadius: '12px',
              bgcolor: studioTheme.panelBg,
              border: `1px solid ${studioTheme.borderStrong}`,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              textAlign: 'center',
              gap: 1.5,
              maxWidth: 420,
            }}
          >
            <StudioLoadingSkeleton
              dark={!studioTheme.isLight}
              message={`Loading 3D Model: ${activeModel.shortLabel}`}
            />
            <Typography
              variant="subtitle1"
              sx={{ fontFamily: CUSTOMER_FONTS.heading, fontWeight: 800, color: studioTheme.inkPrimary }}
            >
              Loading 3D Model: {activeModel.shortLabel}
            </Typography>
            <Typography variant="body2" sx={{ color: studioTheme.inkSecondary, lineHeight: 1.5 }}>
              Preparing <strong>{activeModel.profileName}</strong> roof panels, trusses, and framing layers. Please wait...
            </Typography>
          </Paper>
        </Box>
      )}

      <Box
        sx={{
          position: 'absolute',
          top: { xs: 10, sm: 16 },
          left: { xs: 10, sm: 16 },
          right: { xs: 10, sm: 16 },
          zIndex: 20,
          pointerEvents: 'none',
          display: 'flex',
          flexDirection: { xs: 'column', sm: 'row' },
          justifyContent: 'space-between',
          alignItems: { xs: 'stretch', sm: 'flex-start' },
          gap: 1.25,
        }}
      >
        <Paper
          elevation={0}
          sx={{
            pointerEvents: 'auto',
            px: { xs: 1.5, sm: 1.75 },
            py: { xs: 1, sm: 1.15 },
            borderRadius: '10px',
            bgcolor: studioTheme.hudBg,
            border: `1px solid ${studioTheme.borderStrong}`,
            backdropFilter: 'blur(10px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 1.5,
            boxShadow: studioTheme.isLight ? '0 8px 20px rgba(15, 23, 42, 0.08)' : 'none',
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.1 }}>
            <Box
              sx={{
                width: 9,
                height: 9,
                borderRadius: '50%',
                bgcolor: effectiveSheetQty < activeModel.totalSheets ? '#f59e0b' : '#16a34a',
                flexShrink: 0,
              }}
            />
            <Box>
              <Typography
                sx={{
                  fontFamily: CUSTOMER_FONTS.heading,
                  fontWeight: 800,
                  fontSize: { xs: '0.78rem', sm: '0.84rem' },
                  color: studioTheme.inkPrimary,
                  lineHeight: 1.25,
                }}
              >
                {effectiveSheetQty} of {activeModel.totalSheets} sheets ({coveragePct}%)
              </Typography>
              <Typography
                sx={{
                  fontFamily: CUSTOMER_FONTS.body,
                  fontSize: '0.7rem',
                  color: studioTheme.inkMuted,
                }}
              >
                {effectiveSheetQty < activeModel.totalSheets
                  ? `${activeModel.totalSheets - effectiveSheetQty} sections open`
                  : `Full roof • ${currentColor}`}
              </Typography>
            </Box>
          </Box>

          <Button
            size="small"
            onClick={onToggleFullRoofPreview}
            sx={{
              bgcolor: viewFullRoof ? studioTheme.successBg : studioTheme.panelSubtleBg,
              color: viewFullRoof ? studioTheme.successText : studioTheme.inkPrimary,
              border: `1px solid ${viewFullRoof ? studioTheme.successBorder : studioTheme.borderStrong}`,
              fontFamily: CUSTOMER_FONTS.heading,
              fontSize: '0.7rem',
              fontWeight: 700,
              px: 1.15,
              py: 0.35,
              borderRadius: '6px',
              textTransform: 'none',
              whiteSpace: 'nowrap',
            }}
          >
            {viewFullRoof ? 'Full Roof' : `Fill All (${activeModel.totalSheets})`}
          </Button>
        </Paper>

        <GuideHiddenObjectsAssistant
          inlineLayout
          studioTheme={studioTheme}
          layerVisibility={layerVisibility}
          showSubstructure={showSubstructure}
          onToggleLayer={onToggleLayerVisibility}
          onRestoreAllLayers={onRestoreAllLayers}
          onToggleSubstructure={onToggleSubstructure}
          isInspectEdgeActive={isInspectEdgeActive}
          inspectEdgeTrigger={inspectEdgeTrigger}
          productName={activeModel.profileName}
        />
      </Box>

      <StudioCameraDock
        studioTheme={studioTheme}
        activeCameraView={activeCameraView}
        touchpadControlsEnabled={touchpadControlsEnabled}
        showTouchpadToggle={showTouchpadToggle}
        onSetCameraView={onSetCameraView}
        onRotateCameraStep={onRotateCameraStep}
        onZoomIn={onZoomIn}
        onZoomOut={onZoomOut}
        onToggleTouchpadControls={onToggleTouchpadControls}
      />

      <FloatingStructuralMemberInspector
        studioTheme={studioTheme}
        selectedMeshName={selectedMeshName}
        onClear={onClearSelectedMesh}
        currentThickness={currentThickness}
        currentColor={currentColor}
        sheetsPerSlope={activeModel.sheetsPerSlope || 8}
        currentLength={activeModel.recommendedLength}
        productName={activeModel.profileName}
      />
    </Box>
  );
};

export default StudioViewportCanvas;
