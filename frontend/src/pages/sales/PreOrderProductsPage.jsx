import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import axios from 'axios';
import { ErpTableRowsSkeleton } from '../../components/common/AppSkeletons';
import {
  Typography,
  Tooltip,
  CircularProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Alert,
  Snackbar,
  IconButton,
  Box,
} from '@mui/material';
import {
  CustomEditIcon as EditIcon,
  CustomDeleteIcon as DeleteIcon,
  CustomSearchIcon as SearchIcon,
  CustomCloseIcon as CloseIcon,
  CustomCloudUploadIcon as CloudUploadIcon,
  CustomLayersIcon as LayersIcon,
  CustomPaletteIcon as PaletteIcon,
  CustomWarehouseIcon as WarehouseIcon,
  CustomVideocamIcon as VideocamIcon,
  CustomErrorOutlineIcon as ErrorOutlineIcon,
  CustomExpandMoreIcon as ExpandMoreIcon
} from '../../components/icons';
import ReactQuill from 'react-quill-new';
import 'react-quill-new/dist/quill.snow.css';
import { compressChatImage } from '../../utils/chatImageHelper';
import { uploadBatchImagesToStorage, uploadVideoToStorage } from '../../utils/uploadService';

import { ROOFING_COLORS, STANDARD_THICKNESSES, DECKING_THICKNESSES } from '../../constants/roofingSpecs';
import { isCoilInStock, getAvailableColorsForThickness, hasCoilStockForThickness } from '../../utils/coilAvailability';
import { isCustomLengthProfile } from '../customer/buildProductOptions';
import { io } from 'socket.io-client';
import CustomMessageDialog from '../../components/CustomMessageDialog';
import GlobalDiscountCard from '../../components/sales/GlobalDiscountCard';
import ProductDiscountEditModal from '../../components/sales/ProductDiscountEditModal';
import ArchivedProductsTable from '../../components/sales/ArchivedProductsTable';
import RestoreArchivedProductModal from '../../components/sales/RestoreArchivedProductModal';
import { fetchArchivedProducts, restoreArchivedProduct } from '../../services/archivedProductApi';
import { useCustomDialog } from '../../hooks/useCustomDialog';

const normalizeThickness = (val) => {
  if (!val) return '';
  let str = String(val).trim();
  if (/^\d+(\.\d+)?$/.test(str)) {
    str = `${str}mm`;
  } else if (/^\d+(\.\d+)?\s*mm$/i.test(str)) {
    str = str.replace(/\s*mm$/i, 'mm');
  }
  return str.toLowerCase();
};

const formatDisplayThickness = (val) => {
  if (!val) return '';
  let str = String(val).trim();
  if (/^\d+(\.\d+)?$/.test(str)) {
    return `${str}mm`;
  }
  if (/^\d+(\.\d+)?\s*mm$/i.test(str)) {
    return str.replace(/\s*mm$/i, 'mm').toLowerCase();
  }
  return str;
};

const EMPTY_FORM = {
  name: '',
  type: 'Rib Type',
  originalPrice: '',
  discountPercent: 0,
  unit: 'per meter',
  thickness: '0.35mm',
  effectiveWidth: '',
  nominalWidth: '',
  ribHeight: '',
  effectiveWidthDesc: '',
  nominalWidthDesc: '',
  ribHeightDesc: '',
  description: '',
  colors: ROOFING_COLORS.map(c => c.name),
  maxMeters: 21.0,
  imageUrls: [],
  videoUrl: '',
  isActive: true
};


