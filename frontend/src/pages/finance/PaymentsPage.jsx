import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import { Box, CircularProgress } from '@mui/material';
import { CustomSearchIcon as SearchIcon, CustomChevronRightIcon as ChevronRightIcon } from '../../components/icons';
import CustomMessageDialog from '../../components/CustomMessageDialog';
import { useCustomDialog } from '../../hooks/useCustomDialog';
import OfficialReceiptModal from '../../components/OfficialReceiptModal';
import FinancePaymentDrawer from '../../components/finance/FinancePaymentDrawer';
import { getOrderProofCopy } from '../../utils/orderProofLabels';
import { formatOrderNumber } from '../../utils/orderNumberFormatter';

const formatPeso = (amount) =>
  `₱${Number(amount || 0).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const StatusBadge = ({ status }) => {
  const s = (status || '').toLowerCase();
  let color = 'var(--erp-accent-text)';
  let bg = 'var(--erp-accent-soft)';
  if (s === 'sales_approved') {
    color = 'var(--erp-warning)';
    bg = 'var(--erp-warning-soft)';
  } else if (s === 'finance_verified') {
    color = 'var(--erp-accent-text)';
    bg = 'var(--erp-accent-soft)';
  } else if (s === 'completed' || s === 'delivered' || s === 'shipped') {
    color = 'var(--erp-success)';
    bg = 'var(--erp-success-soft)';
  }

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        padding: '2px 8px',
        borderRadius: 4,
        background: bg,
        color,
        fontSize: 11.5,
        fontWeight: 600,
        textTransform: 'capitalize',
      }}
    >
      {(status || 'Unknown').replace(/_/g, ' ')}
    </span>
  );
};

const PaymentsPage = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [drawerOrder, setDrawerOrder] = useState(null);
  const [receiptOrder, setReceiptOrder] = useState(null);
  const [processingId, setProcessingId] = useState(null);

  const {
    dialogState,
    showSuccess,
    showError,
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
        headers: { Authorization: `Bearer ${token}` },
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
      : (orders.find((o) => o.rawId === targetOrder) || { rawId: targetOrder, id: formatOrderNumber(targetOrder) });
    const rawId = target.rawId || target.id;

    setProcessingId(rawId);
    try {
      const token = localStorage.getItem('appToken');
      const API_URL = import.meta.env.VITE_API_URL || '';
      const res = await axios.patch(`${API_URL}/api/finance/orders/${rawId}/verify`, {}, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.data.success) {
        await fetchOrders();
        setDrawerOrder(null);
        setReceiptOrder(null);
        showSuccess({
          title: 'Payment Verified Successfully',
          message: res.data.message || 'Payment verified and order forwarded to Logistics.',
          confirmText: 'Acknowledge',
        });
      }
    } catch (err) {
      console.error('Failed to verify order', err);
      const errorMessage = err.response?.data?.error || err.response?.data?.message || err.message || 'Failed to verify payment';
      showError({
        title: 'Verification Failed',
        message: errorMessage,
        confirmText: 'Dismiss',
      });
    } finally {
      setProcessingId(null);
    }
  };

  const handleInspectOrder = (order) => setDrawerOrder(order);
  const handleCloseDrawer = () => {
    if (!processingId) setDrawerOrder(null);
  };
  const handleOpenReceiptModal = (order) => {
    setDrawerOrder(null);
    setReceiptOrder(order);
  };
  const handleCloseReceiptModal = () => setReceiptOrder(null);

  const summary = useMemo(() => {
    let pendingVerification = 0;
    let balanceDueCount = 0;
    let settledCount = 0;

    orders.forEach((o) => {
      const isPending50 = Boolean(
        o.isPending50Payment ||
        o.paymentSummary?.isPending50Payment ||
        (o.paymentStatus || '').toLowerCase().includes('50%')
      );
      if (o.orderStatus === 'sales_approved') pendingVerification += 1;
      if (isPending50) balanceDueCount += 1;
      if (!isPending50 && (o.paymentStatus || '').toLowerCase() === 'paid') settledCount += 1;
    });

    return {
      total: orders.length,
      pendingVerification,
      balanceDueCount,
      settledCount,
    };
  }, [orders]);

  const query = searchTerm.toLowerCase();
  const filteredOrders = orders.filter((o) => {
    const isPending50 = Boolean(
      o.isPending50Payment ||
      o.paymentSummary?.isPending50Payment ||
      (o.paymentStatus || '').toLowerCase().includes('50%')
    );
    const isPaidFull = (o.paymentStatus || '').toLowerCase() === 'paid';

    if (statusFilter === 'pending_verification' && o.orderStatus !== 'sales_approved') return false;
    if (statusFilter === 'balance_due' && !isPending50) return false;
    if (statusFilter === 'settled' && !(!isPending50 && isPaidFull)) return false;

    if (!query) return true;
    return (
      (o.id || '').toLowerCase().includes(query) ||
      (o.customerName || '').toLowerCase().includes(query) ||
      (o.orderStatus || '').toLowerCase().includes(query)
    );
  });

  const tabs = [
    { key: 'all', label: `All Orders (${summary.total})` },
    { key: 'pending_verification', label: `Pending Verification (${summary.pendingVerification})` },
    { key: 'balance_due', label: `Balance Due 50% (${summary.balanceDueCount})` },
    { key: 'settled', label: `Verified & Settled (${summary.settledCount})` },
  ];

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
      <div>
        <h1 style={{ margin: 0, fontSize: 20, fontWeight: 700, letterSpacing: '-0.02em', color: 'var(--erp-text)' }}>
          Payment Verification Ledger
        </h1>
        <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--erp-text-muted)' }}>
          Verify payment proofs for Sales-approved orders before forwarding them to Logistics.
        </p>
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
            borderRadius: 6,
            background: 'var(--erp-danger-soft)',
            border: '1px solid rgba(220, 38, 38, 0.3)',
            color: 'var(--erp-danger)',
            fontWeight: 600,
            fontSize: 13,
          }}
        >
          <span>{fetchError}</span>
          <button
            type="button"
            className="erp-btn-secondary"
            onClick={handleRetryFetchOrders}
          >
            Retry Loading Orders
          </button>
        </div>
      )}

      {/* Filter tabs and search toolbar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12,
          borderBottom: '1px solid var(--erp-border)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>
          {tabs.map((tab) => {
            const active = statusFilter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusFilter(tab.key)}
                style={{
                  padding: '10px 14px',
                  fontSize: 13,
                  fontWeight: active ? 600 : 500,
                  border: 'none',
                  borderBottom: active ? '2px solid var(--erp-accent)' : '2px solid transparent',
                  cursor: 'pointer',
                  background: 'transparent',
                  color: active ? 'var(--erp-accent-text)' : 'var(--erp-text-muted)',
                  marginBottom: -1,
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div style={{ position: 'relative', width: 280, maxWidth: '100%', paddingBottom: 8 }}>
          <SearchIcon sx={{ position: 'absolute', left: 10, top: 'calc(50% - 4px)', transform: 'translateY(-50%)', color: 'var(--erp-text-muted)', fontSize: 17, pointerEvents: 'none' }} />
          <input
            type="text"
            placeholder="Search order ID, customer, or status..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{
              width: '100%',
              height: 36,
              padding: '0 12px 0 34px',
              background: 'var(--erp-surface)',
              border: '1px solid var(--erp-border)',
              borderRadius: 6,
              color: 'var(--erp-text)',
              fontSize: 13,
              outline: 'none',
              boxSizing: 'border-box',
            }}
          />
        </div>
      </div>

      {/* Ledger table */}
      <div className="erp-surface" style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', minWidth: 760, borderCollapse: 'collapse', textAlign: 'left', fontSize: 13 }}>
          <thead>
            <tr style={{ background: 'var(--erp-surface-muted)', borderBottom: '1px solid var(--erp-border)' }}>
              <th style={{ padding: '10px 16px', fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--erp-text-muted)' }}>Order #</th>
              <th style={{ padding: '10px 14px', fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--erp-text-muted)' }}>Customer</th>
              <th style={{ padding: '10px 14px', fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--erp-text-muted)' }}>Collected &amp; Balance</th>
              <th style={{ padding: '10px 14px', fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--erp-text-muted)' }}>Payment Status</th>
              <th style={{ padding: '10px 14px', fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--erp-text-muted)' }}>Order Status</th>
              <th style={{ padding: '10px 16px', fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--erp-text-muted)', textAlign: 'right' }}>Action</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="6" style={{ textAlign: 'center', padding: '48px 16px', color: 'var(--erp-text-muted)' }}>
                  <div style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
                    <CircularProgress size={28} sx={{ color: 'var(--erp-accent)' }} />
                    <span style={{ fontSize: 13, fontWeight: 500 }}>Loading payment verification orders...</span>
                  </div>
                </td>
              </tr>
            ) : (
              <>
                {filteredOrders.map((order) => {
                  const isPending50 = Boolean(
                    order.isPending50Payment ||
                    order.paymentSummary?.isPending50Payment ||
                    (order.paymentStatus || '').toLowerCase().includes('50%')
                  );
                  const isPaidFull = (order.paymentStatus || '').toLowerCase() === 'paid';
                  const collectedAmt = order.collectedAmount ?? (isPending50 ? Math.round((order.totalAmount || 0) * 0.5 * 100) / 100 : (isPaidFull ? order.totalAmount : 0));
                  const pendingAmt = order.pendingBalanceAmount ?? Math.max(0, (order.totalAmount || 0) - collectedAmt);
                  const handoverLabel = String(order.fulfillmentType || '').toLowerCase().includes('pick') ? 'Pick-Up' : 'Delivery';

                  return (
                    <tr
                      key={order.id}
                      onClick={() => handleInspectOrder(order)}
                      style={{
                        borderBottom: '1px solid var(--erp-border)',
                        cursor: 'pointer',
                      }}
                    >
                      <td style={{ padding: '12px 16px' }}>
                        <div className="erp-mono" style={{ fontWeight: 700, color: 'var(--erp-accent-text)' }}>{order.id}</div>
                        <div style={{ fontSize: 11.5, color: 'var(--erp-text-muted)', marginTop: 2 }}>{handoverLabel}</div>
                      </td>
                      <td style={{ padding: '12px 14px', fontWeight: 500, color: 'var(--erp-text)' }}>
                        {order.customerName}
                      </td>
                      <td style={{ padding: '12px 14px' }}>
                        <div className="erp-tabular" style={{ color: 'var(--erp-text)', fontWeight: 700 }}>
                          {formatPeso(order.totalAmount)}
                        </div>
                        {isPending50 && (
                          <div className="erp-tabular" style={{ fontSize: 11.5, color: 'var(--erp-warning)', fontWeight: 600, marginTop: 2 }}>
                            Paid: {formatPeso(collectedAmt)} · Pending: {formatPeso(pendingAmt)}
                          </div>
                        )}
                      </td>
                      <td style={{ padding: '12px 14px' }}>
                        {isPending50 ? (
                          <span style={{ display: 'inline-flex', alignItems: 'center', padding: '2px 8px', borderRadius: 4, background: 'var(--erp-warning-soft)', color: 'var(--erp-warning)', fontSize: 11.5, fontWeight: 600 }}>
                            Pending 50% (Wait for Logistics)
                          </span>
                        ) : isPaidFull ? (
                          <div style={{ display: 'inline-flex', flexDirection: 'column', gap: 3 }}>
                            <span style={{ display: 'inline-flex', alignItems: 'center', padding: '2px 8px', borderRadius: 4, background: 'var(--erp-success-soft)', color: 'var(--erp-success)', fontSize: 11.5, fontWeight: 600 }}>
                              Paid in Full (100%)
                            </span>
                            {order.paymentProofUrl && (
                              <span style={{ fontSize: 11, color: 'var(--erp-success)', fontWeight: 500 }}>
                                {getOrderProofCopy(order).shortBadge} Attached
                              </span>
                            )}
                          </div>
                        ) : (
                          <span style={{ display: 'inline-flex', alignItems: 'center', padding: '2px 8px', borderRadius: 4, background: 'var(--erp-surface-muted)', color: 'var(--erp-text-muted)', fontSize: 11.5, fontWeight: 600 }}>
                            {order.paymentStatus || 'Pending'}
                          </span>
                        )}
                      </td>
                      <td style={{ padding: '12px 14px' }}>
                        <StatusBadge status={order.orderStatus} />
                      </td>
                      <td
                        style={{ padding: '12px 16px', textAlign: 'right', whiteSpace: 'nowrap' }}
                        onClick={(e) => e.stopPropagation()}
                      >
                        {order.orderStatus === 'sales_approved' ? (
                          <button
                            type="button"
                            className="erp-btn-primary"
                            onClick={() => handleInspectOrder(order)}
                            disabled={Boolean(processingId)}
                            style={{ height: 32, padding: '0 12px', fontSize: 12 }}
                          >
                            {processingId === order.rawId ? 'Verifying...' : 'Verify Payment'}
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="erp-btn-secondary"
                            onClick={() => handleOpenReceiptModal(order)}
                            style={{ height: 32, padding: '0 10px', fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                          >
                            <span>View Receipt</span>
                            <ChevronRightIcon sx={{ fontSize: 14 }} />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {filteredOrders.length === 0 && (
                  <tr>
                    <td colSpan="6" style={{ textAlign: 'center', padding: '36px 16px', color: 'var(--erp-text-muted)' }}>
                      {fetchError ? 'Unable to load payment verification orders right now.' : 'No orders match the selected filter.'}
                    </td>
                  </tr>
                )}
              </>
            )}
          </tbody>
        </table>
      </div>

      {/* Right-side Slide-Over Payment Inspection Drawer */}
      <FinancePaymentDrawer
        order={drawerOrder}
        onClose={handleCloseDrawer}
        onOpenOfficialReceipt={handleOpenReceiptModal}
        onVerifyPayment={handleExecutePaymentVerification}
        isProcessing={Boolean(processingId)}
      />

      {/* Official Receipt & Verification Modal */}
      <OfficialReceiptModal
        open={Boolean(receiptOrder)}
        onClose={handleCloseReceiptModal}
        order={receiptOrder}
        onVerifyPayment={handleExecutePaymentVerification}
        isProcessing={Boolean(processingId)}
      />

      {/* Custom Metal & Steel Message / Warning Dialog */}
      <CustomMessageDialog {...dialogState} />
    </Box>
  );
};

export default PaymentsPage;
