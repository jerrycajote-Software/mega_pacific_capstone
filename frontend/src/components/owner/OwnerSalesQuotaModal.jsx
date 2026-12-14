import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import CircularProgress from '@mui/material/CircularProgress';
import { CustomCloseIcon as CloseIcon } from '../icons';
import { getStoredAuthToken } from '../../utils/authApiHelper';

const PERIOD_OPTIONS = [
  { value: 'monthly', label: 'Monthly Target' },
  { value: 'weekly', label: 'Weekly Target' },
  { value: 'daily', label: 'Daily Target' }
];

const inputStyle = {
  width: '100%',
  padding: '9px 12px',
  borderRadius: 6,
  border: '1px solid var(--erp-border)',
  background: 'var(--erp-canvas)',
  color: 'var(--erp-text)',
  fontSize: 13.5,
  boxSizing: 'border-box',
  outline: 'none',
};

const OwnerSalesQuotaModal = ({ isOpen, onClose, initialQuota, onQuotaUpdated }) => {
  const wasOpenRef = useRef(false);
  const [periodType, setPeriodType] = useState(initialQuota?.periodType || 'monthly');
  const [targetAmount, setTargetAmount] = useState(String(initialQuota?.targetAmount ?? 500000));
  const [targetOrders, setTargetOrders] = useState(String(initialQuota?.targetOrders ?? 25));
  const [noteToSales, setNoteToSales] = useState(initialQuota?.noteToSales || '');
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState('');

  // Only initialize inputs when opening the modal so background refreshes do not erase unsaved edits
  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      setPeriodType(initialQuota?.periodType || 'monthly');
      setTargetAmount(String(initialQuota?.targetAmount ?? 500000));
      setTargetOrders(initialQuota?.targetOrders != null ? String(initialQuota.targetOrders) : '');
      setNoteToSales(initialQuota?.noteToSales || '');
      setFormError('');
    }
    wasOpenRef.current = isOpen;
  }, [isOpen, initialQuota]);

  if (!isOpen) return null;

  const handleCloseSalesQuotaModal = () => {
    if (isSaving) return;
    setFormError('');
    onClose();
  };

  const handleSelectQuotaPeriod = (selectedPeriod) => setPeriodType(selectedPeriod);
  const handleTargetAmountInputChange = (e) => setTargetAmount(e.target.value);
  const handleTargetOrdersInputChange = (e) => setTargetOrders(e.target.value);
  const handleNoteToSalesInputChange = (e) => setNoteToSales(e.target.value);

  // Save the updated sales quota target and broadcast it to the Sales team
  const handleSendSalesQuotaToStaff = async (e) => {
    e.preventDefault();
    const numericTarget = Number(targetAmount);
    if (Number.isNaN(numericTarget) || numericTarget <= 0) {
      setFormError('Please enter a valid target sales amount greater than ₱0.');
      return;
    }

    const token = getStoredAuthToken();
    if (!token) {
      setFormError('Your session has expired. Please sign in again to update the sales quota.');
      return;
    }

    try {
      setIsSaving(true);
      setFormError('');
      const API_URL = import.meta.env.VITE_API_URL || '';
      const response = await axios.put(
        `${API_URL}/api/owner/sales-quota`,
        {
          targetAmount: numericTarget,
          periodType,
          targetOrders: targetOrders === '' ? 0 : parseInt(targetOrders, 10),
          noteToSales
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (response.data?.success && response.data?.data) {
        if (onQuotaUpdated) {
          onQuotaUpdated(response.data.data);
        }
        onClose();
      }
    } catch (err) {
      setFormError(err.response?.data?.message || 'Failed to save and send the sales quota target.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    /* Backdrop-safe modal for setting a new business sales quota */
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="owner-sales-quota-modal-title"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1300,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'rgba(15, 23, 42, 0.56)',
        padding: 16,
      }}
    >
      <div
        className="erp-surface"
        style={{
          width: '100%',
          maxWidth: 500,
          borderRadius: 10,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: 12,
            padding: '16px 18px',
            borderBottom: '1px solid var(--erp-border)',
          }}
        >
          <div>
            <h3 id="owner-sales-quota-modal-title" style={{ margin: 0, fontSize: 15.5, fontWeight: 800, color: 'var(--erp-text)' }}>
              Set Business Sales Quota
            </h3>
            <p style={{ margin: '3px 0 0', fontSize: 12.5, color: 'var(--erp-text-muted)' }}>
              Your Sales team will immediately see this target in their Business Sales Target view.
            </p>
          </div>
          <button
            type="button"
            onClick={handleCloseSalesQuotaModal}
            aria-label="Close Sales Quota Modal"
            style={{
              background: 'var(--erp-surface-muted)',
              border: '1px solid var(--erp-border)',
              borderRadius: 6,
              padding: 6,
              color: 'var(--erp-text-muted)',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <CloseIcon sx={{ fontSize: 16 }} />
          </button>
        </div>

        <form onSubmit={handleSendSalesQuotaToStaff} style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
          {formError && (
            <div
              style={{
                padding: '10px 12px',
                borderRadius: 6,
                background: 'var(--erp-danger-soft)',
                border: '1px solid var(--erp-danger)',
                color: 'var(--erp-danger)',
                fontSize: 12.5,
                fontWeight: 600,
              }}
            >
              {formError}
            </div>
          )}

          <div>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: 'var(--erp-text)', marginBottom: 6 }}>
              Quota Period
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
              {PERIOD_OPTIONS.map((opt) => {
                const isSelected = periodType === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    className={isSelected ? 'erp-btn-primary' : 'erp-btn-secondary'}
                    onClick={() => handleSelectQuotaPeriod(opt.value)}
                    style={{ padding: '8px 6px', fontSize: 12 }}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label htmlFor="quota-target-amount" style={{ display: 'block', fontSize: 12, fontWeight: 700, color: 'var(--erp-text)', marginBottom: 6 }}>
              Target Sales Amount (PHP)
            </label>
            <input
              id="quota-target-amount"
              type="number"
              min="1"
              step="any"
              required
              value={targetAmount}
              onChange={handleTargetAmountInputChange}
              placeholder="ex. 500000"
              style={inputStyle}
            />
            <div style={{ fontSize: 11.5, color: 'var(--erp-text-muted)', marginTop: 4 }}>
              Enter the total sales revenue target in Philippine Pesos (ex. 500000).
            </div>
          </div>

          <div>
            <label htmlFor="quota-target-orders" style={{ display: 'block', fontSize: 12, fontWeight: 700, color: 'var(--erp-text)', marginBottom: 6 }}>
              Target Orders Count (Optional)
            </label>
            <input
              id="quota-target-orders"
              type="number"
              min="0"
              step="1"
              value={targetOrders}
              onChange={handleTargetOrdersInputChange}
              placeholder="ex. 25"
              style={inputStyle}
            />
            <div style={{ fontSize: 11.5, color: 'var(--erp-text-muted)', marginTop: 4 }}>
              Target number of completed customer orders for this period (ex. 25).
            </div>
          </div>

          <div>
            <label htmlFor="quota-note-to-sales" style={{ display: 'block', fontSize: 12, fontWeight: 700, color: 'var(--erp-text)', marginBottom: 6 }}>
              Message / Note
            </label>
            <textarea
              id="quota-note-to-sales"
              rows={3}
              value={noteToSales}
              onChange={handleNoteToSalesInputChange}
              placeholder="ex. Focus on approving pending pre-order roofing requests and answering customer inquiries promptly."
              style={{ ...inputStyle, resize: 'vertical' }}
            />
          </div>

          <button
            type="submit"
            disabled={isSaving}
            className="erp-btn-primary"
            style={{
              marginTop: 4,
              width: '100%',
              padding: '10px 14px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
            }}
          >
            {isSaving && <CircularProgress size={16} sx={{ color: '#ffffff' }} />}
            {isSaving ? 'Sending Quota...' : 'Send Sales Quota to Sales Staff'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default OwnerSalesQuotaModal;
