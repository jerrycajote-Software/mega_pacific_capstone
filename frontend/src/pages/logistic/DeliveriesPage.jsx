import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import { Box, CircularProgress } from '@mui/material';
import { getStoredAuthToken } from '../../utils/authApiHelper';
import LogisticsPaymentProofModal from '../../components/LogisticsPaymentProofModal';
import ProofImagePreviewModal from '../../components/ProofImagePreviewModal';
import OfficialReceiptModal from '../../components/OfficialReceiptModal';
import LogisticOrderDrawer from '../../components/logistic/LogisticOrderDrawer';
import OrderStatusFilterSelect from '../../components/OrderStatusFilterSelect';
import { generateReceiptPDF } from '../../utils/documentGenerator';
import { getOrderProofCopy } from '../../utils/orderProofLabels';
import {
  CustomSearchIcon as SearchIcon,
  CustomChevronRightIcon as ChevronRightIcon,
  CustomCloseIcon as CloseIcon,
  CustomAccessTimeIcon as AccessTimeIcon,
  CustomCheckCircleIcon as CheckCircleIcon,
  CustomStorefrontIcon as StorefrontIcon,
  CustomLocalShippingIcon as LocalShippingIcon
} from '../../components/icons';

const LOGISTICS_STATUS_FILTERS = [
  { value: 'all', label: 'All Statuses', dotColor: null, matches: () => true },
  { value: 'sales_approved', label: 'Ready to Prepare', dotColor: '#b45309', matches: (s) => s === 'sales_approved' || s === 'finance_verified' },
  { value: 'processing', label: 'In Production', dotColor: '#b45309', matches: (s) => s === 'processing' },
  { value: 'shipped', label: 'Loaded on Truck', dotColor: '#0369a1', matches: (s) => s === 'shipped' },
  { value: 'out_for_delivery', label: 'Out for Delivery', dotColor: '#0369a1', matches: (s) => s === 'out_for_delivery' },
  { value: 'ready_for_pickup', label: 'Ready for Pick-up', dotColor: '#0369a1', matches: (s) => s === 'ready_for_pickup' },
  { value: 'completed', label: 'Completed', dotColor: '#15803d', matches: (s) => s === 'completed' || s === 'delivered' },
];

const checkIsOrderPending50 = (order) =>
  Boolean(
    order?.isPending50Payment ||
    order?.paymentSummary?.isPending50Payment ||
    (order?.paymentStatus || '').toLowerCase().includes('50%')
  );

const StatusBadge = ({ status }) => {
  const s = status ? status.toLowerCase() : '';
  let color = 'var(--erp-accent-text)';
  let bg = 'var(--erp-accent-soft)';
  let icon = <AccessTimeIcon sx={{ fontSize: 13 }} />;

  if (s === 'sales_approved' || s === 'finance_verified' || s === 'processing') {
    color = 'var(--erp-warning)';
    bg = 'var(--erp-warning-soft)';
  } else if (s === 'ready_for_pickup') {
    color = 'var(--erp-accent-text)';
    bg = 'var(--erp-accent-soft)';
    icon = <StorefrontIcon sx={{ fontSize: 13 }} />;
  } else if (s === 'shipped' || s === 'out_for_delivery') {
    color = 'var(--erp-accent-text)';
    bg = 'var(--erp-accent-soft)';
    icon = <LocalShippingIcon sx={{ fontSize: 13 }} />;
  } else if (s === 'completed' || s === 'delivered') {
    color = 'var(--erp-success)';
    bg = 'var(--erp-success-soft)';
    icon = <CheckCircleIcon sx={{ fontSize: 13 }} />;
  }

  const label = s === 'ready_for_pickup' ? 'Ready for Pick-up' : (status || 'Unknown').replace(/_/g, ' ');

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        padding: '3px 8px',
        borderRadius: 4,
        background: bg,
        color,
        fontSize: 11.5,
        fontWeight: 600,
      }}
    >
      {icon}
      <span style={{ textTransform: 'capitalize' }}>{label}</span>
    </span>
  );
};

