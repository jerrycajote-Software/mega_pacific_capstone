import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { CircularProgress } from '@mui/material';
import { CustomSearchIcon as SearchIcon } from '../../components/icons';
import CustomMessageDialog from '../../components/CustomMessageDialog';
import { useCustomDialog } from '../../hooks/useCustomDialog';
import OfficialReceiptModal from '../../components/OfficialReceiptModal';
import { getOrderProofCopy } from '../../utils/orderProofLabels';
import { formatOrderNumber } from '../../utils/orderNumberFormatter';

const StatusBadge = ({ status }) => {
  const s = status ? status.toLowerCase() : '';
  let color = '#3b82f6';
  let bg = 'rgba(59,130,246,0.1)';
  if (s === 'sales_approved') { color = '#f59e0b'; bg = 'rgba(245,158,11,0.1)'; }
  if (s === 'finance_verified') { color = '#8b5cf6'; bg = 'rgba(139,92,246,0.1)'; }
  if (s === 'completed' || s === 'delivered' || s === 'shipped') { color = '#22c55e'; bg = 'rgba(34,197,94,0.1)'; }

  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', padding: '4px 10px', borderRadius: 99, background: bg, color, fontSize: '0.75rem', fontWeight: 600 }}>
      <span style={{ textTransform: 'capitalize' }}>{(status || 'Unknown').replace(/_/g, ' ')}</span>
    </span>
  );
};

