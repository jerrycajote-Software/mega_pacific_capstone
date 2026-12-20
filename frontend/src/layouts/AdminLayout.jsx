import React, { useState, useCallback, useMemo, useEffect } from 'react';
import axios from 'axios';
import { NavLink, Link, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { Tooltip } from '@mui/material';
import {
  CustomDashboardIcon,
  CustomUsersIcon,
  CustomStaffManagementIcon,
  CustomSupportIcon,
  CustomAdminSecurityFlagsIcon,
  CustomSettingsIcon,
  CustomNavToggleIcon,
  CustomLogoutIcon as LogoutIcon,
  CustomLightModeIcon as LightModeIcon,
  CustomDarkModeIcon as DarkModeIcon,
  CustomCloseIcon as CloseIcon
} from '../components/icons';
import { useAuth } from '../context/AuthContext';
import { useAdminTheme } from '../context/ThemeContext';
import LogoutConfirmModal from '../components/LogoutConfirmModal';
import ErrorBoundary from '../components/ErrorBoundary';
import NotificationPermissionBanner from '../components/NotificationPermissionBanner';
import PortalNotificationAlerts from '../components/PortalNotificationAlerts';
import { usePortalNotificationManager } from '../hooks/usePortalNotificationManager';
import { usePreventBackToLogin } from '../hooks/usePreventBackToLogin';
import '../styles/salesErp.css';
import '../styles/adminErp.css';

// Grouped Admin navigation matching the Industrial ERP docked rail
const NAV_GROUPS = [
  {
    label: 'Overview & Inbox',
    items: [
      { name: 'Dashboard', path: '/admin/dashboard', icon: <CustomDashboardIcon size={18} /> },
      { name: 'Staff Messages', path: '/admin/staff-messages', icon: <CustomSupportIcon size={18} />, badgeKey: 'staffMessages' },
    ],
  },
  {
    label: 'Access Control',
    items: [
      { name: 'Customer Accounts', path: '/admin/users', icon: <CustomUsersIcon size={18} />, badgeKey: 'deletionRequests' },
      { name: 'Staff Management', path: '/admin/accounts', icon: <CustomStaffManagementIcon size={18} /> },
    ],
  },
  {
    label: 'System',
    items: [
      { name: 'Error Reports', path: '/admin/error-reports', icon: <CustomAdminSecurityFlagsIcon size={18} />, badgeKey: 'errorReports' },
      { name: 'System Settings', path: '/admin/settings', icon: <CustomSettingsIcon size={18} /> },
    ],
  },
];

const ROUTE_TITLES = {
  '/admin/dashboard': 'Dashboard',
  '/admin/staff-messages': 'Staff Messages',
  '/admin/users': 'Customer Accounts',
  '/admin/accounts': 'Staff Management',
  '/admin/staff': 'Staff Management',
  '/admin/sales-management': 'Staff Management',
  '/admin/error-reports': 'Error Reports',
  '/admin/settings': 'System Settings',
};

const AdminLayout = () => {
  usePreventBackToLogin();
  const { logout, user } = useAuth();
  const { mode, toggleTheme } = useAdminTheme();
  const isDark = mode === 'dark';
  const navigate = useNavigate();
  const location = useLocation();
  const [isLogoutOpen, setIsLogoutOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openErrorReportsCount, setOpenErrorReportsCount] = useState(0);
  const [pendingDeletionRequestsCount, setPendingDeletionRequestsCount] = useState(0);
  const [unreadStaffMessagesCount, setUnreadStaffMessagesCount] = useState(0);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(() => {
    return localStorage.getItem('mega_admin_sidebar_collapsed') === 'true';
  });

  const [prevPathname, setPrevPathname] = useState(location.pathname);
  // Close the mobile navigation drawer whenever the route changes
  if (location.pathname !== prevPathname) {
    setPrevPathname(location.pathname);
    if (mobileMenuOpen) {
      setMobileMenuOpen(false);
    }
  }

  const fetchOpenErrorReportsCount = useCallback(async () => {
    try {
      const token = localStorage.getItem('appToken');
      if (!token) return 0;
      const API_URL = import.meta.env.VITE_API_URL || '';
      const res = await axios.get(`${API_URL}/api/admin/error-reports?status=open`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const count = res.data?.summary?.open || 0;
      setOpenErrorReportsCount(count);
      return count;
    } catch {
      return 0;
    }
  }, []);

  const fetchPendingDeletionRequestsCount = useCallback(async () => {
    try {
      const token = localStorage.getItem('appToken');
      if (!token) return 0;
      const API_URL = import.meta.env.VITE_API_URL || '';
      const res = await axios.get(`${API_URL}/api/admin/account-deletion-requests?status=pending`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const count = res.data?.summary?.pending || 0;
      setPendingDeletionRequestsCount(count);
      return count;
    } catch {
      return 0;
    }
  }, []);

  const fetchUnreadStaffMessagesCount = useCallback(async () => {
    try {
      const token = localStorage.getItem('appToken');
      if (!token) return 0;
      const API_URL = import.meta.env.VITE_API_URL || '';
      const res = await axios.get(`${API_URL}/api/staff-support/unread-summary`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const count = res.data?.data?.unreadMessages || 0;
      setUnreadStaffMessagesCount(count);
      return count;
    } catch {
      return 0;
    }
  }, []);

  const handleToggleSidebarNavigation = () => {
    setIsSidebarCollapsed((prev) => {
      const nextState = !prev;
      localStorage.setItem('mega_admin_sidebar_collapsed', String(nextState));
      return nextState;
    });
  };

  // Load initial rail badge counts when Admin signs in
  useEffect(() => {
    if (!user?.id) return undefined;
    const initTimer = setTimeout(() => {
      fetchOpenErrorReportsCount();
      fetchPendingDeletionRequestsCount();
      fetchUnreadStaffMessagesCount();
    }, 0);
    return () => clearTimeout(initTimer);
  }, [user?.id, fetchOpenErrorReportsCount, fetchPendingDeletionRequestsCount, fetchUnreadStaffMessagesCount]);

  // Remind Admin once per session about unread staff messages, deletion requests, and open error reports
  const fetchAdminReminders = useCallback(async () => {
    const [unreadStaff, pendingDeletions, openErrors] = await Promise.all([
      fetchUnreadStaffMessagesCount(),
      fetchPendingDeletionRequestsCount(),
      fetchOpenErrorReportsCount(),
    ]);

    const parts = [];
    if (unreadStaff > 0) {
      parts.push(`${unreadStaff} unread staff ${unreadStaff === 1 ? 'message' : 'messages'}`);
    }
    if (pendingDeletions > 0) {
      parts.push(`${pendingDeletions} account deletion ${pendingDeletions === 1 ? 'request' : 'requests'}`);
    }
    if (openErrors > 0) {
      parts.push(`${openErrors} open error ${openErrors === 1 ? 'report' : 'reports'}`);
    }

    if (parts.length === 0) return null;

    let targetUrl = '/admin/staff-messages';
    let actionLabel = 'Open Staff Messages';
    if (unreadStaff === 0 && pendingDeletions > 0) {
      targetUrl = '/admin/users?tab=deletion-requests';
      actionLabel = 'Review Requests';
    } else if (unreadStaff === 0 && pendingDeletions === 0 && openErrors > 0) {
      targetUrl = '/admin/error-reports';
      actionLabel = 'View Reports';
    }

    return {
      title: 'Admin Action Reminder',
      body: `Needs attention: ${parts.join(', ')}.`,
      severity: openErrors > 0 || pendingDeletions > 0 ? 'warning' : 'info',
      url: targetUrl,
      actionLabel,
      tag: 'admin-session-reminder',
    };
  }, [fetchUnreadStaffMessagesCount, fetchPendingDeletionRequestsCount, fetchOpenErrorReportsCount]);

  // Map incoming Admin Socket.IO events to browser desktop alerts, in-app Snackbars, and badge updates
  const adminExtraEvents = useMemo(() => ({
    admin_staff_support_created: (payload) => {
      fetchUnreadStaffMessagesCount();
      if (!payload?.thread) return null;
      return {
        title: payload.title || 'New Staff Message',
        body: payload.body || payload.thread.subject,
        severity: payload.severity || 'warning',
        url: payload.url || `/admin/staff-messages?threadId=${payload.thread.id}`,
        actionLabel: 'Open Chat',
        tag: `admin-staff-thread-${payload.thread.id}`,
      };
    },
    admin_staff_support_updated: (payload) => {
      fetchUnreadStaffMessagesCount();
      if (!payload?.isNewStaffMessage || !payload?.thread) return null;
      return {
        title: payload.title || 'New Staff Reply',
        body: payload.body || payload.thread.subject,
        severity: 'info',
        url: payload.url || `/admin/staff-messages?threadId=${payload.thread.id}`,
        actionLabel: 'Open Chat',
        tag: `admin-staff-reply-${payload.thread.id}-${payload.message?.id || Date.now()}`,
      };
    },
    admin_deletion_request_created: (payload) => {
      fetchPendingDeletionRequestsCount();
      const request = payload?.request;
      if (!request) return null;
      const customerLabel = request.customerName || request.customerEmail || 'A customer';
      return {
        title: 'New Account Deletion Request',
        body: `${customerLabel} requested account deletion and is waiting for your review.`,
        severity: 'warning',
        url: '/admin/users?tab=deletion-requests',
        actionLabel: 'Review Request',
        tag: `admin-deletion-request-${request.id || Date.now()}`,
      };
    },
    admin_deletion_request_updated: () => {
      fetchPendingDeletionRequestsCount();
      return null;
    },
    admin_error_report_created: (payload) => {
      fetchOpenErrorReportsCount();
      const report = payload?.report;
      if (!report) return null;
      return {
        title: `New Error Report (${report.traceId || 'Trace'})`,
        body: `Reported from the ${report.portal || 'user'} portal by ${report.reporterName || report.reporterRole || 'a user'}.`,
        severity: 'error',
        url: '/admin/error-reports',
        actionLabel: 'View Report',
        tag: `admin-error-report-${report.id || Date.now()}`,
      };
    },
    admin_error_report_updated: () => {
      fetchOpenErrorReportsCount();
      return null;
    },
  }), [fetchUnreadStaffMessagesCount, fetchPendingDeletionRequestsCount, fetchOpenErrorReportsCount]);

  const {
    activeNotification,
    permissionFeedback,
    setPermissionFeedback,
    handleCloseNotification,
    handleClosePermissionFeedback,
  } = usePortalNotificationManager({
    user,
    rooms: ['admin'],
    primaryEvent: 'admin_notification',
    extraEvents: adminExtraEvents,
    reminderStorageKey: user?.id ? `megapacific_admin_reminded_${user.id}` : null,
    fetchPendingReminder: fetchAdminReminders,
  });

  const handleOpenLogoutConfirm = () => {
    setIsLogoutOpen(true);
  };

  const checkIsActive = (itemPath) => {
    const currentPath = (location.pathname || '').toLowerCase().replace(/\/$/, '');
    const targetPath = (itemPath || '').toLowerCase().replace(/\/$/, '');
    if (!currentPath || !targetPath) return false;
    if (currentPath === targetPath) return true;
    if (targetPath.endsWith('/dashboard') && currentPath === targetPath.replace('/dashboard', '')) {
      return true;
    }
    if (currentPath.startsWith(`${targetPath}/`)) {
      return true;
    }
    if (targetPath === '/admin/accounts' && (currentPath === '/admin/staff' || currentPath === '/admin/sales-management')) {
      return true;
    }
    return false;
  };

  const normalizedPath = (location.pathname || '').toLowerCase().replace(/\/$/, '');
  const currentBreadcrumb = ROUTE_TITLES[normalizedPath] || 'Dashboard';

  const getBadgeValue = (badgeKey) => {
    if (badgeKey === 'deletionRequests') return pendingDeletionRequestsCount;
    if (badgeKey === 'staffMessages') return unreadStaffMessagesCount;
    if (badgeKey === 'errorReports') return openErrorReportsCount;
    return 0;
  };

  return (
    <div className="erp-shell">
      <div
        className={`erp-mobile-backdrop ${mobileMenuOpen ? 'open' : ''}`}
        onClick={() => setMobileMenuOpen(false)}
      />

      <aside className={`erp-rail ${isSidebarCollapsed ? 'collapsed' : ''} ${mobileMenuOpen ? 'mobile-open' : ''}`}>
        <div className="erp-rail-brand">
          <Link to="/admin/dashboard" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
            <div
              style={{
                width: 30,
                height: 30,
                borderRadius: 6,
                backgroundColor: 'var(--erp-accent)',
                color: '#ffffff',
                fontWeight: 800,
                fontSize: 12,
                letterSpacing: '0.04em',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              MP
            </div>
            <div className="erp-rail-hide-collapsed" style={{ minWidth: 0 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--erp-text)', letterSpacing: '0.02em', lineHeight: 1.2 }}>
                MEGA PACIFIC
              </div>
              <div style={{ fontSize: 10.5, fontWeight: 600, color: 'var(--erp-accent-text)', textTransform: 'uppercase', letterSpacing: '0.06em', marginTop: 1 }}>
                Admin
              </div>
            </div>
          </Link>

          <button
            type="button"
            className="erp-mobile-menu-btn"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation menu"
          >
            <CloseIcon sx={{ fontSize: 16 }} />
          </button>
        </div>

        <div className="erp-rail-identity">
          <div className="erp-rail-hide-collapsed" style={{ minWidth: 0 }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--erp-text)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {user?.name || 'Administrator'}
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--erp-text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', marginTop: 1 }}>
              {user?.email || 'admin@megapacific.ph'}
            </div>
          </div>

          <Tooltip title={isSidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'} placement="right" arrow>
            <button
              type="button"
              className="erp-rail-toggle-btn"
              onClick={handleToggleSidebarNavigation}
              aria-label={isSidebarCollapsed ? 'Expand navigation' : 'Collapse navigation'}
            >
              <CustomNavToggleIcon isCollapsed={isSidebarCollapsed} size={17} />
            </button>
          </Tooltip>
        </div>

        <nav className="erp-rail-nav">
          {NAV_GROUPS.map((group) => (
            <div key={group.label} className="erp-rail-group">
              <div className="erp-rail-group-label">{group.label}</div>
              {group.items.map((item) => {
                const isTabActive = checkIsActive(item.path);
                const badgeCount = item.badgeKey ? getBadgeValue(item.badgeKey) : 0;
                return (
                  <Tooltip key={item.name} title={item.name} placement="right" arrow disableHoverListener={!isSidebarCollapsed}>
                    <NavLink
                      to={item.path}
                      className={`erp-nav-item${isTabActive ? ' active' : ''}`}
                    >
                      <span style={{ display: 'inline-flex', alignItems: 'center', flexShrink: 0 }}>{item.icon}</span>
                      <span className="erp-rail-hide-collapsed" style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {item.name}
                      </span>
                      {badgeCount > 0 && (
                        <span
                          className="erp-rail-hide-collapsed erp-mono"
                          style={{
                            minWidth: 18,
                            height: 18,
                            padding: '0 5px',
                            borderRadius: 4,
                            backgroundColor: '#dc2626',
                            color: '#ffffff',
                            fontSize: 11,
                            fontWeight: 700,
                            flexShrink: 0,
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          {badgeCount > 99 ? '99+' : badgeCount}
                        </span>
                      )}
                    </NavLink>
                  </Tooltip>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="erp-rail-footer">
          <Tooltip title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'} placement="right" arrow disableHoverListener={!isSidebarCollapsed}>
            <button
              type="button"
              onClick={toggleTheme}
              className="erp-nav-item"
              aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', flexShrink: 0 }}>
                {isDark ? <LightModeIcon sx={{ fontSize: 17, color: '#fbbf24' }} /> : <DarkModeIcon sx={{ fontSize: 17, color: 'var(--erp-text-muted)' }} />}
              </span>
              <span className="erp-rail-hide-collapsed">{isDark ? 'Light Mode' : 'Dark Mode'}</span>
            </button>
          </Tooltip>

          <Tooltip title="Sign Out" placement="right" arrow disableHoverListener={!isSidebarCollapsed}>
            <button
              type="button"
              onClick={handleOpenLogoutConfirm}
              className="erp-nav-item"
              style={{ color: 'var(--erp-danger)' }}
              aria-label="Sign Out"
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', flexShrink: 0 }}>
                <LogoutIcon sx={{ fontSize: 17 }} />
              </span>
              <span className="erp-rail-hide-collapsed">Sign Out</span>
            </button>
          </Tooltip>
        </div>
      </aside>

      <div className={`erp-main ${isSidebarCollapsed ? 'collapsed' : ''}`}>
        <header className="erp-topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
            <button
              type="button"
              className="erp-mobile-menu-btn"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            </button>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'var(--erp-text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              <span>Admin Portal</span>
              <span>/</span>
              <strong style={{ color: 'var(--erp-text)', fontWeight: 600 }}>{currentBreadcrumb}</strong>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                padding: '4px 10px',
                borderRadius: 4,
                background: 'var(--erp-success-soft)',
                color: 'var(--erp-success)',
                fontSize: 11.5,
                fontWeight: 600,
              }}
            >
              Live System Active
            </span>
            <button
              type="button"
              className="erp-btn-primary"
              onClick={() => navigate('/admin/error-reports')}
            >
              {openErrorReportsCount > 0 ? `Error Reports (${openErrorReportsCount})` : 'Error Reports'}
            </button>
          </div>
        </header>

        <main className="erp-content">
          <NotificationPermissionBanner
            bannerKey="megapacific_admin_banner_dismissed"
            sx={{ mb: 2.5 }}
            title="Turn On Live Staff Support & Error Alerts"
            description="Allow browser alerts in Chrome, Edge, or Safari to get notified right away when staff send support messages, customers request account deletion, or a portal error report arrives."
            deniedDescription="To receive live Admin notifications in Chrome, Edge, or Safari, allow notifications for this website in your browser address bar settings."
            sampleNotification={{
              title: 'Mega Pacific Admin Alerts Active',
              body: 'You will now receive instant notifications for staff messages, deletion requests, and system error reports.',
              url: '/admin/staff-messages',
              tag: 'megapacific-admin-test',
            }}
            onStatusFeedback={(message, severity) => setPermissionFeedback({ message, severity })}
          />
          <ErrorBoundary>
            <Outlet />
          </ErrorBoundary>
        </main>
      </div>

      {isLogoutOpen && (
        <LogoutConfirmModal
          onClose={() => setIsLogoutOpen(false)}
          onConfirm={() => {
            setIsLogoutOpen(false);
            logout();
            navigate('/staff/login', { replace: true });
          }}
        />
      )}

      <PortalNotificationAlerts
        activeNotification={activeNotification}
        onCloseNotification={handleCloseNotification}
        permissionFeedback={permissionFeedback}
        onClosePermissionFeedback={handleClosePermissionFeedback}
      />
    </div>
  );
};

export default AdminLayout;
