import React, { createContext, useState, useContext, useEffect, useCallback } from 'react';
import axios from 'axios';
import {
  resolveAuthApiBaseUrl,
  formatAuthRequestError,
  parseJwt,
  getStoredAuthToken
} from '../utils/authApiHelper';

const DEFAULT_AUTH_CONTEXT = {
  user: null,
  token: null,
  login: async () => ({
    success: false,
    error: 'Authentication is still loading. Please try again in a moment.',
  }),
  register: async () => ({
    success: false,
    error: 'Authentication is still loading. Please try again in a moment.',
  }),
  logout: async () => {},
  loading: true,
  updateUser: () => {},
  triggerAccountDeletedNotice: () => {},
};

// Reuse the same context instance during Vite hot reloads so mounted consumers stay connected
const AuthContext =
  import.meta.hot?.data?.AuthContext || createContext(DEFAULT_AUTH_CONTEXT);
if (import.meta.hot) {
  import.meta.hot.data.AuthContext = AuthContext;
}

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const savedUser = localStorage.getItem('appUser');
      if (!savedUser) return null;
      const parsed = JSON.parse(savedUser);
      if (parsed && parsed.role === 'customer' && !parsed.avatarUrl) {
        parsed.avatarUrl = '/default-profile.png';
      }
      return parsed;
    } catch (_e) {
      return null;
    }
  });
  const [token, setToken] = useState(() => getStoredAuthToken());
  const [loading, setLoading] = useState(false);
  const [suspendedModal, setSuspendedModal] = useState(false);
  const [deletedAccountModal, setDeletedAccountModal] = useState({ open: false, message: '' });

  const triggerAccountDeletedNotice = useCallback((message) => {
    setDeletedAccountModal({
      open: true,
      message: message || 'Your account deletion request has been approved by the Administrator. You will now be signed out.'
    });
  }, []);

  const logout = useCallback(async () => {
    try {
      const currentToken = getStoredAuthToken();
      if (currentToken) {
        const API_URL = resolveAuthApiBaseUrl();
        await axios.post(`${API_URL}/api/auth/logout`, {}, {
          headers: { Authorization: `Bearer ${currentToken}` }
        });
      }
    } catch (err) {
      console.error("Logout API failed", err);
    } finally {
      delete axios.defaults.headers.common['Authorization'];
      localStorage.removeItem('appToken');
      localStorage.removeItem('appUser');
      localStorage.removeItem('mega_pacific_cart');
      localStorage.removeItem('lastActivity');
      setToken(null);
      setUser(null);
    }
  }, []);

  useEffect(() => {
    let activityInterval;
    let tokenExpiryTimeout;

    if (token) {
      
      const savedUser = localStorage.getItem('appUser');
      if (savedUser) {
        const parsed = JSON.parse(savedUser);
        if (parsed && parsed.role === 'customer' && !parsed.avatarUrl) {
          parsed.avatarUrl = '/default-profile.png';
        }
        setUser(parsed);
      }
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;

      
      const interceptor = axios.interceptors.response.use(
        (response) => response,
        (error) => {
          if (error.response && error.response.status === 401) {
            logout();
          }
          if (error.response && error.response.status === 403 && error.response.data?.error === 'account_suspended') {
            setSuspendedModal(true);
          }
          if (error.response && error.response.status === 403 && error.response.data?.error === 'account_deleted') {
            triggerAccountDeletedNotice(error.response.data?.message);
          }
          if (error.response && error.response.status === 503 && error.response.data?.error === 'maintenance') {
            window.location.reload();
          }
          return Promise.reject(error);
        }
      );

      const decoded = parseJwt(token);
      if (decoded && decoded.exp) {
        const expiresIn = (decoded.exp * 1000) - Date.now();
        if (expiresIn <= 0) {
          logout();
        } else {
          
          tokenExpiryTimeout = setTimeout(() => {
            logout();
          }, expiresIn);
        }
      }

      // 3. Track inactivity (24 hours = 24 * 60 * 60 * 1000 ms)
      const INACTIVITY_LIMIT = 24 * 60 * 60 * 1000;
      
      if (!localStorage.getItem('lastActivity')) {
        localStorage.setItem('lastActivity', Date.now().toString());
      }

      const updateActivity = () => {
        localStorage.setItem('lastActivity', Date.now().toString());
      };

      let lastUpdate = Date.now();
      const handleActivity = () => {
        const now = Date.now();
        if (now - lastUpdate > 60000) {
          updateActivity();
          lastUpdate = now;
        }
      };

      const events = ['mousemove', 'keydown', 'click', 'scroll', 'touchstart'];
      events.forEach(event => window.addEventListener(event, handleActivity));

      
      activityInterval = setInterval(() => {
        const lastActivity = parseInt(localStorage.getItem('lastActivity') || '0', 10);
        if (Date.now() - lastActivity > INACTIVITY_LIMIT) {
          logout();
        }
      }, 60000);

      setLoading(false);

      return () => {
        axios.interceptors.response.eject(interceptor);
        clearTimeout(tokenExpiryTimeout);
        clearInterval(activityInterval);
        events.forEach(event => window.removeEventListener(event, handleActivity));
      };
    } else {
      delete axios.defaults.headers.common['Authorization'];
      setLoading(false);
    }
  }, [token, logout, triggerAccountDeletedNotice]);

  const login = async (email, password, otp = null, expectedRoles = null) => {
    try {
      const API_URL = resolveAuthApiBaseUrl();
      const response = await axios.post(`${API_URL}/api/auth/login`, { email, password, otp, expectedRoles });

      if (response.data.requiresOtp) {
        return { requiresOtp: true, message: response.data.message };
      }

      const { token, user: loggedInUser } = response.data;
      if (loggedInUser && loggedInUser.role === 'customer' && !loggedInUser.avatarUrl) {
        loggedInUser.avatarUrl = '/default-profile.png';
      }
      
      localStorage.setItem('appToken', token);
      localStorage.setItem('appUser', JSON.stringify(loggedInUser));
      localStorage.setItem('lastActivity', Date.now().toString());
      
      setToken(token);
      setUser(loggedInUser);
      return { success: true, user: loggedInUser };
    } catch (error) {
      const friendlyError = formatAuthRequestError(error, 'Unable to sign in right now. Please try again.');
      console.error('Login error:', friendlyError);
      return { 
        success: false, 
        error: friendlyError,
        email: error.response?.data?.email || null
      };
    }
  };

  const register = async (name, email, password, contactNumber, address, city, province, zipCode) => {
    try {
      const API_URL = resolveAuthApiBaseUrl();
      const response = await axios.post(`${API_URL}/api/auth/register`, { 
        name, 
        email, 
        password,
        contactNumber,
        address,
        city,
        province,
        zipCode,
        role: 'customer'
      });
      return { 
        success: true, 
        userId: response.data.userId, 
        email: response.data.email,
        isRestoration: response.data.isRestoration,
        message: response.data.message,
        emailSent: response.data.emailSent,
        emailWarning: response.data.emailWarning
      };
    } catch (error) {
      const friendlyError = formatAuthRequestError(error, 'Unable to complete registration right now. Please try again.');
      console.error('Registration error:', friendlyError);
      return { success: false, error: friendlyError };
    }
  };

  const updateUser = useCallback((updatedFields) => {
    setUser((prev) => {
      if (!prev) return prev;
      const updated = { ...prev, ...updatedFields };
      if (updated.role === 'customer' && !updated.avatarUrl) {
        updated.avatarUrl = '/default-profile.png';
      }
      localStorage.setItem('appUser', JSON.stringify(updated));
      return updated;
    });
  }, []);

  return (
    <AuthContext.Provider value={{ user, token, login, register, logout, loading, updateUser, triggerAccountDeletedNotice }}>
      {children}
      {deletedAccountModal.open && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 9999, background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1.5rem' }}>
          <div style={{ background: 'var(--bg-secondary, #1a1a1a)', border: '1px solid var(--border, #333)', borderRadius: 20, width: '100%', maxWidth: 420, padding: '2rem', textAlign: 'center', boxShadow: '0 32px 80px rgba(0,0,0,0.7)', fontFamily: 'system-ui, sans-serif' }}>
            <div style={{ width: 60, height: 60, borderRadius: '50%', background: 'rgba(239,68,68,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.25rem', color: '#ef4444' }}>
              <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>
            </div>
            <h3 style={{ margin: '0 0 0.5rem', fontWeight: 700, color: '#fff', fontSize: '1.25rem' }}>
              Account Deleted
            </h3>
            <p style={{ margin: '0 0 1.5rem', fontSize: '0.9rem', color: '#9ca3af', lineHeight: 1.55 }}>
              {deletedAccountModal.message}
            </p>
            <button
              type="button"
              onClick={() => {
                setDeletedAccountModal({ open: false, message: '' });
                logout();
                window.location.replace('/login');
              }}
              style={{ background: '#dc2626', color: '#fff', border: 'none', padding: '0.75rem 2rem', borderRadius: 10, fontSize: '0.9rem', fontWeight: 700, cursor: 'pointer', width: '100%' }}
            >
              Return to Sign In
            </button>
          </div>
        </div>
      )}
      {suspendedModal && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 9999, background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1.5rem' }}>
          <div style={{ background: 'var(--bg-secondary, #1a1a1a)', border: '1px solid var(--border, #333)', borderRadius: 20, width: '100%', maxWidth: 400, padding: '2rem', textAlign: 'center', boxShadow: '0 32px 80px rgba(0,0,0,0.7)', fontFamily: 'system-ui, sans-serif' }}>
            <div style={{ width: 60, height: 60, borderRadius: '50%', background: 'rgba(239,68,68,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.5rem', color: '#ef4444' }}>
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"></line></svg>
            </div>
            <h3 style={{ margin: '0 0 0.5rem', fontWeight: 700, color: '#fff', fontSize: '1.25rem' }}>
              Account Disabled
            </h3>
            <p style={{ margin: '0 0 1.5rem', fontSize: '0.9rem', color: '#9ca3af', lineHeight: 1.5 }}>
              Your account has been disabled by the administrator. You will be logged out.
            </p>
            <button 
              onClick={() => {
                setSuspendedModal(false);
                const role = user?.role;
                let redirectUrl = '/login';
                if (['admin', 'sales', 'finance', 'logistic', 'owner'].includes(role)) {
                  redirectUrl = '/staff/login';
                } else if (role === 'superadmin' || role === 'super_admin') {
                  redirectUrl = '/superadmin-0megapacific/login';
                }
                
                logout();
                window.location.replace(redirectUrl);
              }}
              style={{ background: '#ef4444', color: '#fff', border: 'none', padding: '0.75rem 2rem', borderRadius: 10, fontSize: '0.9rem', fontWeight: 600, cursor: 'pointer', width: '100%' }}
            >
              OK
            </button>
          </div>
        </div>
      )}
    </AuthContext.Provider>
  );
};

// Always return a valid auth context object so consumers never crash while destructuring
export const useAuth = () => useContext(AuthContext) ?? DEFAULT_AUTH_CONTEXT;
