import React, { useState, useEffect, useRef, useCallback } from 'react';
import axios from 'axios';
import { io } from 'socket.io-client';
import { getStoredAuthToken } from '../../utils/authApiHelper';
import { ErpTableRowsSkeleton } from '../../components/common/AppSkeletons';
import {
  Box,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton
} from '@mui/material';
import {
  CustomHistoryIcon as HistoryIcon,
  CustomSearchIcon as SearchIcon,
  CustomViewModuleIcon as ViewModuleIcon,
  CustomViewListIcon as ViewListIcon,
  CustomCheckCircleIcon as CheckCircleIcon,
  CustomCloseIcon as CloseIcon
} from '../../components/icons';

import {
  STANDARD_THICKNESSES,
  DECKING_THICKNESSES,
  ROOFING_COLORS,
  getColorHex
} from '../../constants/roofingSpecs';
import BulkRestockCoilsModal from '../../components/logistic/BulkRestockCoilsModal';
import ArchivedCoilsTable from '../../components/logistic/ArchivedCoilsTable';
import CoilArchiveActionModal from '../../components/logistic/CoilArchiveActionModal';
import {
  fetchArchivedCoils,
  archiveCoilMaterial,
  restoreArchivedCoilMaterial,
} from '../../services/coilArchiveApi';

const METERS_PER_ROLL = 4100;

