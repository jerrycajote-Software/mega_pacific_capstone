import React, { Suspense } from 'react';
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import { parseJwt } from './utils/authApiHelper';
import axios from 'axios';
import MaintenancePage from './pages/MaintenancePage';
import { createAppSocket } from './utils/socketClient';
import { getDashboardForRole, LOGIN_ROUTES } from './hooks/usePreventBackToLogin';

import AdminLayout from './layouts/AdminLayout';
import CustomerLayout from './layouts/CustomerLayout';
import SalesLayout from './layouts/SalesLayout';
import FinanceLayout from './layouts/FinanceLayout';
import LogisticLayout from './layouts/LogisticLayout';
import OwnerLayout from './layouts/OwnerLayout';

import StaffPortalLogin from './components/StaffPortalLogin';
import StaffForgotPasswordPage from './pages/staff/StaffForgotPasswordPage';
import StaffResetPasswordPage from './pages/staff/StaffResetPasswordPage';
import OwnerDashboardPage from './pages/owner/DashboardPage';
import OwnerExpensesPage from './pages/owner/ExpensesPage';
import OwnerSalesQuotaPage from './pages/owner/SalesQuotaPage';

import AdminDashboardPage from './pages/admin/DashboardPage';
import UserManagement from './pages/admin/UserManagement';
import StaffManagement from './pages/admin/StaffManagement';
import AdminSettingsPage from './pages/admin/SettingsPage';
import AdminErrorReportsPage from './pages/admin/ErrorReportsPage';
import AdminStaffMessagesPage from './pages/admin/StaffMessagesPage';
import StaffAdminChatPage from './pages/shared/StaffAdminChatPage';
import GlobalErrorAlertHost from './components/GlobalErrorAlertHost';


import SalesDashboard from './pages/sales/DashboardPage';
import SalesOrders from './pages/sales/OrderManagement';
import SalesPreOrderProducts from './pages/sales/PreOrderProductsPage';
import SalesCustomerService from './pages/sales/CustomerService';
import SalesReviews from './pages/sales/ReviewManagement';
import SalesTargetPage from './pages/sales/SalesTargetPage';

import FinanceDashboardPage from './pages/finance/FinanceDashboardPage';
import FinanceExpensesPage from './pages/finance/ExpensesPage';
import FinancePaymentsPage from './pages/finance/PaymentsPage';
import FinanceRefundsPage from './pages/finance/RefundsPage';
import FinanceReportsPage from './pages/finance/ReportsPage';

import LogisticDashboardPage from './pages/logistic/LogisticDashboardPage';
import LogisticDeliveriesPage from './pages/logistic/DeliveriesPage';
import LogisticProductsPage from './pages/logistic/ProductsPage';

import SuperAdminLoginPage from './pages/superadmin/LoginPage';
import SuperAdminDashboardPage from './pages/superadmin/DashboardPage';


import RegisterPage from './pages/customer/RegisterPage';
import CustomerLoginPage from './pages/customer/LoginPage';
import VerifyEmailPage from './pages/customer/VerifyEmailPage';
import ForgotPasswordPage from './pages/customer/ForgotPasswordPage';
import ResetPasswordPage from './pages/customer/ResetPasswordPage';
import CustomerDashboardPage from './pages/customer/DashboardPage';
import ProductDetails from './pages/customer/ProductDetails';
import Checkout from './pages/customer/Checkout';
import OrderDetails from './pages/customer/OrderDetails';
import OrdersPage from './pages/customer/OrdersPage';
import ProfilePage from './pages/customer/ProfilePage';
import TermsAndConditionsPage from './pages/customer/TermsAndConditionsPage';

const RoofStudio3DPage = React.lazy(() => import('./pages/customer/RoofStudio3DPage'));



const ProtectedRoute = ({ children, redirectTo = "/login", requiredRole }) => {
  const { token, user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-blue-500/20 border-t-blue-500 rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!token) {
    return <Navigate to={redirectTo} replace />;
  }

  let role = user?.role;
  if (!role && token) {
    const decoded = parseJwt(token);
    role = decoded?.role;
  }

  if (requiredRole) {
    const isSuperAdminMatch = (requiredRole === 'superadmin' || requiredRole === 'admin') && (role === 'superadmin' || role === 'super_admin');
    if (role !== requiredRole && !isSuperAdminMatch) {
      return <Navigate to={getDashboardForRole(role)} replace />;
    }
  }

  return children;
};

const GuestRoute = ({ children }) => {
  const { token, user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-blue-500/20 border-t-blue-500 rounded-full animate-spin"></div>
      </div>
    );
  }

  if (token) {
    let role = user?.role;
    if (!role && token) {
      const decoded = parseJwt(token);
      role = decoded?.role;
    }
    return <Navigate to={getDashboardForRole(role)} replace />;
  }

  return children;
};

