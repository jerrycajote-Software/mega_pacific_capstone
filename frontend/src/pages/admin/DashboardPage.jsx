import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Box, CircularProgress } from '@mui/material';
import {
  CustomChevronRightIcon as ChevronRightIcon,
  CustomLocationOnIcon as LocationOnIcon
} from '../../components/icons';

const DashboardPage = () => {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const API_URL = import.meta.env.VITE_API_URL || '';

  const fetchStats = async () => {
    try {
      const token = localStorage.getItem('appToken');
      const res = await axios.get(`${API_URL}/api/admin/dashboard`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.data.success) {
        setData(res.data.data);
      }
    } catch (err) {
      console.error('Failed to load admin dashboard statistics:', err);
      setError('Unable to load dashboard metrics. Please refresh.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
    const handleFocus = () => fetchStats();
    window.addEventListener('focus', handleFocus);
    return () => {
      window.removeEventListener('focus', handleFocus);
    };
  }, []);

  if (loading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '65vh', gap: 14 }}>
        <CircularProgress size={32} sx={{ color: 'var(--erp-accent)' }} />
        <span style={{ fontSize: 13, color: 'var(--erp-text-muted)' }}>Loading administrative metrics...</span>
      </div>
    );
  }

  const kpi = data?.kpi || {
    totalCustomers: 0,
    newCustomersThisWeek: 0,
    activeCustomers: 0,
    suspendedCustomers: 0,
    pendingDeletionRequests: 0,
    verifiedCustomers: 0,
    unverifiedCustomers: 0,
    verificationRate: 100,
    totalStaff: 0,
    activeStaff: 0,
    flagsCount: 0,
  };

  const recentCustomers = data?.recentCustomers || [];

  const handleViewPendingOtpCustomers = () => {
    navigate('/admin/users?verification=pending_otp');
  };

  const handleViewSuspendedCustomers = () => {
    navigate('/admin/users?status=suspended');
  };

  const handleViewDeletionRequests = () => {
    navigate('/admin/users?tab=deletion-requests');
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 1.5 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <h1 style={{ margin: 0, fontSize: 20, fontWeight: 700, color: 'var(--erp-text)', letterSpacing: '-0.02em' }}>
              Backoffice Operations &amp; Support
            </h1>
            <span
              style={{
                display: 'inline-flex',
                padding: '2px 8px',
                borderRadius: 4,
                background: 'var(--erp-accent-soft)',
                border: '1px solid var(--erp-accent-border)',
                color: 'var(--erp-accent-text)',
                fontSize: 11,
                fontWeight: 600,
              }}
            >
              System Administration
            </span>
          </div>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--erp-text-muted)' }}>
            Manage customer accounts, staff roles, deletion requests, and system security settings.
          </p>
        </div>

        <button
          type="button"
          className="erp-btn-secondary"
          onClick={() => navigate('/admin/users')}
          style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
        >
          <span>View All Customers</span>
          <ChevronRightIcon sx={{ fontSize: 15 }} />
        </button>
      </Box>

      {error && (
        <div
          style={{
            padding: '12px 16px',
            borderRadius: 6,
            background: 'var(--erp-danger-soft)',
            border: '1px solid rgba(185, 28, 28, 0.3)',
            color: 'var(--erp-danger)',
            fontSize: 13,
            fontWeight: 600,
          }}
        >
          {error}
        </div>
      )}

      {/* Joined 4-column Admin KPI strip */}
      <Box
        className="erp-surface"
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', lg: 'repeat(4, 1fr)' },
          overflow: 'hidden',
        }}
      >
        <Box sx={{ p: '16px 20px', borderBottom: { xs: '1px solid var(--erp-border)', lg: 'none' }, borderRight: { sm: '1px solid var(--erp-border)' } }}>
          <div style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--erp-text-muted)' }}>
            Registered Customers
          </div>
          <div className="erp-tabular" style={{ fontSize: 24, fontWeight: 700, color: 'var(--erp-text)', marginTop: 6 }}>
            {kpi.totalCustomers.toLocaleString()}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8, fontSize: 12 }}>
            <span className="erp-tabular" style={{ padding: '2px 7px', borderRadius: 4, background: 'var(--erp-success-soft)', color: 'var(--erp-success)', fontSize: 11, fontWeight: 600 }}>
              +{kpi.newCustomersThisWeek} this week
            </span>
            <span style={{ color: 'var(--erp-text-muted)' }}>{kpi.activeCustomers} active</span>
          </div>
        </Box>

        <Box sx={{ p: '16px 20px', borderBottom: { xs: '1px solid var(--erp-border)', lg: 'none' }, borderRight: { lg: '1px solid var(--erp-border)' } }}>
          <div style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--erp-text-muted)' }}>
            Staff Accounts
          </div>
          <div className="erp-tabular" style={{ fontSize: 24, fontWeight: 700, color: 'var(--erp-text)', marginTop: 6 }}>
            {kpi.activeStaff} / {kpi.totalStaff}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8, fontSize: 12 }}>
            <span style={{ padding: '2px 7px', borderRadius: 4, background: 'var(--erp-accent-soft)', color: 'var(--erp-accent-text)', fontSize: 11, fontWeight: 600 }}>
              One account per role
            </span>
            <span style={{ color: 'var(--erp-text-muted)' }}>All roles filled</span>
          </div>
        </Box>

        <Box sx={{ p: '16px 20px', borderBottom: { xs: '1px solid var(--erp-border)', sm: 'none' }, borderRight: { sm: '1px solid var(--erp-border)' } }}>
          <div style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--erp-text-muted)' }}>
            Verified Accounts
          </div>
          <div className="erp-tabular" style={{ fontSize: 24, fontWeight: 700, color: 'var(--erp-text)', marginTop: 6 }}>
            {kpi.verificationRate}%
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8, fontSize: 12, flexWrap: 'wrap' }}>
            <span style={{ color: 'var(--erp-success)', fontWeight: 600 }}>{kpi.verifiedCustomers} verified</span>
            <span style={{ color: 'var(--erp-text-muted)' }}>·</span>
            <button
              type="button"
              onClick={handleViewPendingOtpCustomers}
              title="View all customer accounts pending email OTP verification"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 2,
                padding: 0,
                background: 'none',
                border: 'none',
                color: kpi.unverifiedCustomers > 0 ? 'var(--erp-warning)' : 'var(--erp-text-muted)',
                fontSize: 12,
                fontWeight: kpi.unverifiedCustomers > 0 ? 600 : 500,
                cursor: 'pointer',
              }}
            >
              <span style={{ textDecoration: 'underline', textUnderlineOffset: 3 }}>
                {kpi.unverifiedCustomers} pending OTP
              </span>
              <ChevronRightIcon sx={{ fontSize: 13 }} />
            </button>
          </div>
        </Box>

        <Box sx={{ p: '16px 20px' }}>
          <div style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--erp-text-muted)' }}>
            Account Alerts
          </div>
          <div className="erp-tabular" style={{ fontSize: 24, fontWeight: 700, color: kpi.flagsCount > 0 ? 'var(--erp-warning)' : 'var(--erp-text)', marginTop: 6 }}>
            {kpi.flagsCount}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8, fontSize: 12, flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={handleViewSuspendedCustomers}
              title="View all suspended customer accounts"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 2,
                padding: 0,
                background: 'none',
                border: 'none',
                color: kpi.suspendedCustomers > 0 ? 'var(--erp-danger)' : 'var(--erp-success)',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <span style={{ textDecoration: 'underline', textUnderlineOffset: 3 }}>
                {kpi.suspendedCustomers} suspended
              </span>
              <ChevronRightIcon sx={{ fontSize: 13 }} />
            </button>
            <span style={{ color: 'var(--erp-text-muted)' }}>·</span>
            <button
              type="button"
              onClick={handleViewDeletionRequests}
              title="Review pending customer account deletion requests"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 2,
                padding: 0,
                background: 'none',
                border: 'none',
                color: kpi.pendingDeletionRequests > 0 ? 'var(--erp-warning)' : 'var(--erp-text-muted)',
                fontSize: 12,
                fontWeight: kpi.pendingDeletionRequests > 0 ? 600 : 500,
                cursor: 'pointer',
              }}
            >
              <span style={{ textDecoration: 'underline', textUnderlineOffset: 3 }}>
                {kpi.pendingDeletionRequests} deletion {kpi.pendingDeletionRequests === 1 ? 'request' : 'requests'}
              </span>
              <ChevronRightIcon sx={{ fontSize: 13 }} />
            </button>
          </div>
        </Box>
      </Box>

      {/* Recent Customer Registrations Ledger */}
      <div className="erp-surface" style={{ overflow: 'hidden' }}>
        <div
          style={{
            padding: '14px 18px',
            borderBottom: '1px solid var(--erp-border)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
            flexWrap: 'wrap',
          }}
        >
          <div>
            <h2 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: 'var(--erp-text)' }}>
              Recent Customer Registrations
            </h2>
            <p style={{ margin: '2px 0 0', fontSize: 12, color: 'var(--erp-text-muted)' }}>
              Latest customer signups and email verification status.
            </p>
          </div>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: 13 }}>
            <thead>
              <tr style={{ background: 'var(--erp-surface-muted)', borderBottom: '1px solid var(--erp-border)' }}>
                <th style={{ padding: '10px 16px', fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--erp-text-muted)', whiteSpace: 'nowrap' }}>Customer Name</th>
                <th style={{ padding: '10px 14px', fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--erp-text-muted)', whiteSpace: 'nowrap' }}>Official Email</th>
                <th style={{ padding: '10px 14px', fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--erp-text-muted)', whiteSpace: 'nowrap' }}>Contact Number</th>
                <th style={{ padding: '10px 14px', fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--erp-text-muted)', whiteSpace: 'nowrap' }}>Registered Location</th>
                <th style={{ padding: '10px 14px', fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--erp-text-muted)', whiteSpace: 'nowrap' }}>Email Verification</th>
                <th style={{ padding: '10px 16px', fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--erp-text-muted)', whiteSpace: 'nowrap' }}>Joined Date</th>
              </tr>
            </thead>
            <tbody>
              {recentCustomers.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ padding: '36px 16px', textAlign: 'center', color: 'var(--erp-text-muted)' }}>
                    No customer registrations recorded yet.
                  </td>
                </tr>
              ) : (
                recentCustomers.map((cust) => (
                  <tr key={cust.id} style={{ borderBottom: '1px solid var(--erp-border)' }}>
                    <td style={{ padding: '12px 16px', fontWeight: 600, color: 'var(--erp-text)', whiteSpace: 'nowrap' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div
                          style={{
                            width: 28,
                            height: 28,
                            borderRadius: 6,
                            background: 'var(--erp-accent-soft)',
                            color: 'var(--erp-accent-text)',
                            fontSize: 12,
                            fontWeight: 700,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                          }}
                        >
                          {(cust.name || 'C').charAt(0).toUpperCase()}
                        </div>
                        <span>{cust.name}</span>
                      </div>
                    </td>
                    <td className="erp-mono" style={{ padding: '12px 14px', fontSize: 12.5, color: 'var(--erp-text-muted)', whiteSpace: 'nowrap' }}>
                      {cust.email}
                    </td>
                    <td className="erp-mono" style={{ padding: '12px 14px', fontSize: 12.5, color: 'var(--erp-text)', whiteSpace: 'nowrap' }}>
                      {cust.contactNumber || '—'}
                    </td>
                    <td style={{ padding: '12px 14px', fontSize: 12.5, color: 'var(--erp-text-muted)', whiteSpace: 'nowrap' }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                        <LocationOnIcon sx={{ fontSize: 14, color: 'var(--erp-accent-text)', flexShrink: 0 }} />
                        <span>{cust.location}</span>
                      </div>
                    </td>
                    <td style={{ padding: '12px 14px', whiteSpace: 'nowrap' }}>
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          fontSize: 11.5,
                          fontWeight: 600,
                          padding: '2px 8px',
                          borderRadius: 4,
                          background: cust.isEmailVerified ? 'var(--erp-success-soft)' : 'var(--erp-warning-soft)',
                          color: cust.isEmailVerified ? 'var(--erp-success)' : 'var(--erp-warning)',
                        }}
                      >
                        {cust.isEmailVerified ? 'Verified' : 'Pending OTP'}
                      </span>
                    </td>
                    <td className="erp-tabular" style={{ padding: '12px 16px', fontSize: 12.5, color: 'var(--erp-text-muted)', whiteSpace: 'nowrap' }}>
                      {new Date(cust.createdAt).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' })}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </Box>
  );
};

export default DashboardPage;
