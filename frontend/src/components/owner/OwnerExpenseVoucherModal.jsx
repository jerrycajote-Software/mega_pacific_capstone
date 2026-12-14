import React from 'react';
import { CustomCloseIcon as CloseIcon } from '../icons';
import { formatOwnerPeso } from '../../services/ownerFinanceApi';
import { generateExpenseVoucherPDF } from '../../utils/documentGenerator';

// Read-only modal displaying official details for a selected company expense with PDF record export
const OwnerExpenseVoucherModal = ({ expense, onClose }) => {
  if (!expense) return null;

  const formattedDate = expense.date
    ? new Date(expense.date).toLocaleDateString('en-PH', {
        month: 'long',
        day: 'numeric',
        year: 'numeric'
      })
    : 'N/A';

  const handleDownloadExpenseRecordPdf = () => {
    generateExpenseVoucherPDF(expense);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="owner-expense-record-title"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1300,
        background: 'rgba(15, 23, 42, 0.56)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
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
            alignItems: 'center',
            padding: '15px 18px',
            borderBottom: '1px solid var(--erp-border)',
          }}
        >
          <div>
            <h3
              id="owner-expense-record-title"
              style={{ margin: 0, fontSize: 15.5, fontWeight: 800, color: 'var(--erp-text)' }}
            >
              Company Expense Record
            </h3>
            <p style={{ margin: '2px 0 0', fontSize: 12, color: 'var(--erp-text-muted)' }}>
              Official expense record recorded by Finance.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close expense record modal"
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

        <div style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div
            style={{
              padding: '12px 14px',
              borderRadius: 6,
              background: 'var(--erp-danger-soft)',
              border: '1px solid var(--erp-danger)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 10,
            }}
          >
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--erp-text-muted)' }}>
                Expense Amount
              </div>
              <div className="erp-tabular" style={{ fontSize: 22, fontWeight: 800, color: 'var(--erp-danger)', marginTop: 2 }}>
                {formatOwnerPeso(expense.amount)}
              </div>
            </div>
            <span
              style={{
                padding: '2px 8px',
                borderRadius: 4,
                fontSize: 11.5,
                fontWeight: 700,
                background: 'var(--erp-success-soft)',
                color: 'var(--erp-success)',
              }}
            >
              {expense.status || 'Approved'}
            </span>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
              gap: 10,
            }}
          >
            <div style={{ padding: '10px 12px', borderRadius: 6, background: 'var(--erp-canvas)', border: '1px solid var(--erp-border)' }}>
              <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: 'var(--erp-text-muted)' }}>Reference</div>
              <div className="erp-mono" style={{ fontSize: 13, fontWeight: 700, color: 'var(--erp-accent-text)', marginTop: 3 }}>
                {expense.reference || `EXP-${expense.id}`}
              </div>
            </div>
            <div style={{ padding: '10px 12px', borderRadius: 6, background: 'var(--erp-canvas)', border: '1px solid var(--erp-border)' }}>
              <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: 'var(--erp-text-muted)' }}>Expense Date</div>
              <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--erp-text)', marginTop: 3 }}>
                {formattedDate}
              </div>
            </div>
          </div>

          <div style={{ padding: '10px 12px', borderRadius: 6, background: 'var(--erp-canvas)', border: '1px solid var(--erp-border)' }}>
            <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: 'var(--erp-text-muted)' }}>Category</div>
            <div style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--erp-text)', marginTop: 3 }}>
              {expense.category || 'Operations'}
            </div>
          </div>

          <div style={{ padding: '10px 12px', borderRadius: 6, background: 'var(--erp-canvas)', border: '1px solid var(--erp-border)' }}>
            <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: 'var(--erp-text-muted)' }}>Description</div>
            <div style={{ fontSize: 13, color: 'var(--erp-text)', marginTop: 4, lineHeight: 1.55 }}>
              {expense.description || 'No description provided.'}
            </div>
          </div>
        </div>

        <div
          style={{
            padding: '12px 18px',
            borderTop: '1px solid var(--erp-border)',
            display: 'flex',
            justifyContent: 'flex-end',
          }}
        >
          <button
            type="button"
            className="erp-btn-primary"
            onClick={handleDownloadExpenseRecordPdf}
          >
            Download Expense Record PDF
          </button>
        </div>
      </div>
    </div>
  );
};

export default OwnerExpenseVoucherModal;
