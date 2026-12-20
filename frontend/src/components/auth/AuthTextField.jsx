import React from 'react';
import { Box, TextField, Typography } from '@mui/material';

const authInputSx = {
  '& .MuiOutlinedInput-root': {
    borderRadius: '8px',
    bgcolor: '#ffffff',
    fontFamily: '"Roboto", sans-serif',
    minHeight: 44,
    '& fieldset': { borderColor: '#cbd5e1' },
    '&:hover fieldset': { borderColor: '#94a3b8' },
    '&.Mui-focused fieldset': { borderColor: '#1e3a8a', borderWidth: '1px' },
    '&.Mui-error fieldset': { borderColor: '#b91c1c' },
  },
  '& .MuiInputBase-input': {
    py: '11px',
    px: '14px',
    fontSize: { xs: '16px', sm: '14px' },
  },
  '& .MuiSelect-select': {
    py: '11px',
    px: '14px',
    fontSize: { xs: '16px', sm: '14px' },
  },
  '& .MuiFormHelperText-root': {
    mx: 0,
    mt: '6px',
    fontFamily: '"Roboto", sans-serif',
    fontSize: '11px',
    lineHeight: '16px',
  },
};

// Form field with a visible top label, matching the approved Figma auth screens
const AuthTextField = ({
  id,
  label,
  error = '',
  helperText = '',
  onToggleVisibility,
  isTextVisible = false,
  slotProps,
  sx,
  children,
  ...textFieldProps
}) => {
  const trailingToggle = onToggleVisibility ? (
    <Box
      component="button"
      type="button"
      onClick={onToggleVisibility}
      onMouseDown={(event) => event.preventDefault()}
      aria-label={isTextVisible ? `Hide ${label}` : `Show ${label}`}
      sx={{
        border: 'none',
        bgcolor: 'transparent',
        cursor: 'pointer',
        fontFamily: '"Roboto", sans-serif',
        fontWeight: 600,
        fontSize: '12px',
        color: '#64748b',
        pr: '2px',
        '&:hover': { color: '#1e3a8a' },
      }}
    >
      {isTextVisible ? 'Hide' : 'Show'}
    </Box>
  ) : null;

  const mergedSlotProps = {
    ...slotProps,
    input: trailingToggle
      ? { ...(slotProps?.input || {}), endAdornment: trailingToggle }
      : slotProps?.input,
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: '6px', minWidth: 0 }}>
      <Typography
        component="label"
        htmlFor={id}
        sx={{
          fontFamily: '"Roboto", sans-serif',
          fontWeight: 600,
          fontSize: '13px',
          lineHeight: '18px',
          color: '#0f172a',
        }}
      >
        {label}
      </Typography>
      <TextField
        id={id}
        fullWidth
        variant="outlined"
        error={Boolean(error)}
        helperText={error || helperText || undefined}
        slotProps={mergedSlotProps}
        sx={{ ...authInputSx, ...sx }}
        {...textFieldProps}
      >
        {children}
      </TextField>
    </Box>
  );
};

export default AuthTextField;
