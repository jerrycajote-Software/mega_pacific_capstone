import * as THREE from 'three';
import { getLayerIdForMesh } from '../constants/roofStructureSpecs';

const TARGET_ASPECT = 4 / 3;
const MAX_OUTPUT_WIDTH = 960;
const STUDIO_PREVIEW_BG = '#f8fafc';
const MAX_ENCODED_DATA_URL_LENGTH = 650000;

const normalizeText = (value) =>
  String(value || '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase();

const normalizeThicknessMm = (value) => {
  const raw = normalizeText(value);
  const match = raw.match(/(\d+(?:\.\d+)?)\s*mm/);
  if (match) return `${parseFloat(match[1])}mm`;
  return raw;
};

const isRoofSheetMesh = (mesh) =>
  Boolean(mesh?.isMesh && (mesh.name.startsWith('RoofSheet_') || mesh.name.startsWith('Hermosa_Tile_')));

const collectSortedSheetMeshes = (root) => {
  const list = [];
  root.traverse((child) => {
    if (isRoofSheetMesh(child)) list.push(child);
  });
  list.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' }));
  return list;
};

const saveMeshMaterialState = (material) => {
  if (!material) return null;
  return {
    material,
    transparent: material.transparent,
    opacity: material.opacity,
    depthWrite: material.depthWrite,
    emissiveHex: material.emissive ? material.emissive.getHex() : null,
    emissiveIntensity: material.emissiveIntensity,
  };
};

const restoreMeshMaterialState = (savedMat) => {
  if (!savedMat?.material) return;
  const mat = savedMat.material;
  mat.transparent = savedMat.transparent;
  mat.opacity = savedMat.opacity;
  mat.depthWrite = savedMat.depthWrite;
  if (mat.emissive && savedMat.emissiveHex !== null) {
    mat.emissive.setHex(savedMat.emissiveHex);
  }
  if (savedMat.emissiveIntensity !== undefined) {
    mat.emissiveIntensity = savedMat.emissiveIntensity;
  }
};

const encodeCanvasToDataUrl = (canvas) => {
  let dataUrl = '';
  try {
    dataUrl = canvas.toDataURL('image/webp', 0.86);
  } catch {
    dataUrl = '';
  }

  if (!dataUrl || !dataUrl.startsWith('data:image/webp')) {
    dataUrl = canvas.toDataURL('image/jpeg', 0.86);
  }

  if (dataUrl.length > MAX_ENCODED_DATA_URL_LENGTH) {
    dataUrl = canvas.toDataURL('image/jpeg', 0.72);
  }

  return dataUrl;
};

// Render a clean exterior 3/4 view snapshot without resizing or leaving the live scene changed
export const captureExteriorDesignSnapshot = ({
  gl,
  scene,
  camera,
  activeModel,
  sheetQty = 1,
  colorName = '',
  thickness = '',
  length = null,
  source = '3d-customization',
}) => {
  if (!gl?.domElement || !scene || !camera || !activeModel) {
    return null;
  }

  const roofRoot = scene.getObjectByName('roof_preview_root');
  if (!roofRoot) {
    return null;
  }

  const clampedSheetQty = Math.max(1, parseInt(sheetQty, 10) || 1);
  const sheetMeshes = collectSortedSheetMeshes(roofRoot);

  // Save renderer, background, and lighting state so the live canvas restores cleanly
  const prevTarget = gl.getRenderTarget();
  const prevViewport = new THREE.Vector4();
  const prevScissor = new THREE.Vector4();
  const prevClearColor = new THREE.Color();
  gl.getViewport(prevViewport);
  gl.getScissor(prevScissor);
  const prevScissorTest = gl.getScissorTest();
  const prevAutoClear = gl.autoClear;
  gl.getClearColor(prevClearColor);
  const prevClearAlpha = gl.getClearAlpha();
  const prevBackground = scene.background;

  const ambientLight = scene.getObjectByName('studio_ambient_light');
  const hemiLight = scene.getObjectByName('studio_hemi_light');
  const prevAmbientIntensity = ambientLight?.intensity;
  const prevHemiState = hemiLight
    ? {
        intensity: hemiLight.intensity,
        colorHex: hemiLight.color.getHex(),
        groundHex: hemiLight.groundColor.getHex(),
      }
    : null;

  const savedMeshes = [];

  try {
    // Normalize scene background and lighting to a bright studio backdrop for the product page
    scene.background = new THREE.Color(STUDIO_PREVIEW_BG);
    if (ambientLight) ambientLight.intensity = 1.0;
    if (hemiLight) {
      hemiLight.color.set('#ffffff');
      hemiLight.groundColor.set('#cbd5e1');
      hemiLight.intensity = 0.95;
    }

    // Temporarily display the finished assembled exterior with the chosen sheet count and color
    roofRoot.traverse((child) => {
      if (!child.isMesh) return;

      const matList = Array.isArray(child.material) ? child.material : [child.material];
      savedMeshes.push({
        mesh: child,
        visible: child.visible,
        posY: child.position.y,
        materials: matList.map(saveMeshMaterialState),
      });

      const layerId = getLayerIdForMesh(child.name);
      if (layerId === 'roof_sheets') {
        const sheetIdx = sheetMeshes.indexOf(child);
        child.visible = sheetIdx >= 0 && sheetIdx < clampedSheetQty;
      } else {
        child.visible = true;
      }

      if (child.userData?.restingY !== undefined) {
        child.position.y = child.userData.restingY;
      }

      const originalMat = child.userData?.originalMaterial;
      matList.forEach((mat) => {
        if (!mat) return;
        mat.transparent = Boolean(originalMat?.transparent);
        mat.opacity = originalMat?.opacity ?? 1.0;
        mat.depthWrite = true;
        if (mat.emissive) {
          mat.emissive.setHex(0x000000);
          mat.emissiveIntensity = 0;
        }
      });
    });

    // Fit a 4:3 capture region in logical pixels (matching Three.js setViewport/setScissor units)
    const bufSize = new THREE.Vector2();
    gl.getDrawingBufferSize(bufSize);
    if (bufSize.x < 100 || bufSize.y < 100) {
      return null;
    }

    const dpr = gl.getPixelRatio() || 1;
    const logicalW = bufSize.x / dpr;
    const logicalH = bufSize.y / dpr;
    let capLogicalW = logicalW;
    let capLogicalH = capLogicalW / TARGET_ASPECT;
    if (capLogicalH > logicalH) {
      capLogicalH = logicalH;
      capLogicalW = capLogicalH * TARGET_ASPECT;
    }

    const [camX, camY, camZ] = activeModel.cameraDefaultPos || [5.6, 3.8, 5.6];
    const targetY = activeModel.cameraTargetY ?? 2.3;
    const snapshotCamera = new THREE.PerspectiveCamera(35, capLogicalW / capLogicalH, 0.1, 100);
    snapshotCamera.position.set(camX, camY, camZ);
    snapshotCamera.lookAt(0, targetY, 0);
    snapshotCamera.updateProjectionMatrix();

    gl.setRenderTarget(null);
    gl.autoClear = true;
    gl.setViewport(0, 0, capLogicalW, capLogicalH);
    gl.setScissor(0, 0, capLogicalW, capLogicalH);
    gl.setScissorTest(true);
    gl.setClearColor(STUDIO_PREVIEW_BG, 1);
    gl.clear(true, true, true);
    gl.render(scene, snapshotCamera);

    // Copy the captured 4:3 region in physical drawing-buffer pixels (bottom-left WebGL origin)
    const capPhysicalW = Math.min(gl.domElement.width, Math.round(capLogicalW * dpr));
    const capPhysicalH = Math.min(gl.domElement.height, Math.round(capLogicalH * dpr));
    const outW = Math.min(MAX_OUTPUT_WIDTH, capPhysicalW);
    const outH = Math.round(outW / TARGET_ASPECT);
    const offscreen = document.createElement('canvas');
    offscreen.width = outW;
    offscreen.height = outH;
    const ctx = offscreen.getContext('2d');
    if (!ctx) return null;

    ctx.fillStyle = STUDIO_PREVIEW_BG;
    ctx.fillRect(0, 0, outW, outH);
    const sourceY = Math.max(0, gl.domElement.height - capPhysicalH);
    ctx.drawImage(gl.domElement, 0, sourceY, capPhysicalW, capPhysicalH, 0, 0, outW, outH);

    const imageUrl = encodeCanvasToDataUrl(offscreen);
    if (!imageUrl) return null;

    return {
      imageUrl,
      source,
      houseId: activeModel.houseId || activeModel.id || null,
      houseLabel: activeModel.shortLabel || activeModel.name || '',
      profileName: activeModel.profileName || '',
      color: colorName || '',
      thickness: thickness || '',
      length: Number(length ?? activeModel.recommendedLength) || null,
      quantity: clampedSheetQty,
      totalSheets: activeModel.totalSheets || null,
      capturedAt: Date.now(),
    };
  } catch {
    return null;
  } finally {
    // Restore every modified mesh, light, background, and viewport property
    savedMeshes.forEach((entry) => {
      entry.mesh.visible = entry.visible;
      entry.mesh.position.y = entry.posY;
      entry.materials.forEach(restoreMeshMaterialState);
    });

    if (ambientLight && prevAmbientIntensity !== undefined) {
      ambientLight.intensity = prevAmbientIntensity;
    }
    if (hemiLight && prevHemiState) {
      hemiLight.intensity = prevHemiState.intensity;
      hemiLight.color.setHex(prevHemiState.colorHex);
      hemiLight.groundColor.setHex(prevHemiState.groundHex);
    }

    scene.background = prevBackground;
    gl.setClearColor(prevClearColor, prevClearAlpha);
    gl.setRenderTarget(prevTarget);
    gl.setViewport(prevViewport);
    gl.setScissor(prevScissor);
    gl.setScissorTest(prevScissorTest);
    gl.autoClear = prevAutoClear;

    try {
      gl.render(scene, camera);
    } catch {
      // Ignore redraw errors during unmount or context loss
    }
  }
};

// Format a plain-language one-line summary describing the saved 3D design snapshot
export const buildDesignPreviewSummaryText = (preview) => {
  if (!preview) return '';
  const parts = [];
  if (preview.houseLabel) parts.push(preview.houseLabel);
  if (preview.color) parts.push(preview.color);
  if (preview.thickness) parts.push(preview.thickness);
  if (preview.quantity) {
    const qty = parseInt(preview.quantity, 10) || 1;
    parts.push(`${qty} ${qty === 1 ? 'sheet' : 'sheets'}`);
  }
  return parts.join(' · ');
};

// Check whether the customer's current Product Page selections still match the saved 3D snapshot
export const doesDesignPreviewMatchSelection = ({
  preview,
  currentColor,
  currentThickness,
  currentQuantity,
  currentLength,
  isPerMeter = false,
}) => {
  if (!preview?.imageUrl) {
    return { matches: true, changedFields: [] };
  }

  const changedFields = [];

  if (preview.color && currentColor && normalizeText(preview.color) !== normalizeText(currentColor)) {
    changedFields.push('color finish');
  }

  if (
    preview.thickness &&
    currentThickness &&
    normalizeThicknessMm(preview.thickness) !== normalizeThicknessMm(currentThickness)
  ) {
    changedFields.push('steel thickness');
  }

  const savedQty = parseInt(preview.quantity, 10);
  const liveQty = parseInt(currentQuantity, 10);
  if (!Number.isNaN(savedQty) && !Number.isNaN(liveQty) && savedQty !== liveQty) {
    changedFields.push('sheet quantity');
  }

  if (isPerMeter && preview.length && currentLength !== undefined && currentLength !== null) {
    const savedLen = parseFloat(preview.length);
    const liveLen = parseFloat(currentLength);
    if (!Number.isNaN(savedLen) && !Number.isNaN(liveLen) && Math.abs(savedLen - liveLen) > 0.05) {
      changedFields.push('cut length');
    }
  }

  return {
    matches: changedFields.length === 0,
    changedFields,
  };
};

// Format a human-readable list like "color finish and sheet quantity"
export const formatChangedPreviewFields = (fields = []) => {
  if (fields.length === 0) return 'your selections';
  if (fields.length === 1) return fields[0];
  if (fields.length === 2) return `${fields[0]} and ${fields[1]}`;
  return `${fields.slice(0, -1).join(', ')}, and ${fields[fields.length - 1]}`;
};