const DeliveriesPage = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [fulfillmentFilter, setFulfillmentFilter] = useState('all');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [receiptOrder, setReceiptOrder] = useState(null);
  const [updating, setUpdating] = useState(false);
  const [actionFeedback, setActionFeedback] = useState(null);
  const [proofPreviewState, setProofPreviewState] = useState({
    open: false,
    imageUrl: '',
    title: '',
    subtitle: '',
    downloadFileName: 'proof-photo.jpg',
  });
  const [proofModalState, setProofModalState] = useState({
    open: false,
    order: null,
    targetStatus: 'completed',
    isRetroactiveProof: false,
  });

  // Fetch logistics orders and track initial loading and error states
  const fetchOrders = async ({ showLoader = false } = {}) => {
    if (showLoader) {
      setLoading(true);
    }
    try {
      const token = getStoredAuthToken();
      if (!token) {
        setFetchError('Your session has expired. Please sign in again to view deliveries and pick-ups.');
        return;
      }
      const API_URL = import.meta.env.VITE_API_URL || '';
      const res = await axios.get(`${API_URL}/api/logistic/orders`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.data?.success) {
        setOrders((prev) => {
          const next = res.data.data || [];
          if (JSON.stringify(prev) === JSON.stringify(next)) return prev;
          return next;
        });
        setFetchError('');
      } else {
        setFetchError(res.data?.message || 'Unable to load deliveries and pick-ups right now.');
      }
    } catch (err) {
      console.error('Failed to fetch logistic orders', err);
      const errorMessage =
        err.response?.data?.message ||
        err.response?.data?.error ||
        'Unable to load deliveries and pick-ups. Please check your connection and try again.';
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

  const handleUpdateStatus = async (id, newStatus, _isSignal = false, paymentProofImage = null) => {
    try {
      setUpdating(true);
      const token = getStoredAuthToken();
      if (!token) {
        setActionFeedback({
          type: 'error',
          text: 'Your session has expired. Please sign in again to update this order.',
        });
        return;
      }
      const API_URL = import.meta.env.VITE_API_URL || '';
      const payload = { status: newStatus };
      if (paymentProofImage) {
        payload.paymentProofImage = paymentProofImage;
      }

      const res = await axios.patch(
        `${API_URL}/api/logistic/orders/${id}/status`,
        payload,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (res.data.success) {
        const updatedRecord = res.data.data || {};
        await fetchOrders();
        if (selectedOrder && selectedOrder.rawId === id) {
          setSelectedOrder((prev) => ({
            ...prev,
            orderStatus: updatedRecord.status || newStatus,
            paymentStatus: updatedRecord.paymentStatus || prev.paymentStatus,
            paymentSummary: updatedRecord.paymentSummary || prev.paymentSummary,
            isPending50Payment: Boolean(updatedRecord.paymentSummary?.isPending50Payment),
            paymentProofUrl: updatedRecord.paymentProofUrl || prev.paymentProofUrl,
            balanceConfirmedAt: updatedRecord.balanceConfirmedAt || prev.balanceConfirmedAt,
            balanceConfirmedByName: updatedRecord.balanceConfirmedByName || prev.balanceConfirmedByName,
          }));
        }
        setProofModalState({ open: false, order: null, targetStatus: 'completed', isRetroactiveProof: false });

        if (newStatus === 'ready_for_pickup') {
          setActionFeedback({
            type: 'success',
            text: 'Ready for Pick-up notice sent! Customer has been alerted via browser notification and email.',
          });
        } else if (newStatus === 'out_for_delivery') {
          setActionFeedback({
            type: 'success',
            text: 'Order marked Out for Delivery! Customer has been notified via browser alert and email.',
          });
        } else if (newStatus === 'completed' || newStatus === 'delivered') {
          setActionFeedback({
            type: 'success',
            text: res.data.message || 'Order completed and full payment confirmed!',
          });
        }
        setTimeout(() => setActionFeedback(null), 6500);
      }
    } catch (err) {
      console.error('Failed to update status', err);
      setActionFeedback({
        type: 'error',
        text: err.response?.data?.error || err.message || 'Failed to update order status.',
      });
    } finally {
      setUpdating(false);
    }
  };

  // Require delivery or pick-up photo proof before completing any order unless proof is already attached
  const handleInitiateOrderCompletion = (order, targetStatus = 'completed') => {
    if (!order?.paymentProofUrl || checkIsOrderPending50(order)) {
      setProofModalState({
        open: true,
        order,
        targetStatus,
        isRetroactiveProof: false,
      });
      return;
    }
    handleUpdateStatus(order.rawId, targetStatus);
  };

  // Allow Logistics to attach a missing delivery or pick-up proof photo on past completed orders
  const handleOpenMissingProofUpload = (order) => {
    setProofModalState({
      open: true,
      order,
      targetStatus: order?.orderStatus === 'delivered' ? 'delivered' : 'completed',
      isRetroactiveProof: true,
    });
  };

  const handleChangeStatusFilter = (nextStatus) => {
    setStatusFilter(nextStatus);
  };

  const deliveryOrdersCount = orders.filter((o) => (o.fulfillmentType || 'Delivery') === 'Delivery').length;
  const pickupOrdersCount = orders.filter((o) => o.fulfillmentType === 'Pickup').length;
  const awaitingSignalCount = orders.filter(
    (o) =>
      o.fulfillmentType === 'Pickup' &&
      (o.orderStatus === 'sales_approved' || o.orderStatus === 'processing' || o.orderStatus === 'finance_verified')
  ).length;
  const pending50Count = orders.filter(checkIsOrderPending50).length;

  // Apply handover method filter first so status dropdown counts reflect the active tab
  const ordersByHandover = useMemo(() => {
    return orders.filter((o) => {
      if (fulfillmentFilter === 'delivery') {
        return (o.fulfillmentType || 'Delivery') === 'Delivery';
      }
      if (fulfillmentFilter === 'pickup') {
        return o.fulfillmentType === 'Pickup';
      }
      if (fulfillmentFilter === 'pending_50') {
        return checkIsOrderPending50(o);
      }
      if (fulfillmentFilter === 'awaiting_signal') {
        return (
          o.fulfillmentType === 'Pickup' &&
          (o.orderStatus === 'sales_approved' || o.orderStatus === 'processing' || o.orderStatus === 'finance_verified')
        );
      }
      return true;
    });
  }, [orders, fulfillmentFilter]);

  const statusCounts = useMemo(() => {
    return LOGISTICS_STATUS_FILTERS.reduce((counts, option) => {
      counts[option.value] = ordersByHandover.filter((o) =>
        option.matches((o.orderStatus || '').toLowerCase())
      ).length;
      return counts;
    }, {});
  }, [ordersByHandover]);

  const activeStatusOption =
    LOGISTICS_STATUS_FILTERS.find((opt) => opt.value === statusFilter) || LOGISTICS_STATUS_FILTERS[0];

  const filteredOrders = useMemo(() => {
    const query = searchTerm.toLowerCase();
    return ordersByHandover.filter((o) => {
      const matchesSearch =
        o.id.toLowerCase().includes(query) ||
        o.customerName.toLowerCase().includes(query) ||
        (o.contactNumber || '').toLowerCase().includes(query) ||
        (o.customerEmail || '').toLowerCase().includes(query);

      if (!matchesSearch) return false;

      return activeStatusOption.matches((o.orderStatus || '').toLowerCase());
    });
  }, [ordersByHandover, searchTerm, activeStatusOption]);

  const handoverTabs = [
    { key: 'all', label: `All Orders (${orders.length})` },
    { key: 'delivery', label: `Truck Delivery (${deliveryOrdersCount})` },
    { key: 'pickup', label: `Store Pick-up (${pickupOrdersCount})` },
    ...(pending50Count > 0 ? [{ key: 'pending_50', label: `Pending 50% Balance (${pending50Count})` }] : []),
    ...(awaitingSignalCount > 0 ? [{ key: 'awaiting_signal', label: `Needs Pick-up Notice (${awaitingSignalCount})` }] : []),
  ];

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
      <div>
        <h1 style={{ margin: 0, fontSize: 20, fontWeight: 700, letterSpacing: '-0.02em', color: 'var(--erp-text)' }}>
          Deliveries &amp; Store Pick-Up Queue
        </h1>
        <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--erp-text-muted)' }}>
          Manage truck deliveries, notify pick-up customers, and record photo proof for completed handovers.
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

      {actionFeedback && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            padding: '12px 16px',
            borderRadius: 6,
            background: actionFeedback.type === 'error' ? 'var(--erp-danger-soft)' : 'var(--erp-success-soft)',
            border: actionFeedback.type === 'error' ? '1px solid rgba(220, 38, 38, 0.3)' : '1px solid rgba(21, 128, 61, 0.25)',
            color: actionFeedback.type === 'error' ? 'var(--erp-danger)' : 'var(--erp-success)',
            fontWeight: 600,
            fontSize: 13,
          }}
        >
          <span>{actionFeedback.text}</span>
          <button
            type="button"
            onClick={() => setActionFeedback(null)}
            aria-label="Dismiss status message"
            style={{ background: 'transparent', border: 'none', color: 'inherit', cursor: 'pointer', padding: 4 }}
          >
            <CloseIcon fontSize="small" />
          </button>
        </div>
      )}

      {/* Handover tabs + search/status controls */}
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
          {handoverTabs.map((tab) => {
            const active = fulfillmentFilter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFulfillmentFilter(tab.key)}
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

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', paddingBottom: 8 }}>
          <div style={{ position: 'relative', width: 250, maxWidth: '100%' }}>
            <SearchIcon sx={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--erp-text-muted)', fontSize: 17, pointerEvents: 'none' }} />
            <input
              type="text"
              placeholder="Search Order ID, name, phone..."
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
                outline: 'none',
                fontSize: 13,
                boxSizing: 'border-box',
              }}
            />
          </div>

          <OrderStatusFilterSelect
            value={statusFilter}
            onChange={handleChangeStatusFilter}
            options={LOGISTICS_STATUS_FILTERS}
            counts={statusCounts}
            ariaLabel="Filter orders by status"
          />
        </div>
      </div>

      {/* Main queue container */}
      <div className="erp-surface" style={{ overflow: 'hidden' }}>
        {loading ? (
          <div style={{ padding: '48px 16px', textAlign: 'center', color: 'var(--erp-text-muted)' }}>
            <div style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
              <CircularProgress size={28} sx={{ color: 'var(--erp-accent)' }} />
              <span style={{ fontSize: 13, fontWeight: 500 }}>Loading deliveries and pick-up orders...</span>
            </div>
          </div>
        ) : (
          <>
            {/* Desktop Table View */}
            <div className="logistics-desktop-table" style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', minWidth: 780, borderCollapse: 'collapse', textAlign: 'left', fontSize: 13 }}>
                <thead>
                  <tr style={{ background: 'var(--erp-surface-muted)', borderBottom: '1px solid var(--erp-border)' }}>
                    <th style={{ padding: '10px 16px', fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--erp-text-muted)' }}>Order ID</th>
                    <th style={{ padding: '10px 14px', fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--erp-text-muted)' }}>Customer &amp; Contact</th>
                    <th style={{ padding: '10px 14px', fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--erp-text-muted)' }}>Method &amp; Payment</th>
                    <th style={{ padding: '10px 14px', fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--erp-text-muted)' }}>Status</th>
                    <th style={{ padding: '10px 16px', fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--erp-text-muted)', textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredOrders.map((order) => {
                    const isPickup = order.fulfillmentType === 'Pickup';
                    const isPending50 = checkIsOrderPending50(order);
                    const isCompletedOrder = order.orderStatus === 'completed' || order.orderStatus === 'delivered';
                    const proofCopy = getOrderProofCopy(order);
                    const pendingBal = order.pendingBalanceAmount ?? Math.round((order.totalAmount || 0) * 0.5 * 100) / 100;
                    const canSignalPickup =
                      isPickup &&
                      (order.orderStatus === 'sales_approved' ||
                        order.orderStatus === 'finance_verified' ||
                        order.orderStatus === 'processing');
                    const isReadyPickup = isPickup && order.orderStatus === 'ready_for_pickup';
                    const canCompleteDelivery = !isPickup && order.orderStatus === 'out_for_delivery';

                    return (
                      <tr
                        key={order.id}
                        onClick={() => setSelectedOrder(order)}
                        style={{ borderBottom: '1px solid var(--erp-border)', cursor: 'pointer' }}
                      >
                        <td className="erp-mono" style={{ padding: '12px 16px', fontWeight: 700, color: 'var(--erp-accent-text)' }}>
                          {order.id}
                        </td>
                        <td style={{ padding: '12px 14px' }}>
                          <div style={{ fontWeight: 600, color: 'var(--erp-text)' }}>{order.customerName}</div>
                          <div style={{ fontSize: 12, color: 'var(--erp-text-muted)', marginTop: 2 }}>
                            {order.contactNumber || (order.customerEmail && order.customerEmail !== 'Unknown' ? order.customerEmail : 'No contact provided')}
                          </div>
                        </td>
                        <td style={{ padding: '12px 14px' }}>
                          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 4 }}>
                            <span
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 6,
                                padding: '2px 8px',
                                borderRadius: 4,
                                fontSize: 11.5,
                                fontWeight: 600,
                                background: 'var(--erp-accent-soft)',
                                color: 'var(--erp-accent-text)',
                              }}
                            >
                              {isPickup ? <StorefrontIcon sx={{ fontSize: 13 }} /> : <LocalShippingIcon sx={{ fontSize: 13 }} />}
                              {isPickup ? 'Store Pick-up' : 'Truck Delivery'}
                            </span>
                            {isPending50 ? (
                              <span className="erp-tabular" style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--erp-warning)' }}>
                                Pending 50%: ₱{pendingBal.toLocaleString()}
                              </span>
                            ) : (
                              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                                <span style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--erp-success)' }}>
                                  Paid in Full {order.paymentProofUrl ? `· ${proofCopy.shortBadge}` : ''}
                                </span>
                                {isCompletedOrder && !order.paymentProofUrl && (
                                  <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--erp-warning)', background: 'var(--erp-warning-soft)', padding: '1px 6px', borderRadius: 4 }}>
                                    Missing Proof
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                        </td>
                        <td style={{ padding: '12px 14px' }}>
                          <StatusBadge status={order.orderStatus} />
                        </td>
                        <td
                          style={{ padding: '12px 16px', textAlign: 'right', whiteSpace: 'nowrap' }}
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                            {canSignalPickup && (
                              <button
                                type="button"
                                disabled={updating}
                                onClick={() => handleUpdateStatus(order.rawId, 'ready_for_pickup', true)}
                                className="erp-btn-primary"
                                style={{ height: 32, padding: '0 10px', fontSize: 12 }}
                              >
                                Notify Ready
                              </button>
                            )}

                            {isReadyPickup && (
                              <button
                                type="button"
                                disabled={updating}
                                onClick={() => handleInitiateOrderCompletion(order, 'completed')}
                                className="erp-btn-primary"
                                style={{ height: 32, padding: '0 10px', fontSize: 12 }}
                              >
                                {isPending50 ? 'Confirm 50% & Complete' : 'Submit Proof & Complete'}
                              </button>
                            )}

                            {canCompleteDelivery && (
                              <button
                                type="button"
                                disabled={updating}
                                onClick={() => handleInitiateOrderCompletion(order, 'completed')}
                                className="erp-btn-primary"
                                style={{ height: 32, padding: '0 10px', fontSize: 12 }}
                              >
                                {isPending50 ? 'Confirm 50% & Deliver' : 'Submit Proof & Deliver'}
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => setSelectedOrder(order)}
                              className="erp-btn-secondary"
                              style={{ height: 32, padding: '0 10px', fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                            >
                              <span>Inspect</span>
                              <ChevronRightIcon sx={{ fontSize: 14 }} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {filteredOrders.length === 0 && (
                    <tr>
                      <td colSpan="5" style={{ textAlign: 'center', padding: '40px 16px', color: 'var(--erp-text-muted)' }}>
                        {fetchError ? 'Unable to load deliveries and pick-up orders right now.' : 'No orders found matching the filter criteria.'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Mobile Card View */}
            <div className="logistics-mobile-cards" style={{ padding: 12 }}>
              {filteredOrders.map((order) => {
                const isPickup = order.fulfillmentType === 'Pickup';
                const isPending50 = checkIsOrderPending50(order);
                const pendingBal = order.pendingBalanceAmount ?? Math.round((order.totalAmount || 0) * 0.5 * 100) / 100;
                const canSignalPickup =
                  isPickup &&
                  (order.orderStatus === 'sales_approved' ||
                    order.orderStatus === 'finance_verified' ||
                    order.orderStatus === 'processing');
                const isReadyPickup = isPickup && order.orderStatus === 'ready_for_pickup';
                const canShip =
                  !isPickup &&
                  (order.orderStatus === 'sales_approved' ||
                    order.orderStatus === 'finance_verified' ||
                    order.orderStatus === 'processing');
                const canOutForDelivery = !isPickup && order.orderStatus === 'shipped';
                const canCompleteDelivery = !isPickup && order.orderStatus === 'out_for_delivery';

                return (
                  <div
                    key={`mobile-${order.id}`}
                    style={{
                      background: 'var(--erp-subtle)',
                      border: isPending50 ? '1px solid rgba(180, 83, 9, 0.35)' : '1px solid var(--erp-border)',
                      borderRadius: 6,
                      padding: 14,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 10,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <span className="erp-mono" style={{ fontWeight: 700, fontSize: 14, color: 'var(--erp-accent-text)' }}>{order.id}</span>
                      <StatusBadge status={order.orderStatus} />
                    </div>

                    <div>
                      <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--erp-text)' }}>{order.customerName}</div>
                      {order.contactNumber ? (
                        <a
                          href={`tel:${order.contactNumber}`}
                          style={{ fontSize: 12.5, color: 'var(--erp-accent-text)', fontWeight: 600, textDecoration: 'none', display: 'inline-block', marginTop: 2 }}
                        >
                          {order.contactNumber}
                        </a>
                      ) : (
                        <div style={{ fontSize: 12, color: 'var(--erp-text-muted)', marginTop: 2 }}>
                          {order.customerEmail || 'No contact provided'}
                        </div>
                      )}
                      <div style={{ fontSize: 12, color: 'var(--erp-text-muted)', marginTop: 4 }}>
                        {isPickup ? 'Store Pick-up (Imus Plant)' : (order.address || order.cityProvince || 'Delivery Address')}
                      </div>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, paddingTop: 8, borderTop: '1px solid var(--erp-border)' }}>
                      <span style={{ padding: '2px 8px', borderRadius: 4, fontSize: 11.5, fontWeight: 600, background: 'var(--erp-accent-soft)', color: 'var(--erp-accent-text)' }}>
                        {isPickup ? 'Store Pick-up' : 'Truck Delivery'}
                      </span>
                      {isPending50 ? (
                        <span className="erp-tabular" style={{ fontSize: 12, fontWeight: 700, color: 'var(--erp-warning)' }}>
                          Pending 50%: ₱{pendingBal.toLocaleString()}
                        </span>
                      ) : (
                        <span className="erp-tabular" style={{ fontSize: 12, fontWeight: 600, color: 'var(--erp-success)' }}>
                          Paid in Full (₱{(order.totalAmount || 0).toLocaleString()})
                        </span>
                      )}
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {canShip && (
                        <button type="button" disabled={updating} onClick={() => handleUpdateStatus(order.rawId, 'shipped')} className="erp-btn-primary" style={{ minHeight: 40, width: '100%' }}>
                          Mark Loaded on Truck
                        </button>
                      )}
                      {canOutForDelivery && (
                        <button type="button" disabled={updating} onClick={() => handleUpdateStatus(order.rawId, 'out_for_delivery')} className="erp-btn-primary" style={{ minHeight: 40, width: '100%' }}>
                          Mark Out for Delivery
                        </button>
                      )}
                      {canCompleteDelivery && (
                        <button type="button" disabled={updating} onClick={() => handleInitiateOrderCompletion(order, 'completed')} className="erp-btn-primary" style={{ minHeight: 40, width: '100%' }}>
                          {isPending50 ? 'Collect 50% & Complete Delivery' : 'Upload Proof & Complete Delivery'}
                        </button>
                      )}
                      {canSignalPickup && (
                        <button type="button" disabled={updating} onClick={() => handleUpdateStatus(order.rawId, 'ready_for_pickup', true)} className="erp-btn-primary" style={{ minHeight: 40, width: '100%' }}>
                          Notify Customer Ready for Pick-up
                        </button>
                      )}
                      {isReadyPickup && (
                        <button type="button" disabled={updating} onClick={() => handleInitiateOrderCompletion(order, 'completed')} className="erp-btn-primary" style={{ minHeight: 40, width: '100%' }}>
                          {isPending50 ? 'Collect 50% & Complete Pick-up' : 'Upload Proof & Complete Pick-up'}
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => setSelectedOrder(order)}
                        className="erp-btn-secondary"
                        style={{ minHeight: 38, width: '100%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}
                      >
                        <span>Inspect Order</span>
                        <ChevronRightIcon sx={{ fontSize: 15 }} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* Right-side Slide-Over Order & Handover Inspection Drawer */}
      <LogisticOrderDrawer
        order={selectedOrder}
        checkIsOrderPending50={checkIsOrderPending50}
        updating={updating}
        onClose={() => setSelectedOrder(null)}
        onPreviewProof={setProofPreviewState}
        onUpdateStatus={handleUpdateStatus}
        onInitiateCompletion={handleInitiateOrderCompletion}
        onOpenMissingProofUpload={handleOpenMissingProofUpload}
        onViewOfficialReceipt={(order) => setReceiptOrder(order)}
        onDownloadReceiptPdf={(order) => generateReceiptPDF(order)}
      />

      <OfficialReceiptModal
        open={Boolean(receiptOrder)}
        order={receiptOrder}
        onClose={() => setReceiptOrder(null)}
        readOnly={true}
      />

      <LogisticsPaymentProofModal
        open={proofModalState.open}
        order={proofModalState.order}
        targetStatus={proofModalState.targetStatus}
        isRetroactiveProof={proofModalState.isRetroactiveProof}
        onClose={() =>
          setProofModalState({ open: false, order: null, targetStatus: 'completed', isRetroactiveProof: false })
        }
        onConfirmPaymentCompletion={(orderId, status, proofDataUrl) =>
          handleUpdateStatus(orderId, status, false, proofDataUrl)
        }
        isSubmitting={updating}
      />

      <ProofImagePreviewModal
        open={proofPreviewState.open}
        imageUrl={proofPreviewState.imageUrl}
        title={proofPreviewState.title}
        subtitle={proofPreviewState.subtitle}
        downloadFileName={proofPreviewState.downloadFileName}
        onClose={() =>
          setProofPreviewState({ open: false, imageUrl: '', title: '', subtitle: '', downloadFileName: 'proof-photo.jpg' })
        }
      />
    </Box>
  );
};

export default DeliveriesPage;
