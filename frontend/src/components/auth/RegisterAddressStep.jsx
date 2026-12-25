import React, { useState } from 'react';
import {
  Box,
  Button,
  Checkbox,
  FormControl,
  FormControlLabel,
  FormHelperText,
  Link,
  MenuItem,
  CircularProgress,
  Typography,
} from '@mui/material';
import AuthTextField from './AuthTextField';
import PolicyAgreementModal from '../legal/PolicyAgreementModal';
import { authPrimaryButtonSx, authSecondaryButtonSx } from './authStyles';
import {
  getAvailableProvinces,
  getLocationsForProvince,
  getBarangaysForLocation,
} from '../../utils/locationService';

const twoColumnSx = {
  display: 'grid',
  gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))' },
  gap: '15px 16px',
};

const selectMenuProps = { disableScrollLock: true, slotProps: { paper: { sx: { maxHeight: 280, borderRadius: '8px' } } } };

const renderSelectValue = (placeholder) => (selected) =>
  selected || (
    <Box component="span" sx={{ color: '#94a3b8' }}>
      {placeholder}
    </Box>
  );

const policyLinkSx = {
  fontWeight: 600,
  color: '#1e3a8a',
  fontSize: 'inherit',
  verticalAlign: 'baseline',
};


const RegisterAddressStep = ({ form, loading, onBackToAccount, onCreateAccount }) => {
  const { values, fieldErrors, setFieldValue, handleProvinceChange, handleCityChange } = form;
  const [policyModalOpen, setPolicyModalOpen] = useState(false);
  const [policyModalTab, setPolicyModalTab] = useState('terms');

  const handleOpenPolicyModal = (tabName) => (event) => {
    event.preventDefault();
    event.stopPropagation();
    setPolicyModalTab(tabName);
    setPolicyModalOpen(true);
  };

  const handleAcceptPoliciesFromModal = () => {
    setFieldValue('acceptedTerms', true);
    setPolicyModalOpen(false);
  };

  return (
    <Box
      component="form"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        onCreateAccount();
      }}
      sx={{ display: 'flex', flexDirection: 'column', gap: '15px' }}
    >
      <Box sx={twoColumnSx}>
        <AuthTextField
          id="register-province"
          label="Province"
          select
          required
          value={values.province}
          onChange={handleProvinceChange}
          error={fieldErrors.province}
          slotProps={{ select: { MenuProps: selectMenuProps } }}
        >
          {getAvailableProvinces().map((province) => (
            <MenuItem key={province} value={province}>{province}</MenuItem>
          ))}
        </AuthTextField>

        <AuthTextField
          id="register-city"
          label="City / Municipality"
          select
          required
          disabled={!values.province}
          value={values.city}
          onChange={handleCityChange}
          error={fieldErrors.city}
          slotProps={{ select: { displayEmpty: true, renderValue: renderSelectValue('Select city'), MenuProps: selectMenuProps } }}
        >
          {getLocationsForProvince(values.province).map((location) => (
            <MenuItem key={location.name} value={location.name}>{location.name}</MenuItem>
          ))}
        </AuthTextField>

        <AuthTextField
          id="register-barangay"
          label="Barangay"
          select
          required
          disabled={!values.city}
          value={values.barangay}
          onChange={(event) => setFieldValue('barangay', event.target.value)}
          error={fieldErrors.barangay}
          helperText={!values.city ? 'Select a city or municipality first.' : ''}
          slotProps={{ select: { displayEmpty: true, renderValue: renderSelectValue('Select barangay'), MenuProps: selectMenuProps } }}
        >
          {getBarangaysForLocation(values.province, values.city).map((barangay) => (
            <MenuItem key={barangay} value={barangay}>{barangay}</MenuItem>
          ))}
        </AuthTextField>

        <AuthTextField
          id="register-zip-code"
          label="Zip Code"
          value={values.zipCode}
          helperText={values.zipCode ? 'Filled in from your city or municipality.' : 'Fills in after you select a city or municipality.'}
          slotProps={{ input: { readOnly: true }, htmlInput: { inputMode: 'numeric', style: { fontWeight: 600 } } }}
          sx={{ '& .MuiOutlinedInput-root': { bgcolor: '#f8fafc' } }}
        />
      </Box>

      <AuthTextField
        id="register-street-address"
        label="House / Unit No. & Street"
        required
        value={values.address}
        onChange={(event) => setFieldValue('address', event.target.value)}
        error={fieldErrors.address}
        placeholder="ex. Blk 4 Lot 12, 123 Aguinaldo St."
        helperText="Enter your house, unit, or lot number and street or subdivision name."
        slotProps={{ htmlInput: { autoComplete: 'street-address' } }}
      />

      <AuthTextField
        id="register-landmark"
        label="Landmark (Optional)"
        value={values.landmark}
        onChange={(event) => setFieldValue('landmark', event.target.value)}
        placeholder="ex. Near Brgy. Hall or Blue Gate"
        helperText="Optional clue to help our delivery driver find your location."
      />

      <FormControl error={Boolean(fieldErrors.acceptedTerms)} component="fieldset" variant="standard">
        <FormControlLabel
          sx={{ alignItems: 'flex-start', mr: 0, ml: '-9px' }}
          control={
            <Checkbox
              id="register-accept-terms-checkbox"
              checked={values.acceptedTerms}
              onChange={(event) => setFieldValue('acceptedTerms', event.target.checked)}
              size="small"
              sx={{ pt: '2px', color: '#94a3b8', '&.Mui-checked': { color: '#1e3a8a' } }}
            />
          }
          label={
            <Typography sx={{ fontFamily: '"Roboto", sans-serif', fontSize: '13px', lineHeight: '19px', color: '#475569' }}>
              I have read and agree to the{' '}
              <Link component="button" type="button" underline="none" onClick={handleOpenPolicyModal('terms')} sx={policyLinkSx}>
                Terms &amp; Conditions
              </Link>{' '}
              and{' '}
              <Link component="button" type="button" underline="none" onClick={handleOpenPolicyModal('privacy')} sx={policyLinkSx}>
                Privacy Policy
              </Link>
              .
            </Typography>
          }
        />
        {fieldErrors.acceptedTerms && <FormHelperText sx={{ ml: 0 }}>{fieldErrors.acceptedTerms}</FormHelperText>}
      </FormControl>

      <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', alignItems: 'stretch', mt: '5px' }}>
        <Button type="button" onClick={onBackToAccount} disabled={loading} sx={authSecondaryButtonSx}>
          Back to Account Details
        </Button>
        <Button type="submit" disabled={loading} sx={authPrimaryButtonSx}>
          {loading ? <CircularProgress size={22} color="inherit" /> : 'Create Account'}
        </Button>
      </Box>

      <PolicyAgreementModal
        open={policyModalOpen}
        initialTab={policyModalTab}
        alreadyAccepted={values.acceptedTerms}
        onClose={() => setPolicyModalOpen(false)}
        onAcceptPolicies={handleAcceptPoliciesFromModal}
      />
    </Box>
  );
};

export default RegisterAddressStep;
