import React, { useEffect, useState } from 'react';
import { Link as RouterLink, useLocation, useNavigate } from 'react-router-dom';
import { Alert, Box, Button, CircularProgress, Link, Typography } from '@mui/material';
import { useAuth } from '../context/AuthContext';
import { getDashboardForRole } from '../hooks/usePreventBackToLogin';
import { validateRealisticEmail } from '../utils/emailValidator';
import StaffAuthShell from './auth/StaffAuthShell';
import AuthTextField from './auth/AuthTextField';
import OtpCodeInput from './auth/OtpCodeInput';
import {
  authPrimaryButtonSx,
  authSecondaryButtonSx,
} from './auth/authStyles';

const BUSINESS_ROLES = ['sales', 'finance', 'logistic', 'owner', 'admin'];

// Unified login view for Sales, Finance, Logistic, Owner, and Admin accounts with automatic role routing
const StaffPortalLogin = () => {
  const { login, logout, token, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState(() => location.state?.email || '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [requiresOtp, setRequiresOtp] = useState(false);
  const [otpDigits, setOtpDigits] = useState(['', '', '', '', '', '']);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState(() => location.state?.message || '');
  const [loading, setLoading] = useState(false);

  const isBusinessUser = BUSINESS_ROLES.includes(user?.role);

  useEffect(() => {
    if (token && isBusinessUser) {
      navigate(getDashboardForRole(user.role), { replace: true });
    }
  }, [token, isBusinessUser, user?.role, navigate]);

  useEffect(() => {
    if (location.state?.message || location.state?.email) {
      window.history.replaceState({}, document.title);
    }
  }, [location]);

  if (token && isBusinessUser) {
    return null;
  }

  const handleStaffPortalLogin = async (event) => {
    event.preventDefault();
    setError('');
    setSuccessMessage('');

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setError('Please enter both your staff email address and password.');
      return;
    }

    const emailCheck = validateRealisticEmail(trimmedEmail);
    if (!emailCheck.isValid) {
      setError(emailCheck.error);
      return;
    }

    let cleanOtp = null;
    if (requiresOtp) {
      const joinedOtp = otpDigits.join('');
      if (joinedOtp.length !== 6) {
        setError('Please enter the full 6-digit login verification code.');
        return;
      }
      cleanOtp = `LOG-${joinedOtp}`;
    }

    setLoading(true);
    const result = await login(trimmedEmail, password, cleanOtp, BUSINESS_ROLES);

    if (result.requiresOtp) {
      setRequiresOtp(true);
      setOtpDigits(['', '', '', '', '', '']);
      setSuccessMessage(result.message || 'Verification code sent to your email.');
    } else if (result.success) {
      const userRole = result.user?.role;
      if (BUSINESS_ROLES.includes(userRole)) {
        navigate(getDashboardForRole(userRole), { replace: true });
      } else {
        logout();
        setError('This account does not have access to the Business Portal.');
      }
    } else {
      setError(result.error || 'Invalid email or password. Please check your credentials and try again.');
    }

    setLoading(false);
  };

  const handleReturnToCredentials = () => {
    setRequiresOtp(false);
    setOtpDigits(['', '', '', '', '', '']);
    setError('');
    setSuccessMessage('');
  };

  return (
    <StaffAuthShell>
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <Typography
            component="h1"
            sx={{
              fontFamily: '"Montserrat", sans-serif',
              fontWeight: 800,
              fontSize: { xs: '1.5rem', sm: '26px' },
              lineHeight: '34px',
              letterSpacing: '-0.6px',
              color: '#0f172a',
            }}
          >
            {requiresOtp ? 'Verify new device sign-in' : 'Sign in to Business Portal'}
          </Typography>
          <Typography
            sx={{
              fontFamily: '"Inter", sans-serif',
              fontSize: '14px',
              lineHeight: '21px',
              color: '#475569',
            }}
          >
            {requiresOtp ? (
              <>
                We noticed another active session on your account. Enter the 6-digit code sent to{' '}
                <Box component="span" sx={{ fontWeight: 700, color: '#0f172a' }}>
                  {email.trim()}
                </Box>
                .
              </>
            ) : (
              'Enter your staff email and password to continue.'
            )}
          </Typography>
        </Box>

        {successMessage && (
          <Alert severity="success" sx={{ borderRadius: '8px' }}>
            {successMessage}
          </Alert>
        )}

        {error && (
          <Alert severity="error" sx={{ borderRadius: '8px' }}>
            {error}
          </Alert>
        )}

        <Box
          component="form"
          onSubmit={handleStaffPortalLogin}
          noValidate
          sx={{ display: 'flex', flexDirection: 'column', gap: '18px' }}
        >
          {!requiresOtp ? (
            <>
              <AuthTextField
                id="staff-login-email"
                label="Staff Email Address"
                type="email"
                required
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  if (error) setError('');
                }}
                placeholder="ex. sales.staff@megapacific.ph"
                slotProps={{
                  htmlInput: {
                    autoComplete: 'email',
                    inputMode: 'email',
                    autoCapitalize: 'none',
                    spellCheck: false,
                  },
                }}
              />

              <Box sx={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <AuthTextField
                  id="staff-login-password"
                  label="Password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value);
                    if (error) setError('');
                  }}
                  isTextVisible={showPassword}
                  onToggleVisibility={() => setShowPassword((prev) => !prev)}
                  placeholder="Enter your password"
                  slotProps={{ htmlInput: { autoComplete: 'current-password' } }}
                  sx={{ '& input::-ms-reveal, & input::-ms-clear': { display: 'none' } }}
                />
                <Box sx={{ textAlign: 'right' }}>
                  <Link
                    component={RouterLink}
                    to="/staff/forgot-password"
                    state={email.trim() ? { email: email.trim() } : undefined}
                    underline="none"
                    sx={{
                      fontFamily: '"Inter", sans-serif',
                      fontWeight: 600,
                      fontSize: '13px',
                      color: '#1e3a8a',
                      '&:hover': { color: '#172554' },
                    }}
                  >
                    Forgot your password?
                  </Link>
                </Box>
              </Box>
            </>
          ) : (
            <OtpCodeInput
              idPrefix="staff-login-otp"
              label="6-Digit Login Code"
              value={otpDigits}
              onChange={(nextDigits) => {
                setOtpDigits(nextDigits);
                if (error) setError('');
              }}
              stripPrefix="LOG"
            />
          )}

          <Button type="submit" fullWidth disabled={loading} sx={authPrimaryButtonSx}>
            {loading ? (
              <CircularProgress size={22} color="inherit" />
            ) : requiresOtp ? (
              'Verify Code & Sign In'
            ) : (
              'Sign In'
            )}
          </Button>

          {requiresOtp && (
            <Button
              type="button"
              fullWidth
              onClick={handleReturnToCredentials}
              sx={authSecondaryButtonSx}
            >
              Back to Sign In
            </Button>
          )}
        </Box>
      </Box>
    </StaffAuthShell>
  );
};

export default StaffPortalLogin;
