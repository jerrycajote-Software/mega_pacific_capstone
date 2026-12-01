import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext';
import { formatOrderNumber } from '../../utils/orderNumberFormatter';
import { generateReceiptPDF } from '../../utils/documentGenerator';
import {
  Box,
  Typography,
  Button,
  Paper,
  CircularProgress,
  Avatar,
  Chip,
  Rating,
  TextField,
  IconButton,
  Modal,
  Stack,
  Divider,
  Alert,
  Tooltip,
  Snackbar
} from '@mui/material';
import { createAppSocket } from '../../utils/socketClient';
import OrderRefundRequestModal from '../../components/customer/OrderRefundRequestModal';
import OrderDetailsProductsCard from '../../components/customer/OrderDetailsProductsCard';
import OrderDetailsDestinationAndHelp from '../../components/customer/OrderDetailsDestinationAndHelp';
import OrderDetailsPaymentSummaryCard from '../../components/customer/OrderDetailsPaymentSummaryCard';
import {
  CustomFulfillmentPlacedIcon,
  CustomFulfillmentFabricatingIcon,
  CustomFulfillmentPickupIcon,
  CustomFulfillmentDeliveryIcon,
  CustomFulfillmentCompleteIcon,
  CustomFulfillmentCancelledIcon,
  CustomStorePickupChipIcon,
  CustomPendingPaymentChipIcon,
  CustomCancelIcon as CancelIcon,
  CustomStarIcon as StarIcon
} from '../../components/icons';

const deliveryStatusSteps = [
  { key: 'pending', label: 'Order Placed', subtitle: 'Order received', activeSubtitle: 'Order received', iconClass: 'fi fi-rr-time-fast', IconComponent: CustomFulfillmentPlacedIcon },
  { key: 'processing', label: 'In Production', subtitle: 'Cutting & preparing', activeSubtitle: 'Cutting & preparing', iconClass: 'fi fi-rr-box', IconComponent: CustomFulfillmentFabricatingIcon },
  { key: 'out_for_delivery', label: 'Out for Delivery', subtitle: 'On the way', activeSubtitle: 'On the way', iconClass: 'fi fi-rr-truck-side', IconComponent: CustomFulfillmentDeliveryIcon },
  { key: 'delivered', label: 'Delivered', subtitle: 'Delivered', activeSubtitle: 'Delivered', iconClass: 'fi fi-sr-check-circle', IconComponent: CustomFulfillmentCompleteIcon }
];

const pickupStatusSteps = [
  { key: 'pending', label: 'Order Placed', subtitle: 'Order received', activeSubtitle: 'Order received', iconClass: 'fi fi-rr-time-fast', IconComponent: CustomFulfillmentPlacedIcon },
  { key: 'processing', label: 'In Production', subtitle: 'Cutting & preparing', activeSubtitle: 'Cutting & preparing', iconClass: 'fi fi-rr-box', IconComponent: CustomFulfillmentFabricatingIcon },
  { key: 'ready_for_pickup', label: 'Ready for Pick-up', subtitle: 'Ready at store', activeSubtitle: 'Ready at store', iconClass: 'fi fi-rr-shop', IconComponent: CustomFulfillmentPickupIcon },
  { key: 'completed', label: 'Picked Up', subtitle: 'Order completed', activeSubtitle: 'Order completed', iconClass: 'fi fi-sr-check-circle', IconComponent: CustomFulfillmentCompleteIcon }
];

const getOrderStatusMeta = (status, fulfillmentType) => {
  const s = (status || '').toLowerCase();
  const isPickup = (fulfillmentType || '').toLowerCase() === 'pickup';

  if (s === 'cancelled' || s === 'rejected') {
    return {
      statusKey: 'cancelled',
      label: s === 'rejected' ? 'Order Rejected' : 'Order Cancelled',
      shortLabel: s === 'rejected' ? 'Rejected' : 'Cancelled',
      description: s === 'rejected' ? 'This order was rejected by sales staff and forwarded to Finance.' : 'This order was cancelled and will not be processed.',
      badgeColor: '#dc2626',
      badgeBg: 'rgba(220, 38, 38, 0.08)',
      badgeBorder: 'rgba(220, 38, 38, 0.25)',
      icon: 'fi fi-rr-cross-circle',
      IconComponent: CustomFulfillmentCancelledIcon,
      stepIndex: -1,
      isTerminal: true
    };
  }

  if (s === 'completed' || (isPickup && s === 'delivered')) {
    return {
      statusKey: 'completed',
      label: isPickup ? 'Picked Up & Completed' : 'Delivered & Completed',
      shortLabel: isPickup ? 'Picked Up' : 'Completed',
      description: isPickup 
        ? 'All items have been verified and picked up from Mega Pacific Plant & Store.'
        : 'Your order was successfully delivered and received.',
      badgeColor: '#16a34a',
      badgeBg: 'rgba(22, 163, 74, 0.08)',
      badgeBorder: 'rgba(22, 163, 74, 0.25)',
      icon: 'fi fi-sr-check-circle',
      IconComponent: CustomFulfillmentCompleteIcon,
      stepIndex: 3,
      isTerminal: true
    };
  }

  if (s === 'delivered') {
    return {
      statusKey: 'delivered',
      label: 'Delivered Successfully',
      shortLabel: 'Delivered',
      description: 'Your roofing order has been delivered to your destination address.',
      badgeColor: '#16a34a',
      badgeBg: 'rgba(22, 163, 74, 0.08)',
      badgeBorder: 'rgba(22, 163, 74, 0.25)',
      icon: 'fi fi-sr-check-circle',
      IconComponent: CustomFulfillmentCompleteIcon,
      stepIndex: 3,
      isTerminal: true
    };
  }

  if (isPickup && s === 'ready_for_pickup') {
    return {
      statusKey: 'ready_for_pickup',
      label: 'Ready for Pick-up at Store',
      shortLabel: 'Ready for Pick-up',
      description: 'Your order is prepared, inspected, and ready for pick-up at our store. Please present your order reference upon arrival.',
      badgeColor: '#7c3aed',
      badgeBg: 'rgba(124, 58, 237, 0.08)',
      badgeBorder: 'rgba(124, 58, 237, 0.3)',
      icon: 'fi fi-rr-shop',
      IconComponent: CustomFulfillmentPickupIcon,
      stepIndex: 2,
      isTerminal: false
    };
  }

  if (!isPickup && (s === 'out_for_delivery' || s === 'shipped')) {
    return {
      statusKey: 'out_for_delivery',
      label: 'Out for Delivery',
      shortLabel: 'In Transit',
      description: 'Your order is loaded and on the way with our delivery team.',
      badgeColor: '#2563eb',
      badgeBg: 'rgba(37, 99, 235, 0.08)',
      badgeBorder: 'rgba(37, 99, 235, 0.25)',
      icon: 'fi fi-rr-truck-side',
      IconComponent: CustomFulfillmentDeliveryIcon,
      stepIndex: 2,
      isTerminal: false
    };
  }

  if (s === 'processing' || s === 'finance_verified') {
    return {
      statusKey: 'processing',
      label: 'Production in Progress',
      shortLabel: 'In Production',
      description: isPickup
        ? 'Our production crew is cutting, inspecting, and preparing your order for store pick-up.'
        : 'Our production crew is cutting sheets and preparing your order for delivery.',
      badgeColor: '#d97706',
      badgeBg: 'rgba(217, 119, 6, 0.08)',
      badgeBorder: 'rgba(217, 119, 6, 0.25)',
      icon: 'fi fi-rr-box',
      IconComponent: CustomFulfillmentFabricatingIcon,
      stepIndex: 1,
      isTerminal: false
    };
  }

  return {
    statusKey: 'pending',
    label: 'Order Placed & Awaiting Confirmation',
    shortLabel: 'Order Placed',
    description: 'We have received your order and it is waiting for confirmation.',
    badgeColor: '#0284c7',
    badgeBg: 'rgba(2, 132, 199, 0.08)',
    badgeBorder: 'rgba(2, 132, 199, 0.25)',
    icon: 'fi fi-rr-time-fast',
    IconComponent: CustomFulfillmentPlacedIcon,
    stepIndex: 0,
    isTerminal: false
  };
};

const OrderDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { token, user } = useAuth();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copyFeedback, setCopyFeedback] = useState(false);
  const [refundModalOpen, setRefundModalOpen] = useState(false);
  const [refundFeedback, setRefundFeedback] = useState('');

  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [reviewForm, setReviewForm] = useState({ rating: 5, title: '', comment: '', images: [] });
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewSuccess, setReviewSuccess] = useState('');
  const [reviewError, setReviewError] = useState('');

  const [viewReviewModalOpen, setViewReviewModalOpen] = useState(false);
  const [selectedReviewItem, setSelectedReviewItem] = useState(null);
  const [previewReviewPhoto, setPreviewReviewPhoto] = useState(null);

  const handleOpenViewReview = async (item) => {
    setSelectedProduct(item.product || { id: item.productId, name: item.product?.name });
    if (item.review) {
      setSelectedReviewItem(item);
      setViewReviewModalOpen(true);
    } else {
      try {
        const API_URL = import.meta.env.VITE_API_URL || '';
        const res = await axios.get(`${API_URL}/api/customer/reviews/product/${item.productId}`);
        if (res.data.success && res.data.data) {
          const myReview = res.data.data.find(r => r.orderId === order?.id);
          setSelectedReviewItem({ ...item, review: myReview || null });
        } else {
          setSelectedReviewItem(item);
        }
      } catch (err) {
        console.warn('Could not load specific review details:', err);
        setSelectedReviewItem(item);
      }
      setViewReviewModalOpen(true);
    }
  };

  const fetchOrder = useCallback(async () => {
    try {
      const API_URL = import.meta.env.VITE_API_URL || '';
      const res = await axios.get(`${API_URL}/api/customer/orders/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.data.success) {
        setOrder(res.data.data);
      }
    } catch (err) {
      console.error('Failed to fetch order', err);
      setError('Could not retrieve order details. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [id, token]);

  useEffect(() => {
    fetchOrder();
  }, [fetchOrder]);

  useEffect(() => {
    if (!id) return;
    const socket = createAppSocket(user);

    if (user?.id) {
      socket.emit('join_room', `user_${user.id}`);
    }

    const handleStatusSync = (data) => {
      if (!data || Number(data.orderId) === Number(id)) {
        fetchOrder();
      }
    };

    socket.on('order_status_updated', handleStatusSync);
    socket.on('order_ready_for_pickup', handleStatusSync);

    return () => socket.close();
  }, [id, user, fetchOrder]);

  if (loading) {
    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', py: 15, gap: 2 }}>
        <CircularProgress sx={{ color: '#4f772d' }} />
        <Typography variant="body2" color="text.secondary">Loading order details...</Typography>
      </Box>
    );
  }

  if (error || !order) {
    return (
      <Box sx={{ py: 10, textAlign: 'center', maxWidth: 480, mx: 'auto', px: 2 }}>
        <Avatar sx={{ bgcolor: 'error.50', color: 'error.main', width: 64, height: 64, mx: 'auto', mb: 2 }}>
          <CancelIcon fontSize="large" />
        </Avatar>
        <Typography variant="h5" fontWeight="bold" gutterBottom>{error || 'Order not found'}</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          We could not locate this order in your customer records. Please verify the order reference or return to your orders list.
        </Typography>
        <Button 
          variant="contained" 
          onClick={() => navigate('/orders')}
          sx={{ borderRadius: 2.5, textTransform: 'none', fontWeight: 700, bgcolor: '#1e3a8a', color: '#ffffff', '&:hover': { bgcolor: '#172554' } }}
        >
          Return to Orders
        </Button>
      </Box>
    );
  }

  const isPickup = (order.fulfillmentType || '').toLowerCase() === 'pickup';
  const statusMeta = getOrderStatusMeta(order.status, order.fulfillmentType);
  const currentSteps = isPickup ? pickupStatusSteps : deliveryStatusSteps;
  const currentStatusIndex = statusMeta.stepIndex;
  const isReadyForPickup = isPickup && statusMeta.statusKey === 'ready_for_pickup';
  const isCompleted = statusMeta.statusKey === 'completed' || statusMeta.statusKey === 'delivered';
  const isCancelled = statusMeta.statusKey === 'cancelled';
  const normalizedOrderStatus = (order.status || '').trim().toLowerCase();
  const isPendingBeforeSalesApproval = normalizedOrderStatus === 'pending';
  const refundRequest = order.refundRequest || null;
  const isEligibleForRefundRequest = isPendingBeforeSalesApproval && !refundRequest;

  const handleOpenRefundRequestModal = () => {
    setRefundModalOpen(true);
  };

  const handleOpenWriteReview = (item) => {
    setSelectedProduct(
      item.product || {
        id: item.productId,
        name: item.product?.name || item.productName || 'Roofing Profile',
        type: item.product?.type || 'Pre-Engineered Steel',
      }
    );
    setReviewModalOpen(true);
    setReviewError('');
    setReviewSuccess('');
    setReviewForm({ rating: 5, title: '', comment: '', images: [] });
  };

  const handleRefundRequestSubmitted = (createdRequest, successMessage) => {
    setRefundModalOpen(false);
    setOrder((prev) => (prev ? { ...prev, refundRequest: createdRequest } : prev));
    setRefundFeedback(successMessage || 'Your refund request has been submitted to Sales for review.');
    fetchOrder();
  };

  const formattedOrderId = formatOrderNumber(order.id);
  const totalItemsCount = order.items?.reduce((sum, it) => sum + (it.quantity || 1), 0) || 0;

  const calculatedItemsSubtotal = (order.items || []).reduce((sum, item) => {
    const len = item.customLength ? parseFloat(item.customLength) : 1;
    const unitPrice = parseFloat(item.price || item.unitPrice || 0);
    return sum + (unitPrice * len * (item.quantity || 1));
  }, 0);
  const orderTotal = Number(order.total || 0);
  const calculatedShippingFee = isPickup ? 0 : Math.max(0, Math.round((orderTotal - calculatedItemsSubtotal) * 100) / 100);
  const isPending50Balance = Boolean(
    order.paymentSummary?.isPending50Payment ||
    (order.paymentStatus || '').toLowerCase().includes('50%')
  );
  const isPartial50Method = (order.paymentMode || '').includes('50%') || isPending50Balance;
  const downpaymentAmount = isPending50Balance ? Math.round(orderTotal * 0.5 * 100) / 100 : orderTotal;
  const balanceAmount = isPending50Balance ? Math.max(0, orderTotal - downpaymentAmount) : 0;

  const handleCopyOrderId = () => {
    navigator.clipboard.writeText(formattedOrderId);
    setCopyFeedback(true);
  };

  const handleImageUpload = (e) => {
    const files = Array.from(e.target.files);
    if (reviewForm.images.length + files.length > 3) {
      setReviewError('You can upload up to 3 images.');
      return;
    }
    setReviewError('');

    files.forEach(file => {
      const reader = new FileReader();
      reader.onloadend = () => {
        setReviewForm(prev => ({
          ...prev,
          images: [...prev.images, reader.result]
        }));
      };
      reader.readAsDataURL(file);
    });
  };

  const removeImage = (indexToRemove) => {
    setReviewForm(prev => ({
      ...prev,
      images: prev.images.filter((_, index) => index !== indexToRemove)
    }));
  };

  const submitReview = async (e) => {
    e.preventDefault();
    setSubmittingReview(true);
    setReviewError('');
    setReviewSuccess('');

    try {
      const API_URL = import.meta.env.VITE_API_URL || '';
      const res = await axios.post(`${API_URL}/api/customer/reviews`, {
        productId: selectedProduct.id,
        rating: reviewForm.rating,
        title: reviewForm.title,
        comment: reviewForm.comment,
        imageUrls: reviewForm.images,
        orderId: order.id
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (res.data.success) {
        setReviewSuccess('Thank you! Your verified review has been submitted.');
        fetchOrder();
        setTimeout(() => {
          setReviewModalOpen(false);
          setReviewSuccess('');
          setReviewForm({ rating: 5, title: '', comment: '', images: [] });
        }, 1800);
      }
    } catch (err) {
      console.error(err);
      setReviewError(err.response?.data?.message || 'Failed to submit review.');
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <Box sx={{ animation: 'fadeIn 0.35s ease-in-out', pb: 8, maxWidth: 1200, mx: 'auto', px: { xs: 1.5, sm: 2.5, md: 0 } }}>
      
      <Box sx={{ mb: 2.5 }}>
        <Button 
          onClick={() => {
            if (window.history.state && window.history.state.idx > 0) {
              navigate(-1);
            } else {
              navigate('/orders');
            }
          }} 
          startIcon={<i className="fi fi-rr-arrow-left" style={{ fontSize: '13px' }} />}
          sx={{ 
            color: 'text.secondary', 
            textTransform: 'none', 
            fontWeight: 600, 
            fontSize: '0.85rem',
            px: 1.5,
            py: 0.6,
            borderRadius: 2,
            bgcolor: 'background.paper',
            border: '1px solid',
            borderColor: 'divider',
            '&:hover': { bgcolor: 'action.hover', color: 'text.primary' }
          }}
        >
          Back to Orders
        </Button>
      </Box>

      <Paper
        elevation={0}
        sx={{
          p: { xs: 2.5, sm: 3.5 },
          borderRadius: 3.5,
          border: '1px solid',
          borderColor: isReadyForPickup ? '#8b5cf6' : 'divider',
          bgcolor: 'background.paper',
          mb: 3.5,
          display: 'flex',
          flexDirection: { xs: 'column', md: 'row' },
          justifyContent: 'space-between',
          alignItems: { xs: 'flex-start', md: 'center' },
          gap: 2.5,
          boxShadow: '0 2px 10px rgba(0,0,0,0.03)'
        }}
      >
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap' }}>
            <Typography variant="h4" fontWeight={900} sx={{ letterSpacing: '-0.02em', fontSize: { xs: '1.5rem', sm: '2rem' } }}>
              Order <span style={{ color: '#64748b' }}>{formattedOrderId}</span>
            </Typography>

            <Tooltip title="Copy Order Reference" arrow>
              <IconButton 
                size="small" 
                onClick={handleCopyOrderId}
                sx={{ 
                  bgcolor: 'action.hover', 
                  borderRadius: 2, 
                  p: 0.75,
                  '&:hover': { bgcolor: 'action.selected' }
                }}
              >
                <i className="fi fi-rr-copy" style={{ fontSize: 13, color: '#64748b' }} />
              </IconButton>
            </Tooltip>

            <Chip
              label={isPickup ? 'Store Pick-up' : 'Truck Delivery'}
              size="small"
              icon={isPickup ? <CustomStorePickupChipIcon size={16} /> : <CustomFulfillmentDeliveryIcon size={16} />}
              sx={{
                fontWeight: 700,
                fontSize: '0.75rem',
                bgcolor: isPickup ? 'rgba(124, 58, 237, 0.08)' : 'rgba(37, 99, 235, 0.08)',
                color: isPickup ? '#7c3aed' : '#2563eb',
                border: '1px solid',
                borderColor: isPickup ? 'rgba(124, 58, 237, 0.25)' : 'rgba(37, 99, 235, 0.25)'
              }}
            />

            <Chip
              label={
                order.paymentStatus === 'refunded'
                  ? 'Refunded'
                  : order.paymentStatus === 'refund_pending'
                    ? 'Refund Pending'
                    : order.paymentStatus === 'paid'
                      ? 'Paid (Full Payment)'
                      : isPending50Balance
                        ? 'Pending 50% Payment (Confirm with Logistics)'
                        : 'Payment Pending'
              }
              size="small"
              icon={order.paymentStatus === 'paid' || order.paymentStatus === 'refunded' ? <CustomFulfillmentCompleteIcon size={15} /> : <CustomPendingPaymentChipIcon size={15} />}
              sx={{
                fontWeight: 700,
                fontSize: '0.75rem',
                bgcolor: (order.paymentStatus === 'paid' || order.paymentStatus === 'refunded') ? 'rgba(22, 163, 74, 0.08)' : 'rgba(217, 119, 6, 0.08)',
                color: (order.paymentStatus === 'paid' || order.paymentStatus === 'refunded') ? '#16a34a' : '#d97706',
                border: '1px solid',
                borderColor: (order.paymentStatus === 'paid' || order.paymentStatus === 'refunded') ? 'rgba(22, 163, 74, 0.25)' : 'rgba(217, 119, 6, 0.25)'
              }}
            />
          </Box>

          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mt: 1, flexWrap: 'wrap' }}>
            <Typography variant="body2" color="text.secondary" sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
              <i className="fi fi-rr-calendar" style={{ fontSize: 13 }} />
              Placed on {new Date(order.createdAt).toLocaleString('en-US', { timeZone: 'Asia/Manila', year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true })} PHT
            </Typography>

            {!isPickup && order.estimatedDeliveryDate && (
              <Typography variant="body2" color="text.secondary" sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                <i className="fi fi-rr-truck-side" style={{ fontSize: 13, color: '#2563eb' }} />
                Target Delivery: <strong>{new Date(order.estimatedDeliveryDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</strong>
              </Typography>
            )}
          </Box>
        </Box>

        <Box 
          sx={{ 
            p: 2, 
            borderRadius: 2.5, 
            bgcolor: statusMeta.badgeBg, 
            border: '1px solid', 
            borderColor: statusMeta.badgeBorder,
            minWidth: { xs: '100%', sm: 260 },
            display: 'flex',
            alignItems: 'center',
            gap: 2
          }}
        >
          <Box 
            sx={{ 
              width: 50, 
              height: 50, 
              borderRadius: '50%',
              background: 'linear-gradient(145deg, #ffffff, #f1f5f9)',
              border: '2px solid #cbd5e1',
              boxShadow: `0 4px 14px ${statusMeta.badgeColor}25, inset 0 1px 2px rgba(255,255,255,0.8)`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0
            }}
          >
            {statusMeta.IconComponent ? (
              <statusMeta.IconComponent size={30} />
            ) : (
              <i className={statusMeta.icon} style={{ fontSize: 22, color: statusMeta.badgeColor }} />
            )}
          </Box>
          <Box sx={{ minWidth: 0, flex: 1 }}>
            <Typography variant="caption" sx={{ textTransform: 'uppercase', fontWeight: 800, letterSpacing: 0.5, color: statusMeta.badgeColor, display: 'block' }}>
              Order Status
            </Typography>
            <Typography variant="subtitle2" fontWeight={800} sx={{ color: 'text.primary', lineHeight: 1.25 }}>
              {statusMeta.label}
            </Typography>
          </Box>
        </Box>
      </Paper>

      <Paper 
        elevation={0} 
        sx={{ 
          p: { xs: 2.5, sm: 3.5 }, 
          borderRadius: 3.5, 
          border: '1px solid', 
          borderColor: isReadyForPickup ? '#8b5cf6' : 'divider', 
          mb: 3.5, 
          bgcolor: 'background.paper',
          boxShadow: '0 2px 10px rgba(0,0,0,0.03)'
        }}
      >
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, flexWrap: 'wrap', gap: 1 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <i className="fi fi-rr-route" style={{ fontSize: 18, color: '#4f772d' }} />
            <Typography variant="subtitle1" fontWeight={800} color="text.primary">
              Order Progress
            </Typography>
          </Box>

          <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>
            {statusMeta.description}
          </Typography>
        </Box>

        {isCancelled ? (
          <Box sx={{ textAlign: 'center', py: 3, px: 2 }}>
            <Avatar 
              sx={{ 
                bgcolor: order.paymentStatus === 'refunded' ? 'rgba(16, 185, 129, 0.12)' : order.paymentStatus === 'refund_pending' ? 'rgba(245, 158, 11, 0.12)' : 'error.50', 
                color: order.paymentStatus === 'refunded' ? '#10b981' : order.paymentStatus === 'refund_pending' ? '#f59e0b' : 'error.main', 
                width: 58, 
                height: 58, 
                mx: 'auto', 
                mb: 1.5 
              }}
            >
              {order.paymentStatus === 'refunded' ? (
                <CustomFulfillmentCompleteIcon size={30} />
              ) : order.paymentStatus === 'refund_pending' ? (
                <CustomFulfillmentPlacedIcon size={30} />
              ) : (
                <CustomFulfillmentCancelledIcon size={30} />
              )}
            </Avatar>
            <Typography variant="h6" fontWeight={800} color={order.paymentStatus === 'refunded' ? '#10b981' : order.paymentStatus === 'refund_pending' ? '#f59e0b' : 'error.main'}>
              {order.paymentStatus === 'refunded'
                ? (order.status === 'cancelled' ? 'Order Cancelled · Refund Completed' : 'Payment Refund Completed')
                : order.paymentStatus === 'refund_pending'
                  ? (order.status === 'cancelled' ? 'Refund Request Approved · Refund in Progress' : 'Order Rejected · Refund in Progress')
                  : (order.status === 'rejected' ? 'Order Rejected' : 'Order Cancelled')}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 520, mx: 'auto', mt: 0.5 }}>
              {order.paymentStatus === 'refunded'
                ? 'Your refund has been completed by our Finance team and returned to your original payment method.'
                : order.paymentStatus === 'refund_pending'
                  ? (order.status === 'cancelled'
                    ? 'Sales approved your refund request and cancelled this order. Our Finance team is now returning your payment to your original payment method.'
                    : 'This order was rejected by sales staff. Our Finance department is processing your refund via your original payment channel.')
                  : 'This order is cancelled and will not proceed to delivery or pick-up.'}
            </Typography>
            {order.notes && (
              <Typography variant="caption" sx={{ display: 'block', mt: 1, color: 'text.secondary', fontStyle: 'italic' }}>
                Note: {order.notes}
              </Typography>
            )}
          </Box>
        ) : (
          <Box sx={{ position: 'relative', pt: 1, pb: 1 }}>
            <Box 
              sx={{ 
                position: 'absolute', 
                top: { xs: 26, sm: 30 }, 
                left: { xs: '6%', sm: '8%' }, 
                right: { xs: '6%', sm: '8%' }, 
                height: 6, 
                bgcolor: '#e2e8f0', 
                borderRadius: 3,
                border: '1px solid #cbd5e1',
                zIndex: 0
              }}
            >
              <Box 
                sx={{ 
                  height: '100%', 
                  background: isReadyForPickup 
                    ? 'linear-gradient(90deg, #16a34a, #7c3aed)' 
                    : 'linear-gradient(90deg, #4ade80, #16a34a)', 
                  borderRadius: 3,
                  transition: 'width 0.8s cubic-bezier(0.4, 0, 0.2, 1)', 
                  width: `${(Math.max(currentStatusIndex, 0) / (currentSteps.length - 1)) * 100}%` 
                }} 
              />
            </Box>

            <Box sx={{ display: 'flex', justifyContent: 'space-between', position: 'relative', zIndex: 1 }}>
              {currentSteps.map((step, index) => {
                const isStepCompleted = index < currentStatusIndex || (isCompleted && index === currentStatusIndex);
                const isCurrentActive = index === currentStatusIndex && !isCompleted;

                let nodeBg = 'linear-gradient(145deg, #ffffff, #f8fafc)';
                let nodeBorder = '2px solid #cbd5e1';
                let nodeShadow = '0 2px 6px rgba(0,0,0,0.06)';

                if (isStepCompleted) {
                  nodeBg = 'linear-gradient(145deg, #ffffff, #f0fdf4)';
                  nodeBorder = '2.5px solid #16a34a';
                  nodeShadow = '0 4px 14px rgba(22, 163, 74, 0.25)';
                } else if (isCurrentActive) {
                  nodeBg = isReadyForPickup ? 'linear-gradient(145deg, #ffffff, #faf5ff)' : 'linear-gradient(145deg, #ffffff, #f0fdf4)';
                  nodeBorder = `2.5px solid ${isReadyForPickup ? '#7c3aed' : '#16a34a'}`;
                  nodeShadow = `0 6px 18px ${isReadyForPickup ? 'rgba(124, 58, 237, 0.35)' : 'rgba(22, 163, 74, 0.35)'}`;
                }

                return (
                  <Box key={step.key} sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: { xs: 78, sm: 114 } }}>
                    <Box
                      sx={{
                        width: { xs: 46, sm: 54 },
                        height: { xs: 46, sm: 54 },
                        borderRadius: '50%',
                        background: nodeBg,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        border: nodeBorder,
                        boxShadow: nodeShadow,
                        transition: 'all 0.4s ease',
                        position: 'relative'
                      }}
                    >
                      {isCurrentActive && (
                        <Box
                          sx={{
                            position: 'absolute',
                            inset: -5,
                            borderRadius: '50%',
                            border: `2px solid ${isReadyForPickup ? '#7c3aed' : '#16a34a'}`,
                            opacity: 0.6,
                            animation: 'pulse 2s infinite'
                          }}
                        />
                      )}
                      {isStepCompleted ? (
                        <CustomFulfillmentCompleteIcon size={28} />
                      ) : step.IconComponent ? (
                        <step.IconComponent size={28} />
                      ) : (
                        <i 
                          className={step.iconClass} 
                          style={{ fontSize: 20 }} 
                        />
                      )}
                    </Box>

                    <Typography 
                      sx={{ 
                        mt: 1.5, 
                        fontSize: { xs: '0.68rem', sm: '0.82rem' }, 
                        fontWeight: isCurrentActive ? 800 : isStepCompleted ? 700 : 500, 
                        color: isCurrentActive ? (isReadyForPickup ? '#7c3aed' : 'text.primary') : isStepCompleted ? 'text.primary' : 'text.disabled', 
                        textAlign: 'center', 
                        lineHeight: 1.25 
                      }}
                    >
                      {step.label}
                    </Typography>

                    <Typography 
                      variant="caption" 
                      sx={{ 
                        display: { xs: 'none', sm: 'block' },
                        fontSize: '0.7rem', 
                        color: isCurrentActive ? (isReadyForPickup ? '#7c3aed' : '#16a34a') : isStepCompleted ? 'text.secondary' : 'text.disabled',
                        fontWeight: isCurrentActive ? 700 : 400,
                        mt: 0.25
                      }}
                    >
                      {isStepCompleted ? 'Completed' : (isCurrentActive ? (step.activeSubtitle || step.subtitle) : step.subtitle)}
                    </Typography>
                  </Box>
                );
              })}
            </Box>
          </Box>
        )}
      </Paper>

      {isReadyForPickup && (
        <Paper
          elevation={0}
          sx={{
            p: { xs: 2.5, sm: 3.5 },
            borderRadius: 3.5,
            border: '2px solid #8b5cf6',
            bgcolor: 'rgba(139, 92, 246, 0.04)',
            mb: 3.5,
            boxShadow: '0 8px 30px rgba(139, 92, 246, 0.12)',
            position: 'relative',
            overflow: 'hidden'
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2, flexWrap: 'wrap' }}>
            <Chip
              icon={<i className="fi fi-rr-shop" style={{ fontSize: 13, marginLeft: 6 }} />}
              label="READY FOR PICK-UP"
              sx={{
                bgcolor: '#7c3aed',
                color: '#ffffff',
                fontWeight: 800,
                fontSize: '0.72rem',
                letterSpacing: 0.5
              }}
            />
            <Typography variant="caption" color="text.secondary">
              Verified & prepared by Mega Pacific team
            </Typography>
          </Box>

          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 280px' }, gap: 3, alignItems: 'center' }}>
            <Box>
              <Typography variant="h5" fontWeight={900} sx={{ color: 'text.primary', mb: 1, letterSpacing: '-0.02em' }}>
                Your Order is Ready to Pick-up
              </Typography>


              <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2, mb: 2.5 }}>
                <Box sx={{ p: 2, bgcolor: 'background.paper', borderRadius: 2.5, border: '1px solid', borderColor: 'divider' }}>
                  <Typography variant="caption" fontWeight={700} color="text.secondary" sx={{ textTransform: 'uppercase', display: 'block', mb: 0.5 }}>
                    Plant & Store Address
                  </Typography>
                  <Typography variant="body2" fontWeight={800} color="text.primary">
                    Mega Pacific Plant & Main Store
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Aguinaldo Highway, Imus / Cavite Main Branch
                  </Typography>
                </Box>

                <Box sx={{ p: 2, bgcolor: 'background.paper', borderRadius: 2.5, border: '1px solid', borderColor: 'divider' }}>
                  <Typography variant="caption" fontWeight={700} color="text.secondary" sx={{ textTransform: 'uppercase', display: 'block', mb: 0.5 }}>
                    Pick-up Operating Schedule
                  </Typography>
                  <Typography variant="body2" fontWeight={800} color="text.primary">
                    Monday – Saturday: 8:00 AM – 5:00 PM
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Pick-up Hotline: (046) 471-2345 / 0917-123-4567
                  </Typography>
                </Box>
              </Box>

              <Box sx={{ p: 1.75, bgcolor: '#fefce8', borderRadius: 2, border: '1px solid #fef08a', display: 'flex', gap: 1.5, alignItems: 'flex-start' }}>
                <i className="fi fi-rr-info" style={{ fontSize: 18, color: '#ca8a04', marginTop: 2 }} />
                <Box>
                  <Typography variant="caption" fontWeight={800} color="#854d0e" display="block">
                    Requirements for Pick-up:
                  </Typography>
                  <Typography variant="caption" color="#713f12" sx={{ lineHeight: 1.4 }}>
                     ✅Order Receipt  <strong>{formattedOrderId}</strong> &nbsp;•&nbsp; If sending a third-party hauler, provide an authorization letter.
                  </Typography>
                </Box>
              </Box>
            </Box>

            <Paper
              elevation={0}
              sx={{
                p: 3,
                borderRadius: 3.5,
                bgcolor: 'background.paper',
                border: '2px dashed',
                borderColor: 'divider',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                textAlign: 'center'
              }}
            >
              <Avatar sx={{ bgcolor: 'rgba(124, 58, 237, 0.12)', color: '#7c3aed', width: 56, height: 56, mb: 1.5 }}>
                <i className="fi fi-rr-qr" style={{ fontSize: 26 }} />
              </Avatar>
              <Typography variant="caption" color="text.secondary" fontWeight={700} textTransform="uppercase">
                Official Pick-up Pass
              </Typography>
              <Typography variant="h5" fontWeight={900} color="text.primary" sx={{ my: 0.5, letterSpacing: '0.04em' }}>
                {formattedOrderId}
              </Typography>
              <Typography variant="caption" color="text.secondary" sx={{ mb: 2 }}>
                Present this order number upon pick-up
              </Typography>
              <Button
                variant="outlined"
                size="small"
                onClick={() => generateReceiptPDF(order)}
                
                sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 700, width: '100%', borderColor: 'rgba(124, 58, 237, 0.4)', color: '#7c3aed' }}
              >
                Download Pick-up Pass (PDF)
              </Button>
            </Paper>
          </Box>
        </Paper>
      )}

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', lg: '1fr 360px' },
          gap: 3,
          alignItems: 'start',
        }}
      >
        <Stack spacing={3}>
          <OrderDetailsProductsCard
            items={order.items || []}
            totalItemsCount={totalItemsCount}
            calculatedItemsSubtotal={calculatedItemsSubtotal}
            isCompleted={isCompleted}
            isPickup={isPickup}
            onOpenViewReview={handleOpenViewReview}
            onOpenWriteReview={handleOpenWriteReview}
          />

          <OrderDetailsDestinationAndHelp
            order={order}
            isPickup={isPickup}
          />
        </Stack>

        <Box
          sx={{
            position: { xs: 'static', lg: 'sticky' },
            top: { lg: 88 },
          }}
        >
          <OrderDetailsPaymentSummaryCard
            order={order}
            totalItemsCount={totalItemsCount}
            calculatedItemsSubtotal={calculatedItemsSubtotal}
            calculatedShippingFee={calculatedShippingFee}
            orderTotal={orderTotal}
            isPickup={isPickup}
            isPending50Balance={isPending50Balance}
            isPartial50Method={isPartial50Method}
            downpaymentAmount={downpaymentAmount}
            balanceAmount={balanceAmount}
            isEligibleForRefundRequest={isEligibleForRefundRequest}
            refundRequest={refundRequest}
            onDownloadReceiptPdf={() => generateReceiptPDF(order)}
            onOpenRefundRequestModal={handleOpenRefundRequestModal}
          />
        </Box>
      </Box>

      <Modal 
        open={reviewModalOpen} 
        onClose={() => setReviewModalOpen(false)} 
        sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', p: 2 }}
      >
        <Paper 
          elevation={24} 
          sx={{ 
            width: '100%', 
            maxWidth: 720, 
            maxHeight: '90vh', 
            overflowY: 'auto', 
            p: { xs: 3, sm: 4.5 }, 
            borderRadius: 4, 
            position: 'relative' 
          }}
        >
          <IconButton 
            onClick={() => setReviewModalOpen(false)} 
            sx={{ position: 'absolute', top: 16, right: 16 }}
          >
            <i className="fi fi-rr-cross" style={{ fontSize: 14 }} />
          </IconButton>
          
          <Typography variant="h5" fontWeight={900} gutterBottom>
            Write a Product Review
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            Share your experience with this roofing profile to help other builders make informed choices.
          </Typography>
          <Divider sx={{ mb: 3 }} />

          {reviewSuccess ? (
            <Box sx={{ textAlign: 'center', py: 5 }}>
              <i className="fi fi-sr-check-circle" style={{ fontSize: 48, color: '#16a34a', marginBottom: 16, display: 'block' }} />
              <Typography variant="h6" fontWeight={800}>{reviewSuccess}</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                Your feedback has been verified and added to the community product ratings.
              </Typography>
            </Box>
          ) : (
            <form onSubmit={submitReview}>
              {reviewError && (
                <Alert severity="error" sx={{ mb: 3, borderRadius: 2 }}>
                  {reviewError}
                </Alert>
              )}
              
              <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1.3fr' }, gap: 3.5 }}>
                <Box>
                  <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', p: 2, bgcolor: 'background.default', borderRadius: 2.5, border: '1px solid', borderColor: 'divider', mb: 3 }}>
                    <Avatar 
                      variant="rounded" 
                      src={selectedProduct?.imageUrls?.[0] || selectedProduct?.imageUrl} 
                      sx={{ width: 56, height: 56, borderRadius: 2 }} 
                    />
                    <Box sx={{ minWidth: 0 }}>
                      <Typography variant="subtitle2" fontWeight={800} noWrap>{selectedProduct?.name}</Typography>
                      <Typography variant="caption" color="text.secondary">{selectedProduct?.type}</Typography>
                    </Box>
                  </Box>

                  <Typography variant="subtitle2" fontWeight={800} gutterBottom>
                    Overall Product Rating
                  </Typography>
                  <Rating 
                    value={reviewForm.rating} 
                    onChange={(_, newValue) => {
                      if (newValue) setReviewForm(prev => ({ ...prev, rating: newValue }));
                    }} 
                    size="large" 
                    sx={{ mb: 3 }}
                  />

                  <Typography variant="subtitle2" fontWeight={800} gutterBottom>
                    Upload Photos (Max 3)
                  </Typography>
                  <Stack direction="row" spacing={1.5} sx={{ mb: 3, flexWrap: 'wrap' }}>
                    {reviewForm.images.map((img, index) => (
                      <Box key={index} sx={{ position: 'relative', width: 72, height: 72, borderRadius: 2, overflow: 'hidden', border: '1px solid', borderColor: 'divider' }}>
                        <Box component="img" src={img} sx={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        <IconButton 
                          size="small" 
                          onClick={() => removeImage(index)} 
                          sx={{ position: 'absolute', top: 3, right: 3, bgcolor: 'rgba(0,0,0,0.6)', color: 'white', '&:hover': { bgcolor: 'rgba(0,0,0,0.85)' }, p: 0.4 }}
                        >
                          <i className="fi fi-rr-cross" style={{ fontSize: 10 }} />
                        </IconButton>
                      </Box>
                    ))}
                    {reviewForm.images.length < 3 && (
                      <Box 
                        component="label" 
                        sx={{ 
                          width: 72, 
                          height: 72, 
                          borderRadius: 2, 
                          border: '2px dashed', 
                          borderColor: 'divider', 
                          display: 'flex', 
                          flexDirection: 'column', 
                          alignItems: 'center', 
                          justifyContent: 'center', 
                          cursor: 'pointer', 
                          '&:hover': { borderColor: '#4f772d', color: '#4f772d' } 
                        }}
                      >
                        <i className="fi fi-rr-upload" style={{ fontSize: 16 }} />
                        <Typography variant="caption" sx={{ fontSize: '0.68rem', mt: 0.5 }}>Photo</Typography>
                        <input type="file" accept="image/*" multiple onChange={handleImageUpload} hidden />
                      </Box>
                    )}
                  </Stack>
                </Box>

                <Box>
                  <TextField 
                    fullWidth 
                    size="small"
                    label="Review Headline (Optional)" 
                    placeholder="ex. Excellent gauge quality and clean cuts"
                    value={reviewForm.title} 
                    onChange={(e) => setReviewForm(prev => ({ ...prev, title: e.target.value }))} 
                    sx={{ mb: 2.5 }}
                  />
                  <TextField 
                    fullWidth 
                    required 
                    multiline 
                    rows={5} 
                    label="Review Feedback" 
                    placeholder="Describe the sheet condition, paint quality, and installation experience..."
                    value={reviewForm.comment} 
                    onChange={(e) => setReviewForm(prev => ({ ...prev, comment: e.target.value }))} 
                    sx={{ mb: 2.5 }}
                  />
                  <Paper elevation={0} sx={{ p: 2, bgcolor: 'background.default', borderRadius: 2, border: '1px solid', borderColor: 'divider' }}>
                    <Typography variant="caption" fontWeight={800} sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mb: 0.5 }}>
                      <StarIcon fontSize="small" sx={{ color: '#f59e0b', fontSize: 15 }} /> Review Policy
                    </Typography>
                    <Typography variant="caption" color="text.secondary" component="ul" sx={{ pl: 2, m: 0, fontSize: '0.72rem' }}>
                      <li>Focus on profile durability, paint finish, and cut specifications.</li>
                      <li>Photos of installed or delivered materials are highly encouraged.</li>
                    </Typography>
                  </Paper>
                </Box>
              </Box>

              <Divider sx={{ my: 3 }} />
              <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 2 }}>
                <Button 
                  variant="outlined" 
                  color="inherit" 
                  onClick={() => setReviewModalOpen(false)}
                  sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 600 }}
                >
                  Cancel
                </Button>
                <Button 
                  variant="contained" 
                  type="submit" 
                  disabled={submittingReview}
                  sx={{ 
                    borderRadius: 2, 
                    textTransform: 'none', 
                    fontWeight: 700, 
                    bgcolor: '#1e3a8a',
                    color: '#ffffff',
                    '&:hover': { bgcolor: '#172554' } 
                  }}
                >
                  {submittingReview ? <CircularProgress size={20} color="inherit" /> : 'Submit Verified Review'}
                </Button>
              </Box>
            </form>
          )}
        </Paper>
      </Modal>

      <Modal 
        open={viewReviewModalOpen} 
        onClose={() => setViewReviewModalOpen(false)} 
        sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', p: 2 }}
      >
        <Paper 
          elevation={24} 
          sx={{ 
            width: '100%', 
            maxWidth: 680, 
            maxHeight: '90vh', 
            overflowY: 'auto', 
            p: { xs: 3, sm: 4 }, 
            borderRadius: 4, 
            position: 'relative' 
          }}
        >
          <IconButton 
            onClick={() => setViewReviewModalOpen(false)} 
            sx={{ position: 'absolute', top: 16, right: 16 }}
          >
            <i className="fi fi-rr-cross" style={{ fontSize: 14 }} />
          </IconButton>

          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1, pr: 5 }}>
            <Box 
              sx={{ 
                width: 38, 
                height: 38, 
                borderRadius: '50%', 
                bgcolor: '#f0fdf4', 
                border: '1px solid #bbf7d0', 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center', 
                flexShrink: 0
              }}
            >
              <i className="fi fi-sr-star" style={{ fontSize: 18, color: '#f59e0b' }} />
            </Box>
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="h6" fontWeight={900}>
                Your Product Review
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Verified feedback submitted for this item
              </Typography>
            </Box>
            <Chip 
              icon={<i className="fi fi-sr-check-circle" style={{ fontSize: 12, color: '#16a34a', marginLeft: 6 }} />}
              label="Verified Review" 
              size="small"
              sx={{ 
                ml: 'auto', 
                bgcolor: '#f0fdf4', 
                color: '#15803d', 
                borderColor: '#86efac', 
                fontWeight: 700, 
                fontSize: '0.72rem',
                border: '1px solid',
                display: { xs: 'none', sm: 'inline-flex' }
              }}
            />
          </Box>

          <Divider sx={{ my: 2.5 }} />

          <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', p: 2, bgcolor: 'background.default', borderRadius: 2.5, border: '1px solid', borderColor: 'divider', mb: 3 }}>
            <Avatar 
              variant="rounded" 
              src={selectedReviewItem?.product?.imageUrls?.[0] || selectedReviewItem?.product?.imageUrl} 
              sx={{ width: 56, height: 56, borderRadius: 2, border: '1px solid #e2e8f0' }} 
            />
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="subtitle2" fontWeight={800} noWrap>
                {selectedReviewItem?.product?.name || selectedReviewItem?.name}
              </Typography>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                {selectedReviewItem?.thickness || selectedReviewItem?.variantName} 
                {selectedReviewItem?.color ? ` • ${selectedReviewItem.color}` : ''}
                {selectedReviewItem?.customLength ? ` • ${selectedReviewItem.customLength}m` : ''}
              </Typography>
            </Box>
          </Box>

          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2, flexWrap: 'wrap', gap: 1 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <Rating value={selectedReviewItem?.review?.rating || 5} readOnly size="medium" />
              <Typography variant="subtitle2" fontWeight={800} sx={{ color: '#d97706' }}>
                {(selectedReviewItem?.review?.rating || 5).toFixed(1)} / 5.0
              </Typography>
            </Box>
            {selectedReviewItem?.review?.createdAt && (
              <Typography variant="caption" color="text.secondary">
                Submitted on {new Date(selectedReviewItem.review.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
              </Typography>
            )}
          </Box>

          {selectedReviewItem?.review?.title && (
            <Typography variant="subtitle1" fontWeight={800} sx={{ mb: 1.5, color: 'text.primary' }}>
              {selectedReviewItem.review.title}
            </Typography>
          )}

          <Paper 
            elevation={0} 
            sx={{ 
              p: 2.5, 
              bgcolor: 'background.default', 
              borderRadius: 2.5, 
              border: '1px solid', 
              borderColor: 'divider', 
              mb: 3 
            }}
          >
            <Typography variant="body2" sx={{ color: 'text.primary', lineHeight: 1.7, fontStyle: selectedReviewItem?.review?.comment ? 'normal' : 'italic' }}>
              {selectedReviewItem?.review?.comment || 'No written comment provided.'}
            </Typography>
          </Paper>

          {selectedReviewItem?.review?.imageUrls && selectedReviewItem.review.imageUrls.length > 0 && (
            <Box sx={{ mb: 3 }}>
              <Typography variant="caption" fontWeight={800} color="text.secondary" sx={{ textTransform: 'uppercase', letterSpacing: 0.5, display: 'block', mb: 1 }}>
                Attached Photos ({selectedReviewItem.review.imageUrls.length})
              </Typography>
              <Stack direction="row" spacing={1.5} sx={{ flexWrap: 'wrap', gap: 1.5 }}>
                {selectedReviewItem.review.imageUrls.map((imgUrl, idx) => (
                  <Box 
                    key={idx}
                    onClick={() => setPreviewReviewPhoto(imgUrl)}
                    sx={{ 
                      width: 80, 
                      height: 80, 
                      borderRadius: 2, 
                      overflow: 'hidden', 
                      border: '1px solid', 
                      borderColor: 'divider',
                      cursor: 'pointer',
                      transition: 'transform 0.18s ease',
                      '&:hover': { transform: 'scale(1.05)' }
                    }}
                  >
                    <Box component="img" src={imgUrl} alt={`Review photo ${idx + 1}`} sx={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  </Box>
                ))}
              </Stack>
            </Box>
          )}

          {selectedReviewItem?.review?.reply && (
            <Box sx={{ mt: 3, p: 2.5, bgcolor: '#f0fdf4', borderRadius: 2.5, border: '1px solid #bbf7d0', mb: 3 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1 }}>
                <Avatar sx={{ width: 28, height: 28, bgcolor: '#4f772d', fontSize: '0.75rem', fontWeight: 800 }}>
                  MP
                </Avatar>
                <Typography variant="subtitle2" fontWeight={800} sx={{ color: '#166534' }}>
                  Response from {selectedReviewItem.review.reply.user?.name || 'Mega Pacific Team'}
                </Typography>
                <Chip 
                  label={selectedReviewItem.review.reply.user?.role || 'Staff'} 
                  size="small" 
                  sx={{ height: 20, fontSize: '0.65rem', fontWeight: 800, bgcolor: '#16a34a', color: '#fff', textTransform: 'uppercase' }} 
                />
                {selectedReviewItem.review.reply.createdAt && (
                  <Typography variant="caption" color="text.secondary" sx={{ ml: 'auto' }}>
                    {new Date(selectedReviewItem.review.reply.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
                  </Typography>
                )}
              </Box>
              <Typography variant="body2" sx={{ color: '#14532d', lineHeight: 1.6, pl: 0.5 }}>
                {selectedReviewItem.review.reply.comment}
              </Typography>
            </Box>
          )}

          <Box sx={{ display: 'flex', justifyContent: 'flex-end', pt: 2, borderTop: '1px solid', borderColor: 'divider' }}>
            <Button 
              variant="contained" 
              onClick={() => setViewReviewModalOpen(false)}
              sx={{ 
                borderRadius: 2, 
                textTransform: 'none', 
                fontWeight: 700, 
                bgcolor: '#1e3a8a',
                color: '#ffffff',
                '&:hover': { bgcolor: '#172554' } 
              }}
            >
              Close
            </Button>
          </Box>
        </Paper>
      </Modal>

      <Modal 
        open={Boolean(previewReviewPhoto)} 
        onClose={() => setPreviewReviewPhoto(null)} 
        sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', p: 2 }}
      >
        <Box sx={{ position: 'relative', maxWidth: '90vw', maxHeight: '90vh', outline: 'none' }}>
          <IconButton 
            onClick={() => setPreviewReviewPhoto(null)} 
            sx={{ position: 'absolute', top: -16, right: -16, bgcolor: 'rgba(0,0,0,0.7)', color: 'white', '&:hover': { bgcolor: 'black' } }}
          >
            <i className="fi fi-rr-cross" style={{ fontSize: 14 }} />
          </IconButton>
          <Box component="img" src={previewReviewPhoto} sx={{ maxWidth: '100%', maxHeight: '85vh', borderRadius: 2, boxShadow: 24, objectFit: 'contain' }} />
        </Box>
      </Modal>

      <OrderRefundRequestModal
        open={refundModalOpen}
        order={order}
        token={token}
        onClose={() => setRefundModalOpen(false)}
        onSubmitted={handleRefundRequestSubmitted}
      />

      <Snackbar
        open={Boolean(refundFeedback)}
        autoHideDuration={5000}
        onClose={() => setRefundFeedback('')}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          onClose={() => setRefundFeedback('')}
          severity="success"
          variant="filled"
          sx={{ borderRadius: 2.5, fontWeight: 700 }}
        >
          {refundFeedback}
        </Alert>
      </Snackbar>

      <Snackbar
        open={copyFeedback}
        autoHideDuration={2500}
        onClose={() => setCopyFeedback(false)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert 
          onClose={() => setCopyFeedback(false)} 
          severity="success" 
          variant="filled" 
          sx={{ borderRadius: 2.5, fontWeight: 700 }}
        >
          Reference {formattedOrderId} copied to clipboard!
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default OrderDetails;