const App = () => {
  const { user, token, loading: authLoading } = useAuth();
  const [systemStatuses, setSystemStatuses] = React.useState({
    admin_portal_status: 'online',
    sales_portal_status: 'online',
    customer_portal_status: 'online'
  });
  const [systemLoading, setSystemLoading] = React.useState(true);

  React.useEffect(() => {
    const fetchSystemStatus = async () => {
      try {
        const API_URL = import.meta.env.VITE_API_URL || '';
        const res = await axios.get(`${API_URL}/api/system/status`);
        if (res.data.success) {
          setSystemStatuses(res.data.data);
        }
      } catch {
        console.error("Could not fetch system statuses");
      } finally {
        setSystemLoading(false);
      }
    };
    fetchSystemStatus();
  }, []);

  React.useEffect(() => {
    const socket = createAppSocket(user);
    socket.on("system_status_updated", (data) => {
      setSystemStatuses((prev) => ({
        ...prev,
        [data.key]: data.value
      }));
    });

    return () => {
      socket.disconnect();
    };
  }, [token, user?.id]);

  const navigate = useNavigate();

  React.useEffect(() => {
    if (!token) return;

    const checkAndRedirectLoginRoute = () => {
      const currentPath = window.location.pathname;
      if (LOGIN_ROUTES.includes(currentPath)) {
        let role = user?.role;
        if (!role && token) {
          const decoded = parseJwt(token);
          role = decoded?.role;
        }
        navigate(getDashboardForRole(role), { replace: true });
      }
    };

    checkAndRedirectLoginRoute();

    const handlePopState = () => {
      checkAndRedirectLoginRoute();
    };

    const handlePageShow = (e) => {
      if (e.persisted) {
        checkAndRedirectLoginRoute();
      }
    };

    window.addEventListener('popstate', handlePopState);
    window.addEventListener('pageshow', handlePageShow);
    return () => {
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('pageshow', handlePageShow);
    };
  }, [token, user?.role, navigate]);

  if (authLoading || systemLoading) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-blue-500/20 border-t-blue-500 rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <>
      <GlobalErrorAlertHost />
      <Routes>
       
        <Route path="/register" element={
          systemStatuses.customer_portal_status === 'offline' ? <MaintenancePage /> : <GuestRoute><RegisterPage /></GuestRoute>
        } />
        <Route path="/login" element={
          systemStatuses.customer_portal_status === 'offline' ? <MaintenancePage /> : <GuestRoute><CustomerLoginPage /></GuestRoute>
        } />
        <Route path="/verify-email" element={<GuestRoute><VerifyEmailPage /></GuestRoute>} />
        <Route path="/forgot-password" element={<GuestRoute><ForgotPasswordPage /></GuestRoute>} />
        <Route path="/reset-password" element={<GuestRoute><ResetPasswordPage /></GuestRoute>} />

      
        <Route path="/" element={
          systemStatuses.customer_portal_status === 'offline' ? <MaintenancePage /> : (
            <ProtectedRoute redirectTo="/login" requiredRole="customer">
              <CustomerLayout />
            </ProtectedRoute>
          )
        }>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<CustomerDashboardPage showHero={true} />} />
          <Route path="products" element={<CustomerDashboardPage showHero={false} />} />
          <Route path="3d-customization" element={
            <Suspense fallback={
              <div className="fixed inset-0 z-[1300] bg-[#0b1120] flex flex-col items-center justify-center gap-3 text-slate-200">
                <div className="w-11 h-11 border-4 border-green-500/20 border-t-green-500 rounded-full animate-spin"></div>
                <p className="text-sm font-bold tracking-wide">Loading 3D Customization...</p>
              </div>
            }>
              <RoofStudio3DPage />
            </Suspense>
          } />
          <Route path="3d-studio" element={<Navigate to="/3d-customization" replace />} />
          <Route path="product/:id" element={<ProductDetails />} />
          <Route path="checkout" element={<Checkout />} />
          <Route path="orders" element={<OrdersPage />} />
          <Route path="order/:id" element={<OrderDetails />} />
          <Route path="profile" element={<ProfilePage />} />
          <Route path="terms" element={<TermsAndConditionsPage defaultTab="terms" />} />
          <Route path="privacy" element={<TermsAndConditionsPage defaultTab="privacy" />} />
        </Route>



       
        {/* Unified Business Portal login and password recovery routes */}
        <Route path="/staff/login" element={<GuestRoute><StaffPortalLogin /></GuestRoute>} />
        <Route path="/staff/forgot-password" element={<GuestRoute><StaffForgotPasswordPage /></GuestRoute>} />
        <Route path="/staff/reset-password" element={<GuestRoute><StaffResetPasswordPage /></GuestRoute>} />

        {/* Legacy business portal login URLs redirect to the unified Business Portal login */}
        <Route path="/admin-1megapacific/login" element={<Navigate to="/staff/login" replace />} />
        <Route path="/owner-1megapacific/login" element={<Navigate to="/staff/login" replace />} />
        <Route path="/sales-1megapacific/login" element={<Navigate to="/staff/login" replace />} />
        <Route path="/finance-1megapacific/login" element={<Navigate to="/staff/login" replace />} />
        <Route path="/logistic-1megapacific/login" element={<Navigate to="/staff/login" replace />} />
        <Route path="/admin/login" element={<Navigate to="/staff/login" replace />} />
        <Route path="/owner/login" element={<Navigate to="/staff/login" replace />} />
        <Route path="/sales/login" element={<Navigate to="/staff/login" replace />} />
        <Route path="/finance/login" element={<Navigate to="/staff/login" replace />} />
        <Route path="/logistic/login" element={<Navigate to="/staff/login" replace />} />

        <Route path="/owner" element={
          <ProtectedRoute redirectTo="/staff/login" requiredRole="owner">
            <OwnerLayout />
          </ProtectedRoute>
        }>
          <Route index element={<Navigate to="/owner/dashboard" replace />} />
          <Route path="dashboard" element={<OwnerDashboardPage />} />
          <Route path="expenses" element={<OwnerExpensesPage />} />
          <Route path="sales-quota" element={<OwnerSalesQuotaPage />} />
          <Route path="admin-support" element={<StaffAdminChatPage />} />
        </Route>

        <Route path="/admin" element={
          systemStatuses.admin_portal_status === 'offline' ? <MaintenancePage /> : (
            <ProtectedRoute redirectTo="/staff/login" requiredRole="admin">
              <AdminLayout />
            </ProtectedRoute>
          )
        }>
          <Route index element={<Navigate to="/admin/dashboard" replace />} />
          <Route path="dashboard" element={<AdminDashboardPage />} />
          <Route path="users" element={<UserManagement />} />
          <Route path="accounts" element={<StaffManagement />} />
          <Route path="staff-messages" element={<AdminStaffMessagesPage />} />
          <Route path="error-reports" element={<AdminErrorReportsPage />} />
          <Route path="settings" element={<AdminSettingsPage />} />
        </Route>

        {/* Legacy route alias redirecting employee URLs to the unified Business Portal login and Sales portal */}
        <Route path="/employee/login" element={<Navigate to="/staff/login" replace />} />
        <Route path="/employee/*" element={<Navigate to="/sales" replace />} />

        <Route path="/sales" element={
          systemStatuses.sales_portal_status === 'offline' ? <MaintenancePage /> : (
            <ProtectedRoute redirectTo="/staff/login" requiredRole="sales">
              <SalesLayout />
            </ProtectedRoute>
          )
        }>
          <Route index element={<Navigate to="/sales/dashboard" replace />} />
          <Route path="dashboard" element={<SalesDashboard />} />
          <Route path="pre-order-products" element={<SalesPreOrderProducts />} />
          <Route path="orders" element={<SalesOrders />} />
          <Route path="recent-orders" element={<Navigate to="/sales/orders" replace />} />
          <Route path="inventory" element={<Navigate to="/sales/pre-order-products" replace />} />
          <Route path="reviews" element={<SalesReviews />} />
          <Route path="customer-service" element={<SalesCustomerService />} />
          <Route path="sales-target" element={<SalesTargetPage />} />
          <Route path="admin-support" element={<StaffAdminChatPage />} />
        </Route>

        <Route path="/finance" element={
          <ProtectedRoute redirectTo="/staff/login" requiredRole="finance">
            <FinanceLayout />
          </ProtectedRoute>
        }>
          <Route index element={<Navigate to="/finance/dashboard" replace />} />
          <Route path="dashboard" element={<FinanceDashboardPage />} />
          <Route path="expenses" element={<FinanceExpensesPage />} />
          <Route path="payments" element={<FinancePaymentsPage />} />
          <Route path="refunds" element={<FinanceRefundsPage />} />
          <Route path="reports" element={<FinanceReportsPage />} />
          <Route path="admin-support" element={<StaffAdminChatPage />} />
        </Route>

        <Route path="/logistic" element={
          <ProtectedRoute redirectTo="/staff/login" requiredRole="logistic">
            <LogisticLayout />
          </ProtectedRoute>
        }>
          <Route index element={<Navigate to="/logistic/dashboard" replace />} />
          <Route path="dashboard" element={<LogisticDashboardPage />} />
          <Route path="deliveries" element={<LogisticDeliveriesPage />} />
          <Route path="products" element={<LogisticProductsPage />} />
          <Route path="admin-support" element={<StaffAdminChatPage />} />
        </Route>

        <Route path="/superadmin-0megapacific/login" element={<GuestRoute><SuperAdminLoginPage /></GuestRoute>} />
        <Route path="/superadmin/dashboard" element={
          <ProtectedRoute redirectTo="/superadmin-0megapacific/login" requiredRole="superadmin">
            <SuperAdminDashboardPage />
          </ProtectedRoute>
        } />
        <Route path="/superadmin" element={<Navigate to="/superadmin/dashboard" replace />} />
       
        <Route path="*" element={<div className="min-h-screen flex items-center justify-center bg-[#0a0a0a] text-white">404 - Page Not Found</div>} />
      </Routes>
    </>
  );
};

export default App;
