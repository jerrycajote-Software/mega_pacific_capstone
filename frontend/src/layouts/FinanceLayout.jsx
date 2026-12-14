import React, { useState, useEffect, useCallback, useMemo } from 'react';
import axios from 'axios';
import { NavLink, Link, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { Tooltip } from '@mui/material';
import {
  CustomDashboardIcon,
  CustomExpensesIcon,
  CustomPaymentIcon,
  CustomRefundsIcon,
  CustomReportsIcon,
  CustomSupportIcon,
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
import { useStaffSupportUnreadBadge } from '../hooks/useStaffSupportUnreadBadge';
import { usePreventBackToLogin } from '../hooks/usePreventBackToLogin';
import '../styles/salesErp.css';
import '../styles/financeErp.css';

// Grouped Finance navigation matching the Industrial ERP docked rail
const NAV_GROUPS = [
  {
    label: 'Treasury',
    items: [
      { name: 'Overview', path: '/finance/dashboard', icon: <CustomDashboardIcon size={18} /> },
      { name: 'Payments', path: '/finance/payments', icon: <CustomPaymentIcon size={18} />, badgeKey: 'pendingPayments' },
      { name: 'Refunds', path: '/finance/refunds', icon: <CustomRefundsIcon size={18} />, badgeKey: 'pendingRefunds' },
    ],
  },
  {
    label: 'Accounting',
    items: [
      { name: 'Expenses', path: '/finance/expenses', icon: <CustomExpensesIcon size={18} /> },
      { name: 'Financial Reports', path: '/finance/reports', icon: <CustomReportsIcon size={18} /> },
    ],
  },
  {
    label: 'Internal',
    items: [
      { name: 'Message Admin', path: '/finance/admin-support', icon: <CustomSupportIcon size={18} />, badgeKey: 'adminReplies' },
    ],
  },
];

const ROUTE_TITLES = {
  '/finance/dashboard': 'Overview',
  '/finance/payments': 'Payments',
  '/finance/refunds': 'Refunds',
  '/finance/expenses': 'Expenses',
  '/finance/reports': 'Financial Reports',
  '/finance/admin-support': 'Message Admin',
};

const FinanceLayout = () => {
  usePreventBackToLogin();
  const { logout, user } = useAuth();
  const { mode, toggleTheme } = useAdminTheme();
  const isDark = mode === 'dark';
  const navigate = useNavigate();
  const location = useLocation();
  const [isLogoutOpen, setIsLogoutOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [badgeCounts, setBadgeCounts] = useState({ pendingPayments: 0, pendingRefunds: 0 });
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(() => {
    return localStorage.getItem('mega_admin_sidebar_collapsed') === 'true';
  });

  const handleToggleSidebarNavigation = () => {
    setIsSidebarCollapsed((prev) => {
      const nextState = !prev;
      localStorage.setItem('mega_admin_sidebar_collapsed', String(nextState));
      return nextState;
    });
  };

  // Close mobile drawer automatically on route navigation
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  // Fetch pending verification and refund counts for rail badges and session reminders
  const loadPendingSummary = useCallback(async () => {
    const token = localStorage.getItem('appToken');
    if (!token) return { pendingPayments: 0, pendingRefunds: 0 };
    const API_URL = import.meta.env.VITE_API_URL || '';
    const headers = { Authorization: `Bearer ${token}` };

    const [ordersRes, refundsRes] = await Promise.allSettled([
      axios.get(`${API_URL}/api/finance/orders`, { headers }),
      axios.get(`${API_URL}/api/finance/refunds?status=pending`, { headers }),
    ]);

    const orders = ordersRes.status === 'fulfilled' ? (ordersRes.value.data?.data || []) : [];
    const refunds = refundsRes.status === 'fulfilled' ? (refundsRes.value.data?.data || []) : [];

    const pendingPayments = orders.filter((o) => o.orderStatus === 'sales_approved').length;
    const pendingRefunds = refunds.filter((r) => (r.status || '').toLowerCase() === 'pending').length;

    setBadgeCounts({ pendingPayments, pendingRefunds });
    return { pendingPayments, pendingRefunds };
  }, []);

  useEffect(() => {
    loadPendingSummary();
    const handleFocus = () => loadPendingSummary();
    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [loadPendingSummary]);

  // Remind Finance staff about Sales-approved orders waiting for Payment Verification and pending refunds
  const fetchFinanceReminders = useCallback(async () => {
    const { pendingPayments, pendingRefunds } = await loadPendingSummary();

    const parts = [];
    if (pendingPayments > 0) {
      parts.push(`${pendingPayments} order(s) waiting for Payment Verification`);
    }
    if (pendingRefunds > 0) {
      parts.push(`${pendingRefunds} refund request(s) waiting for processing`);
    }

    if (parts.length === 0) return null;

    const targetUrl = pendingPayments > 0 ? '/finance/payments' : '/finance/refunds';
    return {
      title: 'Finance Action Reminder',
      body: `Needs your review: ${parts.join(' and ')}.`,
      severity: 'warning',
      url: targetUrl,
      actionLabel: pendingPayments > 0 ? 'Verify Payments' : 'View Refunds',
      tag: 'finance-session-reminder',
    };
  }, [loadPendingSummary]);

  const { unreadCount: unreadAdminReplies } = useStaffSupportUnreadBadge(user);

  const financeExtraEvents = useMemo(() => ({
    staff_support_reply: (payload) => payload,
    staff_support_status_updated: (payload) => payload,
  }), []);

  const {
    activeNotification,
    permissionFeedback,
    setPermissionFeedback,
    handleCloseNotification,
    handleClosePermissionFeedback,
  } = usePortalNotificationManager({
    user,
    rooms: ['finance'],
    primaryEvent: 'finance_notification',
    extraEvents: financeExtraEvents,
    reminderStorageKey: user?.id ? `megapacific_finance_reminded_${user.id}` : null,
    fetchPendingReminder: fetchFinanceReminders,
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
    return false;
  };

  const normalizedPath = (location.pathname || '').toLowerCase().replace(/\/$/, '');
  const currentBreadcrumb = ROUTE_TITLES[normalizedPath] || 'Overview';

  const getBadgeValue = (badgeKey) => {
    if (badgeKey === 'pendingPayments') return badgeCounts.pendingPayments;
    if (badgeKey === 'pendingRefunds') return badgeCounts.pendingRefunds;
    if (badgeKey === 'adminReplies') return unreadAdminReplies;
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
          <Link to="/finance/dashboard" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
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
                Finance ERP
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
              {user?.name || 'Finance Staff'}
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--erp-text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', marginTop: 1 }}>
              {user?.email || 'Imus Operations'}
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

        <nav style={{ flex: 1, padding: '8px 10px 14px', overflowY: 'auto' }}>
          {NAV_GROUPS.map((group) => (
            <div key={group.label} style={{ marginBottom: 10 }}>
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
                            minWidth: 20,
                            height: 18,
                            padding: '0 6px',
                            borderRadius: 4,
                            backgroundColor: item.badgeKey === 'adminReplies' ? '#dc2626' : 'var(--erp-warning-soft)',
                            color: item.badgeKey === 'adminReplies' ? '#ffffff' : 'var(--erp-warning)',
                            fontSize: 11,
                            fontWeight: 700,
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

        <div style={{ padding: '12px 10px', borderTop: '1px solid var(--erp-border)', display: 'flex', flexDirection: 'column', gap: 6 }}>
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
              <span>Finance Portal</span>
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
                background: 'var(--erp-surface-muted)',
                border: '1px solid var(--erp-border)',
                color: 'var(--erp-text-secondary)',
                fontSize: 11.5,
                fontWeight: 600,
              }}
            >
              Imus Plant Operations
            </span>
            <button
              type="button"
              className="erp-btn-primary"
              onClick={() => navigate('/finance/payments')}
            >
              {badgeCounts.pendingPayments > 0 ? `Verify Payments (${badgeCounts.pendingPayments})` : 'Verify Payments'}
            </button>
          </div>
        </header>

        <main className="erp-content">
          <NotificationPermissionBanner
            bannerKey="megapacific_finance_banner_dismissed"
            sx={{ mb: 2.5 }}
            title="Turn On Live Payment & Refund Alerts"
            description="Allow browser alerts in Chrome, Edge, or Safari to get notified when orders require Payment Verification, refunds are requested, or Logistics collects final cash payments."
            deniedDescription="To receive live Finance pop-ups in Chrome, Edge, or Safari, allow notifications for this website in your browser address bar settings."
            sampleNotification={{
              title: 'Mega Pacific Finance Alerts Active',
              body: 'You will now receive instant alerts for orders needing Payment Verification, refund requests, and completed cash collections.',
              url: '/finance/payments',
              tag: 'megapacific-finance-test',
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

export default FinanceLayout;
