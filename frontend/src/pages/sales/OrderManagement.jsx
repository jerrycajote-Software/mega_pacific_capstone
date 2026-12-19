import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import { CircularProgress } from '@mui/material';
import {
  CustomSearchIcon as SearchIcon,
  CustomChevronRightIcon as ChevronRightIcon
} from '../../components/icons';
import { generateReceiptPDF } from '../../utils/documentGenerator';
import CustomMessageDialog from '../../components/CustomMessageDialog';
import OrderStatusFilterSelect from '../../components/OrderStatusFilterSelect';
import OfficialReceiptModal from '../../components/OfficialReceiptModal';
import SalesOrderDrawer, {
  SalesOrderStatusBadge,
  SalesRefundRequestBadge
} from '../../components/sales/SalesOrderDrawer';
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

const QUICK_TABS = [
  { value: 'all', label: 'All Orders' },
  { value: 'pending', label: 'Pending Approval' },
  { value: 'refund_requested', label: 'Refund Requests' },
  { value: 'processing', label: 'In Production' },
  { value: 'completed', label: 'Completed' },
];

const OrderManagement = () => {
  const { user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [receiptOrder, setReceiptOrder] = useState(null);
  const [processingId, setProcessingId] = useState(null);

  const {
    dialogState,
    showSuccess,
    showError,
    showConfirm,
    showPrompt
  } = useCustomDialog();

  const fetchOrders = async ({ showLoader = false } = {}) => {
    if (showLoader) setLoading(true);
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

  const handleApproveOrder = (orderOrId) => {
    if (processingId) return;
    const target = typeof orderOrId === 'object' && orderOrId !== null
      ? orderOrId
      : (orders.find((o) => o.rawId === orderOrId) || { rawId: orderOrId, id: formatOrderNumber(orderOrId) });
    const orderId = formatOrderNumber(target);
    const rawId = target.rawId || target.id;

    showConfirm({
      type: 'order_approval',
      title: 'Confirm Order Approval',
      message: `Are you sure you want to approve Order ${orderId}?`,
      description: 'This will record sales approval and send the order straight to Logistics for preparation and delivery or pick-up.',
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
              message: res.data.message || 'Order approved and sent straight to Logistics.',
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

  const handleRejectOrder = (orderOrId) => {
    if (processingId) return;
    const target = typeof orderOrId === 'object' && orderOrId !== null
      ? orderOrId
      : (orders.find((o) => o.rawId === orderOrId) || { rawId: orderOrId, id: formatOrderNumber(orderOrId) });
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
    const formattedAmount = refundableAmount.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const formattedFee = feeDeducted.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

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

  const summarizeSpecs = (order) => {
    const first = order.items?.[0];
    if (!first) return 'No items';
    const extraCount = (order.items?.length || 1) - 1;
    const baseSpec = [
      first.productName,
      first.thickness || first.variantName,
      first.customLength ? `${first.customLength}m` : null,
    ].filter(Boolean).join(' · ');
    return extraCount > 0 ? `${baseSpec} (+${extraCount} more)` : baseSpec;
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px', paddingBottom: '24px' }}>
      <div>
        <h1 style={{ margin: 0, fontSize: '20px', fontWeight: 700, color: 'var(--erp-text)', letterSpacing: '-0.02em' }}>
          Customer Orders
        </h1>
        <p style={{ margin: '2px 0 0', fontSize: '12.5px', color: 'var(--erp-text-muted)' }}>
          Review incoming roofing orders, approve cutting specs, and verify customer refund requests.
        </p>
      </div>

      {fetchError && (
        <div
          role="alert"
          className="erp-surface"
          style={{
            padding: '12px 16px',
            borderColor: 'rgba(220, 38, 38, 0.35)',
            color: '#dc2626',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12,
            fontSize: '13px',
            fontWeight: 600,
          }}
        >
          <span>{fetchError}</span>
          <button type="button" className="erp-btn-secondary" onClick={handleRetryFetchOrders}>
            Retry Loading Orders
          </button>
        </div>
      )}

      <div className="erp-surface" style={{ overflow: 'hidden' }}>
        {/* Bottom-bordered status tab bar + search + granular filter select */}
        <div
          style={{
            padding: '0 16px',
            borderBottom: '1px solid var(--erp-border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', overflowX: 'auto' }}>
            {QUICK_TABS.map((tab) => {
              const active = statusFilter === tab.value;
              const count = statusCounts[tab.value] || 0;
              return (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => setStatusFilter(tab.value)}
                  style={{
                    padding: '11px 12px',
                    border: 'none',
                    borderBottom: active ? '2px solid var(--erp-accent)' : '2px solid transparent',
                    background: 'transparent',
                    color: active ? 'var(--erp-accent-text)' : 'var(--erp-text-secondary)',
                    fontSize: '12.5px',
                    fontWeight: active ? 600 : 500,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                  }}
                >
                  <span>{tab.label}</span>
                  <span
                    className="erp-tabular"
                    style={{
                      fontSize: '11px',
                      fontWeight: 600,
                      padding: '1px 6px',
                      borderRadius: 4,
                      backgroundColor: tab.value === 'refund_requested' && count > 0
                        ? 'rgba(234, 88, 12, 0.14)'
                        : 'var(--erp-subtle)',
                      color: tab.value === 'refund_requested' && count > 0
                        ? '#c2410c'
                        : 'var(--erp-text-muted)',
                    }}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 0', flexWrap: 'wrap' }}>
            <div style={{ position: 'relative', width: 220 }}>
              <SearchIcon sx={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--erp-text-muted)', fontSize: 16 }} />
              <input
                type="text"
                placeholder="Search order or customer..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{
                  width: '100%',
                  height: 36,
                  padding: '0 10px 0 32px',
                  backgroundColor: 'var(--erp-canvas)',
                  border: '1px solid var(--erp-border)',
                  borderRadius: 6,
                  color: 'var(--erp-text)',
                  fontSize: '12.5px',
                  outline: 'none',
                  boxSizing: 'border-box',
                }}
              />
            </div>

            <OrderStatusFilterSelect
              value={statusFilter}
              onChange={setStatusFilter}
              options={SALES_STATUS_FILTERS}
              counts={statusCounts}
              ariaLabel="Filter sales orders by status"
              height={36}
              borderRadius="6px"
            />
          </div>
        </div>

        {/* Dense ERP Orders Table */}
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ backgroundColor: 'var(--erp-subtle)', borderBottom: '1px solid var(--erp-border)', fontSize: '12px', fontWeight: 600, color: 'var(--erp-text-muted)' }}>
                <th style={{ padding: '10px 16px' }}>Order</th>
                <th style={{ padding: '10px 16px' }}>Customer</th>
                <th style={{ padding: '10px 16px' }}>Specifications</th>
                <th style={{ padding: '10px 16px' }}>Status</th>
                <th style={{ padding: '10px 16px', textAlign: 'right' }}>Total</th>
                <th style={{ padding: '10px 16px', textAlign: 'right' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: '48px 16px', color: 'var(--erp-text-muted)' }}>
                    <div style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
                      <CircularProgress size={26} sx={{ color: 'var(--erp-accent)' }} />
                      <span style={{ fontSize: '13px', fontWeight: 500 }}>Loading sales orders...</span>
                    </div>
                  </td>
                </tr>
              ) : filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: '40px 16px', fontSize: '13px', color: 'var(--erp-text-muted)' }}>
                    {fetchError ? 'Unable to load sales orders right now.' : 'No orders match your current search or filter.'}
                  </td>
                </tr>
              ) : (
                filteredOrders.map((order, idx) => {
                  const isSelected = selectedOrder?.rawId === order.rawId;
                  return (
                    <tr
                      key={order.id}
                      onClick={() => setSelectedOrder(order)}
                      style={{
                        borderBottom: idx < filteredOrders.length - 1 ? '1px solid var(--erp-border)' : 'none',
                        backgroundColor: isSelected ? 'var(--erp-accent-soft)' : 'var(--erp-surface)',
                        cursor: 'pointer',
                        fontSize: '13px',
                      }}
                    >
                      <td className="erp-mono" style={{ padding: '12px 16px', fontSize: '12.5px', fontWeight: 600, color: 'var(--erp-text)', whiteSpace: 'nowrap' }}>
                        {order.id}
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        <div style={{ fontWeight: 600, color: 'var(--erp-text)' }}>{order.customerName}</div>
                        <div style={{ fontSize: '12px', color: 'var(--erp-text-muted)' }}>
                          {order.fulfillmentType || 'Delivery'}
                        </div>
                      </td>
                      <td style={{ padding: '12px 16px', fontSize: '12.5px', color: 'var(--erp-text-secondary)', maxWidth: 280 }}>
                        {summarizeSpecs(order)}
                      </td>
                      <td style={{ padding: '12px 16px', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                          <SalesOrderStatusBadge status={order.orderStatus} />
                          <SalesRefundRequestBadge refundRequest={order.refundRequest} />
                        </div>
                      </td>
                      <td className="erp-tabular" style={{ padding: '12px 16px', textAlign: 'right', fontWeight: 600, color: 'var(--erp-text)', whiteSpace: 'nowrap' }}>
                        ₱{Number(order.totalAmount || 0).toLocaleString()}
                      </td>
                      <td style={{ padding: '12px 16px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, fontSize: '12px', fontWeight: 600, color: 'var(--erp-accent-text)' }}>
                          Inspect
                          <ChevronRightIcon sx={{ fontSize: 15 }} />
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Right-Side Slide-Over Order Detail Drawer */}
      <SalesOrderDrawer
        order={selectedOrder}
        processingId={processingId}
        onClose={() => setSelectedOrder(null)}
        onViewOfficialReceipt={(orderToView) => {
          setSelectedOrder(null);
          setReceiptOrder(orderToView);
        }}
        onDownloadReceiptPdf={generateReceiptPDF}
        onApproveOrder={handleApproveOrder}
        onRejectOrder={handleRejectOrder}
        onApproveRefundRequest={handleApproveRefundRequest}
        onRejectRefundRequest={handleRejectRefundRequest}
      />

      <OfficialReceiptModal
        open={Boolean(receiptOrder)}
        onClose={() => setReceiptOrder(null)}
        order={receiptOrder}
        readOnly
      />

      <CustomMessageDialog {...dialogState} />
    </div>
  );
};

export default OrderManagement;
