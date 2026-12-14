import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Alert, Box, Button, CircularProgress, Typography } from '@mui/material';
import AuthPageShell from '../../components/auth/AuthPageShell';
import OtpCodeInput from '../../components/auth/OtpCodeInput';
import {
  authNoticeBoxSx,
  authPrimaryButtonSx,
  authSecondaryButtonSx,
} from '../../components/auth/authStyles';

// Customer email verification page matching the unified Navy & Slate auth design
const VerifyEmailPage = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const email = location.state?.email || '';
  const initialEmailSent = location.state?.emailSent;
  const initialWarning = location.state?.emailWarning;

  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const [resending, setResending] = useState(false);

  useEffect(() => {
    if (!email) {
      navigate('/login');
      return;
    }
    if (initialEmailSent === false) {
      setError(
        initialWarning
          ? `We could not send the first verification email (${initialWarning}). Click "Resend Verification Code" below to try again.`
          : 'We could not deliver the verification email automatically. Click "Resend Verification Code" below to try again.'
      );
    }
  }, [email, initialEmailSent, initialWarning, navigate]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((prev) => prev - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const otpComplete = otp.every((digit) => digit !== '');

  const handleVerifyEmailOtp = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');

    const otpDigits = otp.join('');
    if (otpDigits.length < 6) {
      setError('Please enter the full 6-digit verification code.');
      return;
    }

    setLoading(true);
    try {
      const API_URL = import.meta.env.VITE_API_URL || '';
      const res = await axios.post(`${API_URL}/api/auth/verify-otp`, {
        email,
        otp: `REG-${otpDigits}`,
      });

      setSuccess(res.data.message || 'Email verified successfully! Redirecting you to Sign In...');
      setTimeout(() => {
        navigate('/login', {
          state: {
            message: 'Email verified successfully! You can now sign in.',
            email,
          },
        });
      }, 1500);
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.error || 'Verification failed. Please check the 6-digit code and try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleResendVerificationCode = async () => {
    setError('');
    setSuccess('');
    setResending(true);

    try {
      const API_URL = import.meta.env.VITE_API_URL || '';
      const res = await axios.post(`${API_URL}/api/auth/resend-otp`, { email });
      setSuccess(res.data.message || 'A new verification code has been sent to your email.');
      setCooldown(res.data.cooldownRemaining || 60);
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.error || 'Could not resend the verification code. Please check your connection and try again.');
      if (err.response?.data?.cooldownRemaining) {
        setCooldown(err.response.data.cooldownRemaining);
      }
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthPageShell
      promptText="Already verified?"
      actionLabel="Sign in"
      actionTo="/login"
      sheetMaxWidth={480}
    >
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
            Verify your email
          </Typography>
          <Typography
            sx={{
              fontFamily: '"Inter", sans-serif',
              fontSize: '14px',
              lineHeight: '21px',
              color: '#475569',
            }}
          >
            Enter the 6-digit registration code we sent to{' '}
            <Box component="span" sx={{ fontWeight: 700, color: '#0f172a' }}>
              {email}
            </Box>{' '}
            to activate your customer account.
          </Typography>
        </Box>

        {error && (
          <Alert severity="error" sx={{ borderRadius: '8px' }}>
            {error}
          </Alert>
        )}

        {success && (
          <Alert severity="success" sx={{ borderRadius: '8px' }}>
            {success}
          </Alert>
        )}

        <Box
          component="form"
          onSubmit={handleVerifyEmailOtp}
          noValidate
          sx={{ display: 'flex', flexDirection: 'column', gap: '18px' }}
        >
          <OtpCodeInput
            idPrefix="verify-email-otp"
            label="6-Digit Registration Code"
            value={otp}
            onChange={(nextOtp) => {
              setOtp(nextOtp);
              if (error) setError('');
            }}
            stripPrefix="REG"
            helperText="You can paste the full code from your email (ex. 123456 or REG-123456)."
          />

          <Button type="submit" fullWidth disabled={loading || !otpComplete} sx={authPrimaryButtonSx}>
            {loading ? <CircularProgress size={22} color="inherit" /> : 'Verify Email Address'}
          </Button>

          <Button
            type="button"
            fullWidth
            disabled={cooldown > 0 || resending}
            onClick={handleResendVerificationCode}
            sx={authSecondaryButtonSx}
          >
            {resending ? (
              <CircularProgress size={18} color="inherit" />
            ) : cooldown > 0 ? (
              `Resend Verification Code in ${cooldown}s`
            ) : (
              'Resend Verification Code'
            )}
          </Button>
        </Box>

        <Box sx={authNoticeBoxSx}>
          Once verified, you can sign in to save 3D roof configurations, check coil stock, and track your orders.
        </Box>
      </Box>
    </AuthPageShell>
  );
};

export default VerifyEmailPage;
