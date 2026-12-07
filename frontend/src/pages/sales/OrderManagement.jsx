import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import { CircularProgress } from '@mui/material';
import {
  CustomSearchIcon as SearchIcon,
  CustomCloseIcon as CloseIcon,
  CustomChevronRightIcon as ChevronRightIcon
} from '../../components/icons';
import { generateReceiptPDF } from '../../utils/documentGenerator';
import CustomMessageDialog from '../../components/CustomMessageDialog';
import OrderStatusFilterSelect from '../../components/OrderStatusFilterSelect';
import { useCustomDialog } from '../../hooks/useCustomDialog';
import { formatOrderNumber } from '../../utils/orderNumberFormatter';
import { useAuth } from '../../context/AuthContext';
import { createAppSocket } from '../../utils/socketClient';
import { approveOrderRefundRequest, rejectOrderRefundRequest } from '../../services/refundRequestApi';

const SALES_STATUS_FILTERS = [
  { value: 'all', label: 'All Statuses', dotColor: null, matches: () => true },
  { value: 'refund_requested', label: 'Refund Requests', dotColor: '#ea580c', matches: (_s, o) => o?.refundRequest?.status === 'pending' },
  { value: 'pending', label: 'Pending', dotColor: '#f59e0b', matches: (s) => s === 'pending' },
  { value: 'sales_approved', label: 'Sales Approved', dotColor: '#8b5cf6', matches: (s) => s === 'sales_approved' },
  { value: 'finance_verified', label: 'Finance Verified', dotColor: '#8b5cf6', matches: (s) => s === 'finance_verified' },
  { value: 'processing', label: 'Processing', dotColor: '#3b82f6', matches: (s) => s === 'processing' },
  { value: 'shipped', label: 'Shipped', dotColor: '#3b82f6', matches: (s) => s === 'shipped' },
  { value: 'out_for_delivery', label: 'Out for Delivery', dotColor: '#3b82f6', matches: (s) => s === 'out_for_delivery' },
  { value: 'ready_for_pickup', label: 'Ready for Pick-up', dotColor: '#3b82f6', matches: (s) => s === 'ready_for_pickup' },
  { value: 'completed', label: 'Completed', dotColor: '#22c55e', matches: (s) => s === 'completed' || s === 'delivered' },
  { value: 'rejected', label: 'Rejected', dotColor: '#ef4444', matches: (s) => s === 'rejected' },
  { value: 'cancelled', label: 'Cancelled', dotColor: '#ef4444', matches: (s) => s === 'cancelled' || s === 'canceled' }
];

const StatusBadge = ({ status }) => {
  const s = status ? status.toLowerCase() : '';
  let color = '#3b82f6';
  let bg = 'rgba(59,130,246,0.1)';
  if (s === 'pending') { color = '#f59e0b'; bg = 'rgba(245,158,11,0.1)'; }
  if (s === 'sales_approved' || s === 'finance_verified') { color = '#8b5cf6'; bg = 'rgba(139,92,246,0.1)'; }
  if (s === 'completed' || s === 'delivered') { color = '#22c55e'; bg = 'rgba(34,197,94,0.1)'; }
  if (s === 'rejected' || s === 'cancelled') { color = '#ef4444'; bg = 'rgba(239,68,68,0.1)'; }

  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', padding: '4px 10px', borderRadius: 99, background: bg, color, fontSize: '0.75rem', fontWeight: 600 }}>
      <span style={{ textTransform: 'capitalize' }}>{(status || 'Unknown').replace(/_/g, ' ')}</span>
    </span>
  );
};

const RefundRequestBadge = ({ refundRequest }) => {
  if (!refundRequest?.status) return null;
  const status = String(refundRequest.status).toLowerCase();

  if (status === 'pending') {
    return (
      <span style={{ display: 'inline-flex', alignItems: 'center', padding: '4px 10px', borderRadius: 99, background: 'rgba(234,88,12,0.14)', color: '#fb923c', border: '1px solid rgba(234,88,12,0.35)', fontSize: '0.72rem', fontWeight: 700 }}>
        Refund Requested
      </span>
    );
  }
  if (status === 'rejected') {
    return (
      <span style={{ display: 'inline-flex', alignItems: 'center', padding: '4px 10px', borderRadius: 99, background: 'rgba(148,163,184,0.14)', color: 'var(--text-muted)', border: '1px solid var(--border)', fontSize: '0.72rem', fontWeight: 600 }}>
        Refund Declined
      </span>
    );
  }
  if (status === 'approved') {
    return (
      <span style={{ display: 'inline-flex', alignItems: 'center', padding: '4px 10px', borderRadius: 99, background: 'rgba(34,197,94,0.12)', color: '#4ade80', border: '1px solid rgba(34,197,94,0.3)', fontSize: '0.72rem', fontWeight: 700 }}>
        Refund Approved
      </span>
    );
  }
  return null;
};

