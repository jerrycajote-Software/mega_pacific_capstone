import { useMemo, useState } from 'react';
import {
  getAvailableProvinces,
  getZipCodeForLocation,
} from '../utils/locationService';
import { validateRealisticEmail } from '../utils/emailValidator';

export const getPasswordChecks = (password) => ({
  minLength: password.length >= 8,
  hasUpper: /[A-Z]/.test(password),
  hasLower: /[a-z]/.test(password),
  hasNumber: /[0-9]/.test(password),
  hasSpecial: /[!@#$%^&*~_]/.test(password),
});

export const getStrengthDetails = (score) => {
  if (score <= 1) return { tier: 1, label: 'Weak', color: '#b91c1c' };
  if (score <= 3) return { tier: 2, label: 'Fair', color: '#d97706' };
  if (score === 4) return { tier: 3, label: 'Good', color: '#2563eb' };
  return { tier: 4, label: 'Strong', color: '#1e3a8a' };
};

const buildInitialValues = () => ({
  firstName: '',
  lastName: '',
  email: '',
  contactNumber: '',
  password: '',
  confirmPassword: '',
  province: getAvailableProvinces()[0] || 'Batangas',
  city: '',
  barangay: '',
  zipCode: '',
  address: '',
  landmark: '',
  acceptedTerms: false,
});

// Normalizes typed phone input to the 09XXXXXXXXX format, or returns null when the key press should be ignored
const normalizeContactNumber = (rawValue) => {
  let digits = rawValue.replace(/[^0-9]/g, '');
  if (digits.startsWith('63')) digits = `0${digits.slice(2)}`;
  else if (digits.length > 0 && !digits.startsWith('0') && digits.startsWith('9')) digits = `0${digits}`;
  if (digits.length > 0 && !digits.startsWith('0')) return null;
  if (digits.length > 1 && !digits.startsWith('09')) return null;
  return digits.slice(0, 11);
};

// Holds all Customer Registration form values, live password checks, and per-step validation
export const useRegistrationForm = () => {
  const [values, setValues] = useState(buildInitialValues);
  const [fieldErrors, setFieldErrors] = useState({});

  const passwordChecks = useMemo(() => getPasswordChecks(values.password), [values.password]);
  const allPasswordChecksPassed = Object.values(passwordChecks).every(Boolean);
  const strengthDetails = useMemo(
    () => getStrengthDetails(Object.values(passwordChecks).filter(Boolean).length),
    [passwordChecks]
  );

  const clearFieldError = (field) => setFieldErrors((previous) => ({ ...previous, [field]: '' }));

  const setFieldValue = (field, value) => {
    setValues((previous) => ({ ...previous, [field]: value }));
    clearFieldError(field);
  };

  const handleNameChange = (field) => (event) => {
    setFieldValue(field, event.target.value.replace(/[0-9]/g, ''));
  };

  const handleContactNumberChange = (event) => {
    const normalized = normalizeContactNumber(event.target.value);
    if (normalized !== null) setFieldValue('contactNumber', normalized);
  };

  const handleProvinceChange = (event) => {
    setValues((previous) => ({ ...previous, province: event.target.value, city: '', barangay: '', zipCode: '' }));
    setFieldErrors((previous) => ({ ...previous, province: '', city: '', barangay: '' }));
  };

  const handleCityChange = (event) => {
    const selectedCity = event.target.value;
    setValues((previous) => ({
      ...previous,
      city: selectedCity,
      barangay: '',
      zipCode: getZipCodeForLocation(previous.province, selectedCity),
    }));
    setFieldErrors((previous) => ({ ...previous, city: '', barangay: '' }));
  };

  const validateAccountStep = () => {
    const errors = {};
    if (!values.firstName.trim()) errors.firstName = 'Please type your first name.';
    if (!values.lastName.trim()) errors.lastName = 'Please type your last name.';

    if (!values.email.trim()) {
      errors.email = 'Please type your email address.';
    } else {
      const emailCheck = validateRealisticEmail(values.email.trim());
      if (!emailCheck.isValid) errors.email = emailCheck.error;
    }

    if (!values.contactNumber.trim()) {
      errors.contactNumber = 'Please type your contact number.';
    } else if (!/^09[0-9]{9}$/.test(values.contactNumber)) {
      errors.contactNumber = 'Contact number must be 11 digits and start with 09.';
    }

    if (!values.password) {
      errors.password = 'Please create a password.';
    } else if (!allPasswordChecksPassed) {
      errors.password = 'Your password does not meet all the requirements below.';
    }

    if (!values.confirmPassword) {
      errors.confirmPassword = 'Please confirm your password.';
    } else if (values.password !== values.confirmPassword) {
      errors.confirmPassword = 'Passwords do not match.';
    }
    return errors;
  };

  const validateAddressStep = () => {
    const errors = {};
    if (!values.province) errors.province = 'Please select a province.';
    if (!values.city) errors.city = 'Please select a city or municipality.';
    if (!values.barangay) errors.barangay = 'Please select a barangay.';
    if (!values.address.trim()) errors.address = 'Please enter your house or unit no. and street.';
    if (!values.acceptedTerms) {
      errors.acceptedTerms = 'Please read and agree to the Terms & Conditions and Privacy Policy to continue.';
    }
    return errors;
  };

  return {
    values,
    fieldErrors,
    setFieldErrors,
    passwordChecks,
    strengthDetails,
    setFieldValue,
    handleNameChange,
    handleContactNumberChange,
    handleProvinceChange,
    handleCityChange,
    validateAccountStep,
    validateAddressStep,
  };
};
