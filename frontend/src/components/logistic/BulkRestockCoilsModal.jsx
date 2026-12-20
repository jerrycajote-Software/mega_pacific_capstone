import React, { useEffect, useMemo, useRef, useState } from 'react';
import axios from 'axios';
import { Dialog, DialogActions, DialogContent, DialogTitle, IconButton } from '@mui/material';
import { CustomCloseIcon as CloseIcon, CustomSearchIcon as SearchIcon } from '../icons';
import { getColorHex } from '../../constants/roofingSpecs';
import { getStoredAuthToken } from '../../utils/authApiHelper';

const METERS_PER_ROLL = 4100;

const inputBaseStyle = {
  padding: '8px 11px',
  borderRadius: 6,
  background: 'var(--erp-surface)',
  border: '1px solid var(--erp-border)',
  color: 'var(--erp-text)',
  fontSize: 13,
  outline: 'none',
  boxSizing: 'border-box',
};

// Modal allowing Logistics staff to restock multiple coil finishes in a single shipment batch
const BulkRestockCoilsModal = ({ open, coils = [], initialSelectedIds = [], onClose, onSuccess }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('NEEDS_RESTOCK');
  const [thicknessFilter, setThicknessFilter] = useState('ALL');
  const [quantityMode, setQuantityMode] = useState('uniform');
  const [uniformRolls, setUniformRolls] = useState('1');
  const [selectedQuantities, setSelectedQuantities] = useState({});
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const wasOpenRef = useRef(false);

  // Initialize selections and filters only when the modal opens so live inventory updates do not clear edits
  useEffect(() => {
    if (!open) {
      wasOpenRef.current = false;
      return;
    }
    if (wasOpenRef.current) return;
    wasOpenRef.current = true;

    const preselected = {};
    for (const id of initialSelectedIds) {
      if (coils.some((c) => c.id === id)) {
        preselected[id] = '1';
      }
    }
    setSelectedQuantities(preselected);
    setStatusFilter(initialSelectedIds.length > 0 ? 'ALL' : 'NEEDS_RESTOCK');
    setThicknessFilter('ALL');
    setSearchTerm('');
    setQuantityMode('uniform');
    setUniformRolls('1');
    setReason('');
    setErrorMessage('');
  }, [open, initialSelectedIds, coils]);

  const thicknesses = useMemo(() => {
    return Array.from(new Set(coils.map((c) => c.thickness).filter(Boolean))).sort(
      (a, b) => (parseFloat(a) || 0) - (parseFloat(b) || 0)
    );
  }, [coils]);

  const visibleCoils = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    return coils.filter((coil) => {
      const matchesThickness = thicknessFilter === 'ALL' || coil.thickness === thicknessFilter;
      const matchesStatus =
        statusFilter === 'ALL' ||
        (statusFilter === 'NEEDS_RESTOCK' && (coil.status === 'Out of Stock' || coil.status === 'Low Stock')) ||
        (statusFilter === 'Out of Stock' && coil.status === 'Out of Stock');
      const matchesSearch =
        !query ||
        (coil.color || '').toLowerCase().includes(query) ||
        (coil.thickness || '').toLowerCase().includes(query);
      return matchesThickness && matchesStatus && matchesSearch;
    });
  }, [coils, searchTerm, statusFilter, thicknessFilter]);

  const selectedIds = useMemo(
    () => Object.keys(selectedQuantities).map((id) => parseInt(id, 10)).filter((id) => !isNaN(id)),
    [selectedQuantities]
  );

  const parsedUniformRolls = Math.max(0, parseInt(uniformRolls, 10) || 0);

  const batchSummary = useMemo(() => {
    let totalRolls = 0;
    for (const id of selectedIds) {
      const count = quantityMode === 'uniform'
        ? parsedUniformRolls
        : Math.max(0, parseInt(selectedQuantities[id], 10) || 0);
      totalRolls += count;
    }
    return {
      finishCount: selectedIds.length,
      totalRolls,
      totalMeters: totalRolls * METERS_PER_ROLL,
    };
  }, [selectedIds, quantityMode, parsedUniformRolls, selectedQuantities]);

  const handleToggleCoilSelection = (coilId) => {
    setErrorMessage('');
    setSelectedQuantities((prev) => {
      const next = { ...prev };
      if (next[coilId] !== undefined) {
        delete next[coilId];
      } else {
        next[coilId] = uniformRolls && parseInt(uniformRolls, 10) > 0 ? uniformRolls : '1';
      }
      return next;
    });
  };

  const handleSelectLowAndCriticalCoils = () => {
    setErrorMessage('');
    const next = {};
    for (const coil of coils) {
      if (coil.status === 'Out of Stock' || coil.status === 'Low Stock') {
        next[coil.id] = selectedQuantities[coil.id] || uniformRolls || '1';
      }
    }
    setSelectedQuantities(next);
  };

  const handleSelectAllVisibleCoils = () => {
    setErrorMessage('');
    setSelectedQuantities((prev) => {
      const next = { ...prev };
      for (const coil of visibleCoils) {
        if (next[coil.id] === undefined) {
          next[coil.id] = uniformRolls && parseInt(uniformRolls, 10) > 0 ? uniformRolls : '1';
        }
      }
      return next;
    });
  };

  const handleClearSelection = () => {
    setErrorMessage('');
    setSelectedQuantities({});
  };

  const handleChangeCustomRollCount = (coilId, value) => {
    setErrorMessage('');
    setSelectedQuantities((prev) => ({ ...prev, [coilId]: value }));
  };

  const handleConfirmBulkRestock = async (event) => {
    event.preventDefault();
    if (selectedIds.length === 0) {
      setErrorMessage('Please select at least one coil finish to restock.');
      return;
    }

    const items = [];
    for (const coilId of selectedIds) {
      const count = quantityMode === 'uniform' ? parsedUniformRolls : parseInt(selectedQuantities[coilId], 10);
      if (!count || count <= 0) {
        setErrorMessage('Every selected coil must have at least 1 roll to add.');
        return;
      }
      items.push({ coilId, coilsAdded: count });
    }

    setSubmitting(true);
    setErrorMessage('');
    try {
      const API_URL = import.meta.env.VITE_API_URL || '';
      const token = getStoredAuthToken();
      const res = await axios.post(
        `${API_URL}/api/logistic/coils/restock/bulk`,
        {
          items,
          reason: reason.trim() || 'Bulk coil shipment delivery replenishment',
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (onSuccess) onSuccess(res.data?.message || 'Coils restocked successfully.');
    } catch (err) {
      console.error('Bulk restock error:', err);
      setErrorMessage(err.response?.data?.error || 'Failed to restock the selected coils. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!open) return null;

  return (
    <Dialog
      open={true}
      onClose={(_e, closeReason) => {
        if (!submitting && closeReason !== 'backdropClick') onClose();
      }}
      maxWidth="md"
      fullWidth
      slotProps={{
        paper: {
          sx: {
            bgcolor: 'var(--erp-surface)',
            color: 'var(--erp-text)',
            border: '1px solid var(--erp-border)',
            borderRadius: '8px',
            backgroundImage: 'none',
          },
        },
      }}
    >
      <DialogTitle sx={{ fontWeight: 700, display: 'flex', justifyContent: 'space-between', alignItems: 'center', py: 2, px: 3, borderBottom: '1px solid var(--erp-border)' }}>
        <span>Bulk Restock Steel Coils</span>
        <IconButton size="small" onClick={() => !submitting && onClose()} aria-label="Close bulk restock modal">
          <CloseIcon sx={{ fontSize: 18, color: 'var(--erp-text-muted)' }} />
        </IconButton>
      </DialogTitle>

      <form onSubmit={handleConfirmBulkRestock}>
        <DialogContent sx={{ p: 3, display: 'flex', flexDirection: 'column', gap: 2, maxHeight: '72vh' }}>
          {errorMessage && (
            <div style={{ padding: '10px 12px', borderRadius: 6, background: 'var(--erp-danger-soft)', color: 'var(--erp-danger)', fontSize: 13 }}>
              {errorMessage}
            </div>
          )}

          {/* Quantity Mode & Roll Input */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'flex-end', justifyContent: 'space-between', padding: 12, borderRadius: 6, background: 'var(--erp-subtle)', border: '1px solid var(--erp-border)' }}>
            <div>
              <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--erp-text-muted)', marginBottom: 6 }}>
                Restock Quantity Mode
              </div>
              <div style={{ display: 'inline-flex', border: '1px solid var(--erp-border)', borderRadius: 5, overflow: 'hidden' }}>
                {[
                  { key: 'uniform', label: 'Same Rolls for All' },
                  { key: 'custom', label: 'Custom Rolls per Coil' },
                ].map((mode) => (
                  <button
                    key={mode.key}
                    type="button"
                    onClick={() => setQuantityMode(mode.key)}
                    style={{
                      height: 32,
                      padding: '0 12px',
                      border: 'none',
                      background: quantityMode === mode.key ? 'var(--erp-accent-soft)' : 'var(--erp-surface)',
                      color: quantityMode === mode.key ? 'var(--erp-accent-text)' : 'var(--erp-text-muted)',
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>
            </div>

            {quantityMode === 'uniform' ? (
              <div style={{ minWidth: 210 }}>
                <label htmlFor="bulk-restock-uniform-rolls" style={{ display: 'block', fontSize: 12, fontWeight: 600, color: 'var(--erp-text-muted)', marginBottom: 4 }}>
                  Rolls to Add per Selected Coil *
                </label>
                <input
                  id="bulk-restock-uniform-rolls"
                  name="uniformRolls"
                  type="number"
                  min="1"
                  step="1"
                  value={uniformRolls}
                  onChange={(e) => setUniformRolls(e.target.value)}
                  style={{ ...inputBaseStyle, width: '100%', fontWeight: 600 }}
                />
              </div>
            ) : (
              <div style={{ fontSize: 12, color: 'var(--erp-text-muted)' }}>
                Enter custom roll counts on each selected finish below (1 Roll = 4,100 m).
              </div>
            )}
          </div>

          {/* Search, Filter & Quick Selection Bar */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', flex: 1 }}>
              <div style={{ position: 'relative', width: 210, maxWidth: '100%' }}>
                <SearchIcon sx={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)', color: 'var(--erp-text-muted)', fontSize: 16, pointerEvents: 'none' }} />
                <input
                  id="bulk-restock-search"
                  name="bulkRestockSearch"
                  type="text"
                  aria-label="Search coils by color or gauge"
                  placeholder="Search color or gauge..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  style={{ ...inputBaseStyle, width: '100%', height: 32, paddingLeft: 30 }}
                />
              </div>

              <select
                id="bulk-restock-status-filter"
                name="statusFilter"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label="Filter coils by stock health"
                style={{ ...inputBaseStyle, height: 32, padding: '0 10px' }}
              >
                <option value="NEEDS_RESTOCK">Low &amp; Out of Stock</option>
                <option value="Out of Stock">Out of Stock Only</option>
                <option value="ALL">All Coil Finishes</option>
              </select>

              <select
                id="bulk-restock-thickness-filter"
                name="thicknessFilter"
                value={thicknessFilter}
                onChange={(e) => setThicknessFilter(e.target.value)}
                aria-label="Filter coils by thickness gauge"
                style={{ ...inputBaseStyle, height: 32, padding: '0 10px' }}
              >
                <option value="ALL">All Gauges</option>
                {thicknesses.map((th) => (
                  <option key={th} value={th}>{th}</option>
                ))}
              </select>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              <button type="button" className="erp-btn-secondary" onClick={handleSelectLowAndCriticalCoils} style={{ height: 30, padding: '0 10px', fontSize: 11.5 }}>
                Select Low &amp; Out of Stock
              </button>
              <button type="button" className="erp-btn-secondary" onClick={handleSelectAllVisibleCoils} disabled={visibleCoils.length === 0} style={{ height: 30, padding: '0 10px', fontSize: 11.5 }}>
                Select Visible
              </button>
              <button type="button" className="erp-btn-secondary" onClick={handleClearSelection} disabled={selectedIds.length === 0} style={{ height: 30, padding: '0 10px', fontSize: 11.5 }}>
                Clear Selection
              </button>
            </div>
          </div>

          {/* Multi-Select Coil Checklist */}
          <div style={{ border: '1px solid var(--erp-border)', borderRadius: 6, background: 'var(--erp-subtle)', maxHeight: 260, overflowY: 'auto' }}>
            {visibleCoils.length === 0 ? (
              <div style={{ padding: 24, textAlign: 'center', fontSize: 13, color: 'var(--erp-text-muted)' }}>
                No coil finishes match the current filter. Try switching to All Coil Finishes.
              </div>
            ) : (
              visibleCoils.map((coil, idx) => {
                const isSelected = selectedQuantities[coil.id] !== undefined;
                const currentRolls = Number(coil.coilCount ?? 0);
                const addCount = quantityMode === 'uniform'
                  ? parsedUniformRolls
                  : Math.max(0, parseInt(selectedQuantities[coil.id], 10) || 0);
                const badgeColor =
                  coil.status === 'Out of Stock' ? 'var(--erp-danger)' : coil.status === 'Low Stock' ? 'var(--erp-warning)' : 'var(--erp-success)';

                return (
                  <div
                    key={coil.id}
                    onClick={() => handleToggleCoilSelection(coil.id)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      padding: '9px 12px',
                      borderBottom: idx < visibleCoils.length - 1 ? '1px solid var(--erp-border)' : 'none',
                      background: isSelected ? 'var(--erp-accent-soft)' : 'transparent',
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onClick={(e) => e.stopPropagation()}
                        onChange={() => handleToggleCoilSelection(coil.id)}
                        aria-label={`Select ${coil.color} ${coil.thickness}`}
                        style={{ width: 15, height: 15, cursor: 'pointer', accentColor: 'var(--erp-accent)' }}
                      />
                      <span style={{ width: 14, height: 14, borderRadius: '50%', background: getColorHex(coil.color), border: '1px solid rgba(15, 23, 42, 0.25)', flexShrink: 0 }} />
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--erp-text)' }}>
                          {coil.color} · <span className="erp-mono" style={{ color: 'var(--erp-text-muted)', fontSize: 12 }}>{coil.thickness}</span>
                        </div>
                        <div className="erp-tabular" style={{ fontSize: 11.5, color: 'var(--erp-text-muted)' }}>
                          Current: {currentRolls} {currentRolls === 1 ? 'roll' : 'rolls'} · <span style={{ color: badgeColor, fontWeight: 600 }}>{coil.status}</span>
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }} onClick={(e) => e.stopPropagation()}>
                      {isSelected && quantityMode === 'custom' && (
                        <input
                          type="number"
                          min="1"
                          step="1"
                          value={selectedQuantities[coil.id]}
                          onChange={(e) => handleChangeCustomRollCount(coil.id, e.target.value)}
                          aria-label={`Rolls to add for ${coil.color} ${coil.thickness}`}
                          style={{ ...inputBaseStyle, width: 72, padding: '5px 8px', textAlign: 'center', fontWeight: 700 }}
                        />
                      )}
                      {isSelected && (
                        <span className="erp-tabular" style={{ fontSize: 12, fontWeight: 700, color: 'var(--erp-success)' }}>
                          +{addCount} (New: {currentRolls + addCount})
                        </span>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Shipment Batch Reference & Summary */}
          <div>
            <label htmlFor="bulk-restock-reason" style={{ fontSize: 12, fontWeight: 600, color: 'var(--erp-text-muted)', display: 'block', marginBottom: 4 }}>
              Supplier / Shipment Batch Reference
            </label>
            <input
              id="bulk-restock-reason"
              name="bulkRestockReason"
              type="text"
              placeholder="ex. Shipment batch #CS-2026-10"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              style={{ ...inputBaseStyle, width: '100%' }}
            />
          </div>

          <div className="erp-tabular" style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, padding: '9px 12px', borderRadius: 6, background: 'var(--erp-subtle)', border: '1px solid var(--erp-border)', fontSize: 12.5 }}>
            <span>
              Selected: <strong>{batchSummary.finishCount} finish(es)</strong>
            </span>
            <span>
              Adding: <strong style={{ color: 'var(--erp-success)' }}>+{batchSummary.totalRolls} Roll(s)</strong> ({batchSummary.totalMeters.toLocaleString()} m)
            </span>
          </div>
        </DialogContent>

        <DialogActions sx={{ px: 3, py: 2, borderTop: '1px solid var(--erp-border)', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.25 }}>
          <button type="button" className="erp-btn-secondary" onClick={onClose} disabled={submitting} style={{ minHeight: 40, width: '100%' }}>
            Discard Bulk Restock
          </button>
          <button type="submit" className="erp-btn-primary" disabled={submitting || batchSummary.finishCount === 0} style={{ minHeight: 40, width: '100%' }}>
            {submitting ? 'Updating Stock...' : 'Confirm Bulk Restock'}
          </button>
        </DialogActions>
      </form>
    </Dialog>
  );
};

export default BulkRestockCoilsModal;
