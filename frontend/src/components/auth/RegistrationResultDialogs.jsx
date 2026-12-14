import React from 'react';
import { Box, Button, Dialog, DialogActions, DialogContent, Typography } from '@mui/material';
import { CustomRegistrationSuccessIcon } from '../icons';
import { authPrimaryButtonSx } from './authStyles';

const dialogPaperSx = { borderRadius: '12px', p: { xs: 1, sm: 1.5 }, mx: 2 };

const ResultDialog = ({ open, icon, title, message, onContinue }) => (
  <Dialog open={open} maxWidth="xs" fullWidth PaperProps={{ sx: dialogPaperSx }}>
    <DialogContent sx={{ textAlign: 'center', pt: 4, pb: 2 }}>
      <Box sx={{ display: 'flex', justifyContent: 'center', mb: 2.5 }}>{icon}</Box>
      <Typography component="h2" sx={{ fontFamily: '"Montserrat", sans-serif', fontWeight: 800, fontSize: '1.3rem', mb: 1, color: '#0f172a' }}>
        {title}
      </Typography>
      <Typography sx={{ fontFamily: '"Inter", sans-serif', fontSize: '14px', lineHeight: 1.7, color: '#475569' }}>
        {message}
      </Typography>
    </DialogContent>
    <DialogActions sx={{ px: 3, pb: 3 }}>
      <Button fullWidth onClick={onContinue} sx={authPrimaryButtonSx}>
        Continue to Email Verification
      </Button>
    </DialogActions>
  </Dialog>
);

// Dialogs shown after a new account is created or a deactivated account is restored
const RegistrationResultDialogs = ({
  successOpen,
  restorationOpen,
  restorationMessage,
  emailDeliveryStatus,
  onContinueToVerification,
}) => (
  <>
    <ResultDialog
      open={successOpen}
      icon={<CustomRegistrationSuccessIcon size={76} />}
      title="Account Created"
      message={
        emailDeliveryStatus.sent
          ? 'Your account has been created. We sent a 6-digit verification code to your email.'
          : `Your account has been created, but we could not send the verification code (${emailDeliveryStatus.warning || 'email service is offline'}). You can request a new code on the next screen.`
      }
      onContinue={onContinueToVerification}
    />
    <ResultDialog
      open={restorationOpen}
      icon={
        <Box sx={{ width: 72, height: 72, borderRadius: '50%', bgcolor: '#eff6ff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <i className="fi fi-rr-user-add" style={{ color: '#1e3a8a', fontSize: '32px' }}></i>
        </Box>
      }
      title="Account Restored"
      message={
        restorationMessage ||
        'An account with this email address already exists but was turned off. We sent a verification code to your email so you can turn it back on.'
      }
      onContinue={onContinueToVerification}
    />
  </>
);

export default RegistrationResultDialogs;
