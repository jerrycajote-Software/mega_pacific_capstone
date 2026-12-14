import React, { useRef } from 'react';
import { Box, Typography } from '@mui/material';

// Shared 6-digit verification code input used across email verification and password reset
const OtpCodeInput = ({
  idPrefix = 'otp-digit',
  label = '6-Digit Verification Code',
  value,
  onChange,
  stripPrefix = '',
  helperText = '',
}) => {
  const inputRefs = useRef([]);

  const handleDigitChange = (element, index) => {
    const digitsOnly = element.value.replace(/\D/g, '');
    if (element.value !== '' && !digitsOnly) return;

    const nextOtp = [...value];
    nextOtp[index] = digitsOnly.slice(-1);
    onChange(nextOtp);

    if (digitsOnly && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleDigitKeyDown = (event, index) => {
    if (event.key === 'ArrowLeft' && index > 0) {
      event.preventDefault();
      inputRefs.current[index - 1]?.focus();
      return;
    }
    if (event.key === 'ArrowRight' && index < 5) {
      event.preventDefault();
      inputRefs.current[index + 1]?.focus();
      return;
    }
    if (event.key === 'Backspace') {
      const nextOtp = [...value];
      if (!value[index] && index > 0) {
        nextOtp[index - 1] = '';
        onChange(nextOtp);
        inputRefs.current[index - 1]?.focus();
      } else {
        nextOtp[index] = '';
        onChange(nextOtp);
      }
    }
  };

  const handleCodePaste = (event) => {
    event.preventDefault();
    let pasted = event.clipboardData.getData('text').trim().toUpperCase();
    if (stripPrefix) {
      const withDash = `${stripPrefix}-`;
      if (pasted.startsWith(withDash)) pasted = pasted.slice(withDash.length);
      else if (pasted.startsWith(stripPrefix)) pasted = pasted.slice(stripPrefix.length);
    }
    const cleanDigits = pasted.replace(/\D/g, '');
    if (cleanDigits.length >= 6) {
      onChange(cleanDigits.slice(0, 6).split(''));
      inputRefs.current[5]?.focus();
    }
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
      <Typography
        component="label"
        htmlFor={`${idPrefix}-0`}
        sx={{
          fontFamily: '"Inter", sans-serif',
          fontWeight: 600,
          fontSize: '13px',
          lineHeight: '18px',
          color: '#0f172a',
        }}
      >
        {label}
      </Typography>
      <Box
        onPaste={handleCodePaste}
        sx={{
          display: 'grid',
          gridTemplateColumns: 'repeat(6, minmax(0, 1fr))',
          gap: { xs: '8px', sm: '10px' },
        }}
      >
        {value.map((digit, index) => (
          <Box
            key={index}
            id={`${idPrefix}-${index}`}
            component="input"
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete={index === 0 ? 'one-time-code' : 'off'}
            aria-label={`${label} digit ${index + 1}`}
            maxLength={1}
            ref={(el) => {
              inputRefs.current[index] = el;
            }}
            value={digit}
            onChange={(event) => handleDigitChange(event.target, index)}
            onKeyDown={(event) => handleDigitKeyDown(event, index)}
            sx={{
              width: '100%',
              height: { xs: 48, sm: 54 },
              borderRadius: '8px',
              border: '1px solid',
              borderColor: digit ? '#1e3a8a' : '#cbd5e1',
              bgcolor: '#ffffff',
              textAlign: 'center',
              fontFamily: '"Montserrat", sans-serif',
              fontSize: { xs: '1.25rem', sm: '1.375rem' },
              fontWeight: 800,
              fontVariantNumeric: 'tabular-nums',
              color: '#0f172a',
              outline: 'none',
              transition: 'border-color 0.15s ease, box-shadow 0.15s ease',
              '&:hover': {
                borderColor: '#94a3b8',
              },
              '&:focus': {
                borderColor: '#1e3a8a',
                boxShadow: '0 0 0 3px rgba(30, 58, 138, 0.12)',
              },
            }}
          />
        ))}
      </Box>
      {helperText && (
        <Typography
          sx={{
            fontFamily: '"Inter", sans-serif',
            fontSize: '12px',
            lineHeight: '17px',
            color: '#64748b',
          }}
        >
          {helperText}
        </Typography>
      )}
    </Box>
  );
};

export default OtpCodeInput;
