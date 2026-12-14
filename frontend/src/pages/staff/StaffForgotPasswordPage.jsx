import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Alert, Box, Button, CircularProgress, Typography } from '@mui/material';
import StaffAuthShell from '../../components/auth/StaffAuthShell';
import AuthTextField from '../../components/auth/AuthTextField';
import {
  authNoticeBoxSx,
  authPrimaryButtonSx,
  authSecondaryButtonSx,
} from '../../components/auth/authStyles';
import { validateRealisticEmail } from '../../utils/emailValidator';
import { formatAuthRequestError, resolveAuthApiBaseUrl } from '../../utils/authApiHelper';

// Password recovery request page for Sales, Finance, Logistic, Owner, and Admin accounts
const StaffForgotPasswordPage = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState(() => location.state?.email || '');
  const [emailError, setEmailError] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleEmailChange = (event) => {
    setEmail(event.target.value);
    if (emailError) setEmailError('');
    if (error) setError('');
  };

  const handleRequestStaffResetCode = async (event) => {
    event.preventDefault();
    setError('');
    setEmailError('');

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setEmailError('Please enter your registered staff email address.');
      return;
    }

    const emailCheck = validateRealisticEmail(trimmedEmail);
    if (!emailCheck.isValid) {
      setEmailError(emailCheck.error);
      return;
    }

    setLoading(true);
    try {
      const apiBaseUrl = resolveAuthApiBaseUrl();
      await axios.post(`${apiBaseUrl}/api/auth/forgot-password`, {
        email: trimmedEmail,
        portalScope: 'staff',
      });
      navigate('/staff/reset-password', { state: { email: trimmedEmail } });
    } catch (err) {
      setError(
        formatAuthRequestError(
          err,
          'Could not send a password reset code right now. Please try again.'
        )
      );
    } finally {
      setLoading(false);
    }
  };

  const handleReturnToSignIn = () => {
    navigate('/staff/login');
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
            Reset business password
          </Typography>
          <Typography
            sx={{
              fontFamily: '"Inter", sans-serif',
              fontSize: '14px',
              lineHeight: '21px',
              color: '#475569',
            }}
          >
            Enter the email address for your Sales, Finance, Logistic, Owner, or Admin account and we will send a 6-digit reset code.
          </Typography>
        </Box>

        {error && (
          <Alert severity="error" sx={{ borderRadius: '8px' }}>
            {error}
          </Alert>
        )}

        <Box
          component="form"
          onSubmit={handleRequestStaffResetCode}
          noValidate
          sx={{ display: 'flex', flexDirection: 'column', gap: '18px' }}
        >
          <AuthTextField
            id="staff-forgot-email"
            label="Registered Staff Email Address"
            type="email"
            required
            value={email}
            onChange={handleEmailChange}
            error={emailError}
            placeholder="ex. finance.lead@megapacific.ph"
            helperText="A 6-digit verification code valid for 10 minutes will be sent to this inbox."
            slotProps={{
              htmlInput: {
                autoComplete: 'email',
                inputMode: 'email',
                autoCapitalize: 'none',
                spellCheck: false,
              },
            }}
          />

          <Button type="submit" fullWidth disabled={loading} sx={authPrimaryButtonSx}>
            {loading ? <CircularProgress size={22} color="inherit" /> : 'Send Reset Code'}
          </Button>

          <Button
            type="button"
            fullWidth
            onClick={handleReturnToSignIn}
            sx={authSecondaryButtonSx}
          >
            Back to Sign In
          </Button>
        </Box>

        <Box sx={authNoticeBoxSx}>
          Check your spam or promotions folder if the code does not arrive within a minute. If your account is suspended or you lost inbox access, contact your System Administrator.
        </Box>
      </Box>
    </StaffAuthShell>
  );
};

export default StaffForgotPasswordPage;
