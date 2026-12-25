import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Alert, Box, Typography } from '@mui/material';
import { useAuth } from '../../context/AuthContext';
import { useRegistrationForm } from '../../hooks/useRegistrationForm';
import AuthPageShell from '../../components/auth/AuthPageShell';
import RegistrationStepIndicator from '../../components/auth/RegistrationStepIndicator';
import RegisterAccountStep from '../../components/auth/RegisterAccountStep';
import RegisterAddressStep from '../../components/auth/RegisterAddressStep';
import RegistrationResultDialogs from '../../components/auth/RegistrationResultDialogs';
import { composeDeliveryAddress } from '../../utils/addressLineFormatter';

const STEP_SUBTITLES = {
  1: 'Set up your personal details and password first, then add your delivery address.',
  2: 'Add your address for accurate delivery fees.',
};

// Customer registration page with 2 steps, matching the approved centered light Figma design
const RegisterPage = () => {
  const navigate = useNavigate();
  const { register } = useAuth();
  const form = useRegistrationForm();
  const { values, setFieldErrors } = form;

  const [currentStep, setCurrentStep] = useState(1);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [successDialogOpen, setSuccessDialogOpen] = useState(false);
  const [restorationDialogOpen, setRestorationDialogOpen] = useState(false);
  const [restorationMessage, setRestorationMessage] = useState('');
  const [registeredEmail, setRegisteredEmail] = useState('');
  const [emailDeliveryStatus, setEmailDeliveryStatus] = useState({ sent: true, warning: '' });

  const handleContinueToAddress = () => {
    const errors = form.validateAccountStep();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setError('Please fill-up the highlighted account details before continuing.');
      return;
    }
    setFieldErrors({});
    setError('');
    setCurrentStep(2);
  };

  const handleBackToAccountDetails = () => {
    setError('');
    setCurrentStep(1);
  };

  const handleCreateCustomerAccount = async () => {
    setError('');
    const errors = form.validateAddressStep();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setError('Please complete all required address fields before creating your account.');
      return;
    }

    setFieldErrors({});
    setLoading(true);
    const fullName = `${values.firstName} ${values.lastName}`.trim();
    const fullAddress = composeDeliveryAddress({
      street: values.address,
      barangay: values.barangay,
      landmark: values.landmark,
    });

    const result = await register(
      fullName,
      values.email,
      values.password,
      values.contactNumber,
      fullAddress,
      values.city,
      values.province,
      values.zipCode
    );

    if (result.success) {
      setRegisteredEmail(result.email || values.email);
      setEmailDeliveryStatus({ sent: result.emailSent !== false, warning: result.emailWarning || '' });
      if (result.isRestoration) {
        setRestorationMessage(result.message);
        setRestorationDialogOpen(true);
      } else {
        setSuccessDialogOpen(true);
      }
    } else {
      setError(result.error);
    }
    setLoading(false);
  };

  const handleContinueToVerification = () => {
    setSuccessDialogOpen(false);
    setRestorationDialogOpen(false);
    navigate('/verify-email', {
      state: {
        email: registeredEmail,
        emailSent: emailDeliveryStatus.sent,
        emailWarning: emailDeliveryStatus.warning,
      },
    });
  };

  return (
    <AuthPageShell
      promptText="Already have an account?"
      actionLabel="Sign in"
      actionTo="/login"
      sheetMaxWidth={560}
    >
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <Typography
            component="h1"
            sx={{
              fontFamily: '"Roboto", sans-serif',
              fontWeight: 800,
              fontSize: { xs: '1.45rem', sm: '26px' },
              lineHeight: '34px',
              letterSpacing: '-0.6px',
              color: '#0f172a',
            }}
          >
            Create your customer account
          </Typography>
          <Typography sx={{ fontFamily: '"Roboto", sans-serif', fontSize: '14px', lineHeight: '21px', color: '#475569' }}>
            {STEP_SUBTITLES[currentStep]}
          </Typography>
        </Box>

        <RegistrationStepIndicator currentStep={currentStep} />

        {error && <Alert severity="error" sx={{ borderRadius: '8px' }}>{error}</Alert>}

        {currentStep === 1 ? (
          <RegisterAccountStep form={form} onContinueToAddress={handleContinueToAddress} />
        ) : (
          <>
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 1.5,
                px: '14px',
                py: '10px',
                borderRadius: '8px',
                bgcolor: '#f8fafc',
                border: '1px solid #e2e8f0',
              }}
            >
              <Typography sx={{ fontFamily: '"Roboto", sans-serif', fontWeight: 500, fontSize: '12.5px', color: '#0f172a', minWidth: 0, overflowWrap: 'anywhere' }}>
                {`${values.firstName} ${values.lastName}`.trim()} · {values.email} · {values.contactNumber}
              </Typography>
              <Box
                component="button"
                type="button"
                onClick={handleBackToAccountDetails}
                sx={{ border: 'none', bgcolor: 'transparent', cursor: 'pointer', fontFamily: '"Roboto", sans-serif', fontWeight: 700, fontSize: '12px', color: '#1e3a8a', flexShrink: 0, textDecoration: 'none', '&:hover': { color: '#172554', textDecoration: 'none' } }}
              >
                Edit
              </Box>
            </Box>
            <RegisterAddressStep
              form={form}
              loading={loading}
              onBackToAccount={handleBackToAccountDetails}
              onCreateAccount={handleCreateCustomerAccount}
            />
          </>
        )}
      </Box>

      <RegistrationResultDialogs
        successOpen={successDialogOpen}
        restorationOpen={restorationDialogOpen}
        restorationMessage={restorationMessage}
        emailDeliveryStatus={emailDeliveryStatus}
        onContinueToVerification={handleContinueToVerification}
      />
    </AuthPageShell>
  );
};

export default RegisterPage;
