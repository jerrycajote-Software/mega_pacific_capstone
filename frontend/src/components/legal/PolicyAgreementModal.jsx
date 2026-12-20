import React, { useState } from 'react';
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Stack,
  Tab,
  Tabs,
  Typography
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import PolicySectionCard from './PolicySectionCard';
import {
  POLICY_META,
  PRIVACY_SECTIONS,
  TERMS_SECTIONS
} from '../../data/policyContent';

const PolicyAgreementModalBody = ({
  initialTab = 'terms',
  alreadyAccepted = false,
  onClose,
  onAcceptPolicies
}) => {
  const [activeTab, setActiveTab] = useState(initialTab === 'privacy' ? 'privacy' : 'terms');

  const activeSections = activeTab === 'privacy' ? PRIVACY_SECTIONS : TERMS_SECTIONS;

  const handleSwitchPolicyModalTab = (_event, nextTab) => {
    setActiveTab(nextTab);
  };

  const handleConfirmPolicyAcceptance = () => {
    onAcceptPolicies?.();
  };

  return (
    <>
      <DialogTitle
        id="policy-agreement-modal-title"
        sx={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: 2,
          pb: 1
        }}
      >
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="h6" sx={{ fontWeight: 800, fontSize: { xs: '1.05rem', sm: '1.2rem' } }}>
            Terms & Conditions and Data Privacy Policy
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.25 }}>
            {POLICY_META.companyName} &middot; Effective {POLICY_META.effectiveDate}
          </Typography>
        </Box>
        <IconButton
          aria-label="Close policy window"
          onClick={() => onClose?.()}
          size="small"
          sx={{
            color: 'text.secondary',
            mt: -0.25,
            flexShrink: 0,
            '&:hover': { color: 'text.primary' }
          }}
        >
          <CloseIcon fontSize="small" />
        </IconButton>
      </DialogTitle>

      <Box sx={{ px: { xs: 2, sm: 3 }, borderBottom: '1px solid', borderColor: 'divider' }}>
        <Tabs
          value={activeTab}
          onChange={handleSwitchPolicyModalTab}
          aria-label="Registration policy tabs"
          variant="scrollable"
          scrollButtons="auto"
          sx={{
            '& .MuiTab-root': {
              textTransform: 'none',
              fontWeight: 700,
              fontSize: '0.88rem',
              minHeight: 44
            }
          }}
        >
          <Tab value="terms" label="Terms & Conditions" />
          <Tab value="privacy" label="Privacy Policy (Data Protection)" />
        </Tabs>
      </Box>

      <DialogContent
        dividers={false}
        sx={{
          px: { xs: 2, sm: 3 },
          py: 2.5,
          bgcolor: (theme) =>
            theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.015)' : '#f8fafc'
        }}
      >
        <Stack spacing={2}>
          {activeSections.map((section) => (
            <PolicySectionCard key={section.id} section={section} />
          ))}
        </Stack>
      </DialogContent>

      {!alreadyAccepted && typeof onAcceptPolicies === 'function' && (
        <DialogActions
          sx={{
            px: { xs: 2, sm: 3 },
            py: 2,
            borderTop: '1px solid',
            borderColor: 'divider'
          }}
        >
          <Button
            fullWidth
            variant="contained"
            onClick={handleConfirmPolicyAcceptance}
            sx={{
              background: 'none',
              bgcolor: '#1e3a8a',
              boxShadow: 'none',
              '&:hover': { background: 'none', bgcolor: '#172554', boxShadow: 'none' },
              textTransform: 'none',
              fontFamily: '"Roboto", sans-serif',
              fontWeight: 700,
              minHeight: 44,
              borderRadius: '8px'
            }}
          >
            I Agree to Terms & Privacy Policy
          </Button>
        </DialogActions>
      )}
    </>
  );
};

// In-page policy modal allowing customers to read Terms & Conditions and Privacy Policy without leaving a form
const PolicyAgreementModal = ({
  open,
  initialTab = 'terms',
  alreadyAccepted = false,
  onClose,
  onAcceptPolicies
}) => {
  const handleModalCloseRequest = (_event, reason) => {
    // Prevent accidental dismissal when clicking outside the modal backdrop
    if (reason === 'backdropClick') return;
    onClose?.();
  };

  return (
    <Dialog
      open={open}
      onClose={handleModalCloseRequest}
      maxWidth="md"
      fullWidth
      scroll="paper"
      aria-labelledby="policy-agreement-modal-title"
      slotProps={{
        paper: {
          sx: {
            borderRadius: '12px',
            maxHeight: { xs: '90vh', sm: '85vh' },
            border: '1px solid',
            borderColor: 'divider',
            boxShadow: 'none'
          }
        }
      }}
    >
      {open && (
        <PolicyAgreementModalBody
          key={initialTab === 'privacy' ? 'privacy' : 'terms'}
          initialTab={initialTab}
          alreadyAccepted={alreadyAccepted}
          onClose={onClose}
          onAcceptPolicies={onAcceptPolicies}
        />
      )}
    </Dialog>
  );
};

export default PolicyAgreementModal;
