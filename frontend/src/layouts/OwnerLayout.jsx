import React, { useState, useCallback } from 'react';
import { NavLink, Link, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { Tooltip } from '@mui/material';
import {
  CustomDashboardIcon,
  CustomExpensesIcon,
  CustomSalesTargetIcon,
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
import PortalNotificationAlerts from '../components/PortalNotificationAlerts';
import { useStaffSupportUnreadBadge } from '../hooks/useStaffSupportUnreadBadge';
import { usePreventBackToLogin } from '../hooks/usePreventBackToLogin';
import '../styles/salesErp.css';
import '../styles/ownerErp.css';

// Grouped Executive navigation for the Owner ERP side rail
const NAV_GROUPS = [
  {
    label: 'Executive Suite',
    items: [
      { name: 'Overview', path: '/owner/dashboard', icon: <CustomDashboardIcon size={18} /> },
      { name: 'Expenses & Profit', path: '/owner/expenses', icon: <CustomExpensesIcon size={18} /> },
      { name: 'Business Sales Quota', path: '/owner/sales-quota', icon: <CustomSalesTargetIcon size={18} /> },
    ],
  },
  {
    label: 'Internal',
    items: [
      { name: 'Message Admin', path: '/owner/admin-support', icon: <CustomSupportIcon size={18} />, hasUnreadBadge: true },
    ],
  },
];

const ROUTE_TITLES = {
  '/owner/dashboard': 'Business Overview',
  '/owner/expenses': 'Expenses & Profit',
  '/owner/sales-quota': 'Business Sales Quota',
  '/owner/admin-support': 'Message Admin',
};

const OwnerLayout = () => {
  usePreventBackToLogin();
  const { logout, user } = useAuth();
  const { mode, toggleTheme } = useAdminTheme();
  const isDark = mode === 'dark';
  const navigate = useNavigate();
  const location = useLocation();
  const [isLogoutOpen, setIsLogoutOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [ownerNotification, setOwnerNotification] = useState(null);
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

  const handleIncomingOwnerSupportUpdate = useCallback((payload) => {
    if (payload) {
      setOwnerNotification(payload);
    }
  }, []);

  const { unreadCount: unreadAdminReplies } = useStaffSupportUnreadBadge(user, {
    onIncomingReply: handleIncomingOwnerSupportUpdate
  });

  const handleToggleSidebarNavigation = () => {
    setIsSidebarCollapsed((prev) => {
      const nextState = !prev;
      localStorage.setItem('mega_admin_sidebar_collapsed', String(nextState));
      return nextState;
    });
  };

  const handleOpenOwnerLogoutConfirm = () => {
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
  const currentBreadcrumb = ROUTE_TITLES[normalizedPath] || 'Business Overview';

  return (
    <div className="erp-shell">
      <div
        className={`erp-mobile-backdrop ${mobileMenuOpen ? 'open' : ''}`}
        onClick={() => setMobileMenuOpen(false)}
      />

      <aside className={`erp-rail ${isSidebarCollapsed ? 'collapsed' : ''} ${mobileMenuOpen ? 'mobile-open' : ''}`}>
        <div className="erp-rail-brand">
          <Link to="/owner/dashboard" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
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
                Owner Executive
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
              {user?.name || 'Owner'}
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--erp-text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', marginTop: 1 }}>
              {user?.email || 'owner@megapacific.ph'}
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
                      {item.hasUnreadBadge && unreadAdminReplies > 0 && (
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
              onClick={handleOpenOwnerLogoutConfirm}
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
              <span>Owner Portal</span>
              <span>/</span>
              <strong style={{ color: 'var(--erp-text)', fontWeight: 600 }}>{currentBreadcrumb}</strong>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '4px 10px',
                borderRadius: 4,
                background: 'var(--erp-accent-soft)',
                color: 'var(--erp-accent-text)',
                fontSize: 11.5,
                fontWeight: 600,
              }}
            >
              <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--erp-accent)' }} />
              Executive Overview
            </span>
            <button
              type="button"
              className="erp-btn-primary"
              onClick={() => navigate('/owner/sales-quota')}
            >
              Manage Sales Quota
            </button>
          </div>
        </header>

        <main className="erp-content">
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
        activeNotification={ownerNotification}
        onCloseNotification={() => setOwnerNotification(null)}
        permissionFeedback={null}
        onClosePermissionFeedback={() => {}}
      />
    </div>
  );
};

export default OwnerLayout;