const PaymentsPage = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [processingId, setProcessingId] = useState(null);

  const {
    dialogState,
    showSuccess,
    showError
  } = useCustomDialog();

  // Fetch Finance orders and manage initial loading and error states
  const fetchOrders = async ({ showLoader = false } = {}) => {
    if (showLoader) {
      setLoading(true);
    }
    try {
      const token = localStorage.getItem('appToken');
      const API_URL = import.meta.env.VITE_API_URL || '';
      const res = await axios.get(`${API_URL}/api/finance/orders`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.data?.success) {
        setOrders(res.data.data ?? []);
        setFetchError('');
      } else {
        setFetchError(res.data?.message || 'Unable to load payment verification orders. Please try again.');
      }
    } catch (err) {
      console.error('Failed to fetch finance orders', err);
      const errorMessage =
        err.response?.data?.message ||
        err.response?.data?.error ||
        'Unable to load payment verification orders. Please check your connection and try again.';
      setFetchError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders({ showLoader: true });
    const handleFocus = () => fetchOrders();
    window.addEventListener('focus', handleFocus);
    return () => {
      window.removeEventListener('focus', handleFocus);
    };
  }, []);

  const handleRetryFetchOrders = () => {
    fetchOrders({ showLoader: true });
  };

  const handleExecutePaymentVerification = async (targetOrder) => {
    if (processingId) return;
    const target = typeof targetOrder === 'object' && targetOrder !== null
      ? targetOrder
      : (orders.find(o => o.rawId === targetOrder) || { rawId: targetOrder, id: formatOrderNumber(targetOrder) });
    const rawId = target.rawId || target.id;

    setProcessingId(rawId);
    try {
      const token = localStorage.getItem('appToken');
      const API_URL = import.meta.env.VITE_API_URL || '';
      const res = await axios.patch(`${API_URL}/api/finance/orders/${rawId}/verify`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.data.success) {
        await fetchOrders();
        setSelectedOrder(null);
        showSuccess({
          title: 'Payment Verified Successfully',
          message: res.data.message || 'Payment verified and order forwarded to Logistics.',
          confirmText: 'Acknowledge'
        });
      }
    } catch (err) {
      console.error('Failed to verify order', err);
      const errorMessage = err.response?.data?.error || err.response?.data?.message || err.message || 'Failed to verify payment';
      showError({
        title: 'Verification Failed',
        message: errorMessage,
        confirmText: 'Dismiss'
      });
    } finally {
      setProcessingId(null);
    }
  };

  const handleViewOfficialReceipt = (order) => setSelectedOrder(order);
  const handleOpenVerificationModal = (order) => setSelectedOrder(order);
  const handleCloseOfficialReceiptModal = () => setSelectedOrder(null);

  const query = searchTerm.toLowerCase();
  const filteredOrders = orders.filter(o =>
    (o.id || '').toLowerCase().includes(query) ||
    (o.customerName || '').toLowerCase().includes(query) ||
    (o.orderStatus || '').toLowerCase().includes(query)
  );

  return (
    <div style={{ padding: '2rem 2.5rem', color: 'var(--text-primary)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '1.75rem', fontWeight: 800 }}>Payment Verification</h2>
          <p style={{ margin: '6px 0 0', color: 'var(--text-muted)' }}>Verify payment for orders approved by Sales to forward them to Logistics.</p>
        </div>
      </div>

      {fetchError && (
        <div
          role="alert"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12,
            padding: '12px 16px',
            borderRadius: 12,
            background: 'rgba(220, 38, 38, 0.1)',
            border: '1px solid rgba(220, 38, 38, 0.35)',
            color: '#ef4444',
            marginBottom: '1.25rem',
            fontWeight: 600,
            fontSize: '0.9rem'
          }}
        >
          <span>{fetchError}</span>
          <button
            type="button"
            onClick={handleRetryFetchOrders}
            style={{
              padding: '7px 14px',
              borderRadius: 8,
              border: '1px solid rgba(220, 38, 38, 0.4)',
              background: 'rgba(220, 38, 38, 0.15)',
              color: '#ef4444',
              fontWeight: 700,
              fontSize: '0.8rem',
              cursor: 'pointer'
            }}
          >
            Retry Loading Orders
          </button>
        </div>
      )}

      <div style={{ background: 'var(--bg-secondary)', borderRadius: 16, border: '1px solid var(--border)', padding: '1.5rem', overflowX: 'auto' }}>
        <div style={{ marginBottom: '1rem', position: 'relative', width: '100%', maxWidth: '340px' }}>
          <SearchIcon sx={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', fontSize: 18 }} />
          <input 
            type="text" 
            placeholder="Search order ID, customer, or status..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ width: '100%', padding: '10px 10px 10px 40px', background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)', outline: 'none' }}
          />
        </div>

        <table style={{ width: '100%', minWidth: '720px', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border)', textAlign: 'left', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
              <th style={{ padding: '1rem' }}>Order ID</th>
              <th style={{ padding: '1rem' }}>Customer</th>
              <th style={{ padding: '1rem' }}>Amount & Balance</th>
              <th style={{ padding: '1rem' }}>Payment Status</th>
              <th style={{ padding: '1rem' }}>Order Status</th>
              <th style={{ padding: '1rem', textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="6" style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--text-muted)' }}>
                  <div style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
                    <CircularProgress size={30} sx={{ color: '#22c55e' }} />
                    <span style={{ fontSize: '0.9rem', fontWeight: 600 }}>Loading payment verification orders...</span>
                  </div>
                </td>
              </tr>
            ) : (
              <>
                {filteredOrders.map(order => {
                  const isPending50 = Boolean(
                    order.isPending50Payment ||
                    order.paymentSummary?.isPending50Payment ||
                    (order.paymentStatus || '').toLowerCase().includes('50%')
                  );
                  const isPaidFull = (order.paymentStatus || '').toLowerCase() === 'paid';
                  const collectedAmt = order.collectedAmount ?? (isPending50 ? Math.round(order.totalAmount * 0.5 * 100) / 100 : (isPaidFull ? order.totalAmount : 0));
                  const pendingAmt = order.pendingBalanceAmount ?? Math.max(0, (order.totalAmount || 0) - collectedAmt);

                  return (
                  <tr key={order.id} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td style={{ padding: '1rem', fontWeight: 600, color: '#4ade80' }}>
                      <div>{order.id}</div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 500 }}>
                        {order.fulfillmentType || 'Delivery'}
                      </div>
                    </td>
                    <td style={{ padding: '1rem' }}>{order.customerName}</td>
                    <td style={{ padding: '1rem' }}>
                      <div style={{ color: '#22c55e', fontWeight: 700 }}>
                        ₱{(order.totalAmount || 0).toLocaleString()}
                      </div>
                      {isPending50 && (
                        <div style={{ fontSize: '0.72rem', color: '#d97706', fontWeight: 600, marginTop: 2 }}>
                          Paid: ₱{collectedAmt.toLocaleString()} • Pending: ₱{pendingAmt.toLocaleString()}
                        </div>
                      )}
                    </td>
                    <td style={{ padding: '1rem' }}>
                      {isPending50 ? (
                        <span style={{ display: 'inline-flex', alignItems: 'center', padding: '4px 10px', borderRadius: 99, background: 'rgba(245,158,11,0.12)', color: '#d97706', fontSize: '0.74rem', fontWeight: 700, border: '1px solid rgba(245,158,11,0.3)' }}>
                          Pending 50% (Wait for Logistics)
                        </span>
                      ) : isPaidFull ? (
                        <div style={{ display: 'inline-flex', flexDirection: 'column', gap: 4 }}>
                          <span style={{ display: 'inline-flex', alignItems: 'center', padding: '4px 10px', borderRadius: 99, background: 'rgba(34,197,94,0.12)', color: '#16a34a', fontSize: '0.74rem', fontWeight: 700, border: '1px solid rgba(34,197,94,0.3)' }}>
                            Paid in Full (100%)
                          </span>
                          {order.paymentProofUrl && (
                            <span style={{ fontSize: '0.7rem', color: '#15803d', fontWeight: 600 }}>
                              {getOrderProofCopy(order).shortBadge} Attached
                            </span>
                          )}
                        </div>
                      ) : (
                        <span style={{ display: 'inline-flex', alignItems: 'center', padding: '4px 10px', borderRadius: 99, background: 'rgba(100,116,139,0.12)', color: '#64748b', fontSize: '0.74rem', fontWeight: 600 }}>
                          {order.paymentStatus || 'Pending'}
                        </span>
                      )}
                    </td>
                    <td style={{ padding: '1rem' }}><StatusBadge status={order.orderStatus} /></td>
                    <td style={{ padding: '1rem', textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'flex-end', gap: '8px' }}>
                        {order.orderStatus === 'sales_approved' ? (
                          <button
                            type="button"
                            onClick={() => handleOpenVerificationModal(order)}
                            disabled={Boolean(processingId)}
                            title="Review Official Receipt and Verify Payment"
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              padding: '7px 16px',
                              fontSize: '0.8rem',
                              fontWeight: 700,
                              color: '#ffffff',
                              background: processingId === order.rawId ? '#64748b' : '#16a34a',
                              border: '1px solid transparent',
                              borderRadius: '8px',
                              cursor: processingId ? 'not-allowed' : 'pointer',
                              boxShadow: processingId ? 'none' : '0 2px 8px rgba(22, 163, 74, 0.25)',
                              transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
                              lineHeight: 1.2,
                              textTransform: 'none',
                              opacity: processingId && processingId !== order.rawId ? 0.6 : 1,
                            }}
                            onMouseEnter={(e) => {
                              if (!processingId) {
                                e.currentTarget.style.background = '#15803d';
                                e.currentTarget.style.transform = 'translateY(-1px)';
                                e.currentTarget.style.boxShadow = '0 4px 12px rgba(22, 163, 74, 0.35)';
                              }
                            }}
                            onMouseLeave={(e) => {
                              if (!processingId) {
                                e.currentTarget.style.background = '#16a34a';
                                e.currentTarget.style.transform = 'translateY(0)';
                                e.currentTarget.style.boxShadow = '0 2px 8px rgba(22, 163, 74, 0.25)';
                              }
                            }}
                          >
                            {processingId === order.rawId ? 'Verifying...' : 'Verify Payment'}
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleViewOfficialReceipt(order)}
                            title="View Official Receipt"
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              padding: '7px 14px',
                              fontSize: '0.8rem',
                              fontWeight: 650,
                              color: '#2563eb',
                              background: 'rgba(37, 99, 235, 0.08)',
                              border: '1px solid rgba(37, 99, 235, 0.28)',
                              borderRadius: '8px',
                              cursor: 'pointer',
                              transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
                              lineHeight: 1.2,
                              textTransform: 'none',
                            }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.background = 'rgba(37, 99, 235, 0.16)';
                              e.currentTarget.style.borderColor = '#2563eb';
                              e.currentTarget.style.transform = 'translateY(-1px)';
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.background = 'rgba(37, 99, 235, 0.08)';
                              e.currentTarget.style.borderColor = 'rgba(37, 99, 235, 0.28)';
                              e.currentTarget.style.transform = 'translateY(0)';
                            }}
                          >
                            View Receipt
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
                })}
                {filteredOrders.length === 0 && (
                  <tr>
                    <td colSpan="6" style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                      {fetchError ? 'Unable to load payment verification orders right now.' : 'No orders found.'}
                    </td>
                  </tr>
                )}
              </>
            )}
          </tbody>
        </table>
      </div>

      {/* Official Receipt & Verification Modal */}
      <OfficialReceiptModal
        open={Boolean(selectedOrder)}
        onClose={handleCloseOfficialReceiptModal}
        order={selectedOrder}
        onVerifyPayment={handleExecutePaymentVerification}
        isProcessing={Boolean(processingId)}
      />

      {/* Custom Metal & Steel Message / Warning Dialog */}
      <CustomMessageDialog {...dialogState} />
    </div>
  );
};

export default PaymentsPage;
