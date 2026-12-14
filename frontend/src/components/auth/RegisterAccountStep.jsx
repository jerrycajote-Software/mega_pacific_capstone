import React, { useState } from 'react';
import { Box, Button } from '@mui/material';
import AuthTextField from './AuthTextField';
import PasswordStrengthPanel from './PasswordStrengthPanel';
import { authPrimaryButtonSx } from './authStyles';

const twoColumnSx = {
  display: 'grid',
  gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))' },
  gap: '15px 16px',
};

const hidePasswordRevealSx = { '& input::-ms-reveal, & input::-ms-clear': { display: 'none' } };

// Step 1 of Customer Registration: personal details and password
const RegisterAccountStep = ({ form, onContinueToAddress }) => {
  const {
    values,
    fieldErrors,
    passwordChecks,
    strengthDetails,
    setFieldValue,
    handleNameChange,
    handleContactNumberChange,
  } = form;
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  return (
    <Box
      component="form"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        onContinueToAddress();
      }}
      sx={{ display: 'flex', flexDirection: 'column', gap: '15px' }}
    >
      <Box sx={twoColumnSx}>
        <AuthTextField
          id="register-first-name"
          label="First Name"
          required
          value={values.firstName}
          onChange={handleNameChange('firstName')}
          error={fieldErrors.firstName}
          slotProps={{ htmlInput: { autoComplete: 'given-name', autoCapitalize: 'words' } }}
        />
        <AuthTextField
          id="register-last-name"
          label="Last Name"
          required
          value={values.lastName}
          onChange={handleNameChange('lastName')}
          error={fieldErrors.lastName}
          slotProps={{ htmlInput: { autoComplete: 'family-name', autoCapitalize: 'words' } }}
        />
        <AuthTextField
          id="register-email"
          label="Email Address"
          type="email"
          required
          value={values.email}
          onChange={(event) => setFieldValue('email', event.target.value)}
          error={fieldErrors.email}
          placeholder="name@example.com"
          slotProps={{ htmlInput: { inputMode: 'email', autoComplete: 'email', autoCapitalize: 'none', spellCheck: false } }}
        />
        <AuthTextField
          id="register-contact-number"
          label="Contact Number"
          type="tel"
          required
          value={values.contactNumber}
          onChange={handleContactNumberChange}
          error={fieldErrors.contactNumber}
          helperText="11 digits starting with 09 (ex. 09171234567)"
          slotProps={{ htmlInput: { maxLength: 11, inputMode: 'tel', autoComplete: 'tel' } }}
        />
        <AuthTextField
          id="register-password"
          label="Password"
          type={showPassword ? 'text' : 'password'}
          required
          value={values.password}
          onChange={(event) => setFieldValue('password', event.target.value)}
          error={fieldErrors.password}
          isTextVisible={showPassword}
          onToggleVisibility={() => setShowPassword((previous) => !previous)}
          slotProps={{ htmlInput: { autoComplete: 'new-password' } }}
          sx={hidePasswordRevealSx}
        />
        <AuthTextField
          id="register-confirm-password"
          label="Confirm Password"
          type={showConfirmPassword ? 'text' : 'password'}
          required
          value={values.confirmPassword}
          onChange={(event) => setFieldValue('confirmPassword', event.target.value)}
          error={fieldErrors.confirmPassword}
          isTextVisible={showConfirmPassword}
          onToggleVisibility={() => setShowConfirmPassword((previous) => !previous)}
          slotProps={{ htmlInput: { autoComplete: 'new-password' } }}
          sx={hidePasswordRevealSx}
        />
      </Box>

      <PasswordStrengthPanel
        passwordChecks={passwordChecks}
        strengthDetails={strengthDetails}
        password={values.password}
        confirmPassword={values.confirmPassword}
      />

      <Button type="submit" fullWidth sx={{ ...authPrimaryButtonSx, mt: '5px' }}>
        Continue to Delivery Address
      </Button>
    </Box>
  );
};

export default RegisterAccountStep;
