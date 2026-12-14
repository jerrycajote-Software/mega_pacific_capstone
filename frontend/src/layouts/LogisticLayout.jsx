import React, { useState, useEffect, useCallback, useMemo } from 'react';
import axios from 'axios';
import { NavLink, Link, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { Tooltip } from '@mui/material';
import {
  CustomDashboardIcon,
  CustomDeliveriesIcon,
  CustomCoilInventoryIcon,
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
import '../styles/logisticErp.css';

// Grouped Logistics navigation matching the Industrial ERP docked rail
const NAV_GROUPS = [
  {
    label: 'Operations',
    items: [
      { name: 'Overview', path: '/logistic/dashboard', icon: <CustomDashboardIcon size={18} /> },
      { name: 'Deliveries & Pick-Up', path: '/logistic/deliveries', icon: <CustomDeliveriesIcon size={18} />, badgeKey: 'activeDeliveries' },
      { name: 'Coil Inventory', path: '/logistic/products', icon: <CustomCoilInventoryIcon size={18} />, badgeKey: 'lowCoils' },
    ],
  },
  {
    label: 'Internal',
    items: [
      { name: 'Message Admin', path: '/logistic/admin-support', icon: <CustomSupportIcon size={18} />, badgeKey: 'adminReplies' },
    ],
  },
];

const ROUTE_TITLES = {
  '/logistic/dashboard': 'Overview',
  '/logistic/deliveries': 'Deliveries & Pick-Up',
  '/logistic/products': 'Coil Inventory',
  '/logistic/admin-support': 'Message Admin',
};

const LogisticLayout = () => {
  usePreventBackToLogin();
  const { logout, user } = useAuth();
  const { mode, toggleTheme } = useAdminTheme();
  const isDark = mode === 'dark';
  const navigate = useNavigate();
  const location = useLocation();
  const [isLogoutOpen, setIsLogoutOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [badgeCounts, setBadgeCounts] = useState({ activeDeliveries: 0, lowCoils: 0 });
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(() => {
    return localStorage.getItem('mega_admin_sidebar_collapsed') === 'true';
  });

  useEffect(() => {
    const closeTimer = setTimeout(() => {
      setMobileMenuOpen(false);
    }, 0);
    return () => clearTimeout(closeTimer);
  }, [location.pathname]);

  const handleToggleSidebarNavigation = () => {
    setIsSidebarCollapsed((prev) => {
      const nextState = !prev;
      localStorage.setItem('mega_admin_sidebar_collapsed', String(nextState));
      return nextState;
    });
  };

  // Load pending orders and low-coil counts for left-rail badges and reminders
  const loadPendingSummary = useCallback(async () => {
    const token = localStorage.getItem('appToken');
    if (!token) return { readyToPrepare: 0, inTransit: 0, pickupReady: 0, lowCoilCount: 0 };
    const API_URL = import.meta.env.VITE_API_URL || '';
    const headers = { Authorization: `Bearer ${token}` };

    const [ordersRes, coilsRes] = await Promise.allSettled([
      axios.get(`${API_URL}/api/logistic/orders`, { headers }),
      axios.get(`${API_URL}/api/logistic/coils/summary`, { headers }),
    ]);

    const orders = ordersRes.status === 'fulfilled' ? (ordersRes.value.data?.data || []) : [];
    const coilSummary = coilsRes.status === 'fulfilled' ? (coilsRes.value.data?.data || {}) : {};

    const readyToPrepare = orders.filter(
      (o) =>
        o.orderStatus === 'sales_approved' ||
        o.orderStatus === 'finance_verified' ||
        o.orderStatus === 'processing'
    ).length;
    const inTransit = orders.filter(
      (o) => o.orderStatus === 'shipped' || o.orderStatus === 'out_for_delivery'
    ).length;
    const pickupReady = orders.filter((o) => o.orderStatus === 'ready_for_pickup').length;
    const lowCoilCount = (coilSummary.criticalCount || 0) + (coilSummary.lowCount || 0);

    setBadgeCounts({
      activeDeliveries: readyToPrepare + inTransit + pickupReady,
      lowCoils: lowCoilCount,
    });

    return { readyToPrepare, inTransit, pickupReady, lowCoilCount };
  }, []);

  useEffect(() => {
    loadPendingSummary();
    const handleFocus = () => loadPendingSummary();
    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [loadPendingSummary]);

  // Remind Logistics staff about Sales-approved orders waiting for preparation and low coil inventory
  const fetchLogisticReminders = useCallback(async () => {
    const { readyToPrepare, inTransit, pickupReady, lowCoilCount } = await loadPendingSummary();

    const parts = [];
    if (readyToPrepare > 0) parts.push(`${readyToPrepare} approved order(s) waiting for preparation`);
    if (inTransit > 0) parts.push(`${inTransit} active delivery(ies) on the road`);
    if (pickupReady > 0) parts.push(`${pickupReady} order(s) waiting for store pick-up`);
    if (lowCoilCount > 0) parts.push(`${lowCoilCount} coil item(s) low or out of stock`);

    if (parts.length === 0) return null;

    const targetUrl = (readyToPrepare + inTransit + pickupReady) > 0 ? '/logistic/deliveries' : '/logistic/products';
    return {
      title: 'Logistics Reminder',
      body: `Pending items: ${parts.join(', ')}.`,
      severity: readyToPrepare > 0 || lowCoilCount > 0 ? 'warning' : 'info',
      url: targetUrl,
      actionLabel: targetUrl === '/logistic/deliveries' ? 'View Deliveries' : 'View Inventory',
      tag: 'logistic-session-reminder',
    };
  }, [loadPendingSummary]);

  const { unreadCount: unreadAdminReplies } = useStaffSupportUnreadBadge(user);

  const logisticExtraEvents = useMemo(() => ({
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
    rooms: ['logistic'],
    primaryEvent: 'logistic_notification',
    extraEvents: logisticExtraEvents,
    reminderStorageKey: user?.id ? `megapacific_logistic_reminded_${user.id}` : null,
    fetchPendingReminder: fetchLogisticReminders,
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
    if (badgeKey === 'activeDeliveries') return badgeCounts.activeDeliveries;
    if (badgeKey === 'lowCoils') return badgeCounts.lowCoils;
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
          <Link to="/logistic/dashboard" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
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
                Logistics ERP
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
              {user?.name || 'Logistics Staff'}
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
                      onClick={() => setMobileMenuOpen(false)}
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
              <span>Logistics Portal</span>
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
              onClick={() => navigate('/logistic/deliveries')}
            >
              {badgeCounts.activeDeliveries > 0 ? `Manage Deliveries (${badgeCounts.activeDeliveries})` : 'Manage Deliveries'}
            </button>
          </div>
        </header>

        <main className="erp-content">
          <NotificationPermissionBanner
            bannerKey="megapacific_logistic_banner_dismissed"
            sx={{ mb: 2.5 }}
            title="Turn On Live Delivery & Pick-up Alerts"
            description="Allow browser alerts in Chrome, Edge, or Safari to get notified right away when Finance approves a new order, delivery status updates, or coil stock runs low."
            deniedDescription="To receive live delivery pop-ups in Chrome, Edge, or Safari, allow notifications for this website in your browser address bar settings."
            sampleNotification={{
              title: 'Mega Pacific Logistics Alerts Active',
              body: 'You will now receive instant alerts when Finance approves new orders for delivery or pick-up, or when coil stock runs low.',
              url: '/logistic/deliveries',
              tag: 'megapacific-logistic-test',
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

export default LogisticLayout;
