import React, { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import axios from 'axios';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  Typography,
} from '@mui/material';
import StaffAuthShell from '../../components/auth/StaffAuthShell';
import AuthTextField from '../../components/auth/AuthTextField';
import OtpCodeInput from '../../components/auth/OtpCodeInput';
import PasswordStrengthPanel from '../../components/auth/PasswordStrengthPanel';
import {
  authNoticeBoxSx,
  authPrimaryButtonSx,
  authSecondaryButtonSx,
} from '../../components/auth/authStyles';
import { CustomCheckCircleIcon } from '../../components/icons';
import { getPasswordChecks, getStrengthDetails } from '../../hooks/useRegistrationForm';
import { validateRealisticEmail } from '../../utils/emailValidator';
import { formatAuthRequestError, resolveAuthApiBaseUrl } from '../../utils/authApiHelper';

// Password reset confirmation page for the 5 business roles
const StaffResetPasswordPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const email = (location.state?.email || '').trim();

  useEffect(() => {
    if (!email || !validateRealisticEmail(email).isValid) {
      navigate('/staff/forgot-password', { replace: true });
    }
  }, [email, navigate]);

  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [error, setError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [successDialogOpen, setSuccessDialogOpen] = useState(false);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((prev) => prev - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const passwordChecks = useMemo(() => getPasswordChecks(newPassword), [newPassword]);
  const allPasswordChecksPassed = Object.values(passwordChecks).every(Boolean);
  const strengthDetails = useMemo(
    () => getStrengthDetails(Object.values(passwordChecks).filter(Boolean).length),
    [passwordChecks]
  );

  const otpComplete = otp.every((digit) => digit !== '');
  const canSubmit = otpComplete && allPasswordChecksPassed && newPassword === confirmPassword;

  const handleConfirmStaffPasswordReset = async (event) => {
    event.preventDefault();
    setError('');
    setStatusMessage('');

    const otpDigits = otp.join('');
    if (otpDigits.length < 6) {
      setError('Please enter the full 6-digit reset code.');
      return;
    }
    if (!allPasswordChecksPassed) {
      setError('Your new password does not meet all the requirements below.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const apiBaseUrl = resolveAuthApiBaseUrl();
      await axios.post(`${apiBaseUrl}/api/auth/reset-password`, {
        email,
        otp: otpDigits,
        newPassword,
        portalScope: 'staff',
      });
      setSuccessDialogOpen(true);
    } catch (err) {
      setError(
        formatAuthRequestError(
          err,
          'Could not reset your password. Please check the code and try again.'
        )
      );
    } finally {
      setLoading(false);
    }
  };

  const handleResendStaffResetCode = async () => {
    if (!email || cooldown > 0 || resending) return;
    setError('');
    setStatusMessage('');
    setResending(true);
    try {
      const apiBaseUrl = resolveAuthApiBaseUrl();
      await axios.post(`${apiBaseUrl}/api/auth/forgot-password`, {
        email,
        portalScope: 'staff',
      });
      setStatusMessage(`A new 6-digit verification code was sent to ${email}.`);
      setCooldown(60);
    } catch (err) {
      setError(
        formatAuthRequestError(
          err,
          'Could not send a new verification code. Please try again.'
        )
      );
    } finally {
      setResending(false);
    }
  };

  const handleContinueToStaffLogin = () => {
    setSuccessDialogOpen(false);
    navigate('/staff/login', {
      state: {
        email,
        message: 'Password updated and previous device sessions signed out. You can now sign in with your new password.',
      },
    });
  };

  const handleUseAnotherStaffEmail = () => {
    navigate('/staff/forgot-password');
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
            Create a new password
          </Typography>
          <Typography
            sx={{
              fontFamily: '"Inter", sans-serif',
              fontSize: '14px',
              lineHeight: '21px',
              color: '#475569',
            }}
          >
            Enter the 6-digit code sent to{' '}
            <Box component="span" sx={{ fontWeight: 700, color: '#0f172a' }}>
              {email}
            </Box>{' '}
            and set a new password.
          </Typography>
        </Box>

        {statusMessage && (
          <Alert severity="success" sx={{ borderRadius: '8px' }}>
            {statusMessage}
          </Alert>
        )}
        {error && (
          <Alert severity="error" sx={{ borderRadius: '8px' }}>
            {error}
          </Alert>
        )}

        <Box
          component="form"
          onSubmit={handleConfirmStaffPasswordReset}
          noValidate
          sx={{ display: 'flex', flexDirection: 'column', gap: '18px' }}
        >
          <OtpCodeInput
            idPrefix="staff-reset-otp"
            label="6-Digit Reset Code"
            value={otp}
            onChange={(nextOtp) => {
              setOtp(nextOtp);
              if (error) setError('');
            }}
            stripPrefix="RST"
          />

          <AuthTextField
            id="staff-reset-new-password"
            label="New Password"
            type={showPassword ? 'text' : 'password'}
            required
            value={newPassword}
            onChange={(event) => {
              setNewPassword(event.target.value);
              if (error) setError('');
            }}
            isTextVisible={showPassword}
            onToggleVisibility={() => setShowPassword((prev) => !prev)}
            placeholder="Create a strong password"
            slotProps={{ htmlInput: { autoComplete: 'new-password' } }}
            sx={{ '& input::-ms-reveal, & input::-ms-clear': { display: 'none' } }}
          />

          <PasswordStrengthPanel
            passwordChecks={passwordChecks}
            strengthDetails={strengthDetails}
            password={newPassword}
            confirmPassword={confirmPassword}
          />

          <AuthTextField
            id="staff-reset-confirm-password"
            label="Confirm New Password"
            type={showConfirmPassword ? 'text' : 'password'}
            required
            value={confirmPassword}
            onChange={(event) => {
              setConfirmPassword(event.target.value);
              if (error) setError('');
            }}
            isTextVisible={showConfirmPassword}
            onToggleVisibility={() => setShowConfirmPassword((prev) => !prev)}
            error={
              confirmPassword && newPassword !== confirmPassword
                ? 'Passwords do not match.'
                : ''
            }
            placeholder="Re-enter your new password"
            slotProps={{ htmlInput: { autoComplete: 'new-password' } }}
            sx={{ '& input::-ms-reveal, & input::-ms-clear': { display: 'none' } }}
          />

          <Button type="submit" fullWidth disabled={loading || !canSubmit} sx={authPrimaryButtonSx}>
            {loading ? <CircularProgress size={22} color="inherit" /> : 'Save New Password'}
          </Button>

          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
              gap: '10px',
              alignItems: 'stretch',
            }}
          >
            <Button
              type="button"
              fullWidth
              disabled={cooldown > 0 || resending}
              onClick={handleResendStaffResetCode}
              sx={authSecondaryButtonSx}
            >
              {resending ? (
                <CircularProgress size={18} color="inherit" />
              ) : cooldown > 0 ? (
                `Resend in ${cooldown}s`
              ) : (
                'Resend Reset Code'
              )}
            </Button>
            <Button
              type="button"
              fullWidth
              onClick={handleUseAnotherStaffEmail}
              sx={authSecondaryButtonSx}
            >
              Change Email Address
            </Button>
          </Box>
        </Box>

        <Box sx={authNoticeBoxSx}>
          Saving a new password automatically signs out active sessions on all other devices for your protection.
        </Box>
      </Box>

      <Dialog
        open={successDialogOpen}
        onClose={(_event, reason) => {
          if (reason !== 'backdropClick') handleContinueToStaffLogin();
        }}
        maxWidth="xs"
        fullWidth
        PaperProps={{
          sx: {
            borderRadius: '12px',
            border: '1px solid #e2e8f0',
            boxShadow: '0 20px 44px rgba(15, 23, 42, 0.14)',
            p: { xs: 1, sm: 1.5 },
            mx: 2,
          },
        }}
      >
        <DialogContent sx={{ textAlign: 'center', pt: 4, pb: 2 }}>
          <Box
            sx={{
              width: 68,
              height: 68,
              borderRadius: '50%',
              bgcolor: '#eff6ff',
              border: '1px solid #bfdbfe',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              mx: 'auto',
              mb: 2.5,
            }}
          >
            <CustomCheckCircleIcon sx={{ fontSize: 34, color: '#1e3a8a' }} />
          </Box>
          <Typography
            component="h2"
            sx={{
              fontFamily: '"Montserrat", sans-serif',
              fontWeight: 800,
              fontSize: '1.25rem',
              color: '#0f172a',
              mb: 1,
            }}
          >
            Password Updated
          </Typography>
          <Typography
            sx={{
              fontFamily: '"Inter", sans-serif',
              fontSize: '14px',
              lineHeight: 1.65,
              color: '#475569',
            }}
          >
            Your password has been updated and previous device sessions have been signed out.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 3 }}>
          <Button fullWidth onClick={handleContinueToStaffLogin} sx={authPrimaryButtonSx}>
            Continue to Sign In
          </Button>
        </DialogActions>
      </Dialog>
    </StaffAuthShell>
  );
};

export default StaffResetPasswordPage;
