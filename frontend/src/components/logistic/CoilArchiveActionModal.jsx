import React from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton,
} from '@mui/material';
import { CustomCloseIcon as CloseIcon } from '../icons';
import { getColorHex } from '../../constants/roofingSpecs';

const METERS_PER_ROLL = 4100;

// Shared confirmation dialog for archiving an active coil or restoring an archived coil
const CoilArchiveActionModal = ({
  open,
  mode = 'archive',
  coil = null,
  reason = '',
  submitting = false,
  error = '',
  onChangeReason,
  onClose,
  onConfirmAction,
}) => {
  if (!open || !coil) return null;

  const isRestore = mode === 'restore';
  const rollCount = coil.coilCount ?? 0;
  const availableMeters =
    coil.availableMeters != null
      ? Number(coil.availableMeters)
      : rollCount * METERS_PER_ROLL;

  const title = isRestore ? 'Restore Archived Coil' : 'Archive Coil Material';
  const confirmLabel = submitting
    ? isRestore
      ? 'Restoring Coil...'
      : 'Archiving Coil...'
    : isRestore
      ? 'Confirm Restore Coil'
      : 'Confirm Archive Coil';

  return (
    <Dialog
      open={open}
      onClose={(_, reasonType) => {
        if (!submitting && reasonType !== 'backdropClick') onClose();
      }}
      maxWidth="sm"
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
      <DialogTitle
        sx={{
          fontWeight: 700,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          py: 2,
          px: 3,
          borderBottom: '1px solid var(--erp-border)',
        }}
      >
        <span>{title}</span>
        <IconButton
          size="small"
          onClick={() => !submitting && onClose()}
          aria-label={isRestore ? 'Close restore coil dialog' : 'Close archive coil dialog'}
        >
          <CloseIcon sx={{ fontSize: 18, color: 'var(--erp-text-muted)' }} />
        </IconButton>
      </DialogTitle>

      <form onSubmit={onConfirmAction}>
        <DialogContent sx={{ p: 3, display: 'flex', flexDirection: 'column', gap: 2 }}>
          {error && (
            <div
              style={{
                padding: '10px 14px',
                borderRadius: 6,
                background: 'var(--erp-danger-soft)',
                color: 'var(--erp-danger)',
                fontSize: 13,
              }}
            >
              {error}
            </div>
          )}

          <div
            style={{
              background: 'var(--erp-subtle)',
              padding: '12px 14px',
              borderRadius: 6,
              border: '1px solid var(--erp-border)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 12,
              flexWrap: 'wrap',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div
                style={{
                  width: 20,
                  height: 20,
                  borderRadius: '50%',
                  background: getColorHex(coil.color),
                  border: '1px solid rgba(15, 23, 42, 0.25)',
                }}
              />
              <div>
                <div style={{ fontSize: 11, color: 'var(--erp-text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>
                  Coil Material
                </div>
                <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--erp-text)' }}>
                  {coil.thickness} · {coil.color}
                </div>
              </div>
            </div>

            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: 11, color: 'var(--erp-text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>
                {isRestore ? 'Saved Balance' : 'Current Stock'}
              </div>
              <div className="erp-tabular" style={{ fontWeight: 700, fontSize: 14, color: 'var(--erp-text)' }}>
                {rollCount} {rollCount === 1 ? 'Roll' : 'Rolls'} ({availableMeters.toLocaleString(undefined, { maximumFractionDigits: 2 })} m)
              </div>
            </div>
          </div>

          <div
            style={{
              padding: '12px 14px',
              borderRadius: 6,
              background: isRestore ? 'var(--erp-accent-soft)' : 'var(--erp-warning-soft)',
              color: isRestore ? 'var(--erp-accent-text)' : 'var(--erp-warning)',
              fontSize: 12.5,
              lineHeight: 1.5,
            }}
          >
            {isRestore ? (
              <>
                Restoring <strong>{coil.thickness} {coil.color}</strong> makes it active again for Sales when creating or updating products and for customers when ordering. Its saved stock balance ({rollCount} {rollCount === 1 ? 'roll' : 'rolls'}) stays unchanged.
              </>
            ) : (
              <>
                Archiving <strong>{coil.thickness} {coil.color}</strong> immediately stops Sales from using it for new or updated products and stops customers from ordering this thickness and color.
                {rollCount > 0
                  ? ` Its remaining ${rollCount} ${rollCount === 1 ? 'roll' : 'rolls'} (${availableMeters.toLocaleString(undefined, { maximumFractionDigits: 2 })} m) will stay frozen and preserved until you restore it.`
                  : ' You can restore it anytime from the Archived Coils tab.'}
              </>
            )}
          </div>

          <div>
            <label
              htmlFor="coil-archive-reason-input"
              style={{ fontSize: 12, fontWeight: 600, color: 'var(--erp-text-muted)', display: 'block', marginBottom: 4 }}
            >
              Reason / Notes (Optional)
            </label>
            <input
              id="coil-archive-reason-input"
              type="text"
              placeholder={
                isRestore
                  ? 'ex. Material re-approved and returned to production'
                  : 'ex. Color discontinued by supplier'
              }
              value={reason}
              onChange={(e) => onChangeReason(e.target.value)}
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

        <DialogActions
          sx={{
            px: 3,
            py: 2,
            borderTop: '1px solid var(--erp-border)',
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '12px',
            alignItems: 'stretch',
          }}
        >
          <button
            type="button"
            className="erp-btn-secondary"
            disabled={submitting}
            onClick={onClose}
            style={{ minHeight: 40, width: '100%' }}
          >
            Cancel
          </button>
          <button
            type="submit"
            className="erp-btn-primary"
            disabled={submitting}
            style={{ minHeight: 40, width: '100%' }}
          >
            {confirmLabel}
          </button>
        </DialogActions>
      </form>
    </Dialog>
  );
};

export default CoilArchiveActionModal;