const OrderManagement = () => {
  const { user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [processingId, setProcessingId] = useState(null);

  const {
    dialogState,
    showSuccess,
    showError,
    showConfirm,
    showPrompt
  } = useCustomDialog();

  // Fetch Sales orders and track initial loading and error states
  const fetchOrders = async ({ showLoader = false } = {}) => {
    if (showLoader) {
      setLoading(true);
    }
    try {
      const token = localStorage.getItem('appToken');
      const API_URL = import.meta.env.VITE_API_URL || '';
      const res = await axios.get(`${API_URL}/api/sales/orders`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.data?.success) {
        const loadedOrders = res.data.data || [];
        setOrders(loadedOrders);
        setSelectedOrder((prev) => {
          if (!prev) return null;
          return loadedOrders.find((o) => o.rawId === prev.rawId) || prev;
        });
        setFetchError('');
      } else {
        setFetchError(res.data?.message || 'Unable to load sales orders right now.');
      }
    } catch (err) {
      console.error('Failed to fetch sales orders', err);
      const errorMessage =
        err.response?.data?.message ||
        err.response?.data?.error ||
        'Unable to load sales orders. Please check your connection and try again.';
      setFetchError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders({ showLoader: true });
    const handleFocus = () => fetchOrders();
    window.addEventListener('focus', handleFocus);

    const socket = createAppSocket(user);
    socket.emit('join_room', 'sales');
    socket.on('order_status_updated', () => fetchOrders());
    socket.on('sales_notification', () => fetchOrders());

    return () => {
      window.removeEventListener('focus', handleFocus);
      socket.close();
    };
  }, [user]);

  const handleRetryFetchOrders = () => {
    fetchOrders({ showLoader: true });
  };

  const handleApprove = (orderOrId) => {
    if (processingId) return;
    const target = typeof orderOrId === 'object' && orderOrId !== null
      ? orderOrId
      : (orders.find(o => o.rawId === orderOrId) || { rawId: orderOrId, id: formatOrderNumber(orderOrId) });
    const orderId = formatOrderNumber(target);
    const rawId = target.rawId || target.id;

    showConfirm({
      type: 'warning',
      title: 'Confirm Order Approval',
      message: `Are you sure you want to approve Order ${orderId}?`,
      description: 'This will record sales approval and forward the order directly to Finance for payment verification.',
      confirmText: 'Confirm Order Approval',
      cancelText: 'Cancel',
      onConfirm: async () => {
        setProcessingId(rawId);
        try {
          const token = localStorage.getItem('appToken');
          const API_URL = import.meta.env.VITE_API_URL || '';
          const res = await axios.patch(`${API_URL}/api/sales/orders/${rawId}/approve`, {}, {
            headers: { Authorization: `Bearer ${token}` }
          });
          if (res.data.success) {
            await fetchOrders();
            if (selectedOrder && selectedOrder.rawId === rawId) setSelectedOrder(null);
            showSuccess({
              title: 'Order Approved Successfully',
              message: res.data.message || 'Order approved and forwarded to Finance.',
              confirmText: 'Acknowledge'
            });
          }
        } catch (err) {
          console.error('Failed to approve order', err);
          const errorMessage = err.response?.data?.error || err.response?.data?.message || err.message || 'Failed to approve order';
          showError({
            title: 'Approval Failed',
            message: errorMessage,
            confirmText: 'Dismiss'
          });
        } finally {
          setProcessingId(null);
        }
      }
    });
  };

  const handleReject = (orderOrId) => {
    if (processingId) return;
    const target = typeof orderOrId === 'object' && orderOrId !== null
      ? orderOrId
      : (orders.find(o => o.rawId === orderOrId) || { rawId: orderOrId, id: formatOrderNumber(orderOrId) });
    const orderId = formatOrderNumber(target);
    const rawId = target.rawId || target.id;

    showPrompt({
      type: 'danger',
      title: 'Warning: Confirm Order Rejection',
      message: `Are you sure you want to reject Order ${orderId}?`,
      description: 'This will cancel the order and submit a refund transaction request to Finance.',
      inputLabel: 'Reason for Cancellation / Rejection',
      defaultValue: 'Duplicate order submission',
      placeholder: 'ex. Duplicate order submission, customer request',
      presets: [
        'Duplicate order submission',
        'Customer cancellation request',
        'Material out of stock',
        'Incorrect specifications'
      ],
      required: true,
      confirmText: 'Confirm Rejection',
      cancelText: 'Keep Order Active',
      onConfirm: async (reason) => {
        setProcessingId(rawId);
        try {
          const token = localStorage.getItem('appToken');
          const API_URL = import.meta.env.VITE_API_URL || '';
          const res = await axios.patch(`${API_URL}/api/sales/orders/${rawId}/reject`, { reason }, {
            headers: { Authorization: `Bearer ${token}` }
          });
          if (res.data.success) {
            await fetchOrders();
            if (selectedOrder && selectedOrder.rawId === rawId) setSelectedOrder(null);
            showSuccess({
              title: 'Order Rejection Recorded',
              message: res.data.message || 'Order rejected and forwarded to Finance for customer refund.',
              confirmText: 'Acknowledge'
            });
          }
        } catch (err) {
          console.error('Failed to reject order', err);
          const errorMessage = err.response?.data?.error || err.response?.data?.message || err.message || 'Failed to reject order';
          showError({
            title: 'Rejection Failed',
            message: errorMessage,
            confirmText: 'Dismiss'
          });
        } finally {
          setProcessingId(null);
        }
      }
    });
  };

  const handleViewOrderDetails = (order) => {
    setSelectedOrder(order);
  };

  const handleApproveRefundRequest = (order) => {
    if (!order || processingId) return;
    const orderNumber = formatOrderNumber(order);
    const rawId = order.rawId || order.id;
    const refundableAmount = Number(
      order.refundRequest?.netRefundableAmount ?? order.refundRequest?.requestedAmount ?? order.refundBreakdown?.netRefundableAmount ?? 0
    );
    const feeDeducted = Number(
      order.refundRequest?.gatewayFeeDeducted ?? order.refundBreakdown?.gatewayFeeDeducted ?? 0
    );
    const formattedAmount = refundableAmount.toLocaleString('en-PH', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
    const formattedFee = feeDeducted.toLocaleString('en-PH', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });

    showConfirm({
      type: 'warning',
      title: 'Approve Customer Refund Request',
      message: `Are you sure you want to approve the refund request for Order ${orderNumber}?`,
      description: refundableAmount > 0
        ? feeDeducted > 0
          ? `This will cancel Order ${orderNumber}, restore reserved steel coil stock, and forward the net refund of ₱${formattedAmount} (less ₱${formattedFee} non-refundable PayPal fee) to Finance.`
          : `This will cancel Order ${orderNumber}, restore reserved steel coil stock, and forward ₱${formattedAmount} to Finance to return to the customer.`
        : `This will cancel Order ${orderNumber} and restore reserved steel coil stock.`,
      confirmText: 'Confirm Refund Approval',
      cancelText: 'Cancel',
      onConfirm: async () => {
        setProcessingId(rawId);
        try {
          const token = localStorage.getItem('appToken');
          const res = await approveOrderRefundRequest(rawId, {}, token);
          if (res?.success) {
            await fetchOrders();
            setSelectedOrder(null);
            showSuccess({
              title: 'Refund Request Approved',
              message: res.message || 'Refund request approved and order cancelled.',
              confirmText: 'Acknowledge'
            });
          }
        } catch (err) {
          console.error('Failed to approve customer refund request', err);
          const errorMessage = err.response?.data?.message || err.response?.data?.error || err.message || 'Failed to approve refund request.';
          showError({
            title: 'Refund Approval Failed',
            message: errorMessage,
            confirmText: 'Dismiss'
          });
        } finally {
          setProcessingId(null);
        }
      }
    });
  };

  const handleRejectRefundRequest = (order) => {
    if (!order || processingId) return;
    const orderNumber = formatOrderNumber(order);
    const rawId = order.rawId || order.id;

    showPrompt({
      type: 'danger',
      title: 'Reject Customer Refund Request',
      message: `Why is the refund request for Order ${orderNumber} not allowed?`,
      description: 'The order will stay active and the customer will receive your reason right away.',
      inputLabel: 'Reason for Rejecting Refund Request',
      defaultValue: 'The order is already being processed',
      placeholder: 'ex. The order is already being processed',
      presets: [
        'The order is already being processed',
        'Materials are already being prepared',
        'Payment verification is already underway'
      ],
      required: true,
      confirmText: 'Confirm Rejection',
      cancelText: 'Keep Pending',
      onConfirm: async (salesNotes) => {
        setProcessingId(rawId);
        try {
          const token = localStorage.getItem('appToken');
          const res = await rejectOrderRefundRequest(rawId, { salesNotes }, token);
          if (res?.success) {
            await fetchOrders();
            setSelectedOrder(null);
            showSuccess({
              title: 'Refund Request Rejected',
              message: res.message || 'Refund request rejected and customer notified. The order remains active.',
              confirmText: 'Acknowledge'
            });
          }
        } catch (err) {
          console.error('Failed to reject customer refund request', err);
          const errorMessage = err.response?.data?.message || err.response?.data?.error || err.message || 'Failed to reject refund request.';
          showError({
            title: 'Rejection Failed',
            message: errorMessage,
            confirmText: 'Dismiss'
          });
        } finally {
          setProcessingId(null);
        }
      }
    });
  };

  const handleChangeStatusFilter = (nextStatus) => {
    setStatusFilter(nextStatus);
  };

  // Count orders per status option so the dropdown displays live totals
  const statusCounts = useMemo(() => {
    return SALES_STATUS_FILTERS.reduce((counts, option) => {
      counts[option.value] = orders.filter((o) =>
        option.matches((o.orderStatus || '').toLowerCase(), o)
      ).length;
      return counts;
    }, {});
  }, [orders]);

  const activeStatusOption =
    SALES_STATUS_FILTERS.find((opt) => opt.value === statusFilter) || SALES_STATUS_FILTERS[0];

  const filteredOrders = useMemo(() => {
    const query = searchTerm.toLowerCase();
    return orders.filter((o) => {
      const matchesSearch =
        (o.id || '').toLowerCase().includes(query) ||
        (o.customerName || '').toLowerCase().includes(query);

      if (!matchesSearch) return false;
      return activeStatusOption.matches((o.orderStatus || '').toLowerCase(), o);
    });
  }, [orders, searchTerm, activeStatusOption]);

  return (
    <div style={{ padding: '2rem 2.5rem', color: 'var(--text-primary)' }}>
      <div style={{ marginBottom: '2rem' }}>
        <h2 style={{ margin: 0, fontSize: '1.75rem', fontWeight: 800 }}>Sales Order Approval</h2>
        <p style={{ margin: '6px 0 0', color: 'var(--text-muted)' }}>Review customer orders and approve them to forward to Finance.</p>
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

      <div style={{ background: 'var(--bg-secondary)', borderRadius: 16, border: '1px solid var(--border)', padding: '1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '0.6rem', marginBottom: '1rem' }}>
          <button
            type="button"
            onClick={() => handleChangeStatusFilter('all')}
            style={{
              padding: '8px 14px',
              borderRadius: 8,
              border: statusFilter !== 'refund_requested' ? '1px solid rgba(34,197,94,0.45)' : '1px solid var(--border)',
              background: statusFilter !== 'refund_requested' ? 'rgba(34,197,94,0.12)' : 'var(--bg-primary)',
              color: statusFilter !== 'refund_requested' ? '#4ade80' : 'var(--text-primary)',
              fontWeight: 700,
              fontSize: '0.82rem',
              cursor: 'pointer'
            }}
          >
            All Orders ({orders.length})
          </button>
          <button
            type="button"
            onClick={() => handleChangeStatusFilter('refund_requested')}
            style={{
              padding: '8px 14px',
              borderRadius: 8,
              border: statusFilter === 'refund_requested'
                ? '1px solid #ea580c'
                : (statusCounts.refund_requested > 0 ? '1px solid rgba(234,88,12,0.45)' : '1px solid var(--border)'),
              background: statusFilter === 'refund_requested'
                ? 'rgba(234,88,12,0.18)'
                : (statusCounts.refund_requested > 0 ? 'rgba(234,88,12,0.08)' : 'var(--bg-primary)'),
              color: statusCounts.refund_requested > 0 || statusFilter === 'refund_requested' ? '#fb923c' : 'var(--text-primary)',
              fontWeight: 700,
              fontSize: '0.82rem',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8
            }}
          >
            <span>Refund Requests</span>
            <span
              style={{
                minWidth: 20,
                height: 20,
                padding: '0 6px',
                borderRadius: 999,
                background: statusCounts.refund_requested > 0 ? '#ea580c' : 'var(--bg-secondary)',
                color: statusCounts.refund_requested > 0 ? '#ffffff' : 'var(--text-muted)',
                fontSize: '0.72rem',
                fontWeight: 800,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              {statusCounts.refund_requested || 0}
            </span>
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
          <div style={{ position: 'relative', flex: '1 1 240px', maxWidth: '300px' }}>
            <SearchIcon sx={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', fontSize: 18 }} />
            <input 
              type="text" 
              placeholder="Search orders..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{ width: '100%', minHeight: '40px', padding: '9px 10px 9px 40px', background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)', outline: 'none', boxSizing: 'border-box' }}
            />
          </div>

          <OrderStatusFilterSelect
            value={statusFilter}
            onChange={handleChangeStatusFilter}
            options={SALES_STATUS_FILTERS}
            counts={statusCounts}
            ariaLabel="Filter sales orders by status"
            height={40}
            borderRadius="8px"
          />
        </div>

        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border)', textAlign: 'left', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
              <th style={{ padding: '1rem' }}>Order ID</th>
              <th style={{ padding: '1rem' }}>Customer</th>
              <th style={{ padding: '1rem' }}>Amount</th>
              <th style={{ padding: '1rem' }}>Status</th>
              <th style={{ padding: '1rem', textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="5" style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--text-muted)' }}>
                  <div style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
                    <CircularProgress size={30} sx={{ color: '#22c55e' }} />
                    <span style={{ fontSize: '0.9rem', fontWeight: 600 }}>Loading sales orders...</span>
                  </div>
                </td>
              </tr>
            ) : (
              <>
                {filteredOrders.map(order => (
                  <tr 
                    key={order.id} 
                    style={{ borderBottom: '1px solid var(--border)', transition: 'background 0.15s ease' }}
                    onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255, 255, 255, 0.02)'; }}
                    onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; }}
                  >
                    <td style={{ padding: '1rem', fontWeight: 600, color: '#4ade80', whiteSpace: 'nowrap' }}>{order.id}</td>
                    <td style={{ padding: '1rem' }}>{order.customerName}</td>
                    <td style={{ padding: '1rem', color: '#22c55e', fontWeight: 600, whiteSpace: 'nowrap' }}>₱{order.totalAmount.toLocaleString()}</td>
                    <td style={{ padding: '1rem', whiteSpace: 'nowrap' }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <StatusBadge status={order.orderStatus} />
                        <RefundRequestBadge refundRequest={order.refundRequest} />
                      </div>
                    </td>
                    <td style={{ padding: '1rem', textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, justifyContent: 'flex-end' }}>
                        <button 
                          onClick={() => handleViewOrderDetails(order)} 
                          title="View Order Details"
                          style={{ 
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 6,
                            padding: '6px 14px',
                            borderRadius: 8,
                            background: 'var(--bg-primary)',
                            border: '1px solid var(--border-light, var(--border))',
                            color: 'var(--text-primary)',
                            fontSize: '0.78rem',
                            fontWeight: 600,
                            cursor: 'pointer',
                            transition: 'all 0.18s cubic-bezier(0.4, 0, 0.2, 1)',
                            boxShadow: '0 1px 2px rgba(0,0,0,0.03)'
                          }}
                          onMouseEnter={e => {
                            e.currentTarget.style.borderColor = 'var(--green, #22c55e)';
                            e.currentTarget.style.color = 'var(--green, #22c55e)';
                            e.currentTarget.style.background = 'rgba(34, 197, 94, 0.08)';
                            e.currentTarget.style.transform = 'translateX(2px)';
                          }}
                          onMouseLeave={e => {
                            e.currentTarget.style.borderColor = 'var(--border-light, var(--border))';
                            e.currentTarget.style.color = 'var(--text-primary)';
                            e.currentTarget.style.background = 'var(--bg-primary)';
                            e.currentTarget.style.transform = 'translateX(0)';
                          }}
                        >
                          <span>View Details</span>
                          <ChevronRightIcon sx={{ fontSize: 15 }} />
                        </button>

                        {order.orderStatus === 'pending' && order.refundRequest?.status !== 'pending' && (
                          <span style={{ display: 'inline-flex', gap: 6 }}>
                            <button 
                              onClick={() => handleApprove(order)} 
                              disabled={Boolean(processingId)}
                              style={{ 
                                background: processingId === order.rawId ? 'rgba(34,197,94,0.3)' : 'rgba(34,197,94,0.1)', 
                                color: '#4ade80', 
                                border: '1px solid rgba(74,222,128,0.3)', 
                                padding: '6px 12px', 
                                borderRadius: 8, 
                                cursor: processingId ? 'not-allowed' : 'pointer', 
                                fontWeight: 600, 
                                fontSize: '0.78rem',
                                opacity: processingId && processingId !== order.rawId ? 0.6 : 1,
                                transition: 'all 0.18s ease'
                              }}
                            >
                              {processingId === order.rawId ? 'Approving...' : 'Approve'}
                            </button>
                            <button 
                              onClick={() => handleReject(order)} 
                              disabled={Boolean(processingId)}
                              title="Reject / Cancel Duplicate Order" 
                              style={{ 
                                background: processingId === order.rawId ? 'rgba(239,68,68,0.3)' : 'rgba(239,68,68,0.1)', 
                                color: '#ef4444', 
                                border: '1px solid rgba(239,68,68,0.3)', 
                                padding: '6px 10px', 
                                borderRadius: 8, 
                                cursor: processingId ? 'not-allowed' : 'pointer', 
                                fontWeight: 600, 
                                fontSize: '0.78rem',
                                opacity: processingId && processingId !== order.rawId ? 0.6 : 1,
                                transition: 'all 0.18s ease'
                              }}
                            >
                              {processingId === order.rawId ? 'Rejecting...' : 'Reject'}
                            </button>
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredOrders.length === 0 && (
                  <tr>
                    <td colSpan="5" style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                      {fetchError ? 'Unable to load sales orders right now.' : 'No orders found.'}
                    </td>
                  </tr>
                )}
              </>
            )}
          </tbody>
        </table>
      </div>

      {selectedOrder && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50, padding: '1rem' }}>
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ background: 'var(--bg-secondary)', width: '100%', maxWidth: 640, maxHeight: '90vh', overflowY: 'auto', borderRadius: 16, border: '1px solid var(--border)', boxShadow: '0 20px 40px -10px rgba(0, 0, 0, 0.4)' }}
          >
            <div style={{ padding: '1.25rem 1.5rem', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800 }}>Order Details {selectedOrder.id}</h3>
                <StatusBadge status={selectedOrder.orderStatus} />
                <RefundRequestBadge refundRequest={selectedOrder.refundRequest} />
              </div>
              <button 
                onClick={() => setSelectedOrder(null)} 
                style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 4, borderRadius: 6, display: 'flex', alignItems: 'center' }}
                title="Close"
              >
                <CloseIcon sx={{ fontSize: 20 }} />
              </button>
            </div>

            <div style={{ padding: '1.5rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '10px', marginBottom: '10px' }}>
                <div style={{ background: 'var(--bg-primary)', padding: '10px 14px', borderRadius: 10, border: '1px solid var(--border)' }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600, letterSpacing: '0.5px' }}>Customer</div>
                  <div style={{ fontWeight: 600, marginTop: 3, color: 'var(--text-primary)' }}>{selectedOrder.customerName}</div>
                </div>
                <div style={{ background: 'var(--bg-primary)', padding: '10px 14px', borderRadius: 10, border: '1px solid var(--border)' }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600, letterSpacing: '0.5px' }}>Email</div>
                  <div style={{ fontWeight: 600, marginTop: 3, color: 'var(--text-primary)', wordBreak: 'break-all' }}>{selectedOrder.customerEmail}</div>
                </div>
                <div style={{ background: 'var(--bg-primary)', padding: '10px 14px', borderRadius: 10, border: '1px solid var(--border)' }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600, letterSpacing: '0.5px' }}>Total Amount</div>
                  <div style={{ fontWeight: 700, marginTop: 3, color: '#16a34a', fontSize: '1.1rem' }}>₱{selectedOrder.totalAmount.toLocaleString()}</div>
                </div>
                <div style={{ background: 'var(--bg-primary)', padding: '10px 14px', borderRadius: 10, border: '1px solid var(--border)' }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600, letterSpacing: '0.5px' }}>Delivery Method</div>
                  <div style={{ fontWeight: 600, marginTop: 3, color: 'var(--text-primary)' }}>{selectedOrder.fulfillmentType || 'Delivery'}</div>
                </div>
              </div>

              {/* Show the delivery destination or store pick-up location below the summary grid */}
              {(() => {
                const isPickup = String(selectedOrder.fulfillmentType || '').trim().toLowerCase() === 'pickup';
                const cleanedCityProvince = (selectedOrder.cityProvince || '').replace(/^,\s*/, '').trim();
                const secondaryLocation = [cleanedCityProvince, selectedOrder.zipCode].filter(Boolean).join(' ');

                return (
                  <div style={{ background: 'var(--bg-primary)', padding: '10px 14px', borderRadius: 10, border: '1px solid var(--border)', marginBottom: '1.25rem' }}>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600, letterSpacing: '0.5px' }}>
                      {isPickup ? 'Pick-up Location' : 'Delivery Address'}
                    </div>
                    <div style={{ fontWeight: 600, marginTop: 3, color: 'var(--text-primary)', lineHeight: 1.4 }}>
                      {isPickup
                        ? 'Mega Pacific Metal and Steel — 379 Aguinaldo Highway, Anabu 1-C, Imus City, Cavite'
                        : (selectedOrder.address || 'No delivery address provided')}
                    </div>
                    {!isPickup && secondaryLocation && (
                      <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: 2 }}>
                        {secondaryLocation}
                      </div>
                    )}
                  </div>
                );
              })()}

              {selectedOrder.refundRequest && (
                <div
                  style={{
                    background: selectedOrder.refundRequest.status === 'pending'
                      ? 'rgba(234, 88, 12, 0.08)'
                      : selectedOrder.refundRequest.status === 'approved'
                        ? 'rgba(34, 197, 94, 0.08)'
                        : 'rgba(148, 163, 184, 0.08)',
                    border: selectedOrder.refundRequest.status === 'pending'
                      ? '1px solid rgba(234, 88, 12, 0.35)'
                      : selectedOrder.refundRequest.status === 'approved'
                        ? '1px solid rgba(34, 197, 94, 0.35)'
                        : '1px solid var(--border)',
                    borderRadius: 12,
                    padding: '14px 16px',
                    marginBottom: '1.25rem'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 8 }}>
                    <span style={{ fontWeight: 800, fontSize: '0.88rem', color: 'var(--text-primary)' }}>
                      Customer Refund Request
                    </span>
                    <div style={{ textAlign: 'right' }}>
                      <span style={{ fontWeight: 800, fontSize: '0.92rem', color: '#fb923c', display: 'block' }}>
                        Net Refund Amount: ₱{Number(selectedOrder.refundRequest.requestedAmount || 0).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                      {Number(selectedOrder.refundRequest.gatewayFeeDeducted || 0) > 0 && (
                        <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)', display: 'block' }}>
                          Paid ₱{Number(selectedOrder.refundRequest.grossPaidAmount || 0).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} less ₱{Number(selectedOrder.refundRequest.gatewayFeeDeducted || 0).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} PayPal fee
                        </span>
                      )}
                    </div>
                  </div>
                  <div style={{ fontSize: '0.86rem', color: 'var(--text-primary)', lineHeight: 1.5, marginBottom: 6 }}>
                    <strong>Customer Reason:</strong> {selectedOrder.refundRequest.reason}
                  </div>
                  {selectedOrder.refundRequest.createdAt && (
                    <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                      Submitted: {new Date(selectedOrder.refundRequest.createdAt).toLocaleString('en-US', { timeZone: 'Asia/Manila', month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true })} PHT
                    </div>
                  )}
                  {selectedOrder.refundRequest.status !== 'pending' && (
                    <div style={{ marginTop: 10, paddingTop: 10, borderTop: '1px dashed var(--border)', fontSize: '0.82rem', color: 'var(--text-primary)' }}>
                      <div>
                        <strong>Decision:</strong> {selectedOrder.refundRequest.status === 'approved' ? 'Approved' : 'Rejected'}
                        {selectedOrder.refundRequest.reviewedByName ? ` by ${selectedOrder.refundRequest.reviewedByName}` : ''}
                      </div>
                      {selectedOrder.refundRequest.salesNotes && (
                        <div style={{ marginTop: 4 }}>
                          <strong>Sales Note:</strong> {selectedOrder.refundRequest.salesNotes}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              <div style={{ fontWeight: 700, fontSize: '0.9rem', marginBottom: 8, color: 'var(--text-primary)' }}>Products Ordered:</div>
              <div style={{ background: 'var(--bg-primary)', borderRadius: 10, border: '1px solid var(--border)', padding: '10px 14px', maxHeight: '180px', overflowY: 'auto' }}>
                <ul style={{ padding: 0, margin: 0, listStyle: 'none' }}>
                  {selectedOrder.items.map((i, idx) => {
                    const spec = [
                      i.customLength ? `${i.customLength}m length` : null,
                      i.thickness || i.variantName,
                      i.color
                    ].filter(Boolean).join(' · ');
                    return (
                      <li key={i.id || i.productName || idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 0', borderBottom: idx < selectedOrder.items.length - 1 ? '1px solid var(--border)' : 'none' }}>
                        <div>
                          <span style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: '0.9rem' }}>{i.productName}</span>
                          {spec && <span style={{ display: 'block', color: '#0284c7', fontSize: '0.8rem', marginTop: 2 }}>{spec}</span>}
                        </div>
                        <span style={{ fontWeight: 700, fontSize: '0.85rem', color: 'var(--text-primary)', whiteSpace: 'nowrap', marginLeft: 12 }}>
                          × {i.quantity} {i.customLength ? (i.quantity === 1 ? 'sheet' : 'sheets') : (i.quantity === 1 ? 'unit' : 'units')}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>

            <div style={{ padding: '1.25rem 1.5rem', borderTop: '1px solid var(--border)', background: 'var(--bg-primary)', display: 'flex', flexDirection: 'column', gap: 12 }}>
              <button 
                onClick={() => generateReceiptPDF(selectedOrder)} 
                style={{ 
                  width: '100%',
                  background: 'var(--bg-secondary)', 
                  color: 'var(--text-primary)', 
                  border: '1px solid var(--border)', 
                  padding: '11px 16px', 
                  borderRadius: 10, 
                  cursor: 'pointer', 
                  fontWeight: 600, 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'center', 
                  gap: 8, 
                  fontSize: '0.875rem',
                  transition: 'all 0.2s ease',
                  boxShadow: '0 1px 2px rgba(0,0,0,0.05)'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = 'var(--bg-tertiary)';
                  e.currentTarget.style.borderColor = 'var(--text-muted)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = 'var(--bg-secondary)';
                  e.currentTarget.style.borderColor = 'var(--border)';
                }}
              >
                
                <span>Download Official Receipt (PDF)</span>
              </button>

              {selectedOrder.refundRequest?.status === 'pending' ? (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <button
                    onClick={() => handleRejectRefundRequest(selectedOrder)}
                    disabled={Boolean(processingId)}
                    title="Reject refund request because the order is already being processed"
                    style={{
                      background: 'rgba(239, 68, 68, 0.08)',
                      color: '#dc2626',
                      border: '1px solid rgba(239, 68, 68, 0.35)',
                      padding: '11px 16px',
                      borderRadius: 10,
                      cursor: processingId ? 'not-allowed' : 'pointer',
                      fontWeight: 700,
                      fontSize: '0.875rem',
                      opacity: processingId ? 0.6 : 1,
                      transition: 'all 0.2s ease'
                    }}
                  >
                    {processingId === selectedOrder.rawId ? 'Processing...' : 'Reject Refund'}
                  </button>

                  <button
                    onClick={() => handleApproveRefundRequest(selectedOrder)}
                    disabled={Boolean(processingId)}
                    title="Approve refund request, cancel order, and forward to Finance"
                    style={{
                      background: 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)',
                      color: '#ffffff',
                      border: 'none',
                      padding: '11px 20px',
                      borderRadius: 10,
                      cursor: processingId ? 'not-allowed' : 'pointer',
                      fontWeight: 700,
                      fontSize: '0.875rem',
                      opacity: processingId ? 0.6 : 1,
                      boxShadow: '0 4px 12px rgba(34, 197, 94, 0.25)',
                      transition: 'all 0.2s ease'
                    }}
                  >
                    {processingId === selectedOrder.rawId ? 'Approving...' : 'Approve Refund'}
                  </button>
                </div>
              ) : selectedOrder.orderStatus === 'pending' ? (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.35fr', gap: 12 }}>
                  <button 
                    onClick={() => handleReject(selectedOrder.rawId)} 
                    disabled={Boolean(processingId)}
                    title="Reject / Cancel Duplicate Order"
                    style={{ 
                      background: 'rgba(239, 68, 68, 0.08)', 
                      color: '#dc2626', 
                      border: '1px solid rgba(239, 68, 68, 0.35)', 
                      padding: '11px 16px', 
                      borderRadius: 10, 
                      cursor: processingId ? 'not-allowed' : 'pointer', 
                      fontWeight: 600,
                      fontSize: '0.875rem',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 8,
                      opacity: processingId ? 0.6 : 1,
                      transition: 'all 0.2s ease'
                    }}
                    onMouseEnter={(e) => {
                      if (!processingId) {
                        e.currentTarget.style.background = 'rgba(239, 68, 68, 0.15)';
                        e.currentTarget.style.borderColor = '#ef4444';
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (!processingId) {
                        e.currentTarget.style.background = 'rgba(239, 68, 68, 0.08)';
                        e.currentTarget.style.borderColor = 'rgba(239, 68, 68, 0.35)';
                      }
                    }}
                  >
                    
                    <span>{processingId === selectedOrder.rawId ? 'Processing...' : 'Reject / Cancel'}</span>
                  </button>

                  <button 
                    onClick={() => handleApprove(selectedOrder)} 
                    disabled={Boolean(processingId)}
                    title="Approve order and forward to Finance"
                    style={{ 
                      background: 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)', 
                      color: '#ffffff', 
                      border: 'none', 
                      padding: '11px 20px', 
                      borderRadius: 10, 
                      cursor: processingId ? 'not-allowed' : 'pointer', 
                      fontWeight: 600,
                      fontSize: '0.875rem',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 8,
                      opacity: processingId ? 0.6 : 1,
                      boxShadow: '0 4px 12px rgba(34, 197, 94, 0.25)',
                      transition: 'all 0.2s ease'
                    }}
                    onMouseEnter={(e) => {
                      if (!processingId) {
                        e.currentTarget.style.transform = 'translateY(-1px)';
                        e.currentTarget.style.boxShadow = '0 6px 16px rgba(34, 197, 94, 0.4)';
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (!processingId) {
                        e.currentTarget.style.transform = 'translateY(0)';
                        e.currentTarget.style.boxShadow = '0 4px 12px rgba(34, 197, 94, 0.25)';
                      }
                    }}
                  >
                    
                    <span>{processingId === selectedOrder.rawId ? 'Approving...' : 'Approve & Forward to Finance'}</span>
                  </button>
                </div>
              ) : (
                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Custom Metal & Steel Message / Warning Dialog */}
      <CustomMessageDialog {...dialogState} />
    </div>
  );
};

export default OrderManagement;
