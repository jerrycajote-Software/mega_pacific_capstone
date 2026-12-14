import React, { useEffect, useState } from 'react';
import { useNavigate, Link as RouterLink, useLocation } from 'react-router-dom';
import { Alert, Box, Button, CircularProgress, Link, Typography } from '@mui/material';
import { useAuth } from '../../context/AuthContext';
import { validateRealisticEmail } from '../../utils/emailValidator';
import AuthPageShell from '../../components/auth/AuthPageShell';
import AuthTextField from '../../components/auth/AuthTextField';
import { authNoticeBoxSx, authPrimaryButtonSx } from '../../components/auth/authStyles';

// Customer sign-in page matching the approved centered light Figma design
const CustomerLoginPage = () => {
  const { login, logout, token, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState(() => location.state?.email || '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState(() => location.state?.message || '');
  const [requiresOtp, setRequiresOtp] = useState(false);
  const [otp, setOtp] = useState('');

  useEffect(() => {
    if (token && user?.role === 'customer') {
      navigate('/dashboard', { replace: true });
    }
  }, [token, user, navigate]);

  useEffect(() => {
    if (location.state?.message || location.state?.email) {
      window.history.replaceState({}, document.title);
    }
  }, [location]);

  if (token && user?.role === 'customer') {
    return null;
  }

  const handleCustomerLogin = async (event) => {
    event.preventDefault();
    setError('');
    setSuccessMessage('');

    if (!email && !password) {
      setError('Please type your email address and password to sign in.');
      return;
    }
    if (!email) {
      setError('Please type your email address.');
      return;
    }
    const emailCheck = validateRealisticEmail(email.trim());
    if (!emailCheck.isValid) {
      setError(emailCheck.error);
      return;
    }
    if (!password) {
      setError('Please type your password.');
      return;
    }
    if (requiresOtp && otp.replace(/\D/g, '').length !== 6) {
      setError('Please enter the full 6-digit login code from your email.');
      return;
    }

    setLoading(true);
    const cleanOtp = requiresOtp && otp ? `LOG-${otp.replace(/\D/g, '')}` : null;
    const result = await login(email, password, cleanOtp, ['customer']);

    if (result.requiresOtp) {
      setRequiresOtp(true);
      setSuccessMessage(result.message || 'We sent a 6-digit login code to your email.');
    } else if (result.success) {
      if (result.user?.role !== 'customer') {
        logout();
        setError('Staff accounts cannot use the customer portal. Please use the staff login page.');
        setLoading(false);
        return;
      }
      navigate('/dashboard', { replace: true });
    } else if (result.error === 'Email not verified' && result.email) {
      navigate('/verify-email', { state: { email: result.email } });
    } else {
      setError(result.error);
    }
    setLoading(false);
  };

  return (
    <AuthPageShell
      promptText="New to Mega Pacific?"
      actionLabel="Create an account"
      actionTo="/register"
      sheetMaxWidth={460}
    >
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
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
            Sign in to your account
          </Typography>
          <Typography sx={{ fontFamily: '"Inter", sans-serif', fontSize: '14px', lineHeight: '21px', color: '#475569' }}>
            Access your saved 3D roof configurations, order progress, and official payment receipts.
          </Typography>
        </Box>

        {successMessage && <Alert severity="success" sx={{ borderRadius: '8px' }}>{successMessage}</Alert>}
        {error && <Alert severity="error" sx={{ borderRadius: '8px' }}>{error}</Alert>}

        <Box component="form" onSubmit={handleCustomerLogin} noValidate sx={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          <AuthTextField
            id="customer-login-email"
            label="Email Address"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="name@example.com"
            slotProps={{ htmlInput: { autoComplete: 'email', inputMode: 'email', autoCapitalize: 'none', spellCheck: false } }}
          />

          <Box sx={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <AuthTextField
              id="customer-login-password"
              label="Password"
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              isTextVisible={showPassword}
              onToggleVisibility={() => setShowPassword((previous) => !previous)}
              slotProps={{ htmlInput: { autoComplete: 'current-password' } }}
              sx={{ '& input::-ms-reveal, & input::-ms-clear': { display: 'none' } }}
            />
            <Box sx={{ textAlign: 'right' }}>
              <Link
                component={RouterLink}
                to="/forgot-password"
                underline="hover"
                sx={{ fontFamily: '"Inter", sans-serif', fontWeight: 600, fontSize: '13px', color: '#1e3a8a' }}
              >
                Forgot your password?
              </Link>
            </Box>
          </Box>

          {requiresOtp && (
            <AuthTextField
              id="customer-login-otp"
              label="6-Digit Login Code"
              value={otp}
              onChange={(event) => setOtp(event.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="123456"
              helperText="Enter the 6-digit login code we sent to your email."
              slotProps={{
                htmlInput: {
                  inputMode: 'numeric',
                  pattern: '[0-9]{6}',
                  maxLength: 6,
                  autoComplete: 'one-time-code',
                  style: { letterSpacing: '0.15em', textAlign: 'center', fontWeight: 700 },
                },
              }}
            />
          )}

          <Button type="submit" fullWidth disabled={loading} sx={authPrimaryButtonSx}>
            {loading ? (
              <CircularProgress size={22} color="inherit" />
            ) : requiresOtp ? (
              'Verify Code and Sign In'
            ) : (
              'Sign In to Customer Portal'
            )}
          </Button>
        </Box>

        <Box sx={authNoticeBoxSx}>
          Protected by email verification. When signing in from a new browser session, a 6-digit login code may be sent to your email.
        </Box>
      </Box>
    </AuthPageShell>
  );
};

export default CustomerLoginPage;
