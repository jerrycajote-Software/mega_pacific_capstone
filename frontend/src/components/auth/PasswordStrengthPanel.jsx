import React from 'react';
import { Box, Typography } from '@mui/material';
import { CustomCheckCircleIcon, CustomCancelIcon } from '../icons';

const RULE_LABELS = [
  { key: 'minLength', label: 'At least 8 characters' },
  { key: 'hasUpper', label: 'One uppercase letter (A–Z)' },
  { key: 'hasLower', label: 'One lowercase letter (a–z)' },
  { key: 'hasNumber', label: 'One number (0–9)' },
  { key: 'hasSpecial', label: 'One special character (!@#$%^&*~_)' },
];

const PasswordRule = ({ passed, label }) => (
  <Box sx={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
    {passed ? (
      <CustomCheckCircleIcon sx={{ fontSize: 14, color: '#1e3a8a', flexShrink: 0 }} />
    ) : (
      <CustomCancelIcon sx={{ fontSize: 14, color: '#94a3b8', flexShrink: 0 }} />
    )}
    <Typography
      sx={{
        fontFamily: '"Roboto", sans-serif',
        fontWeight: passed ? 600 : 500,
        fontSize: '11.5px',
        color: passed ? '#0f172a' : '#64748b',
      }}
    >
      {label}
    </Typography>
  </Box>
);

// Live password strength meter and requirement checklist shown under the password fields
const PasswordStrengthPanel = ({ passwordChecks, strengthDetails, password, confirmPassword }) => {
  if (!password) return null;
  const passwordsMatch = confirmPassword && password === confirmPassword;

  return (
    <Box
      sx={{
        p: '12px 14px',
        borderRadius: '8px',
        bgcolor: '#f8fafc',
        border: '1px solid #e2e8f0',
        display: 'flex',
        flexDirection: 'column',
        gap: '9px',
      }}
    >
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
        <Typography sx={{ fontFamily: '"Roboto", sans-serif', fontWeight: 600, fontSize: '12px', color: '#475569' }}>
          Password Strength:{' '}
          <Box component="span" sx={{ color: strengthDetails.color, fontWeight: 700 }}>
            {strengthDetails.label}
          </Box>
        </Typography>
        {confirmPassword && (
          <Typography
            sx={{
              fontFamily: '"Roboto", sans-serif',
              fontWeight: 600,
              fontSize: '12px',
              color: passwordsMatch ? '#1e3a8a' : '#b91c1c',
            }}
          >
            {passwordsMatch ? 'Passwords match' : 'Passwords do not match'}
          </Typography>
        )}
      </Box>

      <Box sx={{ display: 'flex', gap: '6px' }}>
        {[1, 2, 3, 4].map((step) => (
          <Box
            key={step}
            sx={{
              flex: 1,
              height: 4,
              borderRadius: '2px',
              bgcolor: step <= strengthDetails.tier ? strengthDetails.color : '#e2e8f0',
              transition: 'background-color 0.2s ease',
            }}
          />
        ))}
      </Box>

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))' }, gap: '4px 12px' }}>
        {RULE_LABELS.map((rule) => (
          <PasswordRule key={rule.key} passed={passwordChecks[rule.key]} label={rule.label} />
        ))}
      </Box>
    </Box>
  );
};

export default PasswordStrengthPanel;
