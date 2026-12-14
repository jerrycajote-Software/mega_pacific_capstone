import React, { useState, useEffect, useCallback } from 'react';
import CircularProgress from '@mui/material/CircularProgress';
import {
  CustomSearchIcon as SearchIcon,
  CustomChevronRightIcon as ChevronRightIcon
} from '../icons';
import DeletionRequestReviewModal from './DeletionRequestReviewModal';
import {
  fetchAdminDeletionRequests,
  approveAdminDeletionRequest,
  rejectAdminDeletionRequest
} from '../../services/accountDeletionApi';

const statusBadgeStyles = {
  pending: { label: 'Pending Review', color: 'var(--erp-warning)', bg: 'var(--erp-warning-soft)' },
  approved: { label: 'Approved & Deleted', color: 'var(--erp-danger)', bg: 'var(--erp-danger-soft)' },
  rejected: { label: 'Rejected', color: 'var(--erp-text-muted)', bg: 'var(--erp-surface-muted)' },
  cancelled: { label: 'Cancelled by Customer', color: 'var(--erp-text-muted)', bg: 'var(--erp-surface-muted)' },
};

const DeletionRequestsTab = ({ onRequestsChanged }) => {
  const [requests, setRequests] = useState([]);
  const [summary, setSummary] = useState({ pending: 0, approved: 0, rejected: 0, cancelled: 0, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('pending');
  const [searchTerm, setSearchTerm] = useState('');

  const [selectedRequest, setSelectedRequest] = useState(null);
  const [processingAction, setProcessingAction] = useState('');
  const [actionError, setActionError] = useState('');
  const [feedbackMessage, setFeedbackMessage] = useState('');

  const loadDeletionRequests = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchAdminDeletionRequests({
        status: statusFilter,
        search: searchTerm,
      });
      if (res?.success) {
        setRequests(res.data ?? []);
        if (res.summary) setSummary(res.summary);
      } else {
        setError(res?.message || 'Unable to load account deletion requests.');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load account deletion requests.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, searchTerm]);

  useEffect(() => {
    loadDeletionRequests();
  }, [loadDeletionRequests]);

  const handleOpenReviewModal = (reqItem) => {
    setActionError('');
    setSelectedRequest(reqItem);
  };

  const handleCloseReviewModal = () => {
    if (processingAction) return;
    setSelectedRequest(null);
    setActionError('');
  };

  const handleApproveAccountDeletion = async (requestId, adminNotes) => {
    setProcessingAction('approve');
    setActionError('');
    try {
      const res = await approveAdminDeletionRequest(requestId, { adminNotes });
      if (res?.success) {
        setSelectedRequest(null);
        setFeedbackMessage(res.message || 'Account deletion approved successfully.');
        await loadDeletionRequests();
        onRequestsChanged?.();
      }
    } catch (err) {
      setActionError(err.response?.data?.message || 'Unable to approve this account deletion request.');
    } finally {
      setProcessingAction('');
    }
  };

  const handleRejectAccountDeletion = async (requestId, adminNotes) => {
    setProcessingAction('reject');
    setActionError('');
    try {
      const res = await rejectAdminDeletionRequest(requestId, { adminNotes });
      if (res?.success) {
        setSelectedRequest(null);
        setFeedbackMessage(res.message || 'Account deletion request rejected.');
        await loadDeletionRequests();
        onRequestsChanged?.();
      }
    } catch (err) {
      setActionError(err.response?.data?.message || 'Unable to reject this account deletion request.');
    } finally {
      setProcessingAction('');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {feedbackMessage && (
        <div
          style={{
            padding: '12px 16px',
            borderRadius: 6,
            background: 'var(--erp-success-soft)',
            border: '1px solid rgba(21, 128, 61, 0.28)',
            color: 'var(--erp-success)',
            fontSize: 13,
            fontWeight: 600,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <span>{feedbackMessage}</span>
          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => setFeedbackMessage('')}
            style={{ background: 'transparent', border: 'none', color: 'inherit', cursor: 'pointer', fontWeight: 700 }}
          >
            ✕
          </button>
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, minWidth: 260, flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', flex: 1, minWidth: 220, maxWidth: 360 }}>
            <SearchIcon sx={{ fontSize: 17, color: 'var(--erp-text-muted)', position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
            <input
              type="text"
              placeholder="Search by customer name, email, or reason..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{
                width: '100%',
                height: 36,
                background: 'var(--erp-surface)',
                border: '1px solid var(--erp-border)',
                padding: '0 12px 0 34px',
                borderRadius: 6,
                color: 'var(--erp-text)',
                fontSize: 13,
                outline: 'none',
                boxSizing: 'border-box',
              }}
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{
              height: 36,
              background: 'var(--erp-surface)',
              border: '1px solid var(--erp-border)',
              padding: '0 12px',
              borderRadius: 6,
              color: 'var(--erp-text)',
              fontSize: 12.5,
              fontWeight: 600,
              outline: 'none',
              cursor: 'pointer',
            }}
          >
            <option value="pending">Pending Review ({summary.pending})</option>
            <option value="all">All Requests ({summary.total})</option>
            <option value="approved">Approved ({summary.approved})</option>
            <option value="rejected">Rejected ({summary.rejected})</option>
            <option value="cancelled">Cancelled ({summary.cancelled})</option>
          </select>
        </div>

        <div className="erp-tabular" style={{ fontSize: 12.5, color: 'var(--erp-text-muted)' }}>
          Showing <strong>{requests.length}</strong> deletion {requests.length === 1 ? 'request' : 'requests'}
        </div>
      </div>

      <div className="erp-surface" style={{ overflow: 'hidden' }}>
        {loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '48px 16px', gap: 12 }}>
            <CircularProgress size={28} sx={{ color: 'var(--erp-accent)' }} />
            <span style={{ fontSize: 13, color: 'var(--erp-text-muted)' }}>Loading deletion requests...</span>
          </div>
        ) : error ? (
          <div style={{ padding: 28, textAlign: 'center', color: 'var(--erp-danger)', fontSize: 13 }}>
            <div>{error}</div>
            <button type="button" className="erp-btn-secondary" onClick={loadDeletionRequests} style={{ marginTop: 12 }}>
              Retry Loading
            </button>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: 13 }}>
              <thead>
                <tr style={{ background: 'var(--erp-surface-muted)', borderBottom: '1px solid var(--erp-border)' }}>
                  <th style={{ padding: '10px 16px', fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--erp-text-muted)' }}>Customer</th>
                  <th style={{ padding: '10px 14px', fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--erp-text-muted)' }}>Reason</th>
                  <th style={{ padding: '10px 14px', fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--erp-text-muted)' }}>Order &amp; Refund Check</th>
                  <th style={{ padding: '10px 14px', fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--erp-text-muted)' }}>Status</th>
                  <th style={{ padding: '10px 14px', fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--erp-text-muted)' }}>Requested Date</th>
                  <th style={{ padding: '10px 16px', fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--erp-text-muted)', textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {requests.length === 0 ? (
                  <tr>
                    <td colSpan="6" style={{ padding: '44px 16px', textAlign: 'center', color: 'var(--erp-text-muted)' }}>
                      No account deletion requests found for this filter.
                    </td>
                  </tr>
                ) : (
                  requests.map((item) => {
                    const badge = statusBadgeStyles[item.status] || statusBadgeStyles.pending;
                    const isPending = item.status === 'pending';
                    const eligibility = item.eligibility;
                    const ongoingCount = eligibility?.ongoingOrdersCount || 0;
                    const refundCount = eligibility?.pendingRefundsCount || 0;

                    return (
                      <tr key={item.id} style={{ borderBottom: '1px solid var(--erp-border)' }}>
                        <td style={{ padding: '12px 16px' }}>
                          <div style={{ fontWeight: 600, color: 'var(--erp-text)' }}>{item.customerName || 'Customer'}</div>
                          <div className="erp-mono" style={{ fontSize: 11.5, color: 'var(--erp-text-muted)', marginTop: 2 }}>
                            {item.customerEmail || 'N/A'}
                          </div>
                        </td>
                        <td style={{ padding: '12px 14px', maxWidth: 240 }}>
                          <div style={{ fontSize: 12.5, color: item.reason ? 'var(--erp-text)' : 'var(--erp-text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {item.reason || 'No reason provided'}
                          </div>
                        </td>
                        <td style={{ padding: '12px 14px' }}>
                          {isPending && eligibility ? (
                            eligibility.eligible ? (
                              <span style={{ padding: '2px 8px', borderRadius: 4, background: 'var(--erp-success-soft)', color: 'var(--erp-success)', fontSize: 11.5, fontWeight: 600 }}>
                                Ready to Approve
                              </span>
                            ) : (
                              <span className="erp-tabular" style={{ padding: '2px 8px', borderRadius: 4, background: 'var(--erp-danger-soft)', color: 'var(--erp-danger)', fontSize: 11.5, fontWeight: 600 }}>
                                Blocked ({ongoingCount} order{ongoingCount === 1 ? '' : 's'}, {refundCount} refund{refundCount === 1 ? '' : 's'})
                              </span>
                            )
                          ) : (
                            <span style={{ fontSize: 12, color: 'var(--erp-text-muted)' }}>Completed</span>
                          )}
                        </td>
                        <td style={{ padding: '12px 14px' }}>
                          <span style={{ padding: '2px 8px', borderRadius: 4, background: badge.bg, color: badge.color, fontSize: 11.5, fontWeight: 600 }}>
                            {badge.label}
                          </span>
                        </td>
                        <td className="erp-tabular" style={{ padding: '12px 14px', fontSize: 12.5, color: 'var(--erp-text-muted)', whiteSpace: 'nowrap' }}>
                          {item.createdAt ? new Date(item.createdAt).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' }) : 'N/A'}
                        </td>
                        <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                          <button
                            type="button"
                            onClick={() => handleOpenReviewModal(item)}
                            className={isPending ? 'erp-btn-primary' : 'erp-btn-secondary'}
                            style={{ height: 32, padding: '0 10px', fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                          >
                            <span>{isPending ? 'Review Request' : 'View Decision'}</span>
                            <ChevronRightIcon sx={{ fontSize: 14 }} />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <DeletionRequestReviewModal
        requestId={selectedRequest?.id || null}
        initialRequest={selectedRequest}
        processingAction={processingAction}
        actionError={actionError}
        onCloseModal={handleCloseReviewModal}
        onApproveDeletionRequest={handleApproveAccountDeletion}
        onRejectDeletionRequest={handleRejectAccountDeletion}
      />
    </div>
  );
};

export default DeletionRequestsTab;