const CoilInventoryPage = () => {
  const [coils, setCoils] = useState([]);
  const [archivedCoils, setArchivedCoils] = useState([]);
  const [summary, setSummary] = useState(null);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('inventory');
  const [viewMode, setViewMode] = useState('grouped');
  const [selectedThickness, setSelectedThickness] = useState('ALL');
  const [selectedStatus, setSelectedStatus] = useState('ALL');
  const [searchColor, setSearchColor] = useState('');

  const [deductModalOpen, setDeductModalOpen] = useState(false);
  const [selectedCoil, setSelectedCoil] = useState(null);
  const [rollsToDeduct, setRollsToDeduct] = useState('1');
  const [orderRef, setOrderRef] = useState('');
  const [deductReason, setDeductReason] = useState('');
  const [submittingAction, setSubmittingAction] = useState(false);
  const [actionError, setActionError] = useState('');

  const [restockModalOpen, setRestockModalOpen] = useState(false);
  const [rollsToRestock, setRollsToRestock] = useState('1');
  const [restockReason, setRestockReason] = useState('');
  const [bulkRestockModalOpen, setBulkRestockModalOpen] = useState(false);
  const [selectedRestockCoilIds, setSelectedRestockCoilIds] = useState([]);
  const [bulkSuccessBanner, setBulkSuccessBanner] = useState('');

  const [addModalOpen, setAddModalOpen] = useState(false);
  const [addThickness, setAddThickness] = useState('');
  const [selectedColorsToAdd, setSelectedColorsToAdd] = useState([]);
  const [initialRolls, setInitialRolls] = useState('1');
  const [minAlertRolls, setMinAlertRolls] = useState('1');
  const [submittingAdd, setSubmittingAdd] = useState(false);
  const [addError, setAddError] = useState('');
  const [addSuccessMsg, setAddSuccessMsg] = useState('');

  const [archiveModalState, setArchiveModalState] = useState({
    open: false,
    mode: 'archive',
    coil: null,
    reason: '',
    submitting: false,
    error: '',
  });

  const API_URL = import.meta.env.VITE_API_URL || '';
  const isFetchingRef = useRef(false);

  const fetchCoilData = useCallback(async (showLoadingSpinner = false) => {
    if (isFetchingRef.current) return;
    isFetchingRef.current = true;
    try {
      if (showLoadingSpinner) setLoading(true);
      const token = getStoredAuthToken();
      if (!token) return;
      const [coilsRes, archivedList, summaryRes, logsRes] = await Promise.all([
        axios.get(`${API_URL}/api/logistic/coils`, { headers: { Authorization: `Bearer ${token}` } }),
        fetchArchivedCoils(token).catch(() => []),
        axios.get(`${API_URL}/api/logistic/coils/summary`, { headers: { Authorization: `Bearer ${token}` } }),
        axios.get(`${API_URL}/api/logistic/coils/logs?limit=50`, { headers: { Authorization: `Bearer ${token}` } }),
      ]);

      if (coilsRes.data?.success) {
        setCoils((prev) => {
          const next = coilsRes.data.data || [];
          if (JSON.stringify(prev) === JSON.stringify(next)) return prev;
          return next;
        });
      }
      setArchivedCoils((prev) => {
        if (JSON.stringify(prev) === JSON.stringify(archivedList)) return prev;
        return archivedList;
      });
      if (summaryRes.data?.success) {
        setSummary((prev) => {
          const next = summaryRes.data.data;
          if (JSON.stringify(prev) === JSON.stringify(next)) return prev;
          return next;
        });
      }
      if (logsRes.data?.success) {
        setLogs((prev) => {
          const next = logsRes.data.data || [];
          if (JSON.stringify(prev) === JSON.stringify(next)) return prev;
          return next;
        });
      }
    } catch (err) {
      console.error('Failed to load coil data:', err);
    } finally {
      if (showLoadingSpinner) setLoading(false);
      isFetchingRef.current = false;
    }
  }, [API_URL]);

  useEffect(() => {
    let isMounted = true;
    fetchCoilData(true);

    const socket = io(API_URL, {
      transports: ['websocket', 'polling'],
    });

    socket.on('coil_inventory_updated', () => {
      if (isMounted) {
        fetchCoilData(false);
      }
    });

    return () => {
      isMounted = false;
      socket.disconnect();
    };
  }, [API_URL, fetchCoilData]);

  const openDeductModal = (coil) => {
    setSelectedCoil(coil);
    setRollsToDeduct('1');
    setOrderRef('');
    setDeductReason('');
    setActionError('');
    setDeductModalOpen(true);
  };

  const openRestockModal = (coil) => {
    setSelectedCoil(coil);
    setRollsToRestock('1');
    setRestockReason('');
    setActionError('');
    setRestockModalOpen(true);
  };

  const handleConfirmDeduction = async (e) => {
    e.preventDefault();
    const count = parseInt(rollsToDeduct, 10);
    if (!count || count <= 0) {
      setActionError('Please specify at least 1 coil roll to deduct.');
      return;
    }
    const currentStock = selectedCoil.coilCount ?? 0;
    if (count > currentStock) {
      setActionError(`Cannot deduct ${count} rolls. Current available stock is ${currentStock} roll(s).`);
      return;
    }

    setSubmittingAction(true);
    setActionError('');
    try {
      const token = localStorage.getItem('appToken');
      const payload = {
        coilId: selectedCoil.id,
        coilsDeducted: count,
        orderId: orderRef ? parseInt(orderRef.replace(/\D/g, ''), 10) || null : null,
        reason: deductReason || (orderRef ? `Production for ${orderRef}` : 'Manual roll-forming job deduction'),
      };

      await axios.post(`${API_URL}/api/logistic/coils/deduct`, payload, {
        headers: { Authorization: `Bearer ${token}` },
      });

      setDeductModalOpen(false);
      fetchCoilData();
    } catch (err) {
      console.error('Deduction error:', err);
      setActionError(err.response?.data?.error || 'Failed to process deduction.');
    } finally {
      setSubmittingAction(false);
    }
  };

  const handleConfirmRestock = async (e) => {
    e.preventDefault();
    const count = parseInt(rollsToRestock, 10);
    if (!count || count <= 0) {
      setActionError('Please specify at least 1 coil roll to restock.');
      return;
    }

    setSubmittingAction(true);
    setActionError('');
    try {
      const token = localStorage.getItem('appToken');
      const payload = {
        coilId: selectedCoil.id,
        coilsAdded: count,
        reason: restockReason || 'Coil shipment delivery replenishment',
      };

      await axios.post(`${API_URL}/api/logistic/coils/restock`, payload, {
        headers: { Authorization: `Bearer ${token}` },
      });

      setRestockModalOpen(false);
      fetchCoilData();
    } catch (err) {
      console.error('Restock error:', err);
      setActionError(err.response?.data?.error || 'Failed to process restock.');
    } finally {
      setSubmittingAction(false);
    }
  };

  const allThicknesses = React.useMemo(() => {
    const fromCoils = coils.map((c) => c.thickness);
    const combined = Array.from(new Set([...STANDARD_THICKNESSES, ...fromCoils])).filter(Boolean);
    return combined.sort((a, b) => (parseFloat(a) || 0) - (parseFloat(b) || 0));
  }, [coils]);

  const normalizedAddThickness = React.useMemo(() => {
    if (!addThickness || !addThickness.trim()) return '';
    const trimmed = addThickness.trim();
    return trimmed.toLowerCase().endsWith('mm') ? trimmed : `${trimmed}mm`;
  }, [addThickness]);

  const existingColorsForAddThickness = React.useMemo(() => {
    if (!normalizedAddThickness) return [];
    return [...coils, ...archivedCoils]
      .filter((c) => c.thickness.toLowerCase() === normalizedAddThickness.toLowerCase())
      .map((c) => c.color);
  }, [coils, archivedCoils, normalizedAddThickness]);

  const archivedColorsForAddThickness = React.useMemo(() => {
    if (!normalizedAddThickness) return [];
    return archivedCoils
      .filter((c) => c.thickness.toLowerCase() === normalizedAddThickness.toLowerCase())
      .map((c) => c.color);
  }, [archivedCoils, normalizedAddThickness]);

  const openArchiveModal = (coil) => {
    setArchiveModalState({
      open: true,
      mode: 'archive',
      coil,
      reason: '',
      submitting: false,
      error: '',
    });
  };

  const openRestoreModal = (coil) => {
    setArchiveModalState({
      open: true,
      mode: 'restore',
      coil,
      reason: '',
      submitting: false,
      error: '',
    });
  };

  const handleCloseArchiveModal = () => {
    setArchiveModalState((prev) => ({
      ...prev,
      open: false,
      coil: null,
      reason: '',
      error: '',
    }));
  };

  const handleConfirmArchiveAction = async (event) => {
    event.preventDefault();
    const { coil, mode, reason } = archiveModalState;
    if (!coil?.id) return;

    setArchiveModalState((prev) => ({ ...prev, submitting: true, error: '' }));
    try {
      const token = getStoredAuthToken();
      const response =
        mode === 'restore'
          ? await restoreArchivedCoilMaterial(coil.id, reason, token)
          : await archiveCoilMaterial(coil.id, reason, token);

      setSelectedRestockCoilIds((prev) => prev.filter((id) => id !== coil.id));
      handleCloseArchiveModal();
      setBulkSuccessBanner(
        response?.message ||
          (mode === 'restore'
            ? `${coil.thickness} ${coil.color} restored to active inventory.`
            : `${coil.thickness} ${coil.color} archived successfully.`)
      );
      await fetchCoilData();
      setTimeout(() => setBulkSuccessBanner(''), 5000);
    } catch (err) {
      setArchiveModalState((prev) => ({
        ...prev,
        submitting: false,
        error:
          err.response?.data?.error ||
          err.response?.data?.message ||
          `Failed to ${mode === 'restore' ? 'restore' : 'archive'} coil material.`,
      }));
    }
  };

  const openAddModal = (presetThickness = '') => {
    setAddThickness(presetThickness);
    setSelectedColorsToAdd([]);
    setInitialRolls('1');
    setMinAlertRolls('1');
    setAddError('');
    setAddSuccessMsg('');
    setAddModalOpen(true);
  };

  const toggleColorSelection = (colorName) => {
    if (existingColorsForAddThickness.includes(colorName)) return;
    setSelectedColorsToAdd((prev) =>
      prev.includes(colorName) ? prev.filter((c) => c !== colorName) : [...prev, colorName]
    );
  };

  const handleSelectAllAvailableColors = () => {
    const available = ROOFING_COLORS
      .map((c) => c.name)
      .filter((name) => !existingColorsForAddThickness.includes(name));
    setSelectedColorsToAdd(available);
  };

  const handleClearColorSelection = () => {
    setSelectedColorsToAdd([]);
  };

  const handleToggleCoilForBulkRestock = (coilId) => {
    setSelectedRestockCoilIds((prev) =>
      prev.includes(coilId) ? prev.filter((id) => id !== coilId) : [...prev, coilId]
    );
  };

  const handleToggleAllVisibleForBulkRestock = () => {
    const visibleIds = filteredCoils.map((c) => c.id);
    if (visibleIds.length === 0) return;
    const allVisibleSelected = visibleIds.every((id) => selectedRestockCoilIds.includes(id));
    if (allVisibleSelected) {
      setSelectedRestockCoilIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
    } else {
      setSelectedRestockCoilIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  };

  const handleOpenBulkRestockModal = () => {
    setBulkRestockModalOpen(true);
  };

  const handleBulkRestockSuccess = (message) => {
    setBulkRestockModalOpen(false);
    setSelectedRestockCoilIds([]);
    setBulkSuccessBanner(message || 'Selected coils restocked successfully.');
    fetchCoilData();
    setTimeout(() => setBulkSuccessBanner(''), 5000);
  };

  const handleConfirmAddCoil = async (e) => {
    e.preventDefault();
    if (!normalizedAddThickness) {
      setAddError('Please specify a valid thickness gauge (ex. 0.70mm).');
      return;
    }
    if (selectedColorsToAdd.length === 0) {
      setAddError('Please select at least one color from the 14 available official colors.');
      return;
    }

    setSubmittingAdd(true);
    setAddError('');
    setAddSuccessMsg('');
    try {
      const token = localStorage.getItem('appToken');
      const payload = {
        thickness: normalizedAddThickness,
        colors: selectedColorsToAdd,
        coilCount: parseInt(initialRolls, 10) || 1,
        minAlertCount: parseInt(minAlertRolls, 10) || 1,
      };

      const res = await axios.post(`${API_URL}/api/logistic/coils`, payload, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.data?.success) {
        setAddSuccessMsg(res.data.message || 'Coil specification successfully added!');
        setTimeout(() => {
          setAddModalOpen(false);
          fetchCoilData();
        }, 600);
      }
    } catch (err) {
      console.error('Failed to add coil specification:', err);
      setAddError(err.response?.data?.error || 'Failed to add coil specification.');
    } finally {
      setSubmittingAdd(false);
    }
  };

  const filteredCoils = coils.filter((c) => {
    const matchesThickness = selectedThickness === 'ALL' || c.thickness === selectedThickness;
    const matchesStatus = selectedStatus === 'ALL' || c.status.toLowerCase() === selectedStatus.toLowerCase();
    const matchesColor = searchColor === '' || c.color.toLowerCase().includes(searchColor.toLowerCase());
    return matchesThickness && matchesStatus && matchesColor;
  });

  const getStatusBadgeStyle = (status) => {
    if (status === 'Out of Stock') {
      return {
        bg: 'var(--erp-danger-soft)',
        color: 'var(--erp-danger)',
        dot: 'var(--erp-danger)',
      };
    }
    if (status === 'Low Stock') {
      return {
        bg: 'var(--erp-warning-soft)',
        color: 'var(--erp-warning)',
        dot: 'var(--erp-warning)',
      };
    }
    return {
      bg: 'var(--erp-success-soft)',
      color: 'var(--erp-success)',
      dot: 'var(--erp-success)',
    };
  };

  const renderRollPips = (count) => {
    const pips = [];
    const maxPips = Math.min(count, 5);
    for (let i = 0; i < maxPips; i++) {
      pips.push(
        <span
          key={i}
          style={{
            display: 'inline-block',
            width: 7,
            height: 7,
            borderRadius: '50%',
            background: count > 1 ? 'var(--erp-success)' : (count === 1 ? 'var(--erp-warning)' : 'var(--erp-danger)'),
            marginRight: 3,
          }}
        />
      );
    }
    if (count > 5) {
      pips.push(
        <span key="plus" className="erp-mono" style={{ fontSize: 11, color: 'var(--erp-text-muted)', fontWeight: 700 }}>
          +{count - 5}
        </span>
      );
    }
    return pips;
  };

  const heavyGaugeRolls =
    (summary?.thicknessCounts?.['0.40mm'] || 0) +
    (summary?.thicknessCounts?.['0.50mm'] || 0) +
    (summary?.thicknessCounts?.['0.60mm'] || 0);

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 2 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <h1 style={{ margin: 0, fontSize: 20, fontWeight: 700, letterSpacing: '-0.02em', color: 'var(--erp-text)' }}>
              Raw Material Coil Inventory
            </h1>
            <span
              style={{
                display: 'inline-flex',
                padding: '2px 8px',
                borderRadius: 4,
                background: 'var(--erp-accent-soft)',
                border: '1px solid var(--erp-accent-border)',
                color: 'var(--erp-accent-text)',
                fontSize: 11,
                fontWeight: 600,
              }}
            >
              Physical Roll Count Tracking
            </span>
          </div>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--erp-text-muted)' }}>
            Track physical master coil rolls per thickness gauge across 14 finishes (1 Roll = 4,100 linear meters).
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="erp-btn-secondary"
            onClick={handleOpenBulkRestockModal}
          >
            {selectedRestockCoilIds.length > 0
              ? `Bulk Restock Coils (${selectedRestockCoilIds.length})`
              : 'Bulk Restock Coils'}
          </button>
          <button
            type="button"
            className="erp-btn-primary"
            onClick={() => openAddModal()}
          >
            Add Coil / Thickness
          </button>
        </div>
      </Box>

      {/* Open 4-column inventory summary strip */}
      <Box
        className="erp-kpi-strip"
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', lg: 'repeat(4, 1fr)' },
        }}
      >
        <Box sx={{ py: '16px', pl: 0, pr: { xs: 0, sm: '20px' }, borderBottom: { xs: '1px solid var(--erp-border)', lg: 'none' }, borderRight: { sm: '1px solid var(--erp-border)' } }}>
          <div style={{ fontSize: 11, color: 'var(--erp-text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 600 }}>
            Total Warehouse Coils
          </div>
          <div className="erp-tabular" style={{ fontSize: 22, fontWeight: 700, color: 'var(--erp-text)', marginTop: 6 }}>
            {summary?.totalRolls ?? 0} <span style={{ fontSize: 13, color: 'var(--erp-text-muted)', fontWeight: 500 }}>Rolls</span>
          </div>
          <div className="erp-tabular" style={{ fontSize: 12, color: 'var(--erp-success)', marginTop: 6 }}>
            ~{((summary?.totalRolls ?? 0) * METERS_PER_ROLL).toLocaleString()} linear meters
          </div>
        </Box>

        <Box sx={{ py: '16px', pl: { xs: 0, sm: '20px' }, pr: { xs: 0, lg: '20px' }, borderBottom: { xs: '1px solid var(--erp-border)', lg: 'none' }, borderRight: { lg: '1px solid var(--erp-border)' } }}>
          <div style={{ fontSize: 11, color: 'var(--erp-text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 600 }}>
            0.35mm Gauge Rolls
          </div>
          <div className="erp-tabular" style={{ fontSize: 22, fontWeight: 700, color: 'var(--erp-accent-text)', marginTop: 6 }}>
            {summary?.thicknessCounts?.['0.35mm'] ?? 0} <span style={{ fontSize: 13, color: 'var(--erp-text-muted)', fontWeight: 500 }}>Rolls</span>
          </div>
          <div className="erp-tabular" style={{ fontSize: 12, color: 'var(--erp-text-muted)', marginTop: 6 }}>
            ~{((summary?.thicknessCounts?.['0.35mm'] ?? 0) * METERS_PER_ROLL).toLocaleString()} linear meters
          </div>
        </Box>

        <Box sx={{ py: '16px', pl: { xs: 0, lg: '20px' }, pr: { xs: 0, sm: '20px' }, borderBottom: { xs: '1px solid var(--erp-border)', sm: 'none' }, borderRight: { sm: '1px solid var(--erp-border)' } }}>
          <div style={{ fontSize: 11, color: 'var(--erp-text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 600 }}>
            0.40mm – 0.60mm Rolls
          </div>
          <div className="erp-tabular" style={{ fontSize: 22, fontWeight: 700, color: 'var(--erp-text)', marginTop: 6 }}>
            {heavyGaugeRolls} <span style={{ fontSize: 13, color: 'var(--erp-text-muted)', fontWeight: 500 }}>Rolls</span>
          </div>
          <div className="erp-tabular" style={{ fontSize: 12, color: 'var(--erp-text-muted)', marginTop: 6 }}>
            ~{(heavyGaugeRolls * METERS_PER_ROLL).toLocaleString()} linear meters
          </div>
        </Box>

        <Box sx={{ py: '16px', pl: { xs: 0, sm: '20px' }, pr: 0 }}>
          <div style={{ fontSize: 11, color: 'var(--erp-text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 600 }}>
            Stock Health Status
          </div>
          <div className="erp-tabular" style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginTop: 6 }}>
            <span style={{ fontSize: 22, fontWeight: 700, color: 'var(--erp-success)' }}>
              {summary?.optimalCount || 0}
            </span>
            <span style={{ fontSize: 12.5, color: 'var(--erp-text-muted)' }}>
              Optimal (≥2 rolls)
            </span>
          </div>
          <div style={{ fontSize: 12, color: (summary?.lowCount || summary?.criticalCount) ? 'var(--erp-warning)' : 'var(--erp-success)', marginTop: 6 }}>
            {summary?.criticalCount || 0} Out of Stock · {summary?.lowCount || 0} Low Stock
          </div>
        </Box>
      </Box>

      {/* Main bottom-bordered tabs */}
      <div style={{ display: 'flex', gap: 4, borderBottom: '1px solid var(--erp-border)' }}>
        <button
          type="button"
          onClick={() => setActiveTab('inventory')}
          style={{
            padding: '10px 14px',
            background: 'none',
            border: 'none',
            fontSize: 13,
            fontWeight: activeTab === 'inventory' ? 600 : 500,
            color: activeTab === 'inventory' ? 'var(--erp-accent-text)' : 'var(--erp-text-muted)',
            borderBottom: activeTab === 'inventory' ? '2px solid var(--erp-accent)' : '2px solid transparent',
            cursor: 'pointer',
            marginBottom: -1,
          }}
        >
          Coil Rolls by Gauge ({coils.length} Finishes)
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('archived')}
          style={{
            padding: '10px 14px',
            background: 'none',
            border: 'none',
            fontSize: 13,
            fontWeight: activeTab === 'archived' ? 600 : 500,
            color: activeTab === 'archived' ? 'var(--erp-accent-text)' : 'var(--erp-text-muted)',
            borderBottom: activeTab === 'archived' ? '2px solid var(--erp-accent)' : '2px solid transparent',
            cursor: 'pointer',
            marginBottom: -1,
          }}
        >
          Archived Coils ({summary?.archivedCount ?? archivedCoils.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('logs')}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            padding: '10px 14px',
            background: 'none',
            border: 'none',
            fontSize: 13,
            fontWeight: activeTab === 'logs' ? 600 : 500,
            color: activeTab === 'logs' ? 'var(--erp-accent-text)' : 'var(--erp-text-muted)',
            borderBottom: activeTab === 'logs' ? '2px solid var(--erp-accent)' : '2px solid transparent',
            cursor: 'pointer',
            marginBottom: -1,
          }}
        >
          <HistoryIcon sx={{ fontSize: 16 }} />
          <span>Coil Allocation &amp; Restock Logs ({logs.length})</span>
        </button>
      </div>

      {activeTab === 'inventory' && (
        <>
          {bulkSuccessBanner && (
            <div style={{ padding: '10px 14px', borderRadius: 6, background: 'var(--erp-success-soft)', color: 'var(--erp-success)', fontSize: 13, fontWeight: 600 }}>
              {bulkSuccessBanner}
            </div>
          )}

          {selectedRestockCoilIds.length > 0 && (
            <div
              className="erp-section"
              style={{
                padding: '10px 14px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 10,
                background: 'var(--erp-accent-soft)',
                borderBottom: '1px solid var(--erp-accent-border)',
              }}
            >
              <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--erp-accent-text)' }}>
                {selectedRestockCoilIds.length} coil finish(es) selected for bulk restock
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <button
                  type="button"
                  className="erp-btn-secondary"
                  onClick={() => setSelectedRestockCoilIds([])}
                  style={{ height: 32, padding: '0 12px', fontSize: 12 }}
                >
                  Clear Selection
                </button>
                <button
                  type="button"
                  className="erp-btn-primary"
                  onClick={handleOpenBulkRestockModal}
                  style={{ height: 32, padding: '0 14px', fontSize: 12 }}
                >
                  Restock Selected Coils ({selectedRestockCoilIds.length})
                </button>
              </div>
            </div>
          )}

          {/* Filter controls row */}
          <div
            className="erp-section"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 12,
              paddingBottom: 14,
              borderBottom: '1px solid var(--erp-border)',
            }}
          >
            <div style={{ position: 'relative', width: 260, maxWidth: '100%' }}>
              <SearchIcon sx={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--erp-text-muted)', fontSize: 17, pointerEvents: 'none' }} />
              <input
                id="coil-inventory-search"
                name="coilSearch"
                type="text"
                aria-label="Search steel coil finish or color name"
                placeholder="Search finish / color name..."
                value={searchColor}
                onChange={(e) => setSearchColor(e.target.value)}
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

            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => setSelectedThickness('ALL')}
                style={{
                  height: 32,
                  padding: '0 10px',
                  borderRadius: 4,
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                  border: selectedThickness === 'ALL' ? '1px solid var(--erp-accent)' : '1px solid var(--erp-border)',
                  background: selectedThickness === 'ALL' ? 'var(--erp-accent-soft)' : 'var(--erp-surface)',
                  color: selectedThickness === 'ALL' ? 'var(--erp-accent-text)' : 'var(--erp-text-muted)',
                }}
              >
                ALL ({summary?.totalRolls ?? 0})
              </button>
              {allThicknesses.map((th) => {
                const count = summary?.thicknessCounts?.[th] ?? 0;
                const isSelected = selectedThickness === th;
                return (
                  <button
                    key={th}
                    type="button"
                    onClick={() => setSelectedThickness(th)}
                    style={{
                      height: 32,
                      padding: '0 10px',
                      borderRadius: 4,
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: 'pointer',
                      border: isSelected ? '1px solid var(--erp-accent)' : '1px solid var(--erp-border)',
                      background: isSelected ? 'var(--erp-accent-soft)' : 'var(--erp-surface)',
                      color: isSelected ? 'var(--erp-accent-text)' : 'var(--erp-text-muted)',
                    }}
                  >
                    {th} ({count})
                  </button>
                );
              })}

              <div style={{ display: 'flex', border: '1px solid var(--erp-border)', borderRadius: 4, overflow: 'hidden', marginLeft: 4 }}>
                {['ALL', 'Optimal', 'Low Stock', 'Out of Stock'].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setSelectedStatus(st)}
                    style={{
                      height: 30,
                      padding: '0 9px',
                      border: 'none',
                      borderRight: '1px solid var(--erp-border)',
                      background: selectedStatus === st ? 'var(--erp-surface-muted)' : 'var(--erp-surface)',
                      color: selectedStatus === st ? 'var(--erp-text)' : 'var(--erp-text-muted)',
                      fontSize: 11.5,
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    {st}
                  </button>
                ))}
              </div>

              <div style={{ display: 'flex', border: '1px solid var(--erp-border)', borderRadius: 4, overflow: 'hidden' }}>
                <button
                  type="button"
                  onClick={() => setViewMode('grouped')}
                  title="Grouped by Thickness Gauge"
                  aria-label="Grouped view"
                  style={{
                    height: 30,
                    padding: '0 8px',
                    background: viewMode === 'grouped' ? 'var(--erp-accent-soft)' : 'var(--erp-surface)',
                    border: 'none',
                    color: viewMode === 'grouped' ? 'var(--erp-accent-text)' : 'var(--erp-text-muted)',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                  }}
                >
                  <ViewModuleIcon sx={{ fontSize: 16 }} />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('table')}
                  title="Flat Master Table"
                  aria-label="Table view"
                  style={{
                    height: 30,
                    padding: '0 8px',
                    background: viewMode === 'table' ? 'var(--erp-accent-soft)' : 'var(--erp-surface)',
                    border: 'none',
                    color: viewMode === 'table' ? 'var(--erp-accent-text)' : 'var(--erp-text-muted)',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                  }}
                >
                  <ViewListIcon sx={{ fontSize: 16 }} />
                </button>
              </div>
            </div>
          </div>

          {loading ? (
            <div className="erp-section" style={{ padding: '12px 0' }}>
              <ErpTableRowsSkeleton rows={6} columns={5} />
            </div>
          ) : filteredCoils.length === 0 ? (
            <div className="erp-section" style={{ padding: '48px 16px', textAlign: 'center', color: 'var(--erp-text-muted)', fontSize: 13, borderBottom: '1px solid var(--erp-border)' }}>
              No coils matched the selected filter criteria.
            </div>
          ) : viewMode === 'grouped' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
              {(selectedThickness === 'ALL' ? allThicknesses : [selectedThickness])
                .map((th) => ({ th, groupCoils: filteredCoils.filter((c) => c.thickness === th) }))
                .filter((group) => group.groupCoils.length > 0)
                .map(({ th, groupCoils }, groupIdx) => {
                  const totalGaugeRolls = groupCoils.reduce((sum, c) => sum + (c.coilCount ?? 0), 0);

                  return (
                    <section
                      key={th}
                      className="erp-section"
                      style={{
                        borderTop: groupIdx > 0 ? '1px solid var(--erp-border)' : 'none',
                        paddingTop: groupIdx > 0 ? 16 : 0,
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, paddingBottom: 12, borderBottom: '1px solid var(--erp-border)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <span className="erp-mono" style={{ display: 'inline-flex', padding: '3px 9px', borderRadius: 4, background: 'var(--erp-accent-soft)', color: 'var(--erp-accent-text)', fontWeight: 700, fontSize: 12.5 }}>
                            {th} Gauge
                          </span>
                          <span style={{ fontWeight: 700, fontSize: 15, color: 'var(--erp-text)' }}>
                            {th} Master Coil Stock
                          </span>
                          <span style={{ fontSize: 12, color: 'var(--erp-text-muted)' }}>
                            ({groupCoils.length} finishes)
                          </span>
                        </div>

                        <div className="erp-tabular" style={{ fontSize: 13, color: 'var(--erp-text-muted)' }}>
                          Total in Stock: <strong style={{ color: 'var(--erp-text)' }}>{totalGaugeRolls} Rolls</strong>
                        </div>
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(270px, 1fr))', columnGap: 24, rowGap: 0 }}>
                        {groupCoils.map((coil) => {
                          const hex = getColorHex(coil.color);
                          const badge = getStatusBadgeStyle(coil.status);
                          const count = coil.coilCount ?? 0;
                          const isSelectedForBulk = selectedRestockCoilIds.includes(coil.id);

                          return (
                            <div
                              key={coil.id}
                              style={{
                                background: isSelectedForBulk ? 'var(--erp-accent-soft)' : 'transparent',
                                borderBottom: '1px solid var(--erp-border)',
                                padding: '16px 8px',
                                display: 'flex',
                                flexDirection: 'column',
                                justifyContent: 'space-between',
                                gap: 12,
                              }}
                            >
                            <div>
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 10 }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                                  <input
                                    id={`coil-card-select-${coil.id}`}
                                    name={`coil-select-${coil.id}`}
                                    type="checkbox"
                                    checked={isSelectedForBulk}
                                    onChange={() => handleToggleCoilForBulkRestock(coil.id)}
                                    aria-label={`Select ${coil.color} ${coil.thickness} for bulk restock`}
                                    style={{ width: 15, height: 15, cursor: 'pointer', accentColor: 'var(--erp-accent)' }}
                                  />
                                  <div style={{ width: 18, height: 18, borderRadius: '50%', background: hex, border: '1px solid rgba(15, 23, 42, 0.25)', flexShrink: 0 }} />
                                  <div>
                                    <div style={{ fontWeight: 600, fontSize: 13.5, color: 'var(--erp-text)' }}>{coil.color}</div>
                                    <div className="erp-mono" style={{ fontSize: 11, color: 'var(--erp-text-muted)' }}>{coil.thickness} Gauge</div>
                                  </div>
                                </div>

                                <span
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: 4,
                                    padding: '2px 7px',
                                    borderRadius: 4,
                                    fontSize: 11,
                                    fontWeight: 600,
                                    background: badge.bg,
                                    color: badge.color,
                                  }}
                                >
                                  {coil.status}
                                </span>
                              </div>

                              <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
                                <div style={{ fontSize: 11, color: 'var(--erp-text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600 }}>
                                  Roll Count
                                </div>
                                <div className="erp-tabular" style={{ display: 'flex', alignItems: 'baseline', gap: 4 }}>
                                  <span style={{ fontSize: 18, fontWeight: 700, color: count === 0 ? 'var(--erp-danger)' : (count === 1 ? 'var(--erp-warning)' : 'var(--erp-success)') }}>
                                    {count}
                                  </span>
                                  <span style={{ fontSize: 12, color: 'var(--erp-text-muted)' }}>
                                    {count === 1 ? 'Roll' : 'Rolls'}
                                  </span>
                                </div>
                              </div>

                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 6 }}>
                                <div>{renderRollPips(count)}</div>
                                <span className="erp-tabular" style={{ fontSize: 11.5, color: 'var(--erp-text-muted)' }}>
                                  {(coil.availableMeters != null ? Number(coil.availableMeters) : count * METERS_PER_ROLL).toLocaleString(undefined, { maximumFractionDigits: 2 })} m
                                </span>
                              </div>
                            </div>

                            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, paddingTop: 4 }}>
                              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                                <button
                                  type="button"
                                  onClick={() => openDeductModal(coil)}
                                  disabled={count <= 0}
                                  className="erp-btn-secondary"
                                  style={{ height: 32, fontSize: 12, color: count <= 0 ? 'var(--erp-text-muted)' : 'var(--erp-danger)' }}
                                >
                                  Deduct
                                </button>

                                <button
                                  type="button"
                                  onClick={() => openRestockModal(coil)}
                                  className="erp-btn-primary"
                                  style={{ height: 32, fontSize: 12 }}
                                >
                                  Restock
                                </button>
                              </div>
                              <button
                                type="button"
                                onClick={() => openArchiveModal(coil)}
                                className="erp-btn-secondary"
                                style={{ height: 30, fontSize: 11.5, width: '100%' }}
                              >
                                Archive Coil
                              </button>
                            </div>
                          </div>
                        );
                      })}
                      </div>
                    </section>
                  );
                })}
            </div>
          ) : (
            <div className="erp-ledger">
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: 13 }}>
                <thead>
                  <tr style={{ background: 'transparent', borderBottom: '1px solid var(--erp-border)' }}>
                    <th style={{ padding: '10px 12px 10px 16px', width: 34 }}>
                      <input
                        id="coil-select-all-visible"
                        name="coilSelectAllVisible"
                        type="checkbox"
                        checked={filteredCoils.length > 0 && filteredCoils.every((c) => selectedRestockCoilIds.includes(c.id))}
                        onChange={handleToggleAllVisibleForBulkRestock}
                        aria-label="Select all visible coils for bulk restock"
                        style={{ width: 15, height: 15, cursor: 'pointer', accentColor: 'var(--erp-accent)' }}
                      />
                    </th>
                    <th style={{ padding: '10px 16px 10px 4px', fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--erp-text-muted)' }}>Color Finish (14 Standard)</th>
                    <th style={{ padding: '10px 14px', fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--erp-text-muted)' }}>Thickness</th>
                    <th style={{ padding: '10px 14px', fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--erp-text-muted)' }}>Coil Count &amp; Meters</th>
                    <th style={{ padding: '10px 14px', fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--erp-text-muted)' }}>Status</th>
                    <th style={{ padding: '10px 16px', fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--erp-text-muted)', textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCoils.map((coil) => {
                    const hex = getColorHex(coil.color);
                    const badge = getStatusBadgeStyle(coil.status);
                    const count = coil.coilCount ?? 0;
                    const isSelectedForBulk = selectedRestockCoilIds.includes(coil.id);

                    return (
                      <tr key={coil.id} style={{ borderBottom: '1px solid var(--erp-border)', background: isSelectedForBulk ? 'var(--erp-accent-soft)' : 'transparent' }}>
                        <td style={{ padding: '12px 12px 12px 16px' }}>
                          <input
                            id={`coil-row-select-${coil.id}`}
                            name={`coil-select-${coil.id}`}
                            type="checkbox"
                            checked={isSelectedForBulk}
                            onChange={() => handleToggleCoilForBulkRestock(coil.id)}
                            aria-label={`Select ${coil.color} ${coil.thickness} for bulk restock`}
                            style={{ width: 15, height: 15, cursor: 'pointer', accentColor: 'var(--erp-accent)' }}
                          />
                        </td>
                        <td style={{ padding: '12px 16px 12px 4px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <div style={{ width: 18, height: 18, borderRadius: '50%', background: hex, border: '1px solid rgba(15, 23, 42, 0.25)', flexShrink: 0 }} />
                            <div>
                              <div style={{ fontWeight: 600, color: 'var(--erp-text)' }}>{coil.color}</div>
                              <div style={{ fontSize: 11, color: 'var(--erp-text-muted)' }}>Master Steel Roll</div>
                            </div>
                          </div>
                        </td>

                        <td style={{ padding: '12px 14px' }}>
                          <span className="erp-mono" style={{ display: 'inline-flex', padding: '2px 8px', borderRadius: 4, background: 'var(--erp-accent-soft)', color: 'var(--erp-accent-text)', fontWeight: 600, fontSize: 12 }}>
                            {coil.thickness}
                          </span>
                        </td>

                        <td style={{ padding: '12px 14px' }}>
                          <div className="erp-tabular" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <span style={{ fontWeight: 700, fontSize: 14, color: count === 0 ? 'var(--erp-danger)' : (count === 1 ? 'var(--erp-warning)' : 'var(--erp-text)') }}>
                              {count}
                            </span>
                            <span style={{ fontSize: 12, color: 'var(--erp-text-muted)' }}>
                              {count === 1 ? 'Roll' : 'Rolls'} ({(coil.availableMeters != null ? Number(coil.availableMeters) : count * METERS_PER_ROLL).toLocaleString(undefined, { maximumFractionDigits: 2 })} m)
                            </span>
                          </div>
                          <div style={{ marginTop: 4 }}>{renderRollPips(count)}</div>
                        </td>

                        <td style={{ padding: '12px 14px' }}>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '2px 8px', borderRadius: 4, fontSize: 11.5, fontWeight: 600, background: badge.bg, color: badge.color }}>
                            {coil.status}
                          </span>
                        </td>

                        <td style={{ padding: '12px 16px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                            <button
                              type="button"
                              onClick={() => openDeductModal(coil)}
                              disabled={count <= 0}
                              className="erp-btn-secondary"
                              style={{ height: 32, padding: '0 10px', fontSize: 12, color: count <= 0 ? 'var(--erp-text-muted)' : 'var(--erp-danger)' }}
                            >
                              Deduct
                            </button>

                            <button
                              type="button"
                              onClick={() => openRestockModal(coil)}
                              className="erp-btn-primary"
                              style={{ height: 32, padding: '0 10px', fontSize: 12 }}
                            >
                              Restock
                            </button>

                            <button
                              type="button"
                              onClick={() => openArchiveModal(coil)}
                              className="erp-btn-secondary"
                              style={{ height: 32, padding: '0 10px', fontSize: 12 }}
                            >
                              Archive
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
        </>
      )}

      {activeTab === 'archived' && (
        <>
          {bulkSuccessBanner && (
            <div style={{ padding: '10px 14px', borderRadius: 6, background: 'var(--erp-success-soft)', color: 'var(--erp-success)', fontSize: 13, fontWeight: 600 }}>
              {bulkSuccessBanner}
            </div>
          )}
          <ArchivedCoilsTable
            archivedCoils={archivedCoils}
            loading={loading}
            onRequestRestoreCoil={openRestoreModal}
          />
        </>
      )}

      {activeTab === 'logs' && (
        <div className="erp-section">
          {logs.length === 0 ? (
            <div style={{ padding: '48px 16px', textAlign: 'center', color: 'var(--erp-text-muted)', fontSize: 13, borderBottom: '1px solid var(--erp-border)' }}>
              No coil deductions or restocks logged yet.
            </div>
          ) : (
            <div className="erp-ledger">
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: 13 }}>
                <thead>
                  <tr style={{ background: 'transparent', borderBottom: '1px solid var(--erp-border)' }}>
                    <th style={{ padding: '10px 16px', fontSize: 11, color: 'var(--erp-text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>Timestamp</th>
                    <th style={{ padding: '10px 14px', fontSize: 11, color: 'var(--erp-text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>Coil Finish &amp; Gauge</th>
                    <th style={{ padding: '10px 14px', fontSize: 11, color: 'var(--erp-text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>Action</th>
                    <th style={{ padding: '10px 14px', fontSize: 11, color: 'var(--erp-text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>Quantity</th>
                    <th style={{ padding: '10px 14px', fontSize: 11, color: 'var(--erp-text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>Remaining Balance</th>
                    <th style={{ padding: '10px 16px', fontSize: 11, color: 'var(--erp-text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>Job / Reference</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((log) => {
                    const isDeduction = log.actionType === 'deduction';
                    const isArchive = log.actionType === 'archive';
                    const isRestore = log.actionType === 'restore';
                    const isStatusChange = isArchive || isRestore;
                    const rollDelta = Math.abs(Number(log.coilsDeducted) || 0);
                    const meterDelta = Math.abs(Number(log.metersDeducted) || 0);
                    const isMeterOnlyChange = meterDelta > 0 && rollDelta === 0;
                    const displayMeters = meterDelta > 0 ? meterDelta : rollDelta * METERS_PER_ROLL;
                    const remainingRolls = log.remainingCount ?? 0;
                    const remainingMeters =
                      log.remainingMeters != null && Number(log.remainingMeters) >= 0
                        ? Number(log.remainingMeters)
                        : remainingRolls * METERS_PER_ROLL;
                    const badgeLabel = isArchive
                      ? 'Archived'
                      : isRestore
                        ? 'Restored'
                        : isDeduction
                          ? 'Deduction'
                          : 'Restock';
                    const badgeBg = isArchive
                      ? 'var(--erp-warning-soft)'
                      : isRestore
                        ? 'var(--erp-accent-soft)'
                        : isDeduction
                          ? 'var(--erp-danger-soft)'
                          : 'var(--erp-success-soft)';
                    const badgeColor = isArchive
                      ? 'var(--erp-warning)'
                      : isRestore
                        ? 'var(--erp-accent-text)'
                        : isDeduction
                          ? 'var(--erp-danger)'
                          : 'var(--erp-success)';

                    return (
                      <tr key={log.id} style={{ borderBottom: '1px solid var(--erp-border)' }}>
                        <td className="erp-tabular" style={{ padding: '12px 16px', color: 'var(--erp-text-muted)', fontSize: 12 }}>
                          {new Date(log.createdAt).toLocaleString()}
                        </td>
                        <td style={{ padding: '12px 14px', fontWeight: 600, color: 'var(--erp-text)' }}>
                          {log.coil?.thickness} {log.coil?.color}
                        </td>
                        <td style={{ padding: '12px 14px' }}>
                          <span
                            style={{
                              padding: '2px 8px',
                              borderRadius: 4,
                              fontSize: 11.5,
                              fontWeight: 600,
                              background: badgeBg,
                              color: badgeColor,
                            }}
                          >
                            {badgeLabel}
                          </span>
                        </td>
                        <td className="erp-tabular" style={{ padding: '12px 14px', fontWeight: 700, color: isStatusChange ? 'var(--erp-text-muted)' : isDeduction ? 'var(--erp-danger)' : 'var(--erp-success)' }}>
                          {isStatusChange ? (
                            <div style={{ fontWeight: 500, fontSize: 12 }}>
                              {isArchive ? 'Stock frozen' : 'Stock restored'}
                            </div>
                          ) : isMeterOnlyChange ? (
                            <div>{isDeduction ? '-' : '+'}{displayMeters.toLocaleString(undefined, { maximumFractionDigits: 2 })} m</div>
                          ) : (
                            <>
                              <div>{isDeduction ? `-${rollDelta} roll${rollDelta > 1 ? 's' : ''}` : `+${rollDelta} roll${rollDelta > 1 ? 's' : ''}`}</div>
                              <div style={{ fontSize: 11, color: 'var(--erp-text-muted)', fontWeight: 500 }}>
                                {isDeduction ? '-' : '+'}{displayMeters.toLocaleString(undefined, { maximumFractionDigits: 2 })} m
                              </div>
                            </>
                          )}
                        </td>
                        <td className="erp-tabular" style={{ padding: '12px 14px', color: 'var(--erp-text)', fontWeight: 600 }}>
                          <div>{remainingMeters.toLocaleString(undefined, { maximumFractionDigits: 2 })} m</div>
                          <div style={{ fontSize: 11, color: 'var(--erp-text-muted)', fontWeight: 500 }}>
                            {remainingRolls} {remainingRolls === 1 ? 'roll' : 'rolls'}
                          </div>
                        </td>
                        <td style={{ padding: '12px 16px', color: 'var(--erp-text-muted)', fontSize: 12.5 }}>
                          {log.reason || '—'}
                          {log.order && ` (Order #${log.order.id})`}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Deduct Roll Dialog */}
      {deductModalOpen && selectedCoil && (
        <Dialog
          open={true}
          onClose={(_, reason) => {
            if (!submittingAction && reason !== 'backdropClick') setDeductModalOpen(false);
          }}
          maxWidth="sm"
          fullWidth
          slotProps={{ paper: { sx: { bgcolor: 'var(--erp-surface)', color: 'var(--erp-text)', border: '1px solid var(--erp-border)', borderRadius: '8px', backgroundImage: 'none' } } }}
        >
          <DialogTitle sx={{ fontWeight: 700, display: 'flex', justifyContent: 'space-between', alignItems: 'center', py: 2, px: 3, borderBottom: '1px solid var(--erp-border)' }}>
            <span>Deduct Steel Coil Roll</span>
            <IconButton size="small" onClick={() => !submittingAction && setDeductModalOpen(false)} aria-label="Close deduct dialog">
              <CloseIcon sx={{ fontSize: 18, color: 'var(--erp-text-muted)' }} />
            </IconButton>
          </DialogTitle>
          <form onSubmit={handleConfirmDeduction}>
            <DialogContent sx={{ p: 3, display: 'flex', flexDirection: 'column', gap: 2 }}>
              {actionError && (
                <div style={{ padding: '10px 14px', borderRadius: 6, background: 'var(--erp-danger-soft)', color: 'var(--erp-danger)', fontSize: 13 }}>
                  {actionError}
                </div>
              )}

              <div style={{ background: 'var(--erp-subtle)', padding: '12px 14px', borderRadius: 6, border: '1px solid var(--erp-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{ width: 20, height: 20, borderRadius: '50%', background: getColorHex(selectedCoil.color), border: '1px solid rgba(15, 23, 42, 0.25)' }} />
                  <div>
                    <div style={{ fontSize: 11, color: 'var(--erp-text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>Target Finish</div>
                    <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--erp-text)' }}>
                      {selectedCoil.thickness} · {selectedCoil.color}
                    </div>
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: 11, color: 'var(--erp-text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>Current Stock</div>
                  <div className="erp-tabular" style={{ fontWeight: 700, fontSize: 16, color: (selectedCoil.coilCount ?? 0) === 0 ? 'var(--erp-danger)' : 'var(--erp-success)' }}>
                    {selectedCoil.coilCount ?? 0} {(selectedCoil.coilCount ?? 0) === 1 ? 'Roll' : 'Rolls'}
                  </div>
                </div>
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                  <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--erp-text-muted)' }}>
                    Coil Rolls to Deduct *
                  </label>
                  <span style={{ fontSize: 11.5, color: 'var(--erp-text-muted)' }}>
                    1 Roll = 4,100 linear meters
                  </span>
                </div>
                <input
                  type="number"
                  step="1"
                  min="1"
                  max={selectedCoil.coilCount ?? 1}
                  required
                  placeholder="1"
                  value={rollsToDeduct}
                  onChange={(e) => setRollsToDeduct(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '9px 12px',
                    borderRadius: 6,
                    background: 'var(--erp-surface)',
                    border: '1px solid var(--erp-border)',
                    color: 'var(--erp-text)',
                    fontSize: 14,
                    outline: 'none',
                    boxSizing: 'border-box',
                  }}
                />
                {rollsToDeduct && !isNaN(parseInt(rollsToDeduct, 10)) && (
                  <div className="erp-tabular" style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 4, fontSize: 12, color: 'var(--erp-text-muted)', marginTop: 6 }}>
                    <span>
                      Deducting: <strong>{parseInt(rollsToDeduct, 10)} Roll(s)</strong> ({(parseInt(rollsToDeduct, 10) * METERS_PER_ROLL).toLocaleString()} m)
                    </span>
                    <span>
                      Remaining:{' '}
                      <strong style={{ color: (selectedCoil.coilCount - parseInt(rollsToDeduct, 10)) <= 0 ? 'var(--erp-danger)' : 'var(--erp-success)' }}>
                        {Math.max(0, (selectedCoil.coilCount ?? 0) - parseInt(rollsToDeduct, 10))} Roll(s)
                      </strong>
                    </span>
                  </div>
                )}
              </div>

              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--erp-text-muted)', display: 'block', marginBottom: 4 }}>
                  Order Reference (Optional)
                </label>
                <input
                  type="text"
                  placeholder="ex. ORD-0084"
                  value={orderRef}
                  onChange={(e) => setOrderRef(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '9px 12px',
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

              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--erp-text-muted)', display: 'block', marginBottom: 4 }}>
                  Reason / Production Notes
                </label>
                <input
                  type="text"
                  placeholder="Mounted on roll-forming line for custom sheets"
                  value={deductReason}
                  onChange={(e) => setDeductReason(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '9px 12px',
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
            </DialogContent>
            <DialogActions sx={{ px: 3, py: 2, borderTop: '1px solid var(--erp-border)', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.25 }}>
              <button type="button" className="erp-btn-secondary" onClick={() => setDeductModalOpen(false)} style={{ minHeight: 40, width: '100%' }}>
                Keep Current Stock
              </button>
              <button
                type="submit"
                disabled={submittingAction}
                style={{
                  minHeight: 40,
                  width: '100%',
                  borderRadius: 6,
                  border: 'none',
                  background: '#dc2626',
                  color: '#ffffff',
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: submittingAction ? 'not-allowed' : 'pointer',
                }}
              >
                {submittingAction ? 'Deducting...' : 'Confirm Roll Deduction'}
              </button>
            </DialogActions>
          </form>
        </Dialog>
      )}

      {/* Restock Rolls Dialog */}
      {restockModalOpen && selectedCoil && (
        <Dialog
          open={true}
          onClose={(_, reason) => {
            if (!submittingAction && reason !== 'backdropClick') setRestockModalOpen(false);
          }}
          maxWidth="sm"
          fullWidth
          slotProps={{ paper: { sx: { bgcolor: 'var(--erp-surface)', color: 'var(--erp-text)', border: '1px solid var(--erp-border)', borderRadius: '8px', backgroundImage: 'none' } } }}
        >
          <DialogTitle sx={{ fontWeight: 700, display: 'flex', justifyContent: 'space-between', alignItems: 'center', py: 2, px: 3, borderBottom: '1px solid var(--erp-border)' }}>
            <span>Restock Steel Coil Rolls</span>
            <IconButton size="small" onClick={() => !submittingAction && setRestockModalOpen(false)} aria-label="Close restock dialog">
              <CloseIcon sx={{ fontSize: 18, color: 'var(--erp-text-muted)' }} />
            </IconButton>
          </DialogTitle>
          <form onSubmit={handleConfirmRestock}>
            <DialogContent sx={{ p: 3, display: 'flex', flexDirection: 'column', gap: 2 }}>
              {actionError && (
                <div style={{ padding: '10px 14px', borderRadius: 6, background: 'var(--erp-danger-soft)', color: 'var(--erp-danger)', fontSize: 13 }}>
                  {actionError}
                </div>
              )}

              <div style={{ background: 'var(--erp-subtle)', padding: '12px 14px', borderRadius: 6, border: '1px solid var(--erp-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{ width: 20, height: 20, borderRadius: '50%', background: getColorHex(selectedCoil.color), border: '1px solid rgba(15, 23, 42, 0.25)' }} />
                  <div>
                    <div style={{ fontSize: 11, color: 'var(--erp-text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>Target Finish</div>
                    <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--erp-text)' }}>
                      {selectedCoil.thickness} · {selectedCoil.color}
                    </div>
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: 11, color: 'var(--erp-text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>Current Stock</div>
                  <div className="erp-tabular" style={{ fontWeight: 700, fontSize: 16, color: 'var(--erp-success)' }}>
                    {selectedCoil.coilCount ?? 0} {(selectedCoil.coilCount ?? 0) === 1 ? 'Roll' : 'Rolls'}
                  </div>
                </div>
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                  <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--erp-text-muted)' }}>
                    Coil Rolls to Add *
                  </label>
                  <span style={{ fontSize: 11.5, color: 'var(--erp-text-muted)' }}>
                    1 Roll = 4,100 linear meters
                  </span>
                </div>
                <input
                  type="number"
                  step="1"
                  min="1"
                  required
                  placeholder="2"
                  value={rollsToRestock}
                  onChange={(e) => setRollsToRestock(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '9px 12px',
                    borderRadius: 6,
                    background: 'var(--erp-surface)',
                    border: '1px solid var(--erp-border)',
                    color: 'var(--erp-text)',
                    fontSize: 14,
                    outline: 'none',
                    boxSizing: 'border-box',
                  }}
                />
                {rollsToRestock && !isNaN(parseInt(rollsToRestock, 10)) && (
                  <div className="erp-tabular" style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 4, fontSize: 12, color: 'var(--erp-text-muted)', marginTop: 6 }}>
                    <span>
                      Adding: <strong>{parseInt(rollsToRestock, 10)} Roll(s)</strong> ({(parseInt(rollsToRestock, 10) * METERS_PER_ROLL).toLocaleString()} m)
                    </span>
                    <span>
                      New Stock:{' '}
                      <strong style={{ color: 'var(--erp-success)' }}>
                        {(selectedCoil.coilCount ?? 0) + parseInt(rollsToRestock, 10)} Roll(s)
                      </strong>
                    </span>
                  </div>
                )}
              </div>

              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--erp-text-muted)', display: 'block', marginBottom: 4 }}>
                  Supplier / Shipment Batch Reference
                </label>
                <input
                  type="text"
                  placeholder="ex. Shipment batch #CS-2026-10"
                  value={restockReason}
                  onChange={(e) => setRestockReason(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '9px 12px',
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
            </DialogContent>
            <DialogActions sx={{ px: 3, py: 2, borderTop: '1px solid var(--erp-border)', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.25 }}>
              <button type="button" className="erp-btn-secondary" onClick={() => setRestockModalOpen(false)} style={{ minHeight: 40, width: '100%' }}>
                Discard Restock
              </button>
              <button type="submit" className="erp-btn-primary" disabled={submittingAction} style={{ minHeight: 40, width: '100%' }}>
                {submittingAction ? 'Updating Stock...' : 'Confirm Coil Restock'}
              </button>
            </DialogActions>
          </form>
        </Dialog>
      )}

      {/* Bulk Restock Coils Dialog */}
      <BulkRestockCoilsModal
        open={bulkRestockModalOpen}
        coils={coils}
        initialSelectedIds={selectedRestockCoilIds}
        onClose={() => setBulkRestockModalOpen(false)}
        onSuccess={handleBulkRestockSuccess}
      />

      {/* Add Coil / Thickness Dialog */}
      {addModalOpen && (
        <Dialog
          open={true}
          onClose={(_, reason) => {
            if (!submittingAdd && reason !== 'backdropClick') setAddModalOpen(false);
          }}
          maxWidth="md"
          fullWidth
          slotProps={{ paper: { sx: { bgcolor: 'var(--erp-surface)', color: 'var(--erp-text)', border: '1px solid var(--erp-border)', borderRadius: '8px', backgroundImage: 'none' } } }}
        >
          <DialogTitle sx={{ fontWeight: 700, display: 'flex', justifyContent: 'space-between', alignItems: 'center', py: 2, px: 3, borderBottom: '1px solid var(--erp-border)' }}>
            <span>Add Coil Inventory / Thickness Specification</span>
            <IconButton size="small" onClick={() => !submittingAdd && setAddModalOpen(false)} aria-label="Close add coil modal">
              <CloseIcon sx={{ fontSize: 18, color: 'var(--erp-text-muted)' }} />
            </IconButton>
          </DialogTitle>
          <form onSubmit={handleConfirmAddCoil}>
            <DialogContent sx={{ p: 3, display: 'flex', flexDirection: 'column', gap: 2.5, maxHeight: '72vh' }}>
              {addError && (
                <div style={{ padding: '10px 14px', borderRadius: 6, background: 'var(--erp-danger-soft)', color: 'var(--erp-danger)', fontSize: 13 }}>
                  {addError}
                </div>
              )}
              {addSuccessMsg && (
                <div style={{ padding: '10px 14px', borderRadius: 6, background: 'var(--erp-success-soft)', color: 'var(--erp-success)', fontSize: 13 }}>
                  {addSuccessMsg}
                </div>
              )}

              <div>
                <label style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--erp-text)', display: 'block', marginBottom: 6 }}>
                  Coil Thickness / Gauge *
                </label>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                  <input
                    type="text"
                    required
                    placeholder="ex. 0.70mm or 0.75"
                    value={addThickness}
                    onChange={(e) => setAddThickness(e.target.value)}
                    style={{
                      flex: 1,
                      minWidth: 180,
                      padding: '9px 12px',
                      borderRadius: 6,
                      background: 'var(--erp-subtle)',
                      border: '1px solid var(--erp-border)',
                      color: 'var(--erp-text)',
                      fontSize: 14,
                      fontWeight: 600,
                      outline: 'none',
                      boxSizing: 'border-box',
                    }}
                  />
                  {normalizedAddThickness && (
                    <div
                      style={{
                        padding: '6px 12px',
                        borderRadius: 4,
                        fontSize: 12,
                        fontWeight: 600,
                        background: existingColorsForAddThickness.length > 0 ? 'var(--erp-accent-soft)' : 'var(--erp-success-soft)',
                        color: existingColorsForAddThickness.length > 0 ? 'var(--erp-accent-text)' : 'var(--erp-success)',
                      }}
                    >
                      {existingColorsForAddThickness.length > 0
                        ? `Existing Gauge (${existingColorsForAddThickness.length}/14 colors registered)`
                        : 'New Gauge (Will be added)'}
                    </div>
                  )}
                </div>

                <div style={{ marginTop: 10 }}>
                  <div style={{ fontSize: 11.5, color: 'var(--erp-text-muted)', marginBottom: 6, fontWeight: 600 }}>
                    Standard &amp; Heavy Decking Presets:
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {[...STANDARD_THICKNESSES, ...DECKING_THICKNESSES].map((gauge) => {
                      const isSelected = normalizedAddThickness.toLowerCase() === gauge.toLowerCase();
                      const existingInStock = coils.some((c) => c.thickness.toLowerCase() === gauge.toLowerCase());
                      return (
                        <button
                          key={gauge}
                          type="button"
                          onClick={() => setAddThickness(gauge)}
                          style={{
                            padding: '4px 10px',
                            borderRadius: 4,
                            fontSize: 12,
                            fontWeight: 600,
                            border: isSelected ? '1px solid var(--erp-accent)' : '1px solid var(--erp-border)',
                            background: isSelected ? 'var(--erp-accent-soft)' : 'var(--erp-subtle)',
                            color: isSelected ? 'var(--erp-accent-text)' : 'var(--erp-text-secondary)',
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                          }}
                        >
                          {gauge}
                          {existingInStock && (
                            <span style={{ fontSize: 10.5, color: 'var(--erp-text-muted)' }}>· in stock</span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, flexWrap: 'wrap', gap: 8 }}>
                  <div>
                    <label style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--erp-text)', display: 'block' }}>
                      Choose Roofing Color(s) to Add * ({selectedColorsToAdd.length} of 14 selected)
                    </label>
                    <span style={{ fontSize: 11.5, color: 'var(--erp-text-muted)' }}>
                      Colors already registered for {normalizedAddThickness || 'this thickness'} cannot be duplicated.
                    </span>
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      type="button"
                      onClick={handleSelectAllAvailableColors}
                      disabled={!normalizedAddThickness}
                      className="erp-btn-secondary"
                      style={{ height: 30, padding: '0 10px', fontSize: 12 }}
                    >
                      Select All Available
                    </button>
                    <button
                      type="button"
                      onClick={handleClearColorSelection}
                      disabled={selectedColorsToAdd.length === 0}
                      className="erp-btn-secondary"
                      style={{ height: 30, padding: '0 10px', fontSize: 12 }}
                    >
                      Clear
                    </button>
                  </div>
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
                    gap: 8,
                    padding: 8,
                    background: 'var(--erp-subtle)',
                    borderRadius: 6,
                    border: '1px solid var(--erp-border)',
                    maxHeight: 260,
                    overflowY: 'auto',
                  }}
                >
                  {ROOFING_COLORS.map((colorItem) => {
                    const alreadyExists = existingColorsForAddThickness.some(
                      (c) => c.toLowerCase() === colorItem.name.toLowerCase()
                    );
                    const isArchivedMatch = archivedColorsForAddThickness.some(
                      (c) => c.toLowerCase() === colorItem.name.toLowerCase()
                    );
                    const isSelected = selectedColorsToAdd.includes(colorItem.name);

                    return (
                      <div
                        key={colorItem.name}
                        onClick={() => toggleColorSelection(colorItem.name)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 10,
                          padding: '8px 10px',
                          borderRadius: 4,
                          background: isSelected ? 'var(--erp-accent-soft)' : 'var(--erp-surface)',
                          border: isSelected ? '1px solid var(--erp-accent)' : '1px solid var(--erp-border)',
                          cursor: alreadyExists ? 'not-allowed' : 'pointer',
                          opacity: alreadyExists ? 0.48 : 1,
                        }}
                        title={
                          isArchivedMatch
                            ? `${colorItem.name} is archived for ${normalizedAddThickness}. Restore it from the Archived Coils tab.`
                            : alreadyExists
                              ? `${colorItem.name} is already registered for ${normalizedAddThickness}`
                              : colorItem.name
                        }
                      >
                        <div
                          style={{
                            width: 18,
                            height: 18,
                            borderRadius: '50%',
                            background: colorItem.hex,
                            border: `1.5px solid ${colorItem.border || 'rgba(15, 23, 42, 0.2)'}`,
                            flexShrink: 0,
                          }}
                        />
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontSize: 12.5, fontWeight: isSelected ? 600 : 500, color: 'var(--erp-text)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {colorItem.name}
                          </div>
                          <div style={{ fontSize: 11, color: alreadyExists ? 'var(--erp-warning)' : 'var(--erp-text-muted)' }}>
                            {isArchivedMatch
                              ? 'Archived (restore)'
                              : alreadyExists
                                ? 'Already in stock'
                                : (isSelected ? 'Selected' : 'Click to select')}
                          </div>
                        </div>
                        {isSelected && (
                          <CheckCircleIcon sx={{ fontSize: 16, color: 'var(--erp-accent-text)', flexShrink: 0 }} />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--erp-text-muted)', display: 'block', marginBottom: 4 }}>
                    Initial Rolls per Color * (1 Roll = 4,100m)
                  </label>
                  <input
                    type="number"
                    step="1"
                    min="0"
                    required
                    value={initialRolls}
                    onChange={(e) => setInitialRolls(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '9px 12px',
                      borderRadius: 6,
                      background: 'var(--erp-subtle)',
                      border: '1px solid var(--erp-border)',
                      color: 'var(--erp-text)',
                      fontSize: 13.5,
                      outline: 'none',
                      boxSizing: 'border-box',
                    }}
                  />
                  <span className="erp-tabular" style={{ fontSize: 11.5, color: 'var(--erp-text-muted)' }}>
                    Total new rolls: {(parseInt(initialRolls, 10) || 0) * selectedColorsToAdd.length}
                  </span>
                </div>

                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--erp-text-muted)', display: 'block', marginBottom: 4 }}>
                    Low-Stock Alert Threshold *
                  </label>
                  <input
                    type="number"
                    step="1"
                    min="1"
                    required
                    value={minAlertRolls}
                    onChange={(e) => setMinAlertRolls(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '9px 12px',
                      borderRadius: 6,
                      background: 'var(--erp-subtle)',
                      border: '1px solid var(--erp-border)',
                      color: 'var(--erp-text)',
                      fontSize: 13.5,
                      outline: 'none',
                      boxSizing: 'border-box',
                    }}
                  />
                  <span style={{ fontSize: 11.5, color: 'var(--erp-text-muted)' }}>
                    Triggers warning when rolls &le; threshold
                  </span>
                </div>
              </div>
            </DialogContent>
            <DialogActions sx={{ px: 3, py: 2, borderTop: '1px solid var(--erp-border)', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
              <div style={{ fontSize: 12, color: 'var(--erp-text-muted)' }}>
                {selectedColorsToAdd.length > 0 && normalizedAddThickness
                  ? `Adding ${selectedColorsToAdd.length} coil finish(es) at ${normalizedAddThickness}`
                  : 'Select thickness and colors to proceed'}
              </div>
              <button
                type="submit"
                className="erp-btn-primary"
                disabled={submittingAdd || !normalizedAddThickness || selectedColorsToAdd.length === 0}
                style={{ minHeight: 38, minWidth: 160 }}
              >
                {submittingAdd ? 'Adding Coils...' : `Add ${selectedColorsToAdd.length > 0 ? selectedColorsToAdd.length : ''} Coil(s)`}
              </button>
            </DialogActions>
          </form>
        </Dialog>
      )}

      <CoilArchiveActionModal
        open={archiveModalState.open}
        mode={archiveModalState.mode}
        coil={archiveModalState.coil}
        reason={archiveModalState.reason}
        submitting={archiveModalState.submitting}
        error={archiveModalState.error}
        onChangeReason={(val) => setArchiveModalState((prev) => ({ ...prev, reason: val }))}
        onClose={handleCloseArchiveModal}
        onConfirmAction={handleConfirmArchiveAction}
      />
    </Box>
  );
};

export default CoilInventoryPage;
