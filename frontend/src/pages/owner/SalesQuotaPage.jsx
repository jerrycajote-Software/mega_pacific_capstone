import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import CircularProgress from '@mui/material/CircularProgress';
import { getStoredAuthToken } from '../../utils/authApiHelper';
import { CustomChevronRightIcon as ChevronRightIcon } from '../../components/icons';
import OwnerSalesQuotaWidget from '../../components/owner/OwnerSalesQuotaWidget';

const API_URL = import.meta.env.VITE_API_URL || '';

// Page for the Owner to set the business sales quota target and track sales progress
const OwnerSalesQuotaPage = () => {
  const [salesQuota, setSalesQuota] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [quotaFeedback, setQuotaFeedback] = useState(null);
  const feedbackTimerRef = useRef(null);

  // Fetch the current sales quota target and progress from the backend API
  const fetchOwnerSalesQuota = useCallback(async (showSpinner = false) => {
    try {
      if (showSpinner) {
        setLoading(true);
      }
      setError(null);

      const token = getStoredAuthToken();
      if (!token) {
        setError('Your owner session could not be verified. Please sign in again.');
        return;
      }

      const res = await axios.get(`${API_URL}/api/owner/sales-quota`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (res.data?.success) {
        setSalesQuota(res.data?.data ?? null);
      } else {
        setError(res.data?.message || 'Unable to load Business Sales Quota details.');
      }
    } catch (err) {
      console.error('Failed to load Owner sales quota data:', err);
      setError(err.response?.data?.message || 'Failed to load Business Sales Quota data. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  // Fetch quota data on mount and refresh whenever the browser window regains focus
  useEffect(() => {
    fetchOwnerSalesQuota(true);

    const handleWindowFocus = () => {
      // Skip background refreshes while the edit modal is open so unsaved inputs stay intact
      if (document.querySelector('[role="dialog"]')) return;
      fetchOwnerSalesQuota(false);
    };

    window.addEventListener('focus', handleWindowFocus);
    return () => {
      window.removeEventListener('focus', handleWindowFocus);
      if (feedbackTimerRef.current) {
        clearTimeout(feedbackTimerRef.current);
      }
    };
  }, [fetchOwnerSalesQuota]);

  const handleRetryFetchOwnerQuota = () => {
    fetchOwnerSalesQuota(true);
  };

  // Update the displayed sales quota and show a temporary confirmation banner
  const handleSalesQuotaUpdated = (updatedQuota) => {
    if (updatedQuota) {
      setSalesQuota(updatedQuota);
    }
    setQuotaFeedback('Sales quota target has been saved and sent to your Sales team.');

    if (feedbackTimerRef.current) {
      clearTimeout(feedbackTimerRef.current);
    }
    feedbackTimerRef.current = setTimeout(() => {
      setQuotaFeedback(null);
    }, 5000);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
          <Link
            to="/owner/dashboard"
            style={{
              fontSize: 11.5,
              color: 'var(--erp-text-muted)',
              fontWeight: 600,
              textTransform: 'uppercase',
              letterSpacing: '0.04em',
              textDecoration: 'none',
            }}
          >
            Business Overview
          </Link>
          <ChevronRightIcon sx={{ fontSize: 13, color: 'var(--erp-text-muted)' }} />
          <span
            style={{
              fontSize: 11.5,
              color: 'var(--erp-accent-text)',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.04em',
            }}
          >
            Business Sales Quota
          </span>
        </div>

        <h1
          style={{
            margin: 0,
            fontSize: 20,
            fontWeight: 800,
            color: 'var(--erp-text)',
            letterSpacing: '-0.02em',
          }}
        >
          Business Sales Quota
        </h1>
        <p style={{ margin: '3px 0 0', fontSize: 13, color: 'var(--erp-text-muted)' }}>
          Set target sales for your Sales team and monitor real-time achievement.
        </p>
      </div>

      {quotaFeedback && (
        <div
          className="erp-surface"
          style={{
            padding: '12px 16px',
            background: 'var(--erp-success-soft)',
            borderColor: 'var(--erp-success)',
            color: 'var(--erp-success)',
            fontSize: 13,
            fontWeight: 600,
          }}
        >
          {quotaFeedback}
        </div>
      )}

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
          <CircularProgress size={30} sx={{ color: 'var(--erp-accent)' }} />
          <span style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--erp-text-muted)' }}>
            Loading Business Sales Quota...
          </span>
        </div>
      ) : error ? (
        <div
          className="erp-surface"
          style={{
            padding: '14px 18px',
            background: 'var(--erp-danger-soft)',
            borderColor: 'var(--erp-danger)',
            color: 'var(--erp-danger)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <span style={{ fontSize: 13, fontWeight: 600 }}>{error}</span>
          <button
            type="button"
            className="erp-btn-secondary"
            onClick={handleRetryFetchOwnerQuota}
          >
            Reload Business Sales Quota
          </button>
        </div>
      ) : salesQuota ? (
        <OwnerSalesQuotaWidget
          salesQuota={salesQuota}
          onQuotaUpdated={handleSalesQuotaUpdated}
        />
      ) : (
        <div
          className="erp-surface"
          style={{
            padding: 28,
            textAlign: 'center',
            color: 'var(--erp-text-muted)',
            fontSize: 13.5,
          }}
        >
          No Business Sales Quota record is currently available. Please refresh to load your quota settings.
        </div>
      )}
    </div>
  );
};

export default OwnerSalesQuotaPage;
