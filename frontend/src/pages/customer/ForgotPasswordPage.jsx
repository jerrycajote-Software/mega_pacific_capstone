import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Alert, Box, Button, CircularProgress, Typography } from '@mui/material';
import AuthPageShell from '../../components/auth/AuthPageShell';
import AuthTextField from '../../components/auth/AuthTextField';
import { authNoticeBoxSx, authPrimaryButtonSx } from '../../components/auth/authStyles';
import { validateRealisticEmail } from '../../utils/emailValidator';

// Customer password recovery page matching the unified Navy & Slate auth design
const ForgotPasswordPage = () => {
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const navigate = useNavigate();

  const handleEmailChange = (event) => {
    setEmail(event.target.value);
    if (emailError) setEmailError('');
    if (error) setError('');
  };

  const handleRequestResetCode = async (event) => {
    event.preventDefault();
    setError('');
    setEmailError('');

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setEmailError('Please enter your registered email address.');
      return;
    }

    const emailCheck = validateRealisticEmail(trimmedEmail);
    if (!emailCheck.isValid) {
      setEmailError(emailCheck.error);
      return;
    }

    setLoading(true);
    try {
      const API_URL = import.meta.env.VITE_API_URL || '';
      await axios.post(`${API_URL}/api/auth/forgot-password`, { email: trimmedEmail });
      navigate('/reset-password', { state: { email: trimmedEmail } });
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.error || 'Could not send a password reset code right now. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthPageShell
      promptText="Remembered your password?"
      actionLabel="Back to Sign In"
      actionTo="/login"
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
            Reset your password
          </Typography>
          <Typography
            sx={{
              fontFamily: '"Inter", sans-serif',
              fontSize: '14px',
              lineHeight: '21px',
              color: '#475569',
            }}
          >
            Enter the email address linked to your customer account and we will send a 6-digit verification code.
          </Typography>
        </Box>

        {error && (
          <Alert severity="error" sx={{ borderRadius: '8px' }}>
            {error}
          </Alert>
        )}

        <Box
          component="form"
          onSubmit={handleRequestResetCode}
          noValidate
          sx={{ display: 'flex', flexDirection: 'column', gap: '18px' }}
        >
          <AuthTextField
            id="forgot-password-email"
            label="Email Address"
            type="email"
            required
            value={email}
            onChange={handleEmailChange}
            error={emailError}
            placeholder="ex. juan.delacruz@gmail.com"
            helperText="We will send your 6-digit reset code to this email address."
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
            {loading ? <CircularProgress size={22} color="inherit" /> : 'Send Verification Code'}
          </Button>
        </Box>

        <Box sx={authNoticeBoxSx}>
          Check your spam or promotions folder if the code does not arrive within a minute. For security, reset codes expire shortly after they are sent.
        </Box>
      </Box>
    </AuthPageShell>
  );
};

export default ForgotPasswordPage;
