import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { Box } from '@mui/material';
import { ErpPageTableSkeleton } from '../../components/common/AppSkeletons';
import DeletionRequestsTab from '../../components/admin/DeletionRequestsTab';
import { fetchAdminDeletionRequests } from '../../services/accountDeletionApi';
import {
  CustomSearchIcon as SearchIcon,
  CustomMailIcon as MailIcon,
  CustomPhoneIcon as PhoneIcon,
  CustomLocationOnIcon as LocationOnIcon,
  CustomChevronLeftIcon as ChevronLeftIcon,
  CustomChevronRightIcon as ChevronRightIcon,
  CustomCloseIcon as CloseIcon
} from '../../components/icons';

const UserManagement = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') === 'deletion-requests' ? 'deletion-requests' : 'accounts';
  const rawStatusParam = searchParams.get('status');
  const filterStatus =
    rawStatusParam === 'active' || rawStatusParam === 'suspended' || rawStatusParam === 'deleted'
      ? rawStatusParam
      : 'All';
  const rawVerificationParam = searchParams.get('verification');
  const filterVerification =
    rawVerificationParam === 'verified' || rawVerificationParam === 'pending_otp'
      ? rawVerificationParam
      : 'All';

  const [users, setUsers] = useState([]);
  const [pendingDeletionCount, setPendingDeletionCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;
  const [confirmModal, setConfirmModal] = useState({ isOpen: false, user: null, actionText: '', newStatus: '' });

  const fetchPendingDeletionCount = useCallback(async () => {
    try {
      const res = await fetchAdminDeletionRequests({ status: 'pending' });
      if (res?.summary) {
        setPendingDeletionCount(res.summary.pending || 0);
      }
    } catch {
      // Ignore silent badge refresh failures
    }
  }, []);

  const fetchUsers = useCallback(async () => {
    try {
      const token = localStorage.getItem('appToken');
      const API_URL = import.meta.env.VITE_API_URL || '';
      const res = await axios.get(`${API_URL}/api/admin/users`, {
        params: { role: 'customer' },
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.data.success) {
        setUsers(res.data.data);
      }
    } catch (err) {
      console.error('Failed to fetch customer accounts', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUsers();
    fetchPendingDeletionCount();
    const handleFocus = () => {
      fetchUsers();
      fetchPendingDeletionCount();
    };
    window.addEventListener('focus', handleFocus);
    return () => {
      window.removeEventListener('focus', handleFocus);
    };
  }, [fetchUsers, fetchPendingDeletionCount]);

  const handleSwitchUserManagementTab = (tabName) => {
    if (tabName === 'deletion-requests') {
      setSearchParams({ tab: 'deletion-requests' });
    } else {
      setSearchParams({});
    }
  };

  // Sync account status filter with URL query string
  const handleFilterStatusChange = (nextStatus) => {
    const nextParams = new URLSearchParams(searchParams);
    if (nextStatus === 'All') {
      nextParams.delete('status');
    } else {
      nextParams.set('status', nextStatus);
    }
    setSearchParams(nextParams);
    setCurrentPage(1);
  };

  // Sync email verification filter with URL query string
  const handleFilterVerificationChange = (nextVerification) => {
    const nextParams = new URLSearchParams(searchParams);
    if (nextVerification === 'All') {
      nextParams.delete('verification');
    } else {
      nextParams.set('verification', nextVerification);
    }
    setSearchParams(nextParams);
    setCurrentPage(1);
  };

  const handleToggleStatusClick = (user) => {
    const newStatus = user.status === 'active' ? 'suspended' : 'active';
    const actionText = user.status === 'active' ? 'suspend' : 'activate';
    setConfirmModal({ isOpen: true, user, actionText, newStatus });
  };

  const handleConfirmAction = async () => {
    const { user, newStatus } = confirmModal;
    setConfirmModal({ isOpen: false, user: null, actionText: '', newStatus: '' });

    try {
      const token = localStorage.getItem('appToken');
      const API_URL = import.meta.env.VITE_API_URL || '';
      await axios.patch(
        `${API_URL}/api/admin/users/${user.id}/status`,
        { status: newStatus },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      fetchUsers();
    } catch (error) {
      console.error('Failed to update user status', error);
    }
  };

  const customerUsers = useMemo(() => {
    return (Array.isArray(users) ? users : []).filter(
      (user) => (user?.role || '').toLowerCase() === 'customer'
    );
  }, [users]);

  const metrics = useMemo(() => {
    return {
      totalCustomers: customerUsers.length,
      activeCustomers: customerUsers.filter((u) => u.status === 'active').length,
      suspendedCustomers: customerUsers.filter((u) => u.status === 'suspended').length,
    };
  }, [customerUsers]);

  const filteredUsers = useMemo(() => {
    return customerUsers.filter((user) => {
      const name = user?.name || '';
      const email = user?.email || '';
      const phone = user?.contactNumber || '';
      const status = (user?.status || '').toLowerCase();
      const isVerified = Boolean(user?.isEmailVerified);
      const q = searchTerm.toLowerCase();

      const matchesSearch =
        !q ||
        name.toLowerCase().includes(q) ||
        email.toLowerCase().includes(q) ||
        phone.includes(q);

      const matchesStatus = filterStatus === 'All' || status === filterStatus.toLowerCase();

      const matchesVerification =
        filterVerification === 'All' ||
        (filterVerification === 'verified' && isVerified && status !== 'deleted') ||
        (filterVerification === 'pending_otp' && !isVerified && status !== 'deleted');

      return matchesSearch && matchesStatus && matchesVerification;
    });
  }, [customerUsers, searchTerm, filterStatus, filterVerification]);

  const totalPages = Math.ceil(filteredUsers.length / itemsPerPage) || 1;
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const paginatedUsers = useMemo(() => {
    const start = (safeCurrentPage - 1) * itemsPerPage;
    return filteredUsers.slice(start, start + itemsPerPage);
  }, [filteredUsers, safeCurrentPage, itemsPerPage]);

  if (loading) {
    return <ErpPageTableSkeleton rows={7} columns={5} showKpis label="Loading customer accounts..." />;
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
      <div>
        <h1 style={{ margin: 0, fontSize: 20, fontWeight: 700, color: 'var(--erp-text)', letterSpacing: '-0.02em' }}>
          Customer Accounts
        </h1>
        <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--erp-text-muted)' }}>
          Review registered customer accounts, contact details, deletion requests, and access states.
        </p>
      </div>

      {/* Bottom-bordered module tabs */}
      <div style={{ display: 'flex', gap: 4, borderBottom: '1px solid var(--erp-border)' }}>
        <button
          type="button"
          onClick={() => handleSwitchUserManagementTab('accounts')}
          style={{
            padding: '10px 14px',
            border: 'none',
            borderBottom: activeTab === 'accounts' ? '2px solid var(--erp-accent)' : '2px solid transparent',
            background: 'transparent',
            color: activeTab === 'accounts' ? 'var(--erp-accent-text)' : 'var(--erp-text-muted)',
            fontSize: 13,
            fontWeight: activeTab === 'accounts' ? 600 : 500,
            cursor: 'pointer',
            marginBottom: -1,
          }}
        >
          All Customer Accounts ({metrics.totalCustomers})
        </button>
        <button
          type="button"
          onClick={() => handleSwitchUserManagementTab('deletion-requests')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            padding: '10px 14px',
            border: 'none',
            borderBottom: activeTab === 'deletion-requests' ? '2px solid var(--erp-accent)' : '2px solid transparent',
            background: 'transparent',
            color: activeTab === 'deletion-requests' ? 'var(--erp-accent-text)' : 'var(--erp-text-muted)',
            fontSize: 13,
            fontWeight: activeTab === 'deletion-requests' ? 600 : 500,
            cursor: 'pointer',
            marginBottom: -1,
          }}
        >
          <span>Deletion Requests</span>
          {pendingDeletionCount > 0 && (
            <span
              className="erp-mono"
              style={{
                minWidth: 20,
                height: 18,
                padding: '0 6px',
                borderRadius: 4,
                background: '#dc2626',
                color: '#ffffff',
                fontSize: 11,
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {pendingDeletionCount > 99 ? '99+' : pendingDeletionCount}
            </span>
          )}
        </button>
      </div>

      {activeTab === 'deletion-requests' ? (
        <DeletionRequestsTab
          onRequestsChanged={() => {
            fetchUsers();
            fetchPendingDeletionCount();
          }}
        />
      ) : (
        <>
          {/* Open 3-column summary strip */}
          <Box
            className="erp-kpi-strip"
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' },
            }}
          >
            <Box sx={{ py: '16px', pl: 0, pr: { xs: 0, sm: '20px' }, borderBottom: { xs: '1px solid var(--erp-border)', sm: 'none' }, borderRight: { sm: '1px solid var(--erp-border)' } }}>
              <div style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--erp-text-muted)' }}>
                Customer Accounts
              </div>
              <div className="erp-tabular" style={{ fontSize: 22, fontWeight: 700, color: 'var(--erp-text)', marginTop: 6 }}>
                {metrics.totalCustomers}
              </div>
            </Box>

            <Box sx={{ py: '16px', px: { xs: 0, sm: '20px' }, borderBottom: { xs: '1px solid var(--erp-border)', sm: 'none' }, borderRight: { sm: '1px solid var(--erp-border)' } }}>
              <div style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--erp-text-muted)' }}>
                Active Accounts
              </div>
              <div className="erp-tabular" style={{ fontSize: 22, fontWeight: 700, color: 'var(--erp-success)', marginTop: 6 }}>
                {metrics.activeCustomers}
              </div>
            </Box>

            <Box sx={{ py: '16px', pl: { xs: 0, sm: '20px' }, pr: 0 }}>
              <div style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--erp-text-muted)' }}>
                Suspended Accounts
              </div>
              <div className="erp-tabular" style={{ fontSize: 22, fontWeight: 700, color: metrics.suspendedCustomers > 0 ? 'var(--erp-danger)' : 'var(--erp-text)', marginTop: 6 }}>
                {metrics.suspendedCustomers}
              </div>
            </Box>
          </Box>

          {/* Search and filter toolbar */}
          <div
            className="erp-section"
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 12,
              paddingBottom: 16,
              borderBottom: '1px solid var(--erp-border)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, minWidth: 260, flexWrap: 'wrap' }}>
              <div style={{ position: 'relative', flex: 1, minWidth: 220, maxWidth: 360 }}>
                <SearchIcon sx={{ fontSize: 17, color: 'var(--erp-text-muted)', position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
                <input
                  type="text"
                  placeholder="Search by name, email, or contact number..."
                  value={searchTerm}
                  onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
                  style={{
                    width: '100%',
                    height: 36,
                    background: 'var(--erp-surface)',
                    border: '1px solid var(--erp-border)',
                    padding: '0 12px 0 34px',
                    borderRadius: 6,
                    color: 'var(--erp-text)',
                    fontSize: 13,
                    outline: 'none',
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              <select
                aria-label="Filter customer accounts by status"
                value={filterStatus}
                onChange={(e) => handleFilterStatusChange(e.target.value)}
                style={{
                  height: 36,
                  background: 'var(--erp-surface)',
                  border: '1px solid var(--erp-border)',
                  padding: '0 12px',
                  borderRadius: 6,
                  color: 'var(--erp-text)',
                  fontSize: 12.5,
                  fontWeight: 600,
                  outline: 'none',
                  cursor: 'pointer',
                }}
              >
                <option value="All">All Statuses</option>
                <option value="active">Active Only</option>
                <option value="suspended">Suspended Only</option>
                <option value="deleted">Deleted Only</option>
              </select>

              <select
                aria-label="Filter customer accounts by email verification"
                value={filterVerification}
                onChange={(e) => handleFilterVerificationChange(e.target.value)}
                style={{
                  height: 36,
                  background: 'var(--erp-surface)',
                  border: '1px solid var(--erp-border)',
                  padding: '0 12px',
                  borderRadius: 6,
                  color: 'var(--erp-text)',
                  fontSize: 12.5,
                  fontWeight: 600,
                  outline: 'none',
                  cursor: 'pointer',
                }}
              >
                <option value="All">All Verification</option>
                <option value="verified">Verified Only</option>
                <option value="pending_otp">Pending OTP Only</option>
              </select>
            </div>

            <div className="erp-tabular" style={{ fontSize: 12.5, color: 'var(--erp-text-muted)' }}>
              Showing <strong>{filteredUsers.length}</strong> customer accounts
            </div>
          </div>

          {/* Customer accounts table */}
          <section className="erp-section">
            <div className="erp-ledger">
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: 13 }}>
                <thead>
                  <tr style={{ background: 'transparent', borderBottom: '1px solid var(--erp-border)' }}>
                    <th style={{ padding: '10px 14px 10px 0', fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--erp-text-muted)' }}>Customer Profile</th>
                    <th style={{ padding: '10px 14px', fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--erp-text-muted)' }}>Contact Info</th>
                    <th style={{ padding: '10px 14px', fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--erp-text-muted)', whiteSpace: 'nowrap' }}>Registered Location</th>
                    <th style={{ padding: '10px 14px', fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--erp-text-muted)', whiteSpace: 'nowrap' }}>Verification</th>
                    <th style={{ padding: '10px 14px', fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--erp-text-muted)', whiteSpace: 'nowrap' }}>Status</th>
                    <th style={{ padding: '10px 14px', fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--erp-text-muted)', whiteSpace: 'nowrap' }}>Registered</th>
                    <th style={{ padding: '10px 0 10px 14px', fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--erp-text-muted)', textAlign: 'right', whiteSpace: 'nowrap' }}>Access Control</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedUsers.length === 0 ? (
                    <tr>
                      <td colSpan="7" style={{ padding: '44px 0', textAlign: 'center', color: 'var(--erp-text-muted)' }}>
                        No customer accounts found matching your search or filter.
                      </td>
                    </tr>
                  ) : (
                    paginatedUsers.map((user) => {
                      const isActive = user.status === 'active';
                      const isDeleted = user.status === 'deleted';
                      const isEmailVerified = Boolean(user?.isEmailVerified);

                      return (
                        <tr key={user.id} style={{ borderBottom: '1px solid var(--erp-border)' }}>
                          <td style={{ padding: '12px 14px 12px 0' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                              <div
                                style={{
                                  width: 32,
                                  height: 32,
                                  borderRadius: 6,
                                  background: 'var(--erp-accent-soft)',
                                  color: 'var(--erp-accent-text)',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  fontWeight: 700,
                                  fontSize: 13,
                                  flexShrink: 0,
                                }}
                              >
                                {(user?.name || 'C').charAt(0).toUpperCase()}
                              </div>
                              <div>
                                <div style={{ fontWeight: 600, color: 'var(--erp-text)' }}>{user?.name || 'Unknown'}</div>
                                <div className="erp-mono" style={{ fontSize: 11, color: 'var(--erp-text-muted)' }}>
                                  #{user?.id?.toString().padStart(4, '0')}
                                </div>
                              </div>
                            </div>
                          </td>

                          <td style={{ padding: '12px 14px' }}>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                              <div className="erp-mono" style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5, color: 'var(--erp-text)' }}>
                                <MailIcon sx={{ fontSize: 13, color: 'var(--erp-text-muted)' }} />
                                <span>{user?.email || 'N/A'}</span>
                              </div>
                              <div className="erp-mono" style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: user.contactNumber ? 'var(--erp-accent-text)' : 'var(--erp-text-muted)' }}>
                                <PhoneIcon sx={{ fontSize: 12, color: 'var(--erp-text-muted)' }} />
                                <span>{user?.contactNumber || 'No phone set'}</span>
                              </div>
                            </div>
                          </td>

                          <td style={{ padding: '12px 14px', whiteSpace: 'nowrap' }}>
                            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12.5, color: 'var(--erp-text-muted)' }}>
                              <LocationOnIcon sx={{ fontSize: 14, color: 'var(--erp-accent-text)', flexShrink: 0 }} />
                              <span>{user?.location || 'CALABARZON, Region IV-A'}</span>
                            </div>
                          </td>

                          <td style={{ padding: '12px 14px', whiteSpace: 'nowrap' }}>
                            {isDeleted ? (
                              <span style={{ fontSize: 12, color: 'var(--erp-text-muted)' }}>—</span>
                            ) : (
                              <span
                                style={{
                                  display: 'inline-flex',
                                  padding: '2px 8px',
                                  borderRadius: 4,
                                  background: isEmailVerified ? 'var(--erp-success-soft)' : 'var(--erp-warning-soft)',
                                  color: isEmailVerified ? 'var(--erp-success)' : 'var(--erp-warning)',
                                  fontSize: 11.5,
                                  fontWeight: 600,
                                }}
                              >
                                {isEmailVerified ? 'Verified' : 'Pending OTP'}
                              </span>
                            )}
                          </td>

                          <td style={{ padding: '12px 14px' }}>
                            <span
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 5,
                                padding: '2px 8px',
                                borderRadius: 4,
                                background: isDeleted ? 'var(--erp-surface-muted)' : isActive ? 'var(--erp-success-soft)' : 'var(--erp-danger-soft)',
                                color: isDeleted ? 'var(--erp-text-muted)' : isActive ? 'var(--erp-success)' : 'var(--erp-danger)',
                                fontSize: 11.5,
                                fontWeight: 600,
                              }}
                            >
                              {isDeleted ? 'Deleted' : isActive ? 'Active' : 'Suspended'}
                            </span>
                          </td>

                          <td className="erp-tabular" style={{ padding: '12px 14px', color: 'var(--erp-text-muted)', fontSize: 12.5, whiteSpace: 'nowrap' }}>
                            {user?.createdAt ? new Date(user.createdAt).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' }) : 'N/A'}
                          </td>

                          <td style={{ padding: '12px 0 12px 14px', textAlign: 'right' }}>
                            {isDeleted ? (
                              <span style={{ fontSize: 12, color: 'var(--erp-text-muted)', fontWeight: 500 }}>Archived</span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleToggleStatusClick(user)}
                                className={isActive ? 'erp-btn-secondary' : 'erp-btn-primary'}
                                style={{
                                  height: 30,
                                  padding: '0 10px',
                                  fontSize: 12,
                                  color: isActive ? 'var(--erp-danger)' : '#ffffff',
                                }}
                              >
                                {isActive ? 'Suspend' : 'Activate'}
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '14px 0 0',
                  flexWrap: 'wrap',
                  gap: 12,
                }}
              >
                <span className="erp-tabular" style={{ fontSize: 12.5, color: 'var(--erp-text-muted)' }}>
                  Showing <strong>{(safeCurrentPage - 1) * itemsPerPage + 1}</strong> to{' '}
                  <strong>{Math.min(safeCurrentPage * itemsPerPage, filteredUsers.length)}</strong> of{' '}
                  <strong>{filteredUsers.length}</strong> accounts
                </span>
                <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                  <button
                    type="button"
                    onClick={() => setCurrentPage(Math.max(1, safeCurrentPage - 1))}
                    disabled={safeCurrentPage === 1}
                    aria-label="Previous page"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      background: 'var(--erp-surface)',
                      border: '1px solid var(--erp-border)',
                      color: 'var(--erp-text)',
                      width: 30,
                      height: 30,
                      borderRadius: 4,
                      cursor: safeCurrentPage === 1 ? 'not-allowed' : 'pointer',
                      opacity: safeCurrentPage === 1 ? 0.4 : 1,
                    }}
                  >
                    <ChevronLeftIcon sx={{ fontSize: 15 }} />
                  </button>
                  {Array.from({ length: totalPages }).map((_, idx) => {
                    const active = safeCurrentPage === idx + 1;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setCurrentPage(idx + 1)}
                        className="erp-tabular"
                        style={{
                          background: active ? 'var(--erp-accent)' : 'var(--erp-surface)',
                          border: `1px solid ${active ? 'var(--erp-accent)' : 'var(--erp-border)'}`,
                          color: active ? '#ffffff' : 'var(--erp-text)',
                          fontWeight: active ? 700 : 500,
                          width: 30,
                          height: 30,
                          borderRadius: 4,
                          cursor: 'pointer',
                          fontSize: 12.5,
                        }}
                      >
                        {idx + 1}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => setCurrentPage(Math.min(totalPages, safeCurrentPage + 1))}
                    disabled={safeCurrentPage === totalPages}
                    aria-label="Next page"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      background: 'var(--erp-surface)',
                      border: '1px solid var(--erp-border)',
                      color: 'var(--erp-text)',
                      width: 30,
                      height: 30,
                      borderRadius: 4,
                      cursor: safeCurrentPage === totalPages ? 'not-allowed' : 'pointer',
                      opacity: safeCurrentPage === totalPages ? 0.4 : 1,
                    }}
                  >
                    <ChevronRightIcon sx={{ fontSize: 15 }} />
                  </button>
                </div>
              </div>
            )}
          </section>
        </>
      )}

      {/* Confirmation Modal */}
      {confirmModal.isOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1200,
            background: 'rgba(15, 23, 42, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1.5rem',
          }}
        >
          <div
            style={{
              background: 'var(--erp-surface)',
              border: '1px solid var(--erp-border)',
              borderRadius: 8,
              width: '100%',
              maxWidth: 440,
              boxShadow: '0 20px 50px rgba(15, 23, 42, 0.25)',
              overflow: 'hidden',
            }}
          >
            <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--erp-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontWeight: 700, color: 'var(--erp-text)', fontSize: 15, textTransform: 'capitalize' }}>
                Confirm Account {confirmModal.actionText}
              </h3>
              <button
                type="button"
                aria-label="Close confirmation dialog"
                onClick={() => setConfirmModal({ isOpen: false, user: null, actionText: '', newStatus: '' })}
                style={{ background: 'transparent', border: '1px solid var(--erp-border)', borderRadius: 4, width: 30, height: 30, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: 'var(--erp-text-muted)' }}
              >
                <CloseIcon sx={{ fontSize: 16 }} />
              </button>
            </div>
            <div style={{ padding: '20px' }}>
              <p style={{ margin: 0, fontSize: 13.5, color: 'var(--erp-text-secondary)', lineHeight: 1.55 }}>
                Are you sure you want to <strong>{confirmModal.actionText}</strong> the account for{' '}
                <strong style={{ color: 'var(--erp-text)' }}>{confirmModal.user?.name}</strong> ({confirmModal.user?.email})?
                {confirmModal.newStatus === 'suspended'
                  ? ' The customer will immediately be prevented from signing in.'
                  : ' The customer will regain access to sign in.'}
              </p>
            </div>
            <div style={{ padding: '14px 20px', borderTop: '1px solid var(--erp-border)', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <button
                type="button"
                className="erp-btn-secondary"
                onClick={() => setConfirmModal({ isOpen: false, user: null, actionText: '', newStatus: '' })}
                style={{ minHeight: 40, width: '100%' }}
              >
                Keep Current State
              </button>
              <button
                type="button"
                onClick={handleConfirmAction}
                style={{
                  minHeight: 40,
                  width: '100%',
                  borderRadius: 6,
                  border: 'none',
                  background: confirmModal.newStatus === 'suspended' ? '#dc2626' : 'var(--erp-accent)',
                  color: '#ffffff',
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: 'pointer',
                  textTransform: 'capitalize',
                }}
              >
                Confirm {confirmModal.actionText}
              </button>
            </div>
          </div>
        </div>
      )}
    </Box>
  );
};

export default UserManagement;
