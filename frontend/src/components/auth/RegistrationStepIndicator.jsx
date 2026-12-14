import React from 'react';
import { Box, Typography } from '@mui/material';

const STEP_LABELS = ['Account & Security', 'Delivery Address & Terms'];

// Two-step progress bar for Customer Registration
const RegistrationStepIndicator = ({ currentStep }) => (
  <Box
    role="list"
    aria-label="Registration progress"
    sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}
  >
    {STEP_LABELS.map((label, index) => {
      const stepNumber = index + 1;
      const isReached = stepNumber <= currentStep;
      const isCurrent = stepNumber === currentStep;
      const isDone = stepNumber < currentStep;

      return (
        <Box key={label} role="listitem" aria-current={isCurrent ? 'step' : undefined} sx={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <Box sx={{ height: 4, borderRadius: '2px', bgcolor: isReached ? '#1e3a8a' : '#e2e8f0' }} />
          <Typography
            sx={{
              fontFamily: isCurrent ? '"Montserrat", sans-serif' : '"Inter", sans-serif',
              fontWeight: isCurrent ? 700 : 600,
              fontSize: '12px',
              color: isReached ? (isCurrent ? '#0f172a' : '#1e3a8a') : '#64748b',
            }}
          >
            {isDone ? `✓ ${label}` : label}
          </Typography>
        </Box>
      );
    })}
  </Box>
);

export default RegistrationStepIndicator;
