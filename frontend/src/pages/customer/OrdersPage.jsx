import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Alert, Box, Button, CircularProgress, Paper, Typography } from '@mui/material';
import { useAuth } from '../../context/AuthContext';
import { generateReceiptPDF } from '../../utils/documentGenerator';
import { formatOrderNumber } from '../../utils/orderNumberFormatter';
import { createAppSocket } from '../../utils/socketClient';
import { CustomEmptyOrdersSearchIcon } from '../../components/icons';
import OrdersHistoryLedger from '../../components/customer/OrdersHistoryLedger';
import { CUSTOMER_COLORS, CUSTOMER_FONTS } from '../../config/customerThemeTokens';

const IN_PROGRESS_STATUSES = [
  'pending',
  'sales_approved',
  'processing',
  'finance_verified',
  'ready_for_pickup',
  'out_for_delivery',
  'shipped',
];

const OrdersPage = () => {
  const navigate = useNavigate();
  const { token, user } = useAuth();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState('all');

  const fetchMyOrders = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const API_URL = import.meta.env.VITE_API_URL || '';
      const res = await axios.get(`${API_URL}/api/customer/orders/my`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.data.success) {
        setOrders(res.data.data || []);
      } else {
        setError(res.data.error || 'Failed to load orders.');
      }
    } catch (err) {
      console.error('Failed to fetch orders:', err);
      const status = err.response?.status;
      const serverMsg = err.response?.data?.error;
      if (status === 401) {
        setError('Your session has expired. Please log out and log back in.');
      } else if (status === 403) {
        setError('Access denied. Please contact support.');
      } else if (serverMsg) {
        setError(serverMsg);
      } else {
        setError('Could not connect to the server. Check your connection and try again.');
      }
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (token) {
      fetchMyOrders();
    } else {
      setLoading(false);
      setError('You are not logged in. Please log in to view your orders.');
    }
  }, [token, fetchMyOrders]);

  useEffect(() => {
    if (!token) return;
    const socket = createAppSocket(user);

    if (user?.id) {
      socket.emit('join_room', `user_${user.id}`);
    }

    socket.on('order_status_updated', () => {
      fetchMyOrders();
    });

    socket.on('order_ready_for_pickup', () => {
      fetchMyOrders();
    });

    return () => socket.close();
  }, [user, token, fetchMyOrders]);

  const tabCounts = useMemo(() => {
    return {
      all: orders.length,
      in_progress: orders.filter((o) =>
        IN_PROGRESS_STATUSES.includes((o.status || '').toLowerCase())
      ).length,
      ready_for_pickup: orders.filter((o) => {
        const isPickup = (o.fulfillmentType || '').toLowerCase() === 'pickup';
        return isPickup && (o.status || '').toLowerCase() === 'ready_for_pickup';
      }).length,
      completed: orders.filter((o) => {
        const s = (o.status || '').toLowerCase();
        return s === 'delivered' || s === 'completed';
      }).length,
      cancelled: orders.filter((o) =>
        ['cancelled', 'rejected'].includes((o.status || '').toLowerCase())
      ).length,
    };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      const s = (o.status || '').toLowerCase();
      const isPickup = (o.fulfillmentType || '').toLowerCase() === 'pickup';

      let matchesTab = true;
      if (activeTab === 'in_progress') {
        matchesTab = IN_PROGRESS_STATUSES.includes(s);
      } else if (activeTab === 'ready_for_pickup') {
        matchesTab = isPickup && s === 'ready_for_pickup';
      } else if (activeTab === 'completed') {
        matchesTab = s === 'delivered' || s === 'completed';
      } else if (activeTab === 'cancelled') {
        matchesTab = s === 'cancelled' || s === 'rejected';
      }

      const searchLower = searchTerm.trim().toLowerCase();
      const matchesSearch =
        !searchLower ||
        String(o.id).includes(searchLower) ||
        formatOrderNumber(o.id).toLowerCase().includes(searchLower) ||
        (o.items || []).some((item) => item.product?.name?.toLowerCase().includes(searchLower)) ||
        (o.paymentMode || '').toLowerCase().includes(searchLower) ||
        (o.status || '').toLowerCase().includes(searchLower) ||
        (o.fulfillmentType || '').toLowerCase().includes(searchLower);

      return matchesTab && matchesSearch;
    });
  }, [orders, searchTerm, activeTab]);

  const hasReadyForPickup = useMemo(
    () =>
      orders.some(
        (o) =>
          (o.fulfillmentType || '').toLowerCase() === 'pickup' &&
          (o.status || '').toLowerCase() === 'ready_for_pickup'
      ),
    [orders]
  );

  const handleSelectOrderTab = (tabId) => {
    setActiveTab(tabId);
  };

  const handleSearchOrdersChange = (value) => {
    setSearchTerm(value);
  };

  const handleResetOrderFilters = () => {
    setActiveTab('all');
    setSearchTerm('');
  };

  const handleNavigateOrderDetails = (orderId) => {
    navigate(`/order/${orderId}`);
  };

  const handleDownloadOrderReceipt = (event, order) => {
    event.stopPropagation();
    generateReceiptPDF(order);
  };

  const handleFilterReadyPickupOrders = () => {
    setActiveTab('ready_for_pickup');
  };

  const handleBrowseCatalog = () => {
    navigate('/dashboard');
  };

  return (
    <Box
      sx={{
        pb: 10,
        maxWidth: 1200,
        mx: 'auto',
        px: { xs: 1.5, sm: 2.5, md: 0 },
      }}
    >
      {/* Page title bar on clean canvas */}
      <Box sx={{ mb: 3 }}>
        <Typography
          variant="h4"
          sx={{
            fontFamily: CUSTOMER_FONTS.heading,
            fontWeight: 800,
            letterSpacing: '-0.02em',
            color: CUSTOMER_COLORS.textPrimary,
            fontSize: { xs: '1.5rem', sm: '1.85rem' },
            mb: 0.5,
          }}
        >
          My Orders
        </Typography>
        <Typography sx={{ fontSize: '0.9rem', color: CUSTOMER_COLORS.textSecondary }}>
          Check order progress, download official PDF receipts, and rate delivered roofing orders.
        </Typography>
      </Box>

      {/* Flat notice strip when any store pick-up order is ready */}
      {hasReadyForPickup && (
        <Box
          sx={{
            mb: 3,
            px: 2.5,
            py: 1.75,
            borderRadius: '8px',
            bgcolor: '#faf5ff',
            border: '1px solid #d8b4fe',
            display: 'flex',
            alignItems: { xs: 'flex-start', sm: 'center' },
            justifyContent: 'space-between',
            flexDirection: { xs: 'column', sm: 'row' },
            gap: 1.5,
          }}
        >
          <Box>
            <Typography sx={{ fontSize: '0.88rem', fontWeight: 700, color: '#6d28d9' }}>
              Your order is ready for store pick-up
            </Typography>
            <Typography sx={{ fontSize: '0.82rem', color: '#475569', mt: 0.25 }}>
              Pick up at <strong>379 Aguinaldo Highway, Anabu 1-C, Imus City, Cavite</strong>.
            </Typography>
          </Box>
          <Button
            variant="outlined"
            size="small"
            onClick={handleFilterReadyPickupOrders}
            sx={{
              textTransform: 'none',
              fontFamily: CUSTOMER_FONTS.heading,
              fontWeight: 700,
              fontSize: '0.8rem',
              color: '#6d28d9',
              borderColor: '#c4b5fd',
              bgcolor: '#ffffff',
              borderRadius: '8px',
              px: 2,
              flexShrink: 0,
              '&:hover': { borderColor: '#7c3aed', bgcolor: '#f5f3ff' },
            }}
          >
            View Ready Orders
          </Button>
        </Box>
      )}

      {loading ? (
        <Paper
          elevation={0}
          sx={{
            border: `1px solid ${CUSTOMER_COLORS.border}`,
            borderRadius: '10px',
            bgcolor: '#ffffff',
            py: 12,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 2,
          }}
        >
          <CircularProgress sx={{ color: CUSTOMER_COLORS.navy }} />
          <Typography variant="body2" color="text.secondary">
            Loading your orders...
          </Typography>
        </Paper>
      ) : error ? (
        <Alert
          severity="error"
          sx={{ borderRadius: '10px', border: '1px solid #fecaca' }}
          action={
            <Button color="inherit" size="small" onClick={fetchMyOrders}>
              Try Again
            </Button>
          }
        >
          {error}
        </Alert>
      ) : orders.length === 0 ? (
        <Paper
          elevation={0}
          sx={{
            p: { xs: 4, sm: 7 },
            textAlign: 'center',
            borderRadius: '10px',
            border: `1px solid ${CUSTOMER_COLORS.border}`,
            bgcolor: '#ffffff',
          }}
        >
          <Box
            sx={{
              width: 72,
              height: 72,
              borderRadius: '12px',
              bgcolor: '#f1f5f9',
              border: `1px solid ${CUSTOMER_COLORS.border}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              mx: 'auto',
              mb: 2.5,
            }}
          >
            <CustomEmptyOrdersSearchIcon size={46} />
          </Box>
          <Typography
            variant="h6"
            sx={{ fontFamily: CUSTOMER_FONTS.heading, fontWeight: 800, mb: 0.75 }}
          >
            You have not placed any orders yet
          </Typography>
          <Typography
            variant="body2"
            color="text.secondary"
            sx={{ mb: 3, maxWidth: 420, mx: 'auto' }}
          >
            Select a roofing profile or customize your cut specifications from the product catalog to start an order.
          </Typography>
          <Button
            variant="contained"
            onClick={handleBrowseCatalog}
            sx={{
              borderRadius: '8px',
              textTransform: 'none',
              fontFamily: CUSTOMER_FONTS.heading,
              fontWeight: 700,
              bgcolor: CUSTOMER_COLORS.navy,
              color: '#ffffff',
              boxShadow: 'none',
              '&:hover': { bgcolor: '#172554', boxShadow: 'none' },
              px: 3,
              py: 1,
            }}
          >
            Browse Roofing Catalog
          </Button>
        </Paper>
      ) : (
        <OrdersHistoryLedger
          orders={filteredOrders}
          totalOrderCount={orders.length}
          activeTab={activeTab}
          tabCounts={tabCounts}
          searchTerm={searchTerm}
          onTabChange={handleSelectOrderTab}
          onSearchChange={handleSearchOrdersChange}
          onClearFilters={handleResetOrderFilters}
          onSelectOrder={handleNavigateOrderDetails}
          onDownloadReceipt={handleDownloadOrderReceipt}
        />
      )}
    </Box>
  );
};

export default OrdersPage;
