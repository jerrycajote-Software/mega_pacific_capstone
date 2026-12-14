import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { CircularProgress } from '@mui/material';
import { createAppSocket } from '../../utils/socketClient';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getStoredAuthToken } from '../../utils/authApiHelper';
import SalesQuotaTrackerWidget from '../../components/sales/SalesQuotaTrackerWidget';
import { CustomChevronRightIcon as ChevronRightIcon } from '../../components/icons';

const SalesTargetPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [salesQuota, setSalesQuota] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastSyncedAt, setLastSyncedAt] = useState(new Date());

  const API_URL = import.meta.env.VITE_API_URL || '';

  // Fetch the current target sales quota and progress from the backend API
  const fetchSalesQuota = useCallback(async () => {
    const token = getStoredAuthToken();
    if (!token) {
      setError('Your session has expired. Please sign in again to view the sales target.');
      setLoading(false);
      return;
    }

    try {
      setError(null);
      const response = await axios.get(`${API_URL}/api/sales/dashboard/quota`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (response.data?.success) {
        setSalesQuota(response.data.data ?? null);
        setLastSyncedAt(new Date());
      }
    } catch (err) {
      console.error('Failed to fetch business sales target:', err);
      setError(err.response?.data?.message || 'Failed to load the business sales target from the server.');
    } finally {
      setLoading(false);
    }
  }, [API_URL]);

  // Load quota data on page mount and refresh whenever the browser window regains focus
  useEffect(() => {
    fetchSalesQuota();

    const handleWindowFocus = () => {
      fetchSalesQuota();
    };
    window.addEventListener('focus', handleWindowFocus);

    return () => {
      window.removeEventListener('focus', handleWindowFocus);
    };
  }, [fetchSalesQuota]);

  // Listen for real-time sales quota updates broadcast by the Business Owner
  useEffect(() => {
    const socket = createAppSocket(user);

    socket.on('sales_quota_updated', (payload) => {
      if (payload?.quota) {
        setSalesQuota(payload.quota);
        setLastSyncedAt(new Date());
        setError(null);
      }
    });

    return () => {
      socket.disconnect();
    };
  }, [API_URL, user?.id]);

  const handleNavigateToOrders = () => {
    navigate('/sales/orders');
  };

  const handleRetryFetchSalesQuota = () => {
    setLoading(true);
    fetchSalesQuota();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', paddingBottom: '24px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '20px', fontWeight: 700, color: 'var(--erp-text)', letterSpacing: '-0.02em' }}>
            Business Sales Target
          </h1>
          <p style={{ margin: '2px 0 0', fontSize: '12.5px', color: 'var(--erp-text-muted)' }}>
            Track real-time sales progress, order volume, and notes from the Business Owner.
            {' · '}
            Synced {lastSyncedAt.toLocaleTimeString('en-PH', { hour: '2-digit', minute: '2-digit' })}
          </p>
        </div>

        <button
          type="button"
          className="erp-btn-secondary"
          onClick={handleNavigateToOrders}
          style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
        >
          <span>Manage Customer Orders</span>
          <ChevronRightIcon sx={{ fontSize: 15 }} />
        </button>
      </div>

      {loading ? (
        <div
          className="erp-surface"
          style={{
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'center',
            minHeight: '36vh',
            gap: 12,
          }}
        >
          <CircularProgress size={28} sx={{ color: 'var(--erp-accent)' }} />
          <span style={{ fontSize: '13px', fontWeight: 500, color: 'var(--erp-text-muted)' }}>
            Loading Business Sales Target...
          </span>
        </div>
      ) : error ? (
        <div
          className="erp-surface"
          style={{
            padding: '16px 20px',
            borderColor: 'rgba(220, 38, 38, 0.35)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <div style={{ color: '#dc2626', fontSize: '13px', fontWeight: 600 }}>
            {error}
          </div>
          <button
            type="button"
            className="erp-btn-secondary"
            onClick={handleRetryFetchSalesQuota}
          >
            Retry Loading Sales Target
          </button>
        </div>
      ) : (
        <SalesQuotaTrackerWidget salesQuota={salesQuota} />
      )}
    </div>
  );
};

export default SalesTargetPage;
