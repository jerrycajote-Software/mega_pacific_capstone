import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Box, CircularProgress } from '@mui/material';
import {
  CustomCheckCircleIcon as CheckCircleIcon,
  CustomCancelIcon as CancelIcon,
  CustomSearchIcon as SearchIcon,
  CustomMailIcon as MailIcon,
  CustomPhoneIcon as PhoneIcon,
  CustomCloseIcon as CloseIcon
} from '../../components/icons';

const StaffManagement = () => {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [staffList, setStaffList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState('edit');
  const [selectedStaff, setSelectedStaff] = useState(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const [form, setForm] = useState({ name: '', contactNumber: '' });
  const [resetPassword, setResetPassword] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [logoutWarning, setLogoutWarning] = useState(false);
  const [confirmModal, setConfirmModal] = useState({ isOpen: false, emp: null, actionText: '', newStatus: '' });
  const [successModal, setSuccessModal] = useState({ isOpen: false, message: '' });

  const API_URL = import.meta.env.VITE_API_URL || '';

  const appUserStr = localStorage.getItem('appUser');
  const currentUser = appUserStr ? JSON.parse(appUserStr) : null;
  const isSuperAdmin = currentUser?.role === 'superadmin' || currentUser?.role === 'super_admin';

  const fetchStaffList = async () => {
    try {
      const token = localStorage.getItem('appToken');
      const res = await axios.get(`${API_URL}/api/admin/sales`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.data.success) setStaffList(res.data.data);
    } catch (err) {
      console.error('Failed to fetch staff accounts', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStaffList();
    const handleFocus = () => fetchStaffList();
    window.addEventListener('focus', handleFocus);
    return () => {
      window.removeEventListener('focus', handleFocus);
    };
  }, []);

  const handleOpenEditProfileModal = (emp) => {
    setModalMode('edit');
    setSelectedStaff(emp);
    setForm({ name: emp.name || '', contactNumber: emp.contactNumber || '' });
    setFormError('');
    setShowModal(true);
  };

  const handleOpenResetPasswordModal = (emp) => {
    setModalMode('reset');
    setSelectedStaff(emp);
    setResetPassword('');
    setAdminPassword('');
    setFormError('');
    setShowModal(true);
  };

  const handleSaveStaffProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFormError('');
    if (form.contactNumber && form.contactNumber.trim()) {
      if (!/^09[0-9]{9}$/.test(form.contactNumber.trim())) {
        setFormError('Contact number must be an 11-digit Philippine mobile number starting with 09 (ex. 09171234567).');
        setSaving(false);
        return;
      }
    }

    try {
      const token = localStorage.getItem('appToken');
      await axios.put(
        `${API_URL}/api/admin/sales/${selectedStaff.id}`,
        {
          name: form.name,
          contactNumber: form.contactNumber ? form.contactNumber.trim() : null,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      await fetchStaffList();
      setShowModal(false);
    } catch (err) {
      setFormError(err.response?.data?.error || 'Failed to update staff account.');
    } finally {
      setSaving(false);
    }
  };

  const handleResetStaffPassword = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFormError('');
    try {
      const token = localStorage.getItem('appToken');
      await axios.patch(
        `${API_URL}/api/admin/sales/${selectedStaff.id}/reset-password`,
        { newPassword: resetPassword, adminPassword },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setShowModal(false);
      setSuccessModal({ isOpen: true, message: 'Password changed successfully.' });
    } catch (err) {
      if (err.response?.data?.forceLogout) {
        setShowModal(false);
        setLogoutWarning(true);
      } else {
        setFormError(err.response?.data?.error || 'Failed to reset password.');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleToggleAccountStatus = (emp) => {
    // Prevent non-Super Admin users from suspending or toggling the Owner account status
    if (emp.role === 'owner' && !isSuperAdmin) return;
    const newStatus = emp.status === 'active' ? 'suspended' : 'active';
    const actionText = emp.status === 'pending' ? 'verify' : (newStatus === 'suspended' ? 'deactivate' : 'activate');
    setConfirmModal({ isOpen: true, emp, actionText, newStatus });
  };

  const handleConfirmAccountStatus = async () => {
    const { emp, newStatus } = confirmModal;
    setConfirmModal({ isOpen: false, emp: null, actionText: '', newStatus: '' });
    try {
      const token = localStorage.getItem('appToken');
      await axios.patch(
        `${API_URL}/api/admin/sales/${emp.id}/status`,
        { status: newStatus },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      await fetchStaffList();
    } catch (err) {
      console.error('Failed to toggle status', err);
    }
  };

  const filtered = staffList.filter(
    (e) =>
      e.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      e.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', height: '60vh', gap: 12, color: 'var(--erp-text-muted)' }}>
        <CircularProgress size={30} sx={{ color: 'var(--erp-accent)' }} />
        <span style={{ fontSize: 13 }}>Loading staff accounts...</span>
      </div>
    );
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 14 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 20, fontWeight: 700, color: 'var(--erp-text)', letterSpacing: '-0.02em' }}>
            Staff Management
          </h1>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--erp-text-muted)' }}>
            Manage internal business accounts for Owner, Sales, Finance, and Logistics operations.
          </p>
        </div>

        <div style={{ position: 'relative', width: 320, maxWidth: '100%' }}>
          <SearchIcon sx={{ fontSize: 17, color: 'var(--erp-text-muted)', position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
          <input
            type="text"
            placeholder="Search by name or email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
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
      </div>

      <div className="erp-surface" style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 720, textAlign: 'left', fontSize: 13 }}>
          <thead>
            <tr style={{ background: 'var(--erp-surface-muted)', borderBottom: '1px solid var(--erp-border)' }}>
              <th style={{ padding: '10px 16px', fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--erp-text-muted)', whiteSpace: 'nowrap' }}>Account</th>
              <th style={{ padding: '10px 14px', fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--erp-text-muted)', whiteSpace: 'nowrap' }}>Role</th>
              <th style={{ padding: '10px 14px', fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--erp-text-muted)', whiteSpace: 'nowrap' }}>Contact</th>
              <th style={{ padding: '10px 14px', fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--erp-text-muted)', whiteSpace: 'nowrap' }}>Status</th>
              <th style={{ padding: '10px 14px', fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--erp-text-muted)', whiteSpace: 'nowrap' }}>Created</th>
              <th style={{ padding: '10px 16px', fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--erp-text-muted)', textAlign: 'right', whiteSpace: 'nowrap' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ padding: '44px 16px', textAlign: 'center', color: 'var(--erp-text-muted)' }}>
                  {staffList.length === 0 ? 'No staff accounts yet.' : 'No accounts match your search.'}
                </td>
              </tr>
            ) : (
              filtered.map((emp) => {
                const isOwnerAccount = emp.role === 'owner';
                const canToggleStatus = !isOwnerAccount || isSuperAdmin;

                return (
                  <tr key={emp.id} style={{ borderBottom: '1px solid var(--erp-border)' }}>
                    <td style={{ padding: '12px 16px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div
                          style={{
                            width: 34,
                            height: 34,
                            borderRadius: 6,
                            background: isOwnerAccount ? 'var(--erp-warning-soft)' : 'var(--erp-accent-soft)',
                            color: isOwnerAccount ? 'var(--erp-warning)' : 'var(--erp-accent-text)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontWeight: 700,
                            fontSize: 14,
                            flexShrink: 0,
                          }}
                        >
                          {emp.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div style={{ fontWeight: 600, color: 'var(--erp-text)' }}>{emp.name}</div>
                          <div className="erp-mono" style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12, color: 'var(--erp-text-muted)' }}>
                            <MailIcon sx={{ fontSize: 11 }} /> {emp.email}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td style={{ padding: '12px 14px' }}>
                      <span
                        style={{
                          display: 'inline-flex',
                          padding: '2px 8px',
                          borderRadius: 4,
                          textTransform: 'capitalize',
                          fontSize: 11.5,
                          fontWeight: 600,
                          background: isOwnerAccount ? 'var(--erp-warning-soft)' : 'var(--erp-accent-soft)',
                          color: isOwnerAccount ? 'var(--erp-warning)' : 'var(--erp-accent-text)',
                        }}
                      >
                        {emp.role}
                      </span>
                    </td>

                    <td style={{ padding: '12px 14px' }}>
                      {emp.contactNumber ? (
                        <div className="erp-mono" style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12.5, color: 'var(--erp-text-secondary)' }}>
                          <PhoneIcon sx={{ fontSize: 12 }} /> {emp.contactNumber}
                        </div>
                      ) : (
                        <span style={{ color: 'var(--erp-text-muted)', fontSize: 12 }}>Not set</span>
                      )}
                    </td>

                    <td style={{ padding: '12px 14px' }}>
                      {emp.status === 'pending' ? (
                        <span style={{ display: 'inline-flex', padding: '2px 8px', borderRadius: 4, fontSize: 11.5, fontWeight: 600, color: 'var(--erp-warning)', background: 'var(--erp-warning-soft)' }}>
                          Pending
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={canToggleStatus ? () => handleToggleAccountStatus(emp) : undefined}
                          title={canToggleStatus ? 'Click to toggle status' : 'Owner account status cannot be changed by Admin'}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 5,
                            padding: '2px 8px',
                            borderRadius: 4,
                            border: 'none',
                            background: emp.status === 'active' ? 'var(--erp-success-soft)' : 'var(--erp-danger-soft)',
                            color: emp.status === 'active' ? 'var(--erp-success)' : 'var(--erp-danger)',
                            fontSize: 11.5,
                            fontWeight: 600,
                            cursor: canToggleStatus ? 'pointer' : 'default',
                          }}
                        >
                          <span style={{ textTransform: 'capitalize' }}>{emp.status}</span>
                        </button>
                      )}
                    </td>

                    <td className="erp-tabular" style={{ padding: '12px 14px', color: 'var(--erp-text-muted)', fontSize: 12.5 }}>
                      {new Date(emp.createdAt).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' })}
                    </td>

                    <td style={{ padding: '12px 16px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <div style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}>
                        {emp.status === 'pending' && isSuperAdmin && (
                          <button
                            type="button"
                            onClick={() => handleToggleAccountStatus(emp)}
                            className="erp-btn-primary"
                            style={{ height: 30, padding: '0 10px', fontSize: 12 }}
                          >
                            Verify Staff
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleOpenEditProfileModal(emp)}
                          className="erp-btn-secondary"
                          style={{ height: 30, padding: '0 10px', fontSize: 12 }}
                          title={isOwnerAccount ? 'Edit owner profile and contact details' : 'Edit staff profile and contact details'}
                        >
                          Edit Profile
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenResetPasswordModal(emp)}
                          className="erp-btn-secondary"
                          style={{ height: 30, padding: '0 10px', fontSize: 12 }}
                          title={isOwnerAccount ? 'Reset password for the owner account' : 'Reset password for this staff account'}
                        >
                          Reset Password
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Edit / Reset Password Modal */}
      {showModal && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1200, background: 'rgba(15, 23, 42, 0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1.5rem' }}>
          <div style={{ background: 'var(--erp-surface)', border: '1px solid var(--erp-border)', borderRadius: 8, width: '100%', maxWidth: 460, boxShadow: '0 20px 50px rgba(15, 23, 42, 0.25)', overflow: 'hidden' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 20px', borderBottom: '1px solid var(--erp-border)' }}>
              <div>
                <h3 style={{ margin: 0, fontWeight: 700, color: 'var(--erp-text)', fontSize: 15 }}>
                  {modalMode === 'edit'
                    ? (selectedStaff?.role === 'owner' ? 'Edit Owner Profile' : 'Edit Staff Profile')
                    : (selectedStaff?.role === 'owner' ? 'Reset Owner Password' : 'Reset Staff Password')}
                </h3>
                <p style={{ margin: '2px 0 0', fontSize: 12, color: 'var(--erp-text-muted)' }}>
                  {modalMode === 'edit' ? 'Update staff name and Philippine contact number.' : `Reset password for ${selectedStaff?.name}.`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                aria-label="Close modal"
                style={{ background: 'var(--erp-surface)', border: '1px solid var(--erp-border)', borderRadius: 6, width: 32, height: 32, color: 'var(--erp-text-muted)', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
              >
                <CloseIcon sx={{ fontSize: 16 }} />
              </button>
            </div>

            <form onSubmit={modalMode === 'edit' ? handleSaveStaffProfile : handleResetStaffPassword}>
              <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
                {formError && (
                  <div style={{ background: 'var(--erp-danger-soft)', border: '1px solid rgba(185, 28, 28, 0.25)', borderRadius: 6, padding: '10px 14px', color: 'var(--erp-danger)', fontSize: 12.5 }}>
                    {formError}
                  </div>
                )}

                {modalMode === 'edit' && (
                  <>
                    <div>
                      <label style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--erp-text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', display: 'block', marginBottom: 6 }}>
                        Full Name
                      </label>
                      <input
                        value={form.name}
                        onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                        placeholder="Cedric Torres"
                        style={{ width: '100%', background: 'var(--erp-subtle)', border: '1px solid var(--erp-border)', borderRadius: 6, padding: '9px 12px', color: 'var(--erp-text)', fontSize: 13.5, outline: 'none', boxSizing: 'border-box' }}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--erp-text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', display: 'block', marginBottom: 6 }}>
                        Contact Number (Optional)
                      </label>
                      <input
                        value={form.contactNumber}
                        type="tel"
                        inputMode="numeric"
                        maxLength={11}
                        onChange={(e) => {
                          let digits = e.target.value.replace(/[^0-9]/g, '');
                          if (digits.startsWith('63')) digits = '0' + digits.slice(2);
                          else if (digits.length > 0 && !digits.startsWith('0') && digits.startsWith('9')) digits = '0' + digits;
                          if (digits.length > 0 && !digits.startsWith('0')) return;
                          if (digits.length > 1 && !digits.startsWith('09')) return;
                          setForm((p) => ({ ...p, contactNumber: digits.slice(0, 11) }));
                        }}
                        placeholder="09123456789"
                        style={{ width: '100%', background: 'var(--erp-subtle)', border: '1px solid var(--erp-border)', borderRadius: 6, padding: '9px 12px', color: 'var(--erp-text)', fontSize: 13.5, outline: 'none', boxSizing: 'border-box' }}
                      />
                      <div style={{ fontSize: 11.5, color: 'var(--erp-text-muted)', marginTop: 4 }}>
                        {form.contactNumber && !form.contactNumber.startsWith('09') ? (
                          <span style={{ color: 'var(--erp-warning)' }}>Must start with 09</span>
                        ) : form.contactNumber && form.contactNumber.length < 11 ? (
                          <span>11 digits required ({11 - form.contactNumber.length} more)</span>
                        ) : form.contactNumber && form.contactNumber.length === 11 ? (
                          <span style={{ color: 'var(--erp-success)' }}>Valid Philippine mobile number</span>
                        ) : (
                          <span>Format: 09XXXXXXXXX (11 digits)</span>
                        )}
                      </div>
                    </div>
                  </>
                )}

                {modalMode === 'reset' && (
                  <>
                    <div>
                      <label style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--erp-text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', display: 'block', marginBottom: 6 }}>
                        New Password *
                      </label>
                      <input
                        required
                        type="password"
                        value={resetPassword}
                        onChange={(e) => setResetPassword(e.target.value)}
                        placeholder="Min. 6 characters"
                        minLength={6}
                        style={{ width: '100%', background: 'var(--erp-subtle)', border: '1px solid var(--erp-border)', borderRadius: 6, padding: '9px 12px', color: 'var(--erp-text)', fontSize: 13.5, outline: 'none', boxSizing: 'border-box' }}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--erp-text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', display: 'block', marginBottom: 6 }}>
                        Your Admin Password *
                      </label>
                      <input
                        required
                        type="password"
                        value={adminPassword}
                        onChange={(e) => setAdminPassword(e.target.value)}
                        placeholder="Confirm with your password"
                        style={{ width: '100%', background: 'var(--erp-subtle)', border: '1px solid var(--erp-border)', borderRadius: 6, padding: '9px 12px', color: 'var(--erp-text)', fontSize: 13.5, outline: 'none', boxSizing: 'border-box' }}
                      />
                    </div>
                  </>
                )}
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', padding: '14px 20px', borderTop: '1px solid var(--erp-border)' }}>
                <button
                  type="submit"
                  disabled={saving}
                  className="erp-btn-primary"
                  style={{ minHeight: 38, padding: '0 18px', display: 'inline-flex', alignItems: 'center', gap: 8 }}
                >
                  {saving && <CircularProgress size={14} thickness={5} sx={{ color: '#fff' }} />}
                  <span>{modalMode === 'edit' ? 'Save Profile Changes' : 'Confirm Password Reset'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {logoutWarning && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1300, background: 'rgba(15, 23, 42, 0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1.5rem' }}>
          <div style={{ background: 'var(--erp-surface)', border: '1px solid var(--erp-border)', borderRadius: 8, width: '100%', maxWidth: 400, padding: 24, textAlign: 'center', boxShadow: '0 20px 50px rgba(15, 23, 42, 0.3)' }}>
            <div style={{ width: 48, height: 48, borderRadius: '50%', background: 'var(--erp-danger-soft)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px', color: 'var(--erp-danger)' }}>
              <CancelIcon sx={{ fontSize: 26 }} />
            </div>
            <h3 style={{ margin: '0 0 8px', fontWeight: 700, color: 'var(--erp-text)', fontSize: 16 }}>
              Security Warning
            </h3>
            <p style={{ margin: '0 0 20px', fontSize: 13.5, color: 'var(--erp-text-muted)', lineHeight: 1.5 }}>
              Incorrect admin password. For security reasons, you have been signed out.
            </p>
            <button
              type="button"
              onClick={() => {
                setLogoutWarning(false);
                logout();
                navigate('/staff/login', { replace: true });
              }}
              style={{ background: '#dc2626', color: '#fff', border: 'none', height: 40, borderRadius: 6, fontSize: 13.5, fontWeight: 600, cursor: 'pointer', width: '100%' }}
            >
              Sign In Again
            </button>
          </div>
        </div>
      )}

      {confirmModal.isOpen && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1300, background: 'rgba(15, 23, 42, 0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1.5rem' }}>
          <div style={{ background: 'var(--erp-surface)', border: '1px solid var(--erp-border)', borderRadius: 8, width: '100%', maxWidth: 420, boxShadow: '0 20px 50px rgba(15, 23, 42, 0.25)', overflow: 'hidden' }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--erp-border)' }}>
              <h3 style={{ margin: 0, fontWeight: 700, color: 'var(--erp-text)', fontSize: 15, textTransform: 'capitalize' }}>
                {confirmModal.actionText} Staff Account
              </h3>
            </div>
            <div style={{ padding: 20 }}>
              <p style={{ margin: 0, fontSize: 13.5, color: 'var(--erp-text-secondary)', lineHeight: 1.5 }}>
                Are you sure you want to {confirmModal.actionText} <strong>{confirmModal.emp?.name || confirmModal.emp?.email}</strong>?
              </p>
            </div>
            <div style={{ padding: '14px 20px', borderTop: '1px solid var(--erp-border)', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <button
                type="button"
                className="erp-btn-secondary"
                onClick={() => setConfirmModal({ isOpen: false, emp: null, actionText: '', newStatus: '' })}
                style={{ minHeight: 40, width: '100%' }}
              >
                Keep Current Status
              </button>
              <button
                type="button"
                onClick={handleConfirmAccountStatus}
                style={{
                  minHeight: 40,
                  width: '100%',
                  background: confirmModal.newStatus === 'suspended' ? '#dc2626' : 'var(--erp-accent)',
                  color: '#fff',
                  border: 'none',
                  borderRadius: 6,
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

      {successModal.isOpen && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1300, background: 'rgba(15, 23, 42, 0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1.5rem' }}>
          <div style={{ background: 'var(--erp-surface)', border: '1px solid var(--erp-border)', borderRadius: 8, width: '100%', maxWidth: 400, padding: 24, textAlign: 'center', boxShadow: '0 20px 50px rgba(15, 23, 42, 0.25)' }}>
            <div style={{ width: 48, height: 48, borderRadius: '50%', background: 'var(--erp-success-soft)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px', color: 'var(--erp-success)' }}>
              <CheckCircleIcon sx={{ fontSize: 26 }} />
            </div>
            <h3 style={{ margin: '0 0 6px', fontWeight: 700, color: 'var(--erp-text)', fontSize: 16 }}>
              Password Updated
            </h3>
            <p style={{ margin: '0 0 20px', fontSize: 13.5, color: 'var(--erp-text-muted)', lineHeight: 1.5 }}>
              {successModal.message}
            </p>
            <button
              type="button"
              onClick={() => setSuccessModal({ isOpen: false, message: '' })}
              className="erp-btn-primary"
              style={{ height: 40, width: '100%' }}
            >
              Done
            </button>
          </div>
        </div>
      )}
    </Box>
  );
};

export default StaffManagement;