const PreOrderProductsPage = () => {
  const [products, setProducts] = useState([]);
  const [coilSummary, setCoilSummary] = useState(null);
  const [coils, setCoils] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedType, setSelectedType] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [archivedProducts, setArchivedProducts] = useState([]);
  const [loadingArchived, setLoadingArchived] = useState(false);
  const [archivedError, setArchivedError] = useState('');
  const [restoreTargetProduct, setRestoreTargetProduct] = useState(null);
  const [isRestoring, setIsRestoring] = useState(false);
  const [restoreError, setRestoreError] = useState('');
  const [togglingId, setTogglingId] = useState(null);
  const [globalDiscountPercent, setGlobalDiscountPercent] = useState(0);
  const [discountRefreshKey, setDiscountRefreshKey] = useState(0);
  const [discountModalProduct, setDiscountModalProduct] = useState(null);
  const [savingProductDiscount, setSavingProductDiscount] = useState(false);
  const [discountModalError, setDiscountModalError] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [formData, setFormData] = useState({ ...EMPTY_FORM });
  const [variants, setVariants] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [deleteConfirmId, setDeleteConfirmId] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [toast, setToast] = useState({ open: false, message: '', severity: 'success' });
  const { dialogState, showWarning } = useCustomDialog();
  const [isDragging, setIsDragging] = useState(false);

  const [customThicknesses, setCustomThicknesses] = useState(() => {
    try {
      const stored = localStorage.getItem('mega_custom_thicknesses');
      const parsed = stored ? JSON.parse(stored) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const [newThicknessModalOpen, setNewThicknessModalOpen] = useState(false);
  const [newThicknessInput, setNewThicknessInput] = useState('');
  const [newThicknessTarget, setNewThicknessTarget] = useState(null);
  const [newThicknessError, setNewThicknessError] = useState('');

  const fileInputRef = useRef(null);
  const videoInputRef = useRef(null);
  const [videoError, setVideoError] = useState('');
  const [isVideoDragging, setIsVideoDragging] = useState(false);
  const [showVideoUrlInput, setShowVideoUrlInput] = useState(false);
  const [videoUrlInput, setVideoUrlInput] = useState('');
  const API_URL = import.meta.env.VITE_API_URL || '';

  const fetchProducts = useCallback(async (showLoadingSpinner = false) => {
    try {
      if (showLoadingSpinner) setLoading(true);
      const token = localStorage.getItem('appToken');
      const res = await axios.get(`${API_URL}/api/sales/pre-order-products`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.data?.success) {
        setProducts(prev => {
          const next = Array.isArray(res.data.data) ? res.data.data : [];
          if (JSON.stringify(prev) === JSON.stringify(next)) return prev;
          return next;
        });
        if (typeof res.data.globalDiscountPercent === 'number') {
          setGlobalDiscountPercent(res.data.globalDiscountPercent);
        }
      }
    } catch (err) {
      console.error('Failed to load pre-order products:', err);
    } finally {
      if (showLoadingSpinner) setLoading(false);
    }
  }, [API_URL]);

  // Load products archived after deletion when customer order history exists
  const loadArchivedProducts = useCallback(async (showSpinner = false) => {
    try {
      if (showSpinner) setLoadingArchived(true);
      setArchivedError('');
      const token = localStorage.getItem('appToken');
      const res = await fetchArchivedProducts(token);
      if (res?.success) {
        const nextList = Array.isArray(res.data) ? res.data : [];
        setArchivedProducts(nextList);
      }
    } catch (err) {
      console.error('Failed to load archived products:', err);
      setArchivedError(err.response?.data?.message || 'Failed to load archived products. Please try again.');
    } finally {
      if (showSpinner) setLoadingArchived(false);
    }
  }, []);

  const fetchCoilSummary = useCallback(async () => {
    try {
      const token = localStorage.getItem('appToken');
      const res = await axios.get(`${API_URL}/api/logistic/coils/summary`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.data?.success) {
        setCoilSummary(res.data.data);
      }
    } catch (err) {
      console.error('Failed to load coil summary:', err);
    }
  }, [API_URL]);

  const fetchCoils = useCallback(async () => {
    try {
      const token = localStorage.getItem('appToken');
      const res = await axios.get(`${API_URL}/api/logistic/coils`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.data?.success) {
        setCoils(Array.isArray(res.data.data) ? res.data.data : []);
      }
    } catch (err) {
      console.error('Failed to load coils for color availability:', err);
    }
  }, [API_URL]);

  const availableThicknesses = useMemo(() => {
    const map = new Map();

    const addThick = (raw) => {
      if (!raw) return;
      const formatted = formatDisplayThickness(raw);
      const norm = normalizeThickness(raw);
      if (norm && !map.has(norm)) {
        map.set(norm, formatted);
      }
    };

    (STANDARD_THICKNESSES || []).forEach(addThick);
    (DECKING_THICKNESSES || []).forEach(addThick);
    (Array.isArray(customThicknesses) ? customThicknesses : []).forEach(addThick);

    (Array.isArray(products) ? products : []).forEach(p => {
      if (p?.thickness) addThick(p.thickness);
      (Array.isArray(p?.variants) ? p.variants : []).forEach(v => {
        if (v?.thickness) addThick(v.thickness);
      });
    });

    if (formData?.thickness) addThick(formData.thickness);
    (Array.isArray(variants) ? variants : []).forEach(v => {
      if (v?.thickness) addThick(v.thickness);
    });

    return Array.from(map.values()).sort((a, b) => {
      const numA = parseFloat(a) || 0;
      const numB = parseFloat(b) || 0;
      return numA - numB;
    });
  }, [customThicknesses, products, formData?.thickness, variants]);

  const baseNorm = normalizeThickness(formData?.thickness || '0.35mm');
  const safeVariants = useMemo(
    () => (Array.isArray(variants) ? variants : []),
    [variants]
  );
  const baseConflictVariantIndex = safeVariants.findIndex(
    v => normalizeThickness(v?.thickness) === baseNorm
  );

  const variantThicknessConflicts = useMemo(() => {
    const conflicts = {};
    const seen = new Map();

    safeVariants.forEach((v, idx) => {
      const vNorm = normalizeThickness(v?.thickness);
      if (!vNorm) return;

      if (vNorm === baseNorm) {
        conflicts[idx] = `Duplicates Thickness (${formData?.thickness || 'base'}). Each variant must have a unique thickness different from the base.`;
        return;
      }

      if (seen.has(vNorm)) {
        const firstIdx = seen.get(vNorm);
        conflicts[idx] = `Duplicates Variant #${firstIdx + 1} (${v?.thickness}). Duplicate thicknesses are not allowed.`;
        if (!conflicts[firstIdx]) {
          conflicts[firstIdx] = `Duplicates Variant #${idx + 1} (${v?.thickness}). Duplicate thicknesses are not allowed.`;
        }
      } else {
        seen.set(vNorm, idx);
      }
    });

    return conflicts;
  }, [baseNorm, safeVariants, formData?.thickness]);

  const availableColorsForThickness = useMemo(() => {
    return getAvailableColorsForThickness(coils, formData?.thickness);
  }, [coils, formData?.thickness]);

  useEffect(() => {
    fetchProducts(true);
    loadArchivedProducts(false);
    fetchCoilSummary();
    fetchCoils();

    const socket = io(API_URL);
    socket.on('coil_inventory_updated', () => {
      fetchCoils();
      fetchCoilSummary();
    });
    socket.on('product_catalog_updated', () => {
      fetchProducts(false);
      loadArchivedProducts(false);
    });

    const handleFocus = () => {
      fetchProducts(false);
      loadArchivedProducts(false);
      fetchCoilSummary();
      fetchCoils();
    };
    window.addEventListener('focus', handleFocus);

    return () => {
      window.removeEventListener('focus', handleFocus);
      socket.disconnect();
    };
  }, [API_URL, fetchProducts, loadArchivedProducts, fetchCoilSummary, fetchCoils]);

  const openAddModal = () => {
    setEditingProduct(null);
    const initialThick = '0.35mm';
    const inStockSet = getAvailableColorsForThickness(coils, initialThick);
    const initialColors = ROOFING_COLORS.map(c => c.name).filter(c => inStockSet.has(c));

    setFormData({
      ...EMPTY_FORM,
      discountPercent: globalDiscountPercent,
      isActive: true,
      thickness: initialThick,
      colors: initialColors,
      videoUrl: ''
    });
    setVariants([]);
    setVideoError('');
    setShowVideoUrlInput(false);
    setVideoUrlInput('');
    setIsModalOpen(true);
  };

  const openEditModal = (p) => {
    setEditingProduct(p);
    const rawThick = p.thickness || '0.35mm';
    const inStockSet = getAvailableColorsForThickness(coils, rawThick);
    const existingColors = Array.isArray(p.colors) && p.colors.length > 0 ? p.colors : [];
    const validColors = existingColors.filter(c => inStockSet.has(c));

    setFormData({
      name: p.name || '',
      type: p.type || 'Rib Type',
      originalPrice: p.originalPrice ?? p.price ?? '',
      discountPercent: p.discountPercent ?? globalDiscountPercent,
      unit: p.unit || 'per meter',
      thickness: rawThick,
      effectiveWidth: p.effectiveWidth ?? '',
      nominalWidth: p.nominalWidth ?? '',
      ribHeight: p.ribHeight ?? '',
      effectiveWidthDesc: p.effectiveWidthDesc || '',
      nominalWidthDesc: p.nominalWidthDesc || '',
      ribHeightDesc: p.ribHeightDesc || '',
      description: p.description || '',
      colors: validColors,
      maxMeters: p.maxMeters ?? 21.0,
      imageUrls: p.imageUrls && p.imageUrls.length > 0 ? p.imageUrls : (p.imageUrl ? [p.imageUrl] : []),
      videoUrl: p.videoUrl || '',
      isActive: p.isActive !== false
    });
    setVariants(p.variants ? p.variants.map(v => ({
      id: v.id,
      name: v.name,
      thickness: v.thickness || '0.40mm',
      originalPrice: v.originalPrice ?? v.price ?? '',
      status: v.status || 'available'
    })) : []);
    setVideoError('');
    setShowVideoUrlInput(false);
    setVideoUrlInput('');
    setIsModalOpen(true);
  };

  const handleToggleStatus = async (product) => {
    try {
      setTogglingId(product.id);
      const token = localStorage.getItem('appToken');
      const nextActive = product.isActive === false ? true : false;

      // Optimistic UI update
      setProducts(prev => prev.map(p => p.id === product.id ? { ...p, isActive: nextActive } : p));

      const res = await axios.patch(`${API_URL}/api/sales/pre-order-products/${product.id}/status`, {
        isActive: nextActive
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (res.data?.success) {
        setToast({
          open: true,
          message: res.data.message || `Product ${nextActive ? 'enabled' : 'disabled'} successfully.`,
          severity: nextActive ? 'success' : 'info'
        });
      }
    } catch (err) {
      console.error('Failed to toggle status:', err);
      fetchProducts();
      setToast({
        open: true,
        message: err.response?.data?.error || 'Failed to update product status.',
        severity: 'error'
      });
    } finally {
      setTogglingId(null);
    }
  };

  const handleColorToggle = (colorName) => {
    if (!availableColorsForThickness.has(colorName)) {
      return;
    }
    setFormData(prev => {
      const exists = prev.colors.includes(colorName);
      if (exists) {
        return { ...prev, colors: prev.colors.filter(c => c !== colorName) };
      } else {
        return { ...prev, colors: [...prev.colors, colorName] };
      }
    });
  };

  const handleSelectAllColors = () => {
    const availableOnly = ROOFING_COLORS
      .map(c => c.name)
      .filter(name => availableColorsForThickness.has(name));
    setFormData(prev => ({ ...prev, colors: availableOnly }));
  };

  const handleClearAllColors = () => {
    setFormData(prev => ({ ...prev, colors: [] }));
  };

  const handleImageFiles = (files) => {
    const validFiles = Array.from(files).filter(f => f.type.startsWith('image/'));
    if (validFiles.length === 0) return;

    validFiles.forEach(async (file) => {
      if (formData.imageUrls.length >= 12) return;
      try {
        const compressed = await compressChatImage(file, 900, 0.75);
        setFormData(prev => {
          if (prev.imageUrls.length >= 12) return prev;
          return { ...prev, imageUrls: [...prev.imageUrls, compressed] };
        });
      } catch (err) {
        console.error('Failed to compress image:', err);
      }
    });
  };

  const handleRemoveImage = (idx) => {
    setFormData(prev => ({
      ...prev,
      imageUrls: prev.imageUrls.filter((_, i) => i !== idx)
    }));
  };

  const handleSelectProductVideo = (file) => {
    if (!file) return;

    if (formData.videoUrl) {
      setVideoError('Only one video can be uploaded per product. Please remove the existing video first to replace it.');
      return;
    }

    const validVideoTypes = ['video/mp4', 'video/webm', 'video/quicktime', 'video/x-matroska'];
    const hasValidType = validVideoTypes.includes(file.type) || /\.(mp4|webm|mov|mkv)$/i.test(file.name);
    if (!hasValidType) {
      setVideoError('Unsupported video format. Please upload an MP4, WEBM, or MOV video file.');
      return;
    }

    const MAX_VIDEO_BYTES = 25 * 1024 * 1024; // 25 MB max limit
    if (file.size > MAX_VIDEO_BYTES) {
      const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
      setVideoError(`Video file size (${sizeMb} MB) exceeds the 25 MB limit. Please select a shorter or compressed video.`);
      return;
    }

    setVideoError('');
    const reader = new FileReader();
    reader.onload = (e) => {
      setFormData(prev => ({ ...prev, videoUrl: e.target.result }));
    };
    reader.onerror = () => {
      setVideoError('Failed to read video file. Please try again.');
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveProductVideo = () => {
    setFormData(prev => ({ ...prev, videoUrl: '' }));
    setVideoError('');
    setShowVideoUrlInput(false);
    setVideoUrlInput('');
    if (videoInputRef.current) {
      videoInputRef.current.value = '';
    }
  };

  const handleApplyVideoUrl = (e) => {
    if (e) e.preventDefault();
    const trimmed = (videoUrlInput || '').trim();
    if (!trimmed) {
      setVideoError('Please enter a valid video link.');
      return;
    }
    if (!/^https?:\/\//i.test(trimmed)) {
      setVideoError('Please enter a valid URL starting with http:// or https://');
      return;
    }
    setFormData(prev => ({ ...prev, videoUrl: trimmed }));
    setVideoError('');
    setShowVideoUrlInput(false);
    setVideoUrlInput('');
  };

  const openNewThicknessModal = (target = { type: 'base' }) => {
    setNewThicknessTarget(target);
    setNewThicknessInput('');
    setNewThicknessError('');
    setNewThicknessModalOpen(true);
  };

  const handleCreateNewThickness = (e) => {
    if (e) e.preventDefault();
    const raw = (newThicknessInput || '').trim();
    if (!raw) {
      setNewThicknessError('Please enter a thickness number (0.45 or 0.75).');
      return;
    }

    if (!/^\d+(\.\d+)?$/.test(raw)) {
      setNewThicknessError('Only numbers can be entered (0.45 or 0.75).');
      return;
    }

    const num = parseFloat(raw);
    if (isNaN(num) || num <= 0) {
      setNewThicknessError('Please enter a valid positive number greater than 0.');
      return;
    }

    const formatted = formatDisplayThickness(raw);
    const normalized = normalizeThickness(raw);

    const isUsedInBase = baseNorm === normalized;
    const isUsedInVariant = variants.some(v => normalizeThickness(v.thickness) === normalized);

    if (newThicknessTarget?.type === 'base' && isUsedInVariant) {
      setNewThicknessError(`Thickness "${formatted}" is already assigned to a variant on this product. Duplicate thicknesses are not allowed.`);
      return;
    }

    if (newThicknessTarget?.type === 'variant' && isUsedInBase) {
      setNewThicknessError(`Thickness "${formatted}" is already used as the Base Product thickness. A variant cannot duplicate the thickness.`);
      return;
    }

    if (newThicknessTarget?.type === 'variant' && isUsedInVariant) {
      const dupIdx = variants.findIndex(v => normalizeThickness(v.thickness) === normalized);
      if (dupIdx !== newThicknessTarget.index) {
        setNewThicknessError(`Thickness "${formatted}" is already assigned to Variant #${dupIdx + 1}. Each variant must have a unique thickness.`);
        return;
      }
    }

    if (newThicknessTarget?.type === 'newVariantRow' && (isUsedInBase || isUsedInVariant)) {
      setNewThicknessError(`Thickness "${formatted}" is already in use on this product. Each variant must have a unique thickness.`);
      return;
    }

    if (!customThicknesses.some(t => normalizeThickness(t) === normalized)) {
      const updated = [...customThicknesses, formatted];
      setCustomThicknesses(updated);
      try {
        localStorage.setItem('mega_custom_thicknesses', JSON.stringify(updated));
      } catch (err) {
        console.error('Failed to save custom thickness:', err);
      }
    }

    if (newThicknessTarget?.type === 'base') {
      setFormData(prev => ({ ...prev, thickness: formatted }));
    } else if (newThicknessTarget?.type === 'variant') {
      const idx = newThicknessTarget.index;
      setVariants(prev => {
        const copy = [...prev];
        const oldName = copy[idx]?.name || '';
        const isDefault = !oldName || oldName.endsWith('Thickness');
        copy[idx] = {
          ...copy[idx],
          thickness: formatted,
          name: isDefault ? `${formatted} Thickness` : oldName
        };
        return copy;
      });
    } else if (newThicknessTarget?.type === 'newVariantRow') {
      setVariants(prev => [
        ...prev,
        {
          name: `${formatted} Thickness`,
          thickness: formatted,
          originalPrice: '',
          status: 'available'
        }
      ]);
    }

    setToast({
      open: true,
      message: `Thickness "${formatted}" added and selected.`,
      severity: 'success'
    });

    setNewThicknessModalOpen(false);
    setNewThicknessInput('');
    setNewThicknessError('');
  };

  const handleVariantChange = (index, field, value) => {
    if (field === 'thickness' && value === '__ADD_NEW__') {
      openNewThicknessModal({ type: 'variant', index });
      return;
    }
    setVariants(prev => {
      const copy = [...prev];
      if (field === 'thickness') {
        copy[index] = {
          ...copy[index],
          thickness: value,
          name: `${value} Thickness`
        };
      } else {
        copy[index] = { ...copy[index], [field]: value };
      }
      return copy;
    });
  };

  const handleAddVariantRow = () => {
    const usedNorms = new Set([
      baseNorm,
      ...variants.map(v => normalizeThickness(v.thickness)).filter(Boolean)
    ]);

    const availableThick = availableThicknesses.find(th => !usedNorms.has(normalizeThickness(th)));

    if (availableThick) {
      setVariants(prev => [
        ...prev,
        {
          name: `${availableThick} Thickness`,
          thickness: availableThick,
          originalPrice: '',
          status: 'available'
        }
      ]);
    } else {
      openNewThicknessModal({ type: 'newVariantRow' });
    }
  };

  const handleRemoveVariantRow = (index) => {
    setVariants(prev => prev.filter((_, i) => i !== index));
  };

  const showProductWarning = (message, title = 'Unable to Save Product') => {
    showWarning({
      title,
      message,
      confirmText: 'I Understand'
    });
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      showProductWarning('Product Name is required.');
      return;
    }
    if (!formData.originalPrice || parseFloat(formData.originalPrice) <= 0) {
      showProductWarning('Please provide a valid price per meter.');
      return;
    }
    const parsedFormDiscount = formData.discountPercent === '' ? NaN : Number(formData.discountPercent);
    if (Number.isNaN(parsedFormDiscount) || parsedFormDiscount < 0 || parsedFormDiscount > 95) {
      showProductWarning('Please enter a valid discount percentage between 0% and 95%.');
      return;
    }
    if (!hasCoilStockForThickness(coils, formData.thickness)) {
      showProductWarning(`Cannot save pre-order product: thickness "${formData.thickness}" has no raw coils in Coil Inventory. Steel coils must be stocked in inventory before products can be created.`);
      return;
    }
    const validColors = formData.colors.filter(c => availableColorsForThickness.has(c));
    if (validColors.length === 0) {
      showProductWarning(`Please select at least one available color with physical coil stock in inventory for ${formData.thickness}.`);
      return;
    }
    if (formData.colors.some(c => !availableColorsForThickness.has(c))) {
      showProductWarning(`One or more selected colors are not available in Coil Inventory for ${formData.thickness}.`);
      return;
    }

    if (baseConflictVariantIndex >= 0) {
      showProductWarning(`Variant #${baseConflictVariantIndex + 1} uses the same thickness (${formData.thickness}) as the Base Product. Each variant must have a unique thickness different from the base.`);
      return;
    }

    const firstConflictRow = Object.keys(variantThicknessConflicts)[0];
    if (firstConflictRow !== undefined) {
      showProductWarning(variantThicknessConflicts[firstConflictRow]);
      return;
    }

    setSubmitting(true);

    try {
      const storedImageUrls = await uploadBatchImagesToStorage(formData.imageUrls || [], 'products');

      let storedVideoUrl = null;
      if (formData.videoUrl && typeof formData.videoUrl === 'string' && formData.videoUrl.trim()) {
        storedVideoUrl = await uploadVideoToStorage(formData.videoUrl.trim(), 'products/videos');
      }

      const token = localStorage.getItem('appToken');
      const payload = {
        ...formData,
        imageUrls: storedImageUrls,
        imageUrl: storedImageUrls && storedImageUrls.length > 0 ? storedImageUrls[0] : null,
        videoUrl: storedVideoUrl,
        colors: validColors,
        isActive: formData.isActive !== false,
        originalPrice: parseFloat(formData.originalPrice),
        discountPercent: Math.round(parsedFormDiscount * 100) / 100,
        variants: variants.filter(v => v.originalPrice !== '' && !isNaN(parseFloat(v.originalPrice))).map(v => ({
          id: v.id,
          name: v.name || `${v.thickness} Thickness`,
          thickness: v.thickness,
          originalPrice: parseFloat(v.originalPrice),
          status: v.status || 'available'
        }))
      };

      if (editingProduct) {
        await axios.put(`${API_URL}/api/sales/pre-order-products/${editingProduct.id}`, payload, {
          headers: { Authorization: `Bearer ${token}` },
          timeout: 120000,
        });
      } else {
        await axios.post(`${API_URL}/api/sales/pre-order-products`, payload, {
          headers: { Authorization: `Bearer ${token}` },
          timeout: 120000,
        });
      }

      setIsModalOpen(false);
      setDiscountRefreshKey((prev) => prev + 1);
      fetchProducts();
    } catch (err) {
      console.error('Save error:', err);
      const serverErr = err.response?.data?.error || err.response?.data?.message || err.message;
      const isInsufficient = 
        err.response?.status === 507 || 
        err.response?.data?.code === 'STORAGE_INSUFFICIENT' ||
        /insufficient|storage_limit|quota|out of space/i.test(serverErr || '');

      if (isInsufficient) {
        showProductWarning('Storage is insufficient in production hosting. Please free up storage space in your Supabase project or contact support.');
      } else {
        showProductWarning(serverErr || 'Failed to save pre-order product.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenProductDiscountModal = (product) => {
    setDiscountModalError('');
    setDiscountModalProduct(product);
  };

  const handleCloseProductDiscountModal = () => {
    if (savingProductDiscount) return;
    setDiscountModalError('');
    setDiscountModalProduct(null);
  };

  const handleSaveSingleProductDiscount = async (product, nextDiscountPercent) => {
    if (!product?.id) return;
    setSavingProductDiscount(true);
    setDiscountModalError('');
    try {
      const token = localStorage.getItem('appToken');
      const res = await axios.patch(
        `${API_URL}/api/sales/pre-order-products/${product.id}/discount`,
        { discountPercent: nextDiscountPercent },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (res.data?.success) {
        setDiscountModalProduct(null);
        setDiscountRefreshKey((prev) => prev + 1);
        setToast({
          open: true,
          message: res.data.message || `Updated discount for ${product.name}.`,
          severity: 'success'
        });
        fetchProducts(false);
      }
    } catch (err) {
      console.error('Failed to update product discount:', err);
      setDiscountModalError(err.response?.data?.message || 'Failed to update product discount. Please try again.');
    } finally {
      setSavingProductDiscount(false);
    }
  };

  const handleDeleteProduct = async () => {
    if (!deleteConfirmId) return;
    setIsDeleting(true);
    setDeleteError('');
    try {
      const token = localStorage.getItem('appToken');
      const res = await axios.delete(`${API_URL}/api/sales/pre-order-products/${deleteConfirmId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setDeleteConfirmId(null);
      setToast({
        open: true,
        message: res.data?.message || 'Pre-order product deleted successfully.',
        severity: res.data?.archived ? 'info' : 'success'
      });
      fetchProducts();
      loadArchivedProducts(false);
    } catch (err) {
      console.error('Delete error:', err);
      setDeleteError(err.response?.data?.error || 'Failed to delete pre-order product.');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleOpenRestoreArchivedModal = (product) => {
    setRestoreError('');
    setRestoreTargetProduct(product);
  };

  const handleCloseRestoreArchivedModal = () => {
    if (isRestoring) return;
    setRestoreTargetProduct(null);
    setRestoreError('');
  };

  const handleConfirmRestoreArchivedProduct = async () => {
    if (!restoreTargetProduct) return;
    setIsRestoring(true);
    setRestoreError('');
    try {
      const token = localStorage.getItem('appToken');
      const res = await restoreArchivedProduct(restoreTargetProduct.id, token);
      const restoredName = restoreTargetProduct.name;
      setRestoreTargetProduct(null);
      setToast({
        open: true,
        message: res?.message || `${restoredName} has been restored to the active pre-order catalog.`,
        severity: 'success'
      });
      await Promise.all([fetchProducts(false), loadArchivedProducts(false)]);
    } catch (err) {
      console.error('Failed to restore archived product:', err);
      setRestoreError(err.response?.data?.message || 'Failed to restore archived product. Please try again.');
    } finally {
      setIsRestoring(false);
    }
  };

  const handleSelectStatusFilter = (nextFilter) => {
    setStatusFilter(nextFilter);
    const sourceList = nextFilter === 'ARCHIVED' ? archivedProducts : products;
    const nextCategories = ['ALL', ...Array.from(new Set(sourceList.map((p) => p.type).filter(Boolean)))];
    if (!nextCategories.includes(selectedType)) {
      setSelectedType('ALL');
    }
    if (nextFilter === 'ARCHIVED') {
      loadArchivedProducts(false);
    }
  };

  const filteredProducts = products.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (p.type && p.type.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesType = selectedType === 'ALL' || p.type === selectedType;
    const isProdActive = p.isActive !== false;
    const matchesStatus = statusFilter === 'ALL' ||
      (statusFilter === 'ACTIVE' && isProdActive) ||
      (statusFilter === 'DISABLED' && !isProdActive);
    return matchesSearch && matchesType && matchesStatus;
  });

  const categorySourceList = statusFilter === 'ARCHIVED' ? archivedProducts : products;
  const categories = ['ALL', ...Array.from(new Set(categorySourceList.map(p => p.type).filter(Boolean)))];

  return (
    <Box
      sx={{
        maxWidth: 1440,
        mx: 'auto',
        px: { xs: 2, md: 3.5 },
        py: 3,
        color: 'var(--erp-text)',
        fontFamily: 'var(--font-body)',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16, marginBottom: 20 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <h1 style={{ margin: 0, fontSize: 20, fontWeight: 700, letterSpacing: '-0.02em', color: 'var(--erp-text)' }}>
              Pre-Order Products
            </h1>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                padding: '2px 8px',
                borderRadius: 4,
                background: 'var(--erp-accent-soft)',
                border: '1px solid var(--erp-accent-border)',
                color: 'var(--erp-accent)',
                fontSize: 11,
                fontWeight: 600,
              }}
            >
              Made-to-Order Catalog
            </span>
          </div>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--erp-text-muted)' }}>
            Manage roll-forming roofing profiles available for customer pre-order with custom meter lengths and standard coil finishes.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="erp-btn-primary"
        >
          Add Pre-Order Product
        </button>
      </div>

      {/* Open 4-column catalog metric strip */}
      <Box
        className="erp-kpi-strip"
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', lg: 'repeat(4, 1fr)' },
          mb: 0,
        }}
      >
        <Box
          sx={{
            py: '16px',
            pl: 0,
            pr: { xs: 0, sm: '20px' },
            borderBottom: { xs: '1px solid var(--erp-border)', lg: 'none' },
            borderRight: { xs: 'none', sm: '1px solid var(--erp-border)' },
          }}
        >
          <div style={{ fontSize: 11, color: 'var(--erp-text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 600 }}>
            Catalog Profiles
          </div>
          <div className="erp-tabular" style={{ fontSize: 24, fontWeight: 700, color: 'var(--erp-text)', marginTop: 6, letterSpacing: '-0.02em' }}>
            {products.length}
          </div>
          <div style={{ fontSize: 12, marginTop: 6, display: 'flex', gap: 8, flexWrap: 'wrap', color: 'var(--erp-text-muted)' }}>
            <span style={{ color: 'var(--erp-success)', fontWeight: 600 }}>
              {products.filter(p => p.isActive !== false).length} Active
            </span>
            <span>·</span>
            <span style={{ color: products.filter(p => p.isActive === false).length > 0 ? 'var(--erp-danger)' : 'var(--erp-text-muted)', fontWeight: 600 }}>
              {products.filter(p => p.isActive === false).length} Disabled
            </span>
            <span>·</span>
            <span style={{ color: archivedProducts.length > 0 ? 'var(--erp-warning)' : 'var(--erp-text-muted)', fontWeight: 600 }}>
              {archivedProducts.length} Archived
            </span>
          </div>
        </Box>

        <Box
          sx={{
            py: '16px',
            pl: { xs: 0, sm: '20px' },
            pr: { xs: 0, lg: '20px' },
            borderBottom: { xs: '1px solid var(--erp-border)', lg: 'none' },
            borderRight: { xs: 'none', lg: '1px solid var(--erp-border)' },
          }}
        >
          <div style={{ fontSize: 11, color: 'var(--erp-text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 600 }}>
            Thickness Options
          </div>
          <div className="erp-tabular" style={{ fontSize: 24, fontWeight: 700, color: 'var(--erp-accent)', marginTop: 6, letterSpacing: '-0.02em' }}>
            0.35 – 0.60mm
          </div>
          <div style={{ fontSize: 12, color: 'var(--erp-text-muted)', marginTop: 6 }}>
            Standard industrial gauges
          </div>
        </Box>

        <Box
          sx={{
            py: '16px',
            pl: { xs: 0, lg: '20px' },
            pr: { xs: 0, sm: '20px' },
            borderBottom: { xs: '1px solid var(--erp-border)', sm: 'none' },
            borderRight: { xs: 'none', sm: '1px solid var(--erp-border)' },
          }}
        >
          <div style={{ fontSize: 11, color: 'var(--erp-text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 600 }}>
            Standard Finishes
          </div>
          <div className="erp-tabular" style={{ fontSize: 24, fontWeight: 700, color: 'var(--erp-text)', marginTop: 6, letterSpacing: '-0.02em' }}>
            14 Colors
          </div>
          <div style={{ fontSize: 12, color: 'var(--erp-text-muted)', marginTop: 6 }}>
            Marshall Gray to New Guinea Brown
          </div>
        </Box>

        <Box sx={{ py: '16px', pl: { xs: 0, sm: '20px' }, pr: 0 }}>
          <div style={{ fontSize: 11, color: 'var(--erp-text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 600 }}>
            Raw Coil Stock Health
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginTop: 6 }}>
            <span
              className="erp-tabular"
              style={{
                fontSize: 24,
                fontWeight: 700,
                color: coilSummary?.criticalCount > 0 ? 'var(--erp-danger)' : 'var(--erp-success)',
                letterSpacing: '-0.02em',
              }}
            >
              {coilSummary ? `${(coilSummary.totalRolls ?? coilSummary.totalCoils ?? 0).toLocaleString()} Rolls` : 'Loading...'}
            </span>
            {coilSummary?.totalMeters > 0 && (
              <span className="erp-tabular" style={{ fontSize: 12, color: 'var(--erp-text-muted)', fontWeight: 500 }}>
                ({coilSummary.totalMeters.toLocaleString()}m)
              </span>
            )}
          </div>
          <div style={{ fontSize: 12, color: 'var(--erp-text-muted)', marginTop: 6 }}>
            {coilSummary ? `${coilSummary.optimalCount} Optimal · ${coilSummary.lowCount} Low · ${coilSummary.criticalCount} Critical` : 'Syncing coil stock status'}
          </div>
        </Box>
      </Box>

      {/* Storewide Product Discount Control */}
      <GlobalDiscountCard
        refreshKey={discountRefreshKey}
        onGlobalDiscountApplied={(nextPct) => {
          if (typeof nextPct === 'number') {
            setGlobalDiscountPercent(nextPct);
          }
          fetchProducts(false);
        }}
      />

      {/* Filter tabs and search controls */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, borderBottom: '1px solid var(--erp-border)', marginTop: 14, marginBottom: 0, paddingBottom: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>
          {[
            { key: 'ALL', label: `All (${products.length})` },
            { key: 'ACTIVE', label: `Active (${products.filter(p => p.isActive !== false).length})` },
            { key: 'DISABLED', label: `Disabled (${products.filter(p => p.isActive === false).length})` },
            { key: 'ARCHIVED', label: `Archived (${archivedProducts.length})` },
          ].map((tab) => {
            const active = statusFilter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => handleSelectStatusFilter(tab.key)}
                style={{
                  padding: '10px 14px',
                  fontSize: 13,
                  fontWeight: active ? 600 : 500,
                  border: 'none',
                  borderBottom: active ? '2px solid var(--erp-accent)' : '2px solid transparent',
                  cursor: 'pointer',
                  background: 'transparent',
                  color: active ? 'var(--erp-accent)' : 'var(--erp-text-muted)',
                  marginBottom: -1,
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', paddingBottom: 8 }}>
          <div style={{ position: 'relative', width: 260, maxWidth: '100%' }}>
            <SearchIcon sx={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--erp-text-muted)', fontSize: 17, pointerEvents: 'none' }} />
            <input
              type="text"
              placeholder="Search profile or category..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{
                width: '100%',
                height: 36,
                padding: '0 12px 0 34px',
                borderRadius: 6,
                background: 'var(--erp-surface)',
                border: '1px solid var(--erp-border)',
                color: 'var(--erp-text)',
                fontSize: 13,
                outline: 'none',
                boxSizing: 'border-box',
              }}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6, overflowX: 'auto' }}>
            {categories.map((cat) => {
              const selected = selectedType === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedType(cat)}
                  style={{
                    height: 32,
                    padding: '0 10px',
                    borderRadius: 4,
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: 'pointer',
                    border: selected ? '1px solid var(--erp-accent)' : '1px solid var(--erp-border)',
                    background: selected ? 'var(--erp-accent-soft)' : 'var(--erp-surface)',
                    color: selected ? 'var(--erp-accent)' : 'var(--erp-text-muted)',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="erp-section">
        {statusFilter === 'ARCHIVED' ? (
          <ArchivedProductsTable
            products={archivedProducts}
            searchTerm={searchTerm}
            selectedType={selectedType}
            loading={loadingArchived}
            error={archivedError}
            restoringId={isRestoring ? restoreTargetProduct?.id : null}
            onRetry={() => loadArchivedProducts(true)}
            onRequestRestore={handleOpenRestoreArchivedModal}
          />
        ) : loading ? (
          <div style={{ padding: '12px 0' }}>
            <ErpTableRowsSkeleton rows={6} columns={6} />
          </div>
        ) : filteredProducts.length === 0 ? (
          <div style={{ padding: '48px 24px', textAlign: 'center' }}>
            <WarehouseIcon sx={{ fontSize: 40, color: 'var(--erp-text-muted)', opacity: 0.45, marginBottom: 1 }} />
            <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--erp-text)' }}>No Pre-Order Products Found</div>
            <p style={{ fontSize: 13, color: 'var(--erp-text-muted)', margin: '6px 0 16px' }}>
              Create a made-to-order roofing product profile with selectable thicknesses and colors.
            </p>
            <button
              type="button"
              onClick={openAddModal}
              className="erp-btn-primary"
            >
              Add Pre-Order Product
            </button>
          </div>
        ) : (
          <div className="erp-ledger">
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: 13 }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--erp-border)' }}>
                  <th style={{ padding: '12px 12px 12px 0', fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--erp-text-muted)' }}>Product Profile</th>
                  <th style={{ padding: '12px', fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--erp-text-muted)' }}>Customer Status</th>
                  <th style={{ padding: '12px', fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--erp-text-muted)' }}>Dimensions</th>
                  <th style={{ padding: '12px', fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--erp-text-muted)' }}>Thickness & Price</th>
                  <th style={{ padding: '12px', fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--erp-text-muted)' }}>Colors Offered</th>
                  <th style={{ padding: '12px', fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--erp-text-muted)' }}>Variants</th>
                  <th style={{ padding: '12px 0 12px 12px', fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--erp-text-muted)', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredProducts.map(p => {
                  const displayImg = (p.imageUrls && p.imageUrls[0]) || p.imageUrl;
                  return (
                    <tr key={p.id} style={{ borderBottom: '1px solid var(--erp-border)' }}>
                      <td style={{ padding: '14px 12px 14px 0', verticalAlign: 'middle' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                          <div style={{ width: 44, height: 44, borderRadius: 6, background: 'var(--erp-surface-muted)', border: '1px solid var(--erp-border)', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', flexShrink: 0 }}>
                            {displayImg ? (
                              <img src={displayImg} alt={p.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                            ) : (
                              <LayersIcon sx={{ fontSize: 20, color: 'var(--erp-text-muted)' }} />
                            )}
                          </div>
                          <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                              <span style={{ fontWeight: 600, color: 'var(--erp-text)', fontSize: 13 }}>{p.name}</span>
                              {p.videoUrl && (
                                <span
                                  title="Product showcase video attached"
                                  style={{
                                    fontSize: 10,
                                    padding: '2px 6px',
                                    borderRadius: 4,
                                    background: 'var(--erp-accent-soft)',
                                    color: 'var(--erp-accent)',
                                    border: '1px solid var(--erp-accent-border)',
                                    fontWeight: 600,
                                    letterSpacing: '0.04em',
                                  }}
                                >
                                  VIDEO
                                </span>
                              )}
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 3 }}>
                              <span style={{ fontSize: 11, padding: '1px 6px', borderRadius: 4, background: 'var(--erp-surface-muted)', color: 'var(--erp-text-muted)', border: '1px solid var(--erp-border)' }}>
                                {p.type || 'Rib Type'}
                              </span>
                              {isCustomLengthProfile(p.type) ? (
                                <span style={{ fontSize: 11, color: 'var(--erp-success)', fontWeight: 600 }}>
                                  Custom up to {p.maxMeters || 21}m
                                </span>
                              ) : (
                                <span style={{ fontSize: 11, color: 'var(--erp-text-muted)', fontWeight: 500 }}>
                                  Fixed standard unit
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td style={{ padding: '12px', verticalAlign: 'middle' }}>
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(p)}
                          disabled={togglingId === p.id}
                          title={p.isActive !== false ? 'Click to disable (hide from customer catalog)' : 'Click to enable (show in customer catalog)'}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 6,
                            padding: '3px 9px',
                            borderRadius: 4,
                            border: p.isActive !== false ? '1px solid rgba(22, 163, 74, 0.35)' : '1px solid rgba(220, 38, 38, 0.35)',
                            background: p.isActive !== false ? 'rgba(22, 163, 74, 0.08)' : 'rgba(220, 38, 38, 0.08)',
                            color: p.isActive !== false ? 'var(--erp-success)' : 'var(--erp-danger)',
                            fontSize: 12,
                            fontWeight: 600,
                            cursor: togglingId === p.id ? 'not-allowed' : 'pointer',
                            outline: 'none',
                          }}
                        >
                          {togglingId === p.id ? (
                            <CircularProgress size={12} sx={{ color: p.isActive !== false ? 'var(--erp-success)' : 'var(--erp-danger)' }} />
                          ) : (
                            <span
                              style={{
                                width: 7,
                                height: 7,
                                borderRadius: '50%',
                                background: p.isActive !== false ? 'var(--erp-success)' : 'var(--erp-danger)',
                              }}
                            />
                          )}
                          <span>{p.isActive !== false ? 'Active' : 'Disabled'}</span>
                        </button>
                        <div style={{ fontSize: 11, color: 'var(--erp-text-muted)', marginTop: 4 }}>
                          {p.isActive !== false ? 'Visible to customers' : 'Hidden from customers'}
                        </div>
                        {(() => {
                          const hasCoilStock = hasCoilStockForThickness(coils, p.thickness);
                          const inStockCount = (p.colors || []).filter(c => isCoilInStock(coils, p.thickness, c)).length;
                          if (!hasCoilStock || inStockCount === 0) {
                            return (
                              <span style={{ display: 'inline-flex', alignItems: 'center', marginTop: 4, padding: '2px 6px', borderRadius: 4, background: 'rgba(220, 38, 38, 0.08)', color: 'var(--erp-danger)', fontSize: 11, fontWeight: 600, border: '1px solid rgba(220, 38, 38, 0.25)' }}>
                                Out of coil stock (0 Coils)
                              </span>
                            );
                          }
                          return null;
                        })()}
                      </td>

                      <td style={{ padding: '12px', verticalAlign: 'middle' }}>
                        <div style={{ fontSize: 12, color: 'var(--erp-text)' }}>
                          <div>Effective: <strong className="erp-tabular">{p.effectiveWidth ? `${p.effectiveWidth}m` : '—'}</strong></div>
                          <div className="erp-tabular" style={{ color: 'var(--erp-text-muted)', fontSize: 11, marginTop: 2 }}>
                            Nominal: {p.nominalWidth ? `${p.nominalWidth}m` : '—'} · Rib: {p.ribHeight ? `${p.ribHeight}mm` : '—'}
                          </div>
                        </div>
                      </td>

                      <td style={{ padding: '12px', verticalAlign: 'middle' }}>
                        {(() => {
                          const prodDiscount = p.discountPercent ?? globalDiscountPercent ?? 30;
                          const origPriceNum = Number(p.originalPrice ?? p.price ?? 0);
                          const liveSelling =
                            p.price !== undefined && p.price !== null
                              ? Number(p.price)
                              : Math.round(origPriceNum * (1 - prodDiscount / 100) * 100) / 100;
                          const isCustomRate = Math.abs(prodDiscount - globalDiscountPercent) > 0.001;

                          return (
                            <div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 4 }}>
                                <span className="erp-tabular" style={{ display: 'inline-flex', padding: '1px 6px', borderRadius: 4, background: 'var(--erp-accent-soft)', color: 'var(--erp-accent)', fontWeight: 600, fontSize: 11 }}>
                                  {p.thickness || '0.35mm'}
                                </span>
                                <span
                                  className="erp-tabular"
                                  style={{
                                    display: 'inline-flex',
                                    padding: '1px 6px',
                                    borderRadius: 4,
                                    background: prodDiscount > 0 ? 'rgba(220, 38, 38, 0.08)' : 'var(--erp-surface-muted)',
                                    color: prodDiscount > 0 ? 'var(--erp-danger)' : 'var(--erp-text-muted)',
                                    fontWeight: 600,
                                    fontSize: 11,
                                  }}
                                >
                                  {prodDiscount > 0 ? `${prodDiscount}% OFF` : '0% Discount'}
                                </span>
                                {isCustomRate && (
                                  <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--erp-warning)' }}>
                                    Custom
                                  </span>
                                )}
                              </div>
                              <div className="erp-tabular" style={{ fontWeight: 700, color: 'var(--erp-success)', fontSize: 14 }}>
                                ₱{liveSelling.toFixed(2)} <span style={{ fontSize: 11, color: 'var(--erp-text-muted)', fontWeight: 400 }}>/{p.unit || 'm'}</span>
                              </div>
                              {prodDiscount > 0 && origPriceNum > liveSelling && (
                                <div className="erp-tabular" style={{ fontSize: 11, color: 'var(--erp-text-muted)', textDecoration: 'line-through' }}>
                                  Orig: ₱{origPriceNum.toFixed(2)}
                                </div>
                              )}
                              <button
                                type="button"
                                onClick={() => handleOpenProductDiscountModal(p)}
                                style={{
                                  marginTop: 6,
                                  padding: '3px 8px',
                                  borderRadius: 4,
                                  border: '1px solid var(--erp-accent-border)',
                                  background: 'var(--erp-accent-soft)',
                                  color: 'var(--erp-accent)',
                                  fontSize: 11,
                                  fontWeight: 600,
                                  cursor: 'pointer',
                                }}
                              >
                                Edit Discount
                              </button>
                            </div>
                          );
                        })()}
                      </td>

                      <td style={{ padding: '12px', verticalAlign: 'middle' }}>
                        {(() => {
                          const productColors = (p.colors && p.colors.length > 0 ? p.colors : ROOFING_COLORS.map(c => c.name));
                          const inStockCount = productColors.filter(c => isCoilInStock(coils, p.thickness, c)).length;
                          const totalColors = productColors.length;

                          return (
                            <div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap', maxWidth: 220 }}>
                                {productColors.slice(0, 6).map(colorName => {
                                  const spec = ROOFING_COLORS.find(c => c.name.toLowerCase() === colorName.toLowerCase());
                                  const inStock = isCoilInStock(coils, p.thickness, colorName);

                                  return (
                                    <Tooltip key={colorName} title={inStock ? colorName : `${colorName} (Out of stock in coil inventory)`}>
                                      <div style={{
                                        width: 14,
                                        height: 14,
                                        borderRadius: '50%',
                                        background: spec?.hex || '#64748b',
                                        border: inStock ? '1px solid rgba(15, 23, 42, 0.22)' : '1.5px dashed var(--erp-danger)',
                                        opacity: inStock ? 1 : 0.38,
                                        position: 'relative',
                                        overflow: 'hidden',
                                      }}>
                                        {!inStock && (
                                          <div style={{
                                            position: 'absolute',
                                            top: '50%',
                                            left: -2,
                                            right: -2,
                                            height: 1.5,
                                            background: 'var(--erp-danger)',
                                            transform: 'rotate(-45deg)',
                                          }} />
                                        )}
                                      </div>
                                    </Tooltip>
                                  );
                                })}
                                {totalColors > 6 && (
                                  <span style={{ fontSize: 11, color: 'var(--erp-text-muted)', fontWeight: 600 }}>
                                    +{totalColors - 6} more
                                  </span>
                                )}
                              </div>
                              <div style={{ marginTop: 4 }}>
                                {inStockCount === 0 ? (
                                  <span style={{ color: 'var(--erp-danger)', fontSize: 11, fontWeight: 600 }}>
                                    0 of {totalColors} finishes in coil stock
                                  </span>
                                ) : inStockCount < totalColors ? (
                                  <span style={{ color: 'var(--erp-warning)', fontSize: 11, fontWeight: 600 }}>
                                    {inStockCount}/{totalColors} finishes in stock
                                  </span>
                                ) : (
                                  <span style={{ color: 'var(--erp-success)', fontSize: 11, fontWeight: 600 }}>
                                    All {totalColors} finishes in coil stock
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        })()}
                      </td>

                      <td style={{ padding: '12px', verticalAlign: 'middle' }}>
                        <span
                          className="erp-tabular"
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            padding: '2px 8px',
                            borderRadius: 4,
                            background: 'var(--erp-surface-muted)',
                            border: '1px solid var(--erp-border)',
                            fontSize: 12,
                            fontWeight: 600,
                            color: 'var(--erp-text-secondary)',
                          }}
                        >
                          {p.variants?.length || 0} thickness variant{p.variants?.length !== 1 ? 's' : ''}
                        </span>
                      </td>

                      <td style={{ padding: '14px 0 14px 12px', verticalAlign: 'middle', textAlign: 'right' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 6 }}>
                          <button
                            type="button"
                            onClick={() => openEditModal(p)}
                            title="Edit Product"
                            aria-label={`Edit ${p.name}`}
                            style={{
                              display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                              width: 32, height: 32, borderRadius: 4, border: '1px solid var(--erp-border)',
                              background: 'var(--erp-surface)', color: 'var(--erp-text)', cursor: 'pointer',
                            }}
                          >
                            <EditIcon sx={{ fontSize: 15 }} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteConfirmId(p.id)}
                            title="Delete Product"
                            aria-label={`Delete ${p.name}`}
                            style={{
                              display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                              width: 32, height: 32, borderRadius: 4, border: '1px solid rgba(220, 38, 38, 0.25)',
                              background: 'rgba(220, 38, 38, 0.06)', color: 'var(--erp-danger)', cursor: 'pointer',
                            }}
                          >
                            <DeleteIcon sx={{ fontSize: 15 }} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {isModalOpen && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 1200,
          background: 'rgba(15, 23, 42, 0.52)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1.5rem',
        }}>
          <div style={{
            background: 'var(--erp-surface)', border: '1px solid var(--erp-border)',
            borderRadius: 8, width: '100%', maxWidth: 940, maxHeight: '92vh', overflowY: 'auto',
            boxShadow: '0 20px 50px rgba(15, 23, 42, 0.25)', boxSizing: 'border-box',
          }}>

            <div style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              padding: '16px 24px', borderBottom: '1px solid var(--erp-border)',
              position: 'sticky', top: 0, background: 'var(--erp-surface)', zIndex: 10,
            }}>
              <div>
                <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: 'var(--erp-text)', letterSpacing: '-0.01em' }}>
                  {editingProduct ? 'Update Pre-Order Product' : 'Add New Pre-Order Product'}
                </h2>
                <div style={{ margin: '2px 0 0', fontSize: 12, color: 'var(--erp-text-muted)' }}>
                  Enter profile specifications, dimensional tolerances, coil thicknesses, and available finishes.
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                aria-label="Close product modal"
                style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  width: 32, height: 32, borderRadius: 4, border: '1px solid var(--erp-border)',
                  background: 'var(--erp-surface)', color: 'var(--erp-text-muted)', cursor: 'pointer',
                }}
              >
                <CloseIcon sx={{ fontSize: 18 }} />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} style={{ padding: 24 }}>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '12px 16px',
                borderRadius: 6,
                background: formData.isActive ? 'rgba(22, 163, 74, 0.06)' : 'rgba(220, 38, 38, 0.06)',
                border: formData.isActive ? '1px solid rgba(22, 163, 74, 0.28)' : '1px solid rgba(220, 38, 38, 0.28)',
                marginBottom: 20,
                gap: 16,
                flexWrap: 'wrap',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{
                    width: 8, height: 8, borderRadius: '50%',
                    background: formData.isActive ? 'var(--erp-success)' : 'var(--erp-danger)',
                    flexShrink: 0,
                  }} />
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 13, color: formData.isActive ? 'var(--erp-success)' : 'var(--erp-danger)' }}>
                      Customer Catalog Visibility: {formData.isActive ? 'Active (Displayed to Customers)' : 'Disabled (Hidden from Customers)'}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--erp-text-muted)', marginTop: 2 }}>
                      {formData.isActive
                        ? 'Customers can browse this product, view specifications, specify custom lengths, and place pre-orders.'
                        : 'This product is hidden from customer browsing and cannot be ordered until re-enabled.'}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setFormData(prev => ({ ...prev, isActive: !prev.isActive }))}
                  style={{
                    padding: '6px 14px',
                    borderRadius: 4,
                    border: formData.isActive ? '1px solid rgba(220, 38, 38, 0.35)' : '1px solid rgba(22, 163, 74, 0.35)',
                    background: formData.isActive ? 'var(--erp-danger)' : 'var(--erp-success)',
                    color: '#ffffff',
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {formData.isActive ? 'Disable Product' : 'Enable Product'}
                </button>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '320px 1fr', gap: '1.75rem', marginBottom: '1.5rem' }}>

                <div>
                  <label style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', display: 'block', marginBottom: 8 }}>
                    Product Images (Max 12)
                  </label>

                  <div
                    onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={(e) => { e.preventDefault(); setIsDragging(false); handleImageFiles(e.dataTransfer.files); }}
                    onClick={() => fileInputRef.current?.click()}
                    style={{
                      border: `2px dashed ${isDragging ? '#22c55e' : 'var(--border-light)'}`,
                      borderRadius: 14,
                      background: isDragging ? 'rgba(34, 197, 94, 0.08)' : 'var(--bg-primary)',
                      padding: '1.5rem 1rem',
                      textAlign: 'center',
                      cursor: 'pointer',
                      transition: 'all 0.18s ease'
                    }}
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      multiple
                      accept="image/*"
                      style={{ display: 'none' }}
                      onChange={(e) => handleImageFiles(e.target.files)}
                    />
                    <CloudUploadIcon sx={{ fontSize: 34, color: isDragging ? '#22c55e' : 'var(--text-muted)', marginBottom: 1 }} />
                    <div style={{ fontWeight: 700, fontSize: '0.85rem', color: 'var(--text-primary)' }}>
                      Drag & drop images
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 4 }}>
                      or <span style={{ color: 'var(--green)', fontWeight: 600 }}>browse files</span>
                    </div>
                    <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', marginTop: 6 }}>
                      PNG, JPG, WEBP · max 5 MB
                    </div>
                  </div>

                  {formData.imageUrls.length > 0 && (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginTop: 12 }}>
                      {formData.imageUrls.map((url, idx) => (
                        <div key={idx} style={{ position: 'relative', aspectRatio: '1', borderRadius: 8, overflow: 'hidden', border: '1px solid var(--border-light)' }}>
                          <img src={url} alt={`upload-${idx}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                          <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); handleRemoveImage(idx); }}
                            style={{
                              position: 'absolute', top: 3, right: 3, width: 20, height: 20,
                              borderRadius: '50%', background: 'rgba(239,68,68,0.85)', color: '#fff',
                              border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center',
                              cursor: 'pointer', fontSize: 10
                            }}
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  <div style={{ marginTop: '1.25rem', paddingTop: '1.15rem', borderTop: '1px solid var(--border-light)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                      <label style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                        Product Video (1 Max)
                      </label>
                      <span style={{ fontSize: '0.66rem', fontWeight: 700, color: '#16a34a', background: 'rgba(22, 163, 74, 0.1)', padding: '0.15rem 0.5rem', borderRadius: 6 }}>
                        Max 25 MB
                      </span>
                    </div>

                    {videoError && (
                      <div style={{ 
                        padding: '0.55rem 0.75rem', 
                        borderRadius: 8, 
                        background: 'rgba(239, 68, 68, 0.1)', 
                        border: '1px solid rgba(239, 68, 68, 0.3)', 
                        color: '#ef4444', 
                        fontSize: '0.74rem', 
                        marginBottom: 10,
                        lineHeight: 1.35
                      }}>
                        {videoError}
                      </div>
                    )}

                    {formData.videoUrl ? (
                      <div style={{ borderRadius: 12, overflow: 'hidden', border: '1px solid var(--border-light)', background: 'var(--bg-primary)', position: 'relative' }}>
                        {/^https?:\/\/(www\.)?(youtube\.com|youtu\.be)/i.test(formData.videoUrl) ? (
                          <div style={{ padding: '1rem', textAlign: 'center', background: '#0f172a', color: '#fff' }}>
                            <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginBottom: 4 }}>Linked YouTube Video</div>
                            <div style={{ fontSize: '0.78rem', wordBreak: 'break-all', color: '#60a5fa' }}>{formData.videoUrl}</div>
                          </div>
                        ) : (
                          <video 
                            src={formData.videoUrl} 
                            controls 
                            playsInline 
                            style={{ width: '100%', maxHeight: 180, display: 'block', background: '#000' }} 
                          />
                        )}
                        <div style={{ padding: '0.5rem 0.75rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'var(--bg-secondary)', borderTop: '1px solid var(--border-light)' }}>
                          <span style={{ fontSize: '0.7rem', color: '#16a34a', fontWeight: 600 }}>
                            Ready for product showcase
                          </span>
                          <button
                            type="button"
                            onClick={handleRemoveProductVideo}
                            style={{
                              padding: '0.25rem 0.65rem',
                              borderRadius: 6,
                              border: 'none',
                              background: '#ef4444',
                              color: '#fff',
                              fontSize: '0.72rem',
                              fontWeight: 600,
                              cursor: 'pointer'
                            }}
                          >
                            Remove Video
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div
                          onDragOver={(e) => { e.preventDefault(); setIsVideoDragging(true); }}
                          onDragLeave={() => setIsVideoDragging(false)}
                          onDrop={(e) => { 
                            e.preventDefault(); 
                            setIsVideoDragging(false); 
                            const droppedFile = e.dataTransfer.files?.[0];
                            if (droppedFile) handleSelectProductVideo(droppedFile);
                          }}
                          onClick={() => videoInputRef.current?.click()}
                          style={{
                            border: `2px dashed ${isVideoDragging ? '#3b82f6' : 'var(--border-light)'}`,
                            borderRadius: 14,
                            background: isVideoDragging ? 'rgba(59, 130, 246, 0.08)' : 'var(--bg-primary)',
                            padding: '1.25rem 1rem',
                            textAlign: 'center',
                            cursor: 'pointer',
                            transition: 'all 0.18s ease'
                          }}
                        >
                          <input
                            ref={videoInputRef}
                            type="file"
                            accept="video/mp4,video/webm,video/quicktime,video/x-matroska"
                            style={{ display: 'none' }}
                            onChange={(e) => {
                              const picked = e.target.files?.[0];
                              if (picked) handleSelectProductVideo(picked);
                            }}
                          />
                          <VideocamIcon sx={{ fontSize: 32, color: isVideoDragging ? '#3b82f6' : 'var(--text-muted)', marginBottom: 0.5 }} />
                          <div style={{ fontWeight: 700, fontSize: '0.82rem', color: 'var(--text-primary)' }}>
                            Drag & drop product video
                          </div>
                          <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: 3 }}>
                            or <span style={{ color: '#3b82f6', fontWeight: 600 }}>browse file</span>
                          </div>
                          <div style={{ fontSize: '0.66rem', color: 'var(--text-muted)', marginTop: 5 }}>
                            MP4, WEBM, MOV · max 25 MB (1 video)
                          </div>
                        </div>

                        <div style={{ marginTop: 8, textAlign: 'center' }}>
                          <button
                            type="button"
                            onClick={() => setShowVideoUrlInput(!showVideoUrlInput)}
                            style={{
                              background: 'transparent',
                              border: 'none',
                              color: '#60a5fa',
                              fontSize: '0.72rem',
                              fontWeight: 600,
                              cursor: 'pointer',
                            }}
                          >
                            {showVideoUrlInput ? 'Cancel link input' : 'or paste video link (YouTube / CDN)'}
                          </button>
                        </div>

                        {showVideoUrlInput && (
                          <div style={{ marginTop: 8, display: 'flex', gap: 6 }}>
                            <input
                              type="url"
                              placeholder="https://youtu.be/... or .mp4 URL"
                              value={videoUrlInput}
                              onChange={(e) => setVideoUrlInput(e.target.value)}
                              style={{
                                flex: 1,
                                padding: '0.45rem 0.65rem',
                                borderRadius: 8,
                                background: 'var(--bg-primary)',
                                border: '1px solid var(--border-light)',
                                color: 'var(--text-primary)',
                                fontSize: '0.76rem',
                                outline: 'none'
                              }}
                            />
                            <button
                              type="button"
                              onClick={handleApplyVideoUrl}
                              style={{
                                padding: '0.45rem 0.85rem',
                                borderRadius: 8,
                                border: 'none',
                                background: '#2563eb',
                                color: '#fff',
                                fontSize: '0.75rem',
                                fontWeight: 700,
                                cursor: 'pointer',
                                whiteSpace: 'nowrap'
                              }}
                            >
                              Apply Link
                            </button>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>

                  <div>
                    <label style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', display: 'block', marginBottom: 6 }}>
                      Product Name
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Pico Rib"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      style={{
                        width: '100%', padding: '0.65rem 0.85rem', borderRadius: 10,
                        background: 'var(--bg-primary)', border: '1px solid var(--border-light)',
                        color: 'var(--text-primary)', fontSize: '0.85rem', outline: 'none', boxSizing: 'border-box'
                      }}
                    />
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 0.85fr 1fr', gap: '1rem' }}>
                    <div>
                      <label style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', display: 'block', marginBottom: 6 }}>
                        Original Price (₱)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        required
                        placeholder="340.00"
                        value={formData.originalPrice}
                        onChange={(e) => setFormData({ ...formData, originalPrice: e.target.value })}
                        style={{
                          width: '100%', padding: '0.65rem 0.85rem', borderRadius: 10,
                          background: 'var(--bg-primary)', border: '1px solid var(--border-light)',
                          color: 'var(--text-primary)', fontSize: '0.85rem', outline: 'none', boxSizing: 'border-box'
                        }}
                      />
                      {formData.originalPrice && (() => {
                        const liveDisc = Math.max(0, Math.min(95, Number(formData.discountPercent) || 0));
                        const liveSelling = Math.round(parseFloat(formData.originalPrice) * (1 - liveDisc / 100) * 100) / 100;
                        return (
                          <div style={{ fontSize: '0.72rem', color: '#16a34a', fontWeight: 600, marginTop: 4 }}>
                            {liveDisc > 0
                              ? `Selling: ₱${liveSelling.toFixed(2)} (Less ${liveDisc}% Discount)`
                              : `Selling: ₱${liveSelling.toFixed(2)} (Regular Price — No Discount)`}
                          </div>
                        );
                      })()}
                    </div>

                    <div>
                      <label style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', display: 'block', marginBottom: 6 }}>
                        Discount (%)
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        min="0"
                        max="95"
                        required
                        placeholder="ex. 30"
                        value={formData.discountPercent}
                        onChange={(e) => setFormData({ ...formData, discountPercent: e.target.value })}
                        style={{
                          width: '100%', padding: '0.65rem 0.85rem', borderRadius: 10,
                          background: 'var(--bg-primary)', border: '1px solid var(--border-light)',
                          color: 'var(--text-primary)', fontSize: '0.85rem', fontWeight: 700, outline: 'none', boxSizing: 'border-box'
                        }}
                      />
                      <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', marginTop: 4 }}>
                        Default discount: {globalDiscountPercent}% (0% hides discount)
                      </div>
                    </div>

                    <div>
                      <label style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', display: 'block', marginBottom: 6 }}>
                        Unit
                      </label>
                      <input
                        type="text"
                        value={formData.unit}
                        onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                        placeholder="per meter"
                        style={{
                          width: '100%', padding: '0.65rem 0.85rem', borderRadius: 10,
                          background: 'var(--bg-primary)', border: '1px solid var(--border-light)',
                          color: 'var(--text-primary)', fontSize: '0.85rem', outline: 'none', boxSizing: 'border-box'
                        }}
                      />
                      <div style={{ fontSize: '0.7rem', color: isCustomLengthProfile(formData.type) ? '#16a34a' : 'var(--text-muted)', marginTop: 4, fontWeight: 600 }}>
                        {isCustomLengthProfile(formData.type)
                          ? 'Customizable cut length by customer (up to 21m)'
                          : 'Fixed standard unit (No custom cut length for this profile)'}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.75rem' }}>
                    <div>
                      <label style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', display: 'block', marginBottom: 6 }}>
                        Effective Width (m)
                      </label>
                      <input
                        type="number"
                        step="0.001"
                        placeholder="1.013"
                        value={formData.effectiveWidth}
                        onChange={(e) => setFormData({ ...formData, effectiveWidth: e.target.value })}
                        style={{
                          width: '100%', padding: '0.55rem 0.75rem', borderRadius: 8,
                          background: 'var(--bg-primary)', border: '1px solid var(--border-light)',
                          color: 'var(--text-primary)', fontSize: '0.82rem', outline: 'none', boxSizing: 'border-box'
                        }}
                      />
                    </div>

                    <div>
                      <label style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', display: 'block', marginBottom: 6 }}>
                        Nominal Width (m)
                      </label>
                      <input
                        type="number"
                        step="0.001"
                        placeholder="1.120"
                        value={formData.nominalWidth}
                        onChange={(e) => setFormData({ ...formData, nominalWidth: e.target.value })}
                        style={{
                          width: '100%', padding: '0.55rem 0.75rem', borderRadius: 8,
                          background: 'var(--bg-primary)', border: '1px solid var(--border-light)',
                          color: 'var(--text-primary)', fontSize: '0.82rem', outline: 'none', boxSizing: 'border-box'
                        }}
                      />
                    </div>

                    <div>
                      <label style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', display: 'block', marginBottom: 6 }}>
                        Rib Height (mm)
                      </label>
                      <input
                        type="number"
                        step="1"
                        placeholder="28"
                        value={formData.ribHeight}
                        onChange={(e) => setFormData({ ...formData, ribHeight: e.target.value })}
                        style={{
                          width: '100%', padding: '0.55rem 0.75rem', borderRadius: 8,
                          background: 'var(--bg-primary)', border: '1px solid var(--border-light)',
                          color: 'var(--text-primary)', fontSize: '0.82rem', outline: 'none', boxSizing: 'border-box'
                        }}
                      />
                    </div>
                  </div>

                  <div style={{
                    padding: '0.9rem',
                    borderRadius: 12,
                    background: 'var(--bg-secondary, rgba(0, 0, 0, 0.02))',
                    border: '1px solid var(--border-light)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.75rem'
                  }}>
                    <div>
                      <div style={{ fontSize: '0.75rem', fontWeight: 750, color: 'var(--text-primary)' }}>
                        Customer Hover Explanations
                      </div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: 2 }}>
                        These explanations appear in a pop-up when customers hover over the dimensions on the product page. Leave blank to use standard default descriptions.
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '0.65rem' }}>
                      <div>
                        <label style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', display: 'block', marginBottom: 4 }}>
                          Effective Width Explanation
                        </label>
                        <input
                          type="text"
                          placeholder="ex. The actual width covered on your roof after overlapping adjacent sheets."
                          value={formData.effectiveWidthDesc}
                          onChange={(e) => setFormData({ ...formData, effectiveWidthDesc: e.target.value })}
                          style={{
                            width: '100%', padding: '0.55rem 0.75rem', borderRadius: 8,
                            background: 'var(--bg-primary)', border: '1px solid var(--border-light)',
                            color: 'var(--text-primary)', fontSize: '0.8rem', outline: 'none', boxSizing: 'border-box'
                          }}
                        />
                      </div>

                      <div>
                        <label style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', display: 'block', marginBottom: 4 }}>
                          Nominal Width Explanation
                        </label>
                        <input
                          type="text"
                          placeholder="ex. The full edge-to-edge width of the metal sheet before overlapping."
                          value={formData.nominalWidthDesc}
                          onChange={(e) => setFormData({ ...formData, nominalWidthDesc: e.target.value })}
                          style={{
                            width: '100%', padding: '0.55rem 0.75rem', borderRadius: 8,
                            background: 'var(--bg-primary)', border: '1px solid var(--border-light)',
                            color: 'var(--text-primary)', fontSize: '0.8rem', outline: 'none', boxSizing: 'border-box'
                          }}
                        />
                      </div>

                      <div>
                        <label style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', display: 'block', marginBottom: 4 }}>
                          Rib Height Explanation
                        </label>
                        <input
                          type="text"
                          placeholder="ex. The height of the raised waves or ribs on the sheet, which strengthens the roof and directs rainwater flow."
                          value={formData.ribHeightDesc}
                          onChange={(e) => setFormData({ ...formData, ribHeightDesc: e.target.value })}
                          style={{
                            width: '100%', padding: '0.55rem 0.75rem', borderRadius: 8,
                            background: 'var(--bg-primary)', border: '1px solid var(--border-light)',
                            color: 'var(--text-primary)', fontSize: '0.8rem', outline: 'none', boxSizing: 'border-box'
                          }}
                        />
                      </div>
                    </div>
                  </div>

                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: '1rem',
                    padding: '1rem',
                    borderRadius: 14,
                    background: 'rgba(0, 0, 0, 0.02)',
                    border: '1px solid var(--border-light)'
                  }}>
                    {/* Left Column: Thickness */}
                    <div>
                      <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        height: 24,
                        marginBottom: 8
                      }}>
                        <label style={{
                          fontSize: '0.72rem',
                          fontWeight: 750,
                          color: 'var(--text-muted)',
                          textTransform: 'uppercase',
                          letterSpacing: '0.08em',
                          whiteSpace: 'nowrap'
                        }}>
                          Thickness
                        </label>
                      </div>

                      <div style={{ position: 'relative' }}>
                        <select
                          value={formData.thickness}
                          onChange={(e) => {
                            if (e.target.value === '__ADD_NEW__') {
                              openNewThicknessModal({ type: 'base' });
                              return;
                            }
                            const newThick = e.target.value;
                            const newAvailableSet = getAvailableColorsForThickness(coils, newThick);

                            setFormData(prev => ({
                              ...prev,
                              thickness: newThick,
                              colors: prev.colors.filter(c => newAvailableSet.has(c))
                            }));
                          }}
                          style={{
                            width: '100%',
                            padding: '0.65rem 2.2rem 0.65rem 0.85rem',
                            borderRadius: 10,
                            background: 'var(--bg-primary)',
                            border: baseConflictVariantIndex >= 0 ? '1.5px solid #ef4444' : '1px solid var(--border-light)',
                            color: baseConflictVariantIndex >= 0 ? '#ef4444' : 'var(--text-primary)',
                            fontSize: '0.84rem',
                            fontWeight: 600,
                            outline: 'none',
                            boxSizing: 'border-box',
                            appearance: 'none',
                            cursor: 'pointer'
                          }}
                        >
                          {availableThicknesses.map(t => {
                            const isUsedInVar = variants.findIndex(v => normalizeThickness(v.thickness) === normalizeThickness(t));
                            const hasStock = hasCoilStockForThickness(coils, t);
                            const finishesSet = getAvailableColorsForThickness(coils, t);
                            return (
                              <option key={t} value={t}>
                                {t} {!hasStock ? '(No Coil Stock in Inventory)' : `(${finishesSet.size} finishes in stock)`} {isUsedInVar >= 0 ? `(⚠️ Already exist in #${isUsedInVar + 1})` : ''}
                              </option>
                            );
                          })}
                          <option value="__ADD_NEW__" style={{ color: '#2563eb', fontWeight: 700 }}>
                            Add New Thickness
                          </option>
                        </select>
                        <div style={{
                          position: 'absolute',
                          right: 10,
                          top: '50%',
                          transform: 'translateY(-50%)',
                          pointerEvents: 'none',
                          color: 'var(--text-muted)',
                          display: 'flex',
                          alignItems: 'center'
                        }}>
                          <ExpandMoreIcon sx={{ fontSize: 18 }} />
                        </div>
                      </div>

                      <div style={{ marginTop: 6, minHeight: 20 }}>
                        {!hasCoilStockForThickness(coils, formData.thickness) ? (
                          <div style={{ fontSize: '0.72rem', color: '#ef4444', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4 }}>
                            <ErrorOutlineIcon sx={{ fontSize: 14, flexShrink: 0 }} />
                            <span>No coils in Coil Inventory for "{formData.thickness}".</span>
                          </div>
                        ) : baseConflictVariantIndex >= 0 ? (
                          <div style={{ fontSize: '0.72rem', color: '#ef4444', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4 }}>
                            <ErrorOutlineIcon sx={{ fontSize: 14, flexShrink: 0 }} />
                            <span>Conflict: Already used in #{baseConflictVariantIndex + 1}.</span>
                          </div>
                        ) : (
                          <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
                            <span style={{ color: '#16a34a', fontWeight: 700 }}>✓ In Stock</span>
                            <span>•</span>
                            <span>{getAvailableColorsForThickness(coils, formData.thickness).size} color finish(es) ready</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Right Column: Category Profile Type */}
                    <div>
                      <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        height: 24,
                        marginBottom: 8
                      }}>
                        <label style={{
                          fontSize: '0.72rem',
                          fontWeight: 750,
                          color: 'var(--text-muted)',
                          textTransform: 'uppercase',
                          letterSpacing: '0.08em',
                          whiteSpace: 'nowrap'
                        }}>
                          Category Profile Type
                        </label>
                      </div>

                      <div style={{ position: 'relative' }}>
                        <select
                          value={formData.type}
                          onChange={(e) => {
                            const nextType = e.target.value;
                            const willSupportLength = isCustomLengthProfile(nextType);
                            const wasSupportingLength = isCustomLengthProfile(formData.type);
                            let updatedUnit = formData.unit;
                            if (!willSupportLength && wasSupportingLength && (formData.unit === 'per meter' || !formData.unit)) {
                              updatedUnit = 'per piece';
                            } else if (willSupportLength && !wasSupportingLength && (formData.unit === 'per piece' || formData.unit === 'pc')) {
                              updatedUnit = 'per meter';
                            }
                            setFormData({ ...formData, type: nextType, unit: updatedUnit });
                          }}
                          style={{
                            width: '100%',
                            padding: '0.65rem 2.2rem 0.65rem 0.85rem',
                            borderRadius: 10,
                            background: 'var(--bg-primary)',
                            border: '1px solid var(--border-light)',
                            color: 'var(--text-primary)',
                            fontSize: '0.84rem',
                            fontWeight: 600,
                            outline: 'none',
                            boxSizing: 'border-box',
                            appearance: 'none',
                            cursor: 'pointer'
                          }}
                        >
                          <option value="Rib Type">Rib Type</option>
                          <option value="Corrugated">Corrugated</option>
                          <option value="Tile Profile">Tile Profile</option>
                          <option value="Steel Decking">Steel Decking</option>
                        </select>
                        <div style={{
                          position: 'absolute',
                          right: 10,
                          top: '50%',
                          transform: 'translateY(-50%)',
                          pointerEvents: 'none',
                          color: 'var(--text-muted)',
                          display: 'flex',
                          alignItems: 'center'
                        }}>
                          <ExpandMoreIcon sx={{ fontSize: 18 }} />
                        </div>
                      </div>

                      <div style={{ marginTop: 6, minHeight: 20, display: 'flex', alignItems: 'center' }}>
                        <span style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 5,
                          fontSize: '0.7rem',
                          fontWeight: 700,
                          padding: '2px 8px',
                          borderRadius: 6,
                          background: isCustomLengthProfile(formData.type) ? 'rgba(34, 197, 94, 0.12)' : 'rgba(100, 116, 139, 0.12)',
                          color: isCustomLengthProfile(formData.type) ? '#16a34a' : '#64748b',
                          border: isCustomLengthProfile(formData.type) ? '1px solid rgba(34, 197, 94, 0.25)' : '1px solid rgba(100, 116, 139, 0.25)',
                          whiteSpace: 'nowrap'
                        }}>
                          {isCustomLengthProfile(formData.type) ? (
                            <>
                              <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#16a34a' }} />
                              Custom Cut Length (0.5m – 21m)
                            </>
                          ) : (
                            <>
                              <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#64748b' }} />
                              Standard Piece / Fixed Unit
                            </>
                          )}
                        </span>
                      </div>
                    </div>
                  </div>

                </div>
              </div>

              <div style={{ marginBottom: '1.5rem', background: 'var(--bg-primary)', padding: '1.25rem', borderRadius: 14, border: '1px solid var(--border-light)' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6, flexWrap: 'wrap', gap: 8 }}>
                  <label style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <PaletteIcon sx={{ fontSize: 16 }} /> Available Coil Colors for {formData.thickness || 'Selected Gauge'} ({formData.colors.length} of {availableColorsForThickness.size} available selected)
                  </label>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <button
                      type="button"
                      onClick={handleSelectAllColors}
                      disabled={availableColorsForThickness.size === 0}
                      style={{
                        fontSize: '0.72rem',
                        color: availableColorsForThickness.size === 0 ? 'var(--text-muted)' : '#3b82f6',
                        background: 'none', border: 'none',
                        cursor: availableColorsForThickness.size === 0 ? 'not-allowed' : 'pointer',
                        fontWeight: 600,
                        opacity: availableColorsForThickness.size === 0 ? 0.5 : 1
                      }}
                    >
                      Select All Available
                    </button>
                    <span style={{ color: 'var(--border-light)' }}>·</span>
                    <button
                      type="button"
                      onClick={handleClearAllColors}
                      style={{ fontSize: '0.72rem', color: 'var(--text-muted)', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 600 }}
                    >
                      Clear All
                    </button>
                  </div>
                </div>

                {availableColorsForThickness.size === 0 ? (
                  <div style={{
                    padding: '0.75rem 1rem',
                    borderRadius: 10,
                    background: 'rgba(239,68,68,0.1)',
                    border: '1px solid rgba(239,68,68,0.3)',
                    color: '#ef4444',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    marginBottom: 12,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8
                  }}>
                    <ErrorOutlineIcon sx={{ fontSize: 18 }} />
                    <span>No coil stock is available in Coil Inventory for thickness "{formData.thickness}". You cannot create or save a Pre-Order Product with this material until steel coils are restocked.</span>
                  </div>
                ) : (
                  availableColorsForThickness.size < ROOFING_COLORS.length && (
                    <div style={{ fontSize: '0.73rem', color: '#f59e0b', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 5 }}>
                      <span>⚠️ {ROOFING_COLORS.length - availableColorsForThickness.size} color finish(es) have no physical coil stock for {formData.thickness} and cannot be selected.</span>
                    </div>
                  )
                )}

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(185px, 1fr))', gap: 8 }}>
                  {ROOFING_COLORS.map(color => {
                    const isAvailable = availableColorsForThickness.has(color.name);
                    const isSelected = formData.colors.includes(color.name);

                    return (
                      <div
                        key={color.name}
                        onClick={() => {
                          if (isAvailable) {
                            handleColorToggle(color.name);
                          }
                        }}
                        title={!isAvailable ? `${color.name} is not available in ${formData.thickness || 'this thickness'} coil inventory` : color.name}
                        style={{
                          display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8,
                          padding: '0.45rem 0.65rem', borderRadius: 8,
                          border: `1px solid ${isSelected ? '#3b82f6' : (isAvailable ? 'var(--border-light)' : 'rgba(239,68,68,0.25)')}`,
                          background: isSelected
                            ? 'rgba(59,130,246,0.1)'
                            : (!isAvailable ? 'rgba(239,68,68,0.03)' : 'var(--bg-secondary)'),
                          cursor: isAvailable ? 'pointer' : 'not-allowed',
                          opacity: isAvailable ? 1 : 0.45,
                          transition: 'all 0.15s', userSelect: 'none'
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                          <div style={{
                            width: 16, height: 16, borderRadius: '50%',
                            background: color.hex, border: `1px solid ${color.border}`,
                            flexShrink: 0,
                            filter: !isAvailable ? 'grayscale(40%)' : 'none',
                            position: 'relative',
                            overflow: 'hidden'
                          }}>
                            {!isAvailable && (
                              <div style={{
                                position: 'absolute',
                                top: '50%',
                                left: -2,
                                right: -2,
                                height: 1.5,
                                background: '#ef4444',
                                transform: 'rotate(-45deg)'
                              }} />
                            )}
                          </div>
                          <span style={{
                            fontSize: '0.76rem',
                            fontWeight: isSelected ? 600 : 400,
                            color: isSelected ? 'var(--text-primary)' : 'var(--text-muted)',
                            overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap'
                          }}>
                            {color.name}
                          </span>
                        </div>
                        {!isAvailable && (
                          <span style={{
                            fontSize: '0.62rem',
                            fontWeight: 700,
                            color: '#ef4444',
                            background: 'rgba(239,68,68,0.12)',
                            padding: '1px 5px',
                            borderRadius: 4,
                            flexShrink: 0,
                            letterSpacing: '0.02em'
                          }}>
                            No Coil Stock
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div style={{ marginTop: '1.75rem', borderTop: '1px solid var(--border-light)', paddingTop: '1.5rem', marginBottom: '1.5rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '0.92rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                      Other Thickness Pricing
                    </h3>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 2 }}>
                      Configure pricing for other thickness gauges from the official price list.
                    </div>
                  </div>
                </div>

                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem', marginBottom: 12 }}>
                  <thead>
                    <tr style={{ background: 'rgba(0,0,0,0.04)', borderBottom: '1px solid var(--border-light)' }}>
                      <th style={{ padding: '0.6rem 0.8rem', textAlign: 'left', color: 'var(--text-muted)', fontSize: '0.7rem' }}>Thickness</th>
                      <th style={{ padding: '0.6rem 0.8rem', textAlign: 'left', color: 'var(--text-muted)', fontSize: '0.7rem' }}>Orig. Price (₱/m)</th>
                      <th style={{ padding: '0.6rem 0.8rem', textAlign: 'left', color: 'var(--text-muted)', fontSize: '0.7rem' }}>Selling Price</th>
                      <th style={{ padding: '0.6rem 0.8rem', textAlign: 'right', color: 'var(--text-muted)', fontSize: '0.7rem' }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {variants.length === 0 ? (
                      <tr>
                        <td colSpan={4} style={{ textAlign: 'center', padding: '1.25rem', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                          No other thickness pricing added yet. Click &quot;Add Thickness Row&quot; below to add gauges.
                        </td>
                      </tr>
                    ) : (
                      variants.map((v, idx) => {
                      const activeFormDisc = Math.max(0, Math.min(95, Number(formData.discountPercent) || 0));
                      const vSelling = v.originalPrice
                        ? (Math.round(parseFloat(v.originalPrice) * (1 - activeFormDisc / 100) * 100) / 100).toFixed(2)
                        : '0.00';
                      const rowConflict = variantThicknessConflicts[idx];
                      return (
                        <tr key={idx} style={{
                          borderBottom: '1px solid var(--border-light)',
                          background: rowConflict ? 'rgba(239,68,68,0.04)' : 'transparent'
                        }}>
                          <td style={{ padding: '0.5rem 0.8rem' }}>
                            <select
                              value={v.thickness}
                              onChange={(e) => handleVariantChange(idx, 'thickness', e.target.value)}
                              style={{
                                padding: '0.4rem 0.6rem', borderRadius: 6,
                                background: 'var(--bg-primary)',
                                border: rowConflict ? '1px solid #ef4444' : '1px solid var(--border-light)',
                                color: rowConflict ? '#ef4444' : 'var(--text-primary)',
                                fontSize: '0.8rem',
                                fontWeight: rowConflict ? 700 : 400
                              }}
                            >
                              {availableThicknesses.map(th => {
                                const isBase = normalizeThickness(th) === baseNorm;
                                const otherVarIdx = variants.findIndex((o, oIdx) => oIdx !== idx && normalizeThickness(o.thickness) === normalizeThickness(th));
                                const hasStock = hasCoilStockForThickness(coils, th);
                                const isDisabled = isBase || otherVarIdx >= 0;

                                let note = '';
                                if (isBase) note = ' — (Thickness: Duplicate Not Allowed)';
                                else if (otherVarIdx >= 0) note = ` — (Used in #${otherVarIdx + 1}: Duplicate Not Allowed)`;
                                else if (!hasStock) note = ' — (No Coil Stock in Inventory)';

                                return (
                                  <option key={th} value={th} disabled={isDisabled}>
                                    {th}{note}
                                  </option>
                                );
                              })}
                              <option value="__ADD_NEW__" style={{ color: '#2563eb', fontWeight: 700 }}>
                                Add New Thickness
                              </option>
                            </select>
                            {!hasCoilStockForThickness(coils, v.thickness) && (
                              <div style={{ color: '#f59e0b', fontSize: '0.68rem', fontWeight: 600, marginTop: 4, display: 'flex', alignItems: 'center', gap: 3 }}>
                                <span>⚠️ No coil stock in inventory</span>
                              </div>
                            )}
                            {rowConflict && (
                              <div style={{ color: '#ef4444', fontSize: '0.7rem', fontWeight: 600, marginTop: 4, display: 'flex', alignItems: 'center', gap: 3 }}>
                                <ErrorOutlineIcon sx={{ fontSize: 13, flexShrink: 0 }} />
                                <span>{rowConflict}</span>
                              </div>
                            )}
                          </td>
                          <td style={{ padding: '0.5rem 0.8rem' }}>
                            <input
                              type="number"
                              step="0.01"
                              value={v.originalPrice}
                              onChange={(e) => handleVariantChange(idx, 'originalPrice', e.target.value)}
                              placeholder="368.00"
                              style={{ width: 110, padding: '0.4rem 0.6rem', borderRadius: 6, background: 'var(--bg-primary)', border: '1px solid var(--border-light)', color: 'var(--text-primary)', fontSize: '0.8rem' }}
                            />
                          </td>
                          <td style={{ padding: '0.5rem 0.8rem', color: '#16a34a', fontWeight: 600 }}>
                            ₱{vSelling}
                          </td>
                          <td style={{ padding: '0.5rem 0.8rem', textAlign: 'right' }}>
                            <button
                              type="button"
                              onClick={() => handleRemoveVariantRow(idx)}
                              style={{ padding: '0.3rem 0.6rem', borderRadius: 6, border: 'none', background: 'rgba(239,68,68,0.1)', color: '#ef4444', cursor: 'pointer', fontSize: '0.75rem' }}
                            >
                              Remove
                            </button>
                          </td>
                        </tr>
                      );
                    }))}
                  </tbody>
                </table>

                <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={handleAddVariantRow}
                    style={{
                      display: 'inline-flex', alignItems: 'center', gap: 6,
                      padding: '0.45rem 0.85rem', borderRadius: 8, border: '1px dashed #3b82f6',
                      background: 'rgba(59,130,246,0.06)', color: '#3b82f6', fontSize: '0.78rem', fontWeight: 600, cursor: 'pointer'
                    }}
                  >
                   Add Thickness Row
                  </button>
                  <button
                    type="button"
                    onClick={() => openNewThicknessModal({ type: 'newVariantRow' })}
                    style={{
                      display: 'inline-flex', alignItems: 'center', gap: 6,
                      padding: '0.45rem 0.85rem', borderRadius: 8, border: '1px solid var(--border-light)',
                      background: 'var(--bg-secondary)', color: 'var(--text-primary)', fontSize: '0.78rem', fontWeight: 600, cursor: 'pointer'
                    }}
                  >
                   New Thickness Gauge
                  </button>
                </div>
              </div>

              <div style={{ marginTop: '1.75rem', borderTop: '1px solid var(--border-light)', paddingTop: '1.5rem', marginBottom: '1.5rem' }}>
                <label style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', display: 'block', marginBottom: 6 }}>
                  Product Description
                </label>
                <div style={{ background: 'var(--bg-primary)', borderRadius: 10, overflow: 'hidden', border: '1px solid var(--border-light)' }}>
                  <ReactQuill
                    theme="snow"
                    value={formData.description}
                    onChange={(val) => setFormData({ ...formData, description: val })}
                    style={{ minHeight: 120 }}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', marginTop: 24, borderTop: '1px solid var(--erp-border)', paddingTop: 16 }}>
                <button
                  type="submit"
                  disabled={submitting}
                  className="erp-btn-primary"
                  style={{
                    minWidth: 200,
                    opacity: submitting ? 0.7 : 1,
                    cursor: submitting ? 'not-allowed' : 'pointer',
                  }}
                >
                  {submitting ? (
                    <>
                      <CircularProgress size={15} sx={{ color: '#fff' }} />
                      <span>Saving Profile...</span>
                    </>
                  ) : (
                    <span>{editingProduct ? 'Save Product Changes' : 'Create Pre-Order Product'}</span>
                  )}
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

      {newThicknessModalOpen && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(3px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 1400, padding: '1rem'
        }}>
          <div style={{
            background: 'var(--bg-secondary)', borderRadius: 16, border: '1px solid var(--border-light)',
            width: '100%', maxWidth: 440, padding: '1.5rem', boxShadow: '0 20px 40px rgba(0,0,0,0.35)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                
                <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                  Add New Thickness Gauge
                </h3>
              </div>
              <IconButton size="small" onClick={() => setNewThicknessModalOpen(false)}>
                <CloseIcon sx={{ fontSize: 18 }} />
              </IconButton>
            </div>

            <p style={{ margin: '0 0 1rem 0', fontSize: '0.8rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
              Enter a numerical thickness gauge (ex. <code>0.45</code>, <code>0.75</code>). Only numbers are allowed; the <code>mm</code> unit will be added automatically.
            </p>

            <form onSubmit={handleCreateNewThickness}>
              <div style={{ marginBottom: 12 }}>
                <label style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', display: 'block', marginBottom: 6 }}>
                  Thickness Value (Numbers Only)
                </label>
                <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                  <input
                    type="text"
                    inputMode="decimal"
                    autoFocus
                    placeholder="0.45"
                    value={newThicknessInput}
                    onChange={(e) => {
                      const val = e.target.value;
                      
                      if (val === '' || /^\d*\.?\d*$/.test(val)) {
                        setNewThicknessInput(val);
                        if (newThicknessError) setNewThicknessError('');
                      }
                    }}
                    onKeyDown={(e) => {
                      if (['Backspace', 'Delete', 'Tab', 'Enter', 'ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) {
                        return;
                      }
                      
                      if (e.ctrlKey || e.metaKey) {
                        return;
                      }
                      
                      if (!/[0-9.]/.test(e.key)) {
                        e.preventDefault();
                        return;
                      }
                      
                      if (e.key === '.' && newThicknessInput.includes('.')) {
                        e.preventDefault();
                      }
                    }}
                    onPaste={(e) => {
                      e.preventDefault();
                      const pasteText = e.clipboardData.getData('text');
                      const digitsOnly = pasteText.replace(/[^0-9.]/g, '');
                      const parts = digitsOnly.split('.');
                      const validNum = parts.length > 2 ? parts[0] + '.' + parts.slice(1).join('') : digitsOnly;
                      if (validNum) {
                        setNewThicknessInput(validNum);
                        if (newThicknessError) setNewThicknessError('');
                      }
                    }}
                    style={{
                      width: '100%', padding: '0.65rem 2.8rem 0.65rem 0.85rem', borderRadius: 10,
                      background: 'var(--bg-primary)', border: newThicknessError ? '1px solid #ef4444' : '1px solid var(--border-light)',
                      color: 'var(--text-primary)', fontSize: '0.9rem', outline: 'none', boxSizing: 'border-box'
                    }}
                  />
                  <span style={{
                    position: 'absolute', right: 12, fontSize: '0.82rem', fontWeight: 700,
                    color: 'var(--text-muted)', pointerEvents: 'none', userSelect: 'none'
                  }}>
                    mm
                  </span>
                </div>
              </div>

              <div style={{ marginBottom: 14 }}>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: 6, fontWeight: 600 }}>
                  Quick presets:
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {['0.28', '0.30', '0.45', '0.55', '0.65', '0.75', '0.85', '1.00'].map(preset => {
                    const presetWithUnit = `${preset}mm`;
                    const isAlreadyAdded = availableThicknesses.some(t => normalizeThickness(t) === normalizeThickness(presetWithUnit));
                    return (
                      <button
                        key={preset}
                        type="button"
                        disabled={isAlreadyAdded}
                        onClick={() => {
                          setNewThicknessInput(preset);
                          if (newThicknessError) setNewThicknessError('');
                        }}
                        style={{
                          padding: '0.25rem 0.55rem', borderRadius: 6, fontSize: '0.72rem', fontWeight: 600,
                          border: isAlreadyAdded ? '1px solid var(--border-light)' : '1px solid #3b82f6',
                          background: isAlreadyAdded ? 'rgba(0,0,0,0.03)' : 'rgba(59,130,246,0.08)',
                          color: isAlreadyAdded ? 'var(--text-muted)' : '#2563eb',
                          cursor: isAlreadyAdded ? 'not-allowed' : 'pointer',
                          opacity: isAlreadyAdded ? 0.45 : 1
                        }}
                      >
                        {presetWithUnit} {isAlreadyAdded ? '✓' : '+'}
                      </button>
                    );
                  })}
                </div>
              </div>

              {newThicknessError && (
                <div style={{
                  padding: '0.6rem 0.8rem', borderRadius: 8, background: 'rgba(239,68,68,0.1)',
                  border: '1px solid rgba(239,68,68,0.3)', color: '#ef4444', fontSize: '0.76rem',
                  marginBottom: 14, display: 'flex', alignItems: 'center', gap: 6
                }}>
                  <ErrorOutlineIcon sx={{ fontSize: 16, flexShrink: 0 }} />
                  <span>{newThicknessError}</span>
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: '1.25rem' }}>
                <button
                  type="button"
                  onClick={() => setNewThicknessModalOpen(false)}
                  style={{
                    padding: '0.55rem 1rem', borderRadius: 8, border: '1px solid var(--border-light)',
                    background: 'transparent', color: 'var(--text-muted)', fontSize: '0.82rem', fontWeight: 600, cursor: 'pointer'
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!newThicknessInput.trim() || isNaN(parseFloat(newThicknessInput)) || parseFloat(newThicknessInput) <= 0}
                  style={{
                    padding: '0.55rem 1.25rem', borderRadius: 8, border: 'none',
                    background: (newThicknessInput.trim() && !isNaN(parseFloat(newThicknessInput)) && parseFloat(newThicknessInput) > 0) ? '#2563eb' : 'var(--border-light)',
                    color: '#fff', fontSize: '0.82rem', fontWeight: 700,
                    cursor: (newThicknessInput.trim() && !isNaN(parseFloat(newThicknessInput)) && parseFloat(newThicknessInput) > 0) ? 'pointer' : 'not-allowed'
                  }}
                >
                  Add Thickness
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteConfirmId && (
        <Dialog
          open={true}
          onClose={(_, reason) => {
            if (reason !== 'backdropClick' && !isDeleting) {
              setDeleteConfirmId(null);
              setDeleteError('');
            }
          }}
          slotProps={{
            paper: {
              sx: {
                bgcolor: 'var(--erp-surface)',
                color: 'var(--erp-text)',
                border: '1px solid var(--erp-border)',
                borderRadius: '8px',
                backgroundImage: 'none',
                maxWidth: 440,
              },
            },
          }}
        >
          <DialogTitle sx={{ fontWeight: 700, fontSize: 16, borderBottom: '1px solid var(--erp-border)', px: 3, py: 2 }}>
            Confirm Product Removal
          </DialogTitle>
          <DialogContent sx={{ px: 3, py: 2.5 }}>
            {deleteError && (
              <Alert severity="error" sx={{ mb: 2 }}>
                {deleteError}
              </Alert>
            )}
            <Typography variant="body2" sx={{ color: 'var(--erp-text)', mt: 1 }}>
              Are you sure you want to remove this pre-order product profile from active ordering?
            </Typography>
            <Typography variant="caption" sx={{ display: 'block', mt: 1, color: 'var(--erp-text-muted)' }}>
              If this product has existing customer orders, it will be archived automatically to preserve historical order records.
            </Typography>
          </DialogContent>
          <DialogActions sx={{ px: 3, py: 2, borderTop: '1px solid var(--erp-border)', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.25 }}>
            <Button
              onClick={() => { setDeleteConfirmId(null); setDeleteError(''); }}
              disabled={isDeleting}
              sx={{
                minHeight: 40,
                border: '1px solid var(--erp-border)',
                color: 'var(--erp-text)',
                textTransform: 'none',
                fontWeight: 600,
              }}
            >
              Keep Product
            </Button>
            <Button
              onClick={handleDeleteProduct}
              color="error"
              variant="contained"
              disabled={isDeleting}
              sx={{
                minHeight: 40,
                boxShadow: 'none',
                textTransform: 'none',
                fontWeight: 600,
              }}
            >
              {isDeleting ? <CircularProgress size={16} sx={{ color: '#fff' }} /> : 'Delete Product'}
            </Button>
          </DialogActions>
        </Dialog>
      )}

      <Snackbar
        open={toast.open}
        autoHideDuration={4000}
        onClose={() => setToast(prev => ({ ...prev, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert
          onClose={() => setToast(prev => ({ ...prev, open: false }))}
          severity={toast.severity}
          variant="filled"
          sx={{ width: '100%' }}
        >
          {toast.message}
        </Alert>
      </Snackbar>

      <ProductDiscountEditModal
        open={Boolean(discountModalProduct)}
        product={discountModalProduct}
        globalDiscountPercent={globalDiscountPercent}
        saving={savingProductDiscount}
        errorMessage={discountModalError}
        onClose={handleCloseProductDiscountModal}
        onSaveProductDiscount={handleSaveSingleProductDiscount}
      />

      <RestoreArchivedProductModal
        open={Boolean(restoreTargetProduct)}
        product={restoreTargetProduct}
        isRestoring={isRestoring}
        error={restoreError}
        onClose={handleCloseRestoreArchivedModal}
        onConfirmRestore={handleConfirmRestoreArchivedProduct}
      />

      <CustomMessageDialog {...dialogState} />

    </Box>
  );
};

export default PreOrderProductsPage;
