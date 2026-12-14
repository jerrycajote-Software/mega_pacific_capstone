import React, { useState, useCallback, useMemo } from 'react';
import axios from 'axios';
import { NavLink, Link, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { Tooltip } from '@mui/material';
import {
  CustomDashboardIcon,
  CustomPreOrderIcon,
  CustomOrdersIcon,
  CustomReviewsIcon,
  CustomSupportIcon,
  CustomSalesTargetIcon,
  CustomNavToggleIcon,
  CustomChevronRightIcon as ChevronRightIcon,
  CustomLogoutIcon as LogoutIcon,
  CustomLightModeIcon as LightModeIcon,
  CustomDarkModeIcon as DarkModeIcon
} from '../components/icons';
import { useAuth } from '../context/AuthContext';
import { useAdminTheme } from '../context/ThemeContext';
import LogoutConfirmModal from '../components/LogoutConfirmModal';
import NotificationPermissionBanner from '../components/NotificationPermissionBanner';
import PortalNotificationAlerts from '../components/PortalNotificationAlerts';
import { usePortalNotificationManager } from '../hooks/usePortalNotificationManager';
import { useStaffSupportUnreadBadge } from '../hooks/useStaffSupportUnreadBadge';
import { usePreventBackToLogin } from '../hooks/usePreventBackToLogin';
import ErrorBoundary from '../components/ErrorBoundary';
import '../styles/salesErp.css';

// Grouped Sales navigation matching the Industrial ERP docked rail
const NAV_GROUPS = [
  {
    groupLabel: 'Workspace',
    items: [
      { name: 'Overview',           path: '/sales/dashboard',          icon: <CustomDashboardIcon size={18} /> },
      { name: 'Orders',             path: '/sales/orders',             icon: <CustomOrdersIcon size={18} /> },
      { name: 'Pre-Order Products', path: '/sales/pre-order-products', icon: <CustomPreOrderIcon size={18} /> },
    ]
  },
  {
    groupLabel: 'Customers',
    items: [
      { name: 'Support', path: '/sales/customer-service', icon: <CustomSupportIcon size={18} /> },
      { name: 'Reviews', path: '/sales/reviews',          icon: <CustomReviewsIcon size={18} /> },
    ]
  },
  {
    groupLabel: 'Performance',
    items: [
      { name: 'Business Sales Target', path: '/sales/sales-target',  icon: <CustomSalesTargetIcon size={18} /> },
      { name: 'Message Admin',         path: '/sales/admin-support', icon: <CustomSupportIcon size={18} /> },
    ]
  }
];

const ROUTE_TITLES = [
  { prefix: '/sales/orders',             title: 'Customer Orders' },
  { prefix: '/sales/pre-order-products', title: 'Pre-Order Products' },
  { prefix: '/sales/inventory',          title: 'Pre-Order Products' },
  { prefix: '/sales/customer-service',   title: 'Customer Support' },
  { prefix: '/sales/reviews',            title: 'Product Reviews' },
  { prefix: '/sales/sales-target',       title: 'Business Sales Target' },
  { prefix: '/sales/admin-support',      title: 'Message Admin' },
  { prefix: '/sales/dashboard',          title: 'Overview' },
  { prefix: '/sales',                    title: 'Overview' },
];

const SalesLayout = () => {
  usePreventBackToLogin();
  const { logout, user } = useAuth();
  const { mode, toggleTheme } = useAdminTheme();
  const isDark = mode === 'dark';
  const navigate = useNavigate();
  const location = useLocation();

  const [isLogoutOpen, setIsLogoutOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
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

  // Remind Sales staff about pending customer orders, open support messages, and low pre-order stock
  const fetchSalesReminders = useCallback(async () => {
    const token = localStorage.getItem('appToken');
    if (!token) return null;
    const API_URL = import.meta.env.VITE_API_URL || '';
    const headers = { Authorization: `Bearer ${token}` };

    const [ordersRes, inquiriesRes, dashboardRes] = await Promise.allSettled([
      axios.get(`${API_URL}/api/sales/orders`, { headers }),
      axios.get(`${API_URL}/api/inquiries`, { headers }),
      axios.get(`${API_URL}/api/sales/dashboard`, { headers })
    ]);

    const orders = ordersRes.status === 'fulfilled' ? (ordersRes.value.data?.data || []) : [];
    const inquiries = inquiriesRes.status === 'fulfilled' && Array.isArray(inquiriesRes.value.data)
      ? inquiriesRes.value.data
      : [];
    const dashboardData = dashboardRes.status === 'fulfilled' ? (dashboardRes.value.data?.data || {}) : {};

    const pendingOrdersCount = orders.filter((o) => o.orderStatus === 'pending').length;
    const pendingRefundRequestsCount = orders.filter((o) => o.refundRequest?.status === 'pending').length;
    const openInquiriesCount = inquiries.filter(
      (inq) => !['resolved', 'closed'].includes(String(inq.status || '').toLowerCase())
    ).length;
    const lowStockCount = Number(dashboardData?.lowStockCount ?? dashboardData?.inventorySummary?.lowStock ?? 0);

    const parts = [];
    if (pendingRefundRequestsCount > 0) parts.push(`${pendingRefundRequestsCount} customer refund request(s) needing review`);
    if (pendingOrdersCount > 0) parts.push(`${pendingOrdersCount} pending order(s) needing approval`);
    if (openInquiriesCount > 0) parts.push(`${openInquiriesCount} open customer support inquiry(ies)`);
    if (lowStockCount > 0) parts.push(`${lowStockCount} low-stock steel coil(s)`);

    if (parts.length === 0) return null;

    let targetUrl = '/sales/orders';
    let actionLabel = 'Review Orders';
    if (pendingRefundRequestsCount === 0 && pendingOrdersCount === 0 && openInquiriesCount > 0) {
      targetUrl = '/sales/customer-service';
      actionLabel = 'Open Support';
    } else if (pendingRefundRequestsCount === 0 && pendingOrdersCount === 0 && openInquiriesCount === 0 && lowStockCount > 0) {
      targetUrl = '/sales/pre-order-products';
      actionLabel = 'Check Products';
    }

    return {
      title: 'Sales Reminder',
      body: `Needs attention: ${parts.join(', ')}.`,
      severity: pendingRefundRequestsCount > 0 || pendingOrdersCount > 0 || openInquiriesCount > 0 ? 'warning' : 'info',
      url: targetUrl,
      actionLabel,
      tag: 'sales-session-reminder'
    };
  }, []);

  const salesExtraEvents = useMemo(() => ({
    new_inquiry: (inquiry) => ({
      title: 'New Customer Inquiry',
      body: `${inquiry?.customer?.customerProfile?.name || 'A customer'} started a new support inquiry.`,
      severity: 'info',
      url: '/sales/customer-service',
      actionLabel: 'Open Support',
      tag: `sales-new-inquiry-${inquiry?.id || Date.now()}`
    }),
    inquiry_updated: (data) => {
      if (data?.message?.sender?.role !== 'customer') return null;
      return {
        title: 'New Customer Message',
        body: 'A customer replied in Customer Support.',
        severity: 'info',
        url: '/sales/customer-service',
        actionLabel: 'Reply Now',
        tag: `sales-inquiry-reply-${data?.inquiryId || Date.now()}`
      };
    },
    sales_quota_updated: (payload) => ({
      title: 'Sales Quota Target Updated',
      body: payload?.message || 'The Business Owner has updated the Sales Quota Target.',
      severity: 'success',
      url: '/sales/sales-target',
      actionLabel: 'View Target',
      tag: 'sales-quota-updated'
    }),
    staff_support_reply: (payload) => payload,
    staff_support_status_updated: (payload) => payload
  }), []);

  const { unreadCount: unreadAdminReplies } = useStaffSupportUnreadBadge(user);

  const {
    activeNotification,
    permissionFeedback,
    setPermissionFeedback,
    handleCloseNotification,
    handleClosePermissionFeedback
  } = usePortalNotificationManager({
    user,
    rooms: ['sales', 'saless'],
    primaryEvent: 'sales_notification',
    extraEvents: salesExtraEvents,
    reminderStorageKey: user?.id ? `megapacific_sales_reminded_${user.id}` : null,
    fetchPendingReminder: fetchSalesReminders
  });

  const handleOpenLogoutModal = () => {
    setIsLogoutOpen(true);
  };

  const handleNavigateToOrders = () => {
    navigate('/sales/orders');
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
    if (targetPath === '/sales/pre-order-products' && currentPath === '/sales/inventory') {
      return true;
    }
    return false;
  };

  const currentPathLower = (location.pathname || '').toLowerCase();
  const currentPageTitle =
    ROUTE_TITLES.find((entry) => currentPathLower.startsWith(entry.prefix))?.title || 'Overview';
  const isOrdersPage = currentPathLower.startsWith('/sales/orders');

  return (
    <div className="erp-shell">
      <div
        className={`erp-mobile-backdrop${mobileMenuOpen ? ' open' : ''}`}
        onClick={() => setMobileMenuOpen(false)}
      />

      {/* Docked Left Navigation Rail */}
      <aside className={`erp-rail${isSidebarCollapsed ? ' collapsed' : ''}${mobileMenuOpen ? ' mobile-open' : ''}`}>
        <div className="erp-rail-brand">
          <Link
            to="/sales/dashboard"
            onClick={() => setMobileMenuOpen(false)}
            style={{ textDecoration: 'none', display: 'flex', flexDirection: 'column', minWidth: 0 }}
          >
            {isSidebarCollapsed && !mobileMenuOpen ? (
              <div
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 6,
                  backgroundColor: 'var(--erp-accent)',
                  color: '#ffffff',
                  fontFamily: '"Montserrat", sans-serif',
                  fontWeight: 900,
                  fontSize: '13px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                MP
              </div>
            ) : (
              <>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    fontFamily: '"Montserrat", sans-serif',
                    fontWeight: 900,
                    fontSize: '15px',
                    letterSpacing: '0.06em',
                    lineHeight: 1,
                  }}
                >
                  <span style={{ color: 'var(--erp-accent)' }}>MEGA</span>
                  <span style={{ color: 'var(--erp-text)' }}>PACIFIC</span>
                </div>
                <span
                  style={{
                    fontSize: '11px',
                    fontWeight: 600,
                    color: 'var(--erp-text-muted)',
                    marginTop: '3px',
                  }}
                >
                  Sales Operations
                </span>
              </>
            )}
          </Link>
        </div>

        {/* Staff identity & desktop collapse toggle */}
        <div className="erp-rail-identity">
          <div className="erp-rail-hide-collapsed" style={{ minWidth: 0, flex: 1 }}>
            <div
              style={{
                fontWeight: 600,
                fontSize: '13px',
                color: 'var(--erp-text)',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {user?.name || 'Sales Staff'}
            </div>
            <div
              style={{
                fontSize: '12px',
                color: 'var(--erp-text-muted)',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {user?.email}
            </div>
          </div>

          <Tooltip
            title={isSidebarCollapsed ? 'Expand Navigation' : 'Collapse Navigation'}
            arrow
            placement={isSidebarCollapsed ? 'right' : 'left'}
          >
            <button
              type="button"
              className="erp-rail-toggle-btn"
              onClick={handleToggleSidebarNavigation}
              aria-label={isSidebarCollapsed ? 'Expand Navigation' : 'Collapse Navigation'}
            >
              <CustomNavToggleIcon isCollapsed={isSidebarCollapsed} size={16} />
            </button>
          </Tooltip>
        </div>

        {/* Grouped Navigation Items */}
        <nav style={{ flex: 1, padding: '8px 10px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {NAV_GROUPS.map((group) => (
            <div key={group.groupLabel} style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
              <div className="erp-rail-group-label">{group.groupLabel}</div>
              {group.items.map((item) => {
                const isTabActive = checkIsActive(item.path);
                return (
                  <Tooltip
                    key={item.name}
                    title={item.name}
                    placement="right"
                    arrow
                    disableHoverListener={!isSidebarCollapsed || mobileMenuOpen}
                  >
                    <NavLink
                      to={item.path}
                      onClick={() => setMobileMenuOpen(false)}
                      data-active={isTabActive ? 'true' : undefined}
                      className={`erp-nav-item${isTabActive ? ' active' : ''}`}
                    >
                      <span style={{ display: 'inline-flex', alignItems: 'center', flexShrink: 0 }}>
                        {item.icon}
                      </span>
                      <span className="erp-rail-hide-collapsed" style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {item.name}
                      </span>
                      {item.path === '/sales/admin-support' && unreadAdminReplies > 0 && (
                        <span
                          className="erp-rail-hide-collapsed erp-tabular"
                          style={{
                            minWidth: 20,
                            height: 20,
                            padding: '0 6px',
                            borderRadius: 4,
                            background: '#ef4444',
                            color: '#ffffff',
                            fontSize: '11px',
                            fontWeight: 700,
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          {unreadAdminReplies > 99 ? '99+' : unreadAdminReplies}
                        </span>
                      )}
                    </NavLink>
                  </Tooltip>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Rail Footer: Theme Switch & Sign Out */}
        <div style={{ padding: '10px', borderTop: '1px solid var(--erp-border)', display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <Tooltip
            title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            placement="right"
            arrow
            disableHoverListener={!isSidebarCollapsed || mobileMenuOpen}
          >
            <button
              type="button"
              onClick={toggleTheme}
              className="erp-nav-item"
              aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', flexShrink: 0 }}>
                {isDark ? <LightModeIcon sx={{ fontSize: 17, color: '#fbbf24' }} /> : <DarkModeIcon sx={{ fontSize: 17 }} />}
              </span>
              <span className="erp-rail-hide-collapsed">{isDark ? 'Light Mode' : 'Dark Mode'}</span>
            </button>
          </Tooltip>

          <Tooltip
            title="Sign Out"
            placement="right"
            arrow
            disableHoverListener={!isSidebarCollapsed || mobileMenuOpen}
          >
            <button
              type="button"
              onClick={handleOpenLogoutModal}
              className="erp-nav-item"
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

      {/* Main Workspace Column */}
      <div className={`erp-main${isSidebarCollapsed ? ' collapsed' : ''}`}>
        <header className="erp-topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
            <button
              type="button"
              className="erp-mobile-menu-btn"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', minWidth: 0 }}>
              <span style={{ color: 'var(--erp-text-muted)', fontWeight: 500 }}>Sales</span>
              <ChevronRightIcon sx={{ fontSize: 15, color: 'var(--erp-text-muted)', flexShrink: 0 }} />
              <span
                style={{
                  color: 'var(--erp-text)',
                  fontWeight: 600,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {currentPageTitle}
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexShrink: 0 }}>
            {!isOrdersPage && (
              <button
                type="button"
                className="erp-btn-primary"
                onClick={handleNavigateToOrders}
              >
                Review Pending Orders
              </button>
            )}
          </div>
        </header>

        <div className="erp-content">
          <NotificationPermissionBanner
            bannerKey="megapacific_sales_banner_dismissed"
            sx={{ mb: 2.5 }}
            title="Turn On Live Sales Order & Customer Alerts"
            description="Allow browser alerts in Chrome, Edge, or Safari to get instant reminders for new orders needing approval, customer messages, product reviews, and sales target updates."
            deniedDescription="To receive live Sales pop-ups in Chrome, Edge, or Safari, allow notifications for this website in your browser address bar settings."
            sampleNotification={{
              title: 'Mega Pacific Sales Alerts Active',
              body: 'You will now receive instant alerts for new orders needing approval, customer support messages, product reviews, and target updates.',
              url: '/sales/orders',
              tag: 'megapacific-sales-test'
            }}
            onStatusFeedback={(message, severity) => setPermissionFeedback({ message, severity })}
          />
          <ErrorBoundary>
            <Outlet />
          </ErrorBoundary>
        </div>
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

export default SalesLayout;
