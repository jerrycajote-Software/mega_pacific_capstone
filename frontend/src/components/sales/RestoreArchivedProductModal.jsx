// Confirmation modal for restoring an archived product back into the active pre-order catalog
import React from 'react';
import { Alert, CircularProgress, Dialog, IconButton } from '@mui/material';
import { CustomCloseIcon as CloseIcon } from '../icons';

const RestoreArchivedProductModal = ({
  open,
  product,
  isRestoring = false,
  error = '',
  onClose,
  onConfirmRestore
}) => {
  if (!open || !product) return null;

  const handleDialogClose = (event, reason) => {
    // Prevent accidental dismissal on outside backdrop click or while restoring
    if (reason === 'backdropClick' || isRestoring) return;
    if (onClose) onClose();
  };

  return (
    <Dialog
      open={Boolean(open)}
      onClose={handleDialogClose}
      maxWidth="xs"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: '16px',
          background: 'var(--bg-secondary)',
          border: '1px solid var(--border-light)',
          color: 'var(--text-primary)',
          boxShadow: '0 24px 64px rgba(0, 0, 0, 0.4)'
        }
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '1.1rem 1.35rem',
          borderBottom: '1px solid var(--border-light)'
        }}
      >
        <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-primary)' }}>
          Restore Archived Product
        </h3>
        <IconButton
          aria-label="Close restore dialog"
          onClick={onClose}
          disabled={isRestoring}
          size="small"
          sx={{ color: 'var(--text-muted)' }}
        >
          <CloseIcon sx={{ fontSize: 18 }} />
        </IconButton>
      </div>

      <div style={{ padding: '1.25rem 1.35rem' }}>
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}
        <p style={{ margin: 0, fontSize: '0.86rem', lineHeight: 1.6, color: 'var(--text-muted)' }}>
          Are you sure you want to restore <strong style={{ color: 'var(--text-primary)' }}>"{product.name}"</strong> back to the active Pre-Order Products catalog? Its variants will be marked available and customers will be able to view and order this product again.
        </p>
      </div>

      <div
        style={{
          padding: '0.95rem 1.35rem 1.25rem',
          borderTop: '1px solid var(--border-light)',
          display: 'flex',
          justifyContent: 'flex-end'
        }}
      >
        <button
          type="button"
          disabled={isRestoring}
          onClick={() => onConfirmRestore && onConfirmRestore()}
          style={{
            width: '100%',
            minHeight: 42,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            padding: '0.6rem 1.25rem',
            borderRadius: 10,
            border: 'none',
            background: '#16a34a',
            color: '#ffffff',
            fontSize: '0.86rem',
            fontWeight: 700,
            cursor: isRestoring ? 'not-allowed' : 'pointer',
            opacity: isRestoring ? 0.75 : 1
          }}
        >
          {isRestoring && <CircularProgress size={16} sx={{ color: '#ffffff' }} />}
          <span>{isRestoring ? 'Restoring Product...' : 'Confirm Restore to Catalog'}</span>
        </button>
      </div>
    </Dialog>
  );
};

export default RestoreArchivedProductModal;
