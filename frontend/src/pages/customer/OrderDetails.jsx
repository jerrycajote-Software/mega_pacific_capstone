import React, { useState, useEffect, useCallback } from 'react';
import { Link as RouterLink, useParams, useNavigate } from 'react-router-dom';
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
  Link,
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
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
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

  if (s === 'sales_approved' || s === 'processing' || s === 'finance_verified') {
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
        <CircularProgress sx={{ color: '#1e3a8a' }} />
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
      
      <Box
        component="nav"
        aria-label="Order breadcrumb"
        sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 2.5, flexWrap: 'wrap' }}
      >
        <Link
          component={RouterLink}
          to="/dashboard"
          underline="hover"
          sx={{ fontFamily: '"Inter", sans-serif', fontSize: '13.5px', fontWeight: 500, color: '#64748b' }}
        >
          Home
        </Link>
        <ChevronRightIcon sx={{ fontSize: 16, color: '#94a3b8' }} />
        <Link
          component={RouterLink}
          to="/orders"
          underline="hover"
          sx={{ fontFamily: '"Inter", sans-serif', fontSize: '13.5px', fontWeight: 500, color: '#64748b' }}
        >
          My Orders
        </Link>
        <ChevronRightIcon sx={{ fontSize: 16, color: '#94a3b8' }} />
        <Typography sx={{ fontFamily: '"Inter", sans-serif', fontSize: '13.5px', fontWeight: 600, color: '#0f172a' }}>
          {formattedOrderId}
        </Typography>
      </Box>

      {/* Single unified architectural order document without stacked floating cards */}
      <Box
        sx={{
          bgcolor: '#ffffff',
          border: '1px solid #e2e8f0',
          borderRadius: '10px',
          overflow: 'hidden',
        }}
      >
        {/* Top Document Header */}
        <Box
          sx={{
            px: { xs: 2.5, sm: 3.5 },
            py: { xs: 2.5, sm: 3 },
            borderBottom: '1px solid #e2e8f0',
            display: 'flex',
            flexDirection: { xs: 'column', md: 'row' },
            justifyContent: 'space-between',
            alignItems: { xs: 'flex-start', md: 'center' },
            gap: 2,
          }}
        >
          <Box sx={{ minWidth: 0 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
              <Typography
                component="h1"
                sx={{
                  fontFamily: '"Montserrat", sans-serif',
                  fontWeight: 800,
                  letterSpacing: '-0.025em',
                  fontSize: { xs: '1.4rem', sm: '1.75rem' },
                  color: '#0f172a',
                }}
              >
                Order {formattedOrderId}
              </Typography>

              <Tooltip title="Copy Order Reference" arrow>
                <IconButton
                  size="small"
                  onClick={handleCopyOrderId}
                  aria-label="Copy order reference"
                  sx={{
                    color: '#64748b',
                    borderRadius: '6px',
                    p: 0.65,
                    '&:hover': { bgcolor: '#f1f5f9', color: '#0f172a' },
                  }}
                >
                  <i className="fi fi-rr-copy" style={{ fontSize: 13 }} />
                </IconButton>
              </Tooltip>
            </Box>

            <Typography
              variant="body2"
              sx={{
                color: '#64748b',
                mt: 0.75,
                display: 'flex',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 0.75,
                fontSize: '0.84rem',
              }}
            >
              <span>
                Placed{' '}
                {new Date(order.createdAt).toLocaleString('en-US', {
                  timeZone: 'Asia/Manila',
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                  hour12: true,
                })}{' '}
                PHT
              </span>
              <span aria-hidden="true" style={{ color: '#cbd5e1' }}>·</span>
              <span style={{ color: '#0f172a', fontWeight: 600 }}>
                {isPickup ? 'Store Pick-up' : 'Truck Delivery'}
              </span>
              {!isPickup && order.estimatedDeliveryDate && (
                <>
                  <span aria-hidden="true" style={{ color: '#cbd5e1' }}>·</span>
                  <span>
                    Target delivery{' '}
                    <strong style={{ color: '#0f172a' }}>
                      {new Date(order.estimatedDeliveryDate).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </strong>
                  </span>
                </>
              )}
            </Typography>
          </Box>

          <Box sx={{ textAlign: { xs: 'left', md: 'right' }, flexShrink: 0 }}>
            <Box
              sx={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 1,
                px: 1.5,
                py: 0.65,
                borderRadius: '999px',
                bgcolor: statusMeta.badgeBg,
                border: '1px solid',
                borderColor: statusMeta.badgeBorder,
              }}
            >
              <Box
                component="span"
                sx={{
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  bgcolor: statusMeta.badgeColor,
                }}
              />
              <Typography
                sx={{
                  fontFamily: '"Montserrat", sans-serif',
                  fontWeight: 700,
                  fontSize: '0.8rem',
                  color: statusMeta.badgeColor,
                }}
              >
                {statusMeta.label}
              </Typography>
            </Box>
            <Typography variant="caption" sx={{ display: 'block', color: '#64748b', mt: 0.6 }}>
              {order.paymentStatus === 'refunded'
                ? 'Refunded'
                : order.paymentStatus === 'refund_pending'
                  ? 'Refund pending'
                  : order.paymentStatus === 'paid'
                    ? 'Paid in full'
                    : isPending50Balance
                      ? '50% downpayment paid · 50% balance due'
                      : 'Payment pending'}
            </Typography>
          </Box>
        </Box>

        {/* Clean Linear Progress Bar without giant circular icon badges */}
        <Box
          sx={{
            px: { xs: 2.5, sm: 3.5 },
            py: { xs: 2.25, sm: 2.75 },
            borderBottom: '1px solid #e2e8f0',
          }}
        >
          {isCancelled ? (
            <Box sx={{ py: 0.5 }}>
              <Typography
                sx={{
                  fontFamily: '"Montserrat", sans-serif',
                  fontWeight: 700,
                  fontSize: '1rem',
                  color: order.paymentStatus === 'refunded' ? '#15803d' : order.paymentStatus === 'refund_pending' ? '#b45309' : '#b91c1c',
                }}
              >
                {order.paymentStatus === 'refunded'
                  ? (order.status === 'cancelled' ? 'Order Cancelled · Refund Completed' : 'Payment Refund Completed')
                  : order.paymentStatus === 'refund_pending'
                    ? (order.status === 'cancelled' ? 'Refund Request Approved · Refund in Progress' : 'Order Rejected · Refund in Progress')
                    : (order.status === 'rejected' ? 'Order Rejected' : 'Order Cancelled')}
              </Typography>
              <Typography variant="body2" color="#475569" sx={{ mt: 0.5, maxWidth: 680 }}>
                {order.paymentStatus === 'refunded'
                  ? 'Your refund has been completed by our Finance team and returned to your original payment method.'
                  : order.paymentStatus === 'refund_pending'
                    ? (order.status === 'cancelled'
                      ? 'Sales approved your refund request and cancelled this order. Our Finance team is now returning your payment to your original payment method.'
                      : 'This order was rejected by sales staff. Our Finance department is processing your refund via your original payment channel.')
                    : 'This order is cancelled and will not proceed to delivery or pick-up.'}
              </Typography>
              {order.notes && (
                <Typography variant="caption" sx={{ display: 'block', mt: 0.85, color: '#64748b' }}>
                  Note: {order.notes}
                </Typography>
              )}
            </Box>
          ) : (
            <Box>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: 1, mb: 1.75 }}>
                <Typography variant="body2" sx={{ color: '#475569', fontWeight: 500 }}>
                  {statusMeta.description}
                </Typography>
                <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 600 }}>
                  Step {Math.min(Math.max(currentStatusIndex, 0) + 1, currentSteps.length)} of {currentSteps.length}
                </Typography>
              </Box>

              <Box
                sx={{
                  width: '100%',
                  height: 6,
                  bgcolor: '#e2e8f0',
                  borderRadius: '999px',
                  overflow: 'hidden',
                  mb: 2,
                }}
              >
                <Box
                  sx={{
                    width: '100%',
                    height: '100%',
                    bgcolor: isReadyForPickup ? '#7c3aed' : isCompleted ? '#16a34a' : '#1e3a8a',
                    borderRadius: '999px',
                    transformOrigin: 'left center',
                    transition: 'transform 0.5s cubic-bezier(0.22, 1, 0.36, 1)',
                    transform: `scaleX(${isCompleted ? 1 : (Math.max(currentStatusIndex, 0) / (currentSteps.length - 1))})`,
                  }}
                />
              </Box>

              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(4, 1fr)',
                  gap: 1.5,
                }}
              >
                {currentSteps.map((step, index) => {
                  const isStepCompleted = index < currentStatusIndex || (isCompleted && index === currentStatusIndex);
                  const isCurrentActive = index === currentStatusIndex && !isCompleted;
                  const activeColor = isReadyForPickup ? '#7c3aed' : '#1e3a8a';

                  return (
                    <Box key={step.key}>
                      <Typography
                        sx={{
                          fontFamily: '"Inter", sans-serif',
                          fontSize: { xs: '0.72rem', sm: '0.82rem' },
                          fontWeight: isCurrentActive || isStepCompleted ? 700 : 500,
                          color: isCurrentActive ? activeColor : isStepCompleted ? '#0f172a' : '#94a3b8',
                          lineHeight: 1.3,
                        }}
                      >
                        {step.label}
                      </Typography>
                      <Typography
                        variant="caption"
                        sx={{
                          display: { xs: 'none', sm: 'block' },
                          fontSize: '0.72rem',
                          color: isCurrentActive ? activeColor : isStepCompleted ? '#64748b' : '#94a3b8',
                          mt: 0.2,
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
        </Box>

        {/* Clean inline Store Pick-up Pass strip when ready for pick-up */}
        {isReadyForPickup && (
          <Box
            sx={{
              px: { xs: 2.5, sm: 3.5 },
              py: 2.5,
              bgcolor: '#faf5ff',
              borderBottom: '1px solid #e9d5ff',
              display: 'flex',
              flexDirection: { xs: 'column', md: 'row' },
              justifyContent: 'space-between',
              alignItems: { xs: 'flex-start', md: 'center' },
              gap: 2,
            }}
          >
            <Box sx={{ minWidth: 0 }}>
              <Typography sx={{ fontFamily: '"Montserrat", sans-serif', fontWeight: 700, fontSize: '0.98rem', color: '#581c87' }}>
                Your order is ready for store pick-up
              </Typography>
              <Typography variant="body2" color="#475569" sx={{ mt: 0.4 }}>
                Claim at Mega Pacific Imus Plant (Monday – Saturday, 8:00 AM – 5:00 PM). Present order reference{' '}
                <strong style={{ color: '#0f172a' }}>{formattedOrderId}</strong> at the pick-up counter.
              </Typography>
            </Box>
            <Button
              variant="outlined"
              size="small"
              onClick={() => generateReceiptPDF(order)}
              sx={{
                borderRadius: '8px',
                textTransform: 'none',
                fontWeight: 700,
                borderColor: '#c084fc',
                color: '#6b21a8',
                bgcolor: '#ffffff',
                flexShrink: 0,
                '&:hover': { bgcolor: '#f3e8ff', borderColor: '#7c3aed' },
              }}
            >
              Download Pick-up Pass (PDF)
            </Button>
          </Box>
        )}

        {/* Two-column body: open editorial left flow + subtle right billing rail */}
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', lg: '1fr 370px' },
            alignItems: 'stretch',
          }}
        >
          <Box
            sx={{
              p: { xs: 2.5, sm: 3.5 },
              borderRight: { xs: 'none', lg: '1px solid #e2e8f0' },
              borderBottom: { xs: '1px solid #e2e8f0', lg: 'none' },
            }}
          >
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
          </Box>

          <Box
            sx={{
              p: { xs: 2.5, sm: 3.5 },
              bgcolor: '#f8fafc',
            }}
          >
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
        </Box>
      </Box>

      <Modal 
        open={reviewModalOpen} 
        onClose={(_event, reason) => {
          if (reason !== 'backdropClick' && !submittingReview) setReviewModalOpen(false);
        }} 
        sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', p: 2 }}
      >
        <Paper 
          elevation={0} 
          sx={{ 
            width: '100%', 
            maxWidth: 720, 
            maxHeight: '90vh', 
            overflowY: 'auto', 
            p: { xs: 3, sm: 4 }, 
            borderRadius: '12px', 
            border: '1px solid #e2e8f0',
            boxShadow: '0 20px 44px rgba(15, 23, 42, 0.16)',
            position: 'relative' 
          }}
        >
          <IconButton 
            onClick={() => setReviewModalOpen(false)} 
            aria-label="Close review modal"
            sx={{ position: 'absolute', top: 16, right: 16, bgcolor: '#f1f5f9', color: '#475569' }}
          >
            <i className="fi fi-rr-cross" style={{ fontSize: 13 }} />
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
                          '&:hover': { borderColor: '#1e3a8a', color: '#1e3a8a' } 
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
              <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.5, alignItems: 'stretch' }}>
                <Button 
                  variant="outlined" 
                  onClick={() => setReviewModalOpen(false)}
                  sx={{ minHeight: 44, borderRadius: '8px', textTransform: 'none', fontFamily: '"Montserrat", sans-serif', fontWeight: 700, borderColor: '#cbd5e1', color: '#0f172a' }}
                >
                  Cancel
                </Button>
                <Button 
                  variant="contained" 
                  type="submit" 
                  disabled={submittingReview}
                  sx={{ 
                    minHeight: 44,
                    borderRadius: '8px', 
                    textTransform: 'none', 
                    fontFamily: '"Montserrat", sans-serif',
                    fontWeight: 700, 
                    background: 'none',
                    bgcolor: '#1e3a8a',
                    color: '#ffffff',
                    boxShadow: 'none',
                    '&:hover': { background: 'none', bgcolor: '#172554', boxShadow: 'none' } 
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
        onClose={(_event, reason) => {
          if (reason !== 'backdropClick') setViewReviewModalOpen(false);
        }} 
        sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', p: 2 }}
      >
        <Paper 
          elevation={0} 
          sx={{ 
            width: '100%', 
            maxWidth: 680, 
            maxHeight: '90vh', 
            overflowY: 'auto', 
            p: { xs: 3, sm: 4 }, 
            borderRadius: '12px',
            border: '1px solid #e2e8f0',
            boxShadow: '0 20px 44px rgba(15, 23, 42, 0.16)',
            position: 'relative' 
          }}
        >
          <IconButton 
            onClick={() => setViewReviewModalOpen(false)} 
            aria-label="Close review details"
            sx={{ position: 'absolute', top: 16, right: 16, bgcolor: '#f1f5f9', color: '#475569' }}
          >
            <i className="fi fi-rr-cross" style={{ fontSize: 13 }} />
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
            <Box sx={{ mt: 3, p: 2.5, bgcolor: '#eff6ff', borderRadius: '10px', border: '1px solid #bfdbfe', mb: 1 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1 }}>
                <Avatar sx={{ width: 28, height: 28, bgcolor: '#1e3a8a', fontSize: '0.75rem', fontWeight: 800 }}>
                  MP
                </Avatar>
                <Typography variant="subtitle2" fontWeight={800} sx={{ color: '#0f172a' }}>
                  Response from {selectedReviewItem.review.reply.user?.name || 'Mega Pacific Team'}
                </Typography>
                <Chip 
                  label={selectedReviewItem.review.reply.user?.role || 'Staff'} 
                  size="small" 
                  sx={{ height: 20, fontSize: '0.65rem', fontWeight: 700, bgcolor: '#1e3a8a', color: '#ffffff', textTransform: 'uppercase' }} 
                />
                {selectedReviewItem.review.reply.createdAt && (
                  <Typography variant="caption" color="text.secondary" sx={{ ml: 'auto' }}>
                    {new Date(selectedReviewItem.review.reply.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
                  </Typography>
                )}
              </Box>
              <Typography variant="body2" sx={{ color: '#475569', lineHeight: 1.6, pl: 0.5 }}>
                {selectedReviewItem.review.reply.comment}
              </Typography>
            </Box>
          )}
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
