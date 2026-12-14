import React, { useState, useEffect, useCallback } from 'react';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Stack,
  Typography,
} from '@mui/material';
import AccountDeletionModal from './AccountDeletionModal';
import {
  CUSTOMER_COLORS,
  CUSTOMER_FONTS,
  customerDangerButtonSx,
  customerDialogPaperSx,
  customerPrimaryButtonSx,
  customerSecondaryButtonSx,
} from '../../config/customerThemeTokens';
import {
  fetchCustomerDeletionStatus,
  submitCustomerDeletionRequest,
  cancelCustomerDeletionRequest,
} from '../../services/accountDeletionApi';

const formatCurrencyPhp = (amount) =>
  `₱${Number(amount || 0).toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const formatDisplayDate = (dateValue) => {
  if (!dateValue) return 'N/A';
  return new Date(dateValue).toLocaleDateString('en-PH', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
};

const AccountDeletionSection = ({
  token,
  initialStatusData = null,
  onStatusChange,
  onShowFeedback,
  sx = {},
}) => {
  const [loading, setLoading] = useState(!initialStatusData);
  const [loadError, setLoadError] = useState('');
  const [statusData, setStatusData] = useState(initialStatusData);

  const [requestModalOpen, setRequestModalOpen] = useState(false);
  const [submittingRequest, setSubmittingRequest] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [cancellingRequest, setCancellingRequest] = useState(false);

  const loadAccountDeletionStatus = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setLoadError('');
    try {
      const response = await fetchCustomerDeletionStatus(token);
      if (response?.success) {
        setStatusData(response.data);
        onStatusChange?.(response.data);
      } else {
        setLoadError(response?.message || 'Unable to check your account deletion status.');
      }
    } catch (err) {
      setLoadError(err.response?.data?.message || 'Unable to load account deletion information right now.');
    } finally {
      setLoading(false);
    }
  }, [token, onStatusChange]);

  useEffect(() => {
    if (initialStatusData) {
      setStatusData(initialStatusData);
      setLoading(false);
      return;
    }
    loadAccountDeletionStatus();
  }, [initialStatusData, loadAccountDeletionStatus]);

  const handleOpenDeletionRequestModal = () => {
    setSubmitError('');
    setRequestModalOpen(true);
  };

  const handleCloseDeletionRequestModal = () => {
    setRequestModalOpen(false);
    setSubmitError('');
  };

  const handleSubmitDeletionRequest = async ({ password, reason }) => {
    setSubmittingRequest(true);
    setSubmitError('');
    try {
      const response = await submitCustomerDeletionRequest({ password, reason }, token);
      if (response?.success) {
        setRequestModalOpen(false);
        await loadAccountDeletionStatus();
        onShowFeedback?.(
          response.message || 'Your account deletion request has been sent to the Administrator.',
          'success'
        );
      } else {
        setSubmitError(response?.message || 'Failed to submit your account deletion request.');
      }
    } catch (err) {
      setSubmitError(err.response?.data?.message || 'Failed to submit your account deletion request.');
      if (err.response?.status === 409) {
        loadAccountDeletionStatus();
      }
    } finally {
      setSubmittingRequest(false);
    }
  };

  const handleOpenCancelDeletionDialog = () => {
    setCancelDialogOpen(true);
  };

  const handleCloseCancelDeletionDialog = (_event, closeReason) => {
    if (closeReason !== 'backdropClick' && !cancellingRequest) {
      setCancelDialogOpen(false);
    }
  };

  const handleConfirmCancelDeletionRequest = async () => {
    setCancellingRequest(true);
    try {
      const response = await cancelCustomerDeletionRequest(token);
      if (response?.success) {
        setCancelDialogOpen(false);
        await loadAccountDeletionStatus();
        onShowFeedback?.(
          response.message || 'Your account deletion request has been cancelled.',
          'success'
        );
      }
    } catch (err) {
      onShowFeedback?.(
        err.response?.data?.message || 'Unable to cancel your account deletion request right now.',
        'error'
      );
    } finally {
      setCancellingRequest(false);
    }
  };

  const eligibility = statusData?.eligibility || {
    eligible: false,
    ongoingOrders: [],
    pendingRefunds: [],
    blockerMessage: '',
  };
  const activeRequest = statusData?.activeRequest || null;
  const latestRequest = statusData?.latestRequest || null;
  const ongoingOrders = eligibility.ongoingOrders ?? [];
  const pendingRefunds = eligibility.pendingRefunds ?? [];

  const statusMeta = activeRequest
    ? { label: 'Waiting for Admin Review', dotColor: '#d97706', textColor: '#b45309' }
    : eligibility.eligible
      ? { label: 'Eligible to Request', dotColor: '#16a34a', textColor: '#15803d' }
      : { label: 'Action Required First', dotColor: '#dc2626', textColor: '#b91c1c' };

  return (
    <>
      <Box sx={{ ...sx }}>
        {/* Header row */}
        <Box
          sx={{
            px: { xs: 2.5, sm: 3.5 },
            py: 2.5,
            borderBottom: `1px solid ${CUSTOMER_COLORS.border}`,
            display: 'flex',
            flexDirection: { xs: 'column', sm: 'row' },
            justifyContent: 'space-between',
            alignItems: { xs: 'flex-start', sm: 'center' },
            gap: 2,
          }}
        >
          <Box>
            <Typography
              sx={{
                fontFamily: CUSTOMER_FONTS.heading,
                fontWeight: 800,
                fontSize: '1.05rem',
                color: CUSTOMER_COLORS.inkPrimary,
              }}
            >
              Account Deletion
            </Typography>
            <Typography
              sx={{
                fontFamily: CUSTOMER_FONTS.body,
                fontSize: '0.85rem',
                color: CUSTOMER_COLORS.inkMuted,
                mt: 0.3,
              }}
            >
              Request permanent deactivation of your customer account. An Administrator will review your request first.
            </Typography>
          </Box>

          {!loading && !loadError && (
            <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.85, flexShrink: 0 }}>
              <Box
                component="span"
                aria-hidden="true"
                sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: statusMeta.dotColor }}
              />
              <Typography sx={{ fontSize: '0.82rem', fontWeight: 700, color: statusMeta.textColor }}>
                {statusMeta.label}
              </Typography>
            </Box>
          )}
        </Box>

        <Box sx={{ px: { xs: 2.5, sm: 3.5 }, py: 3 }}>
          {loading ? (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, py: 2 }}>
              <CircularProgress size={20} sx={{ color: CUSTOMER_COLORS.navy }} />
              <Typography variant="body2" color="text.secondary">
                Checking your active orders and refunds...
              </Typography>
            </Box>
          ) : loadError ? (
            <Alert
              severity="error"
              sx={{ borderRadius: '8px' }}
              action={
                <Button
                  color="inherit"
                  size="small"
                  onClick={loadAccountDeletionStatus}
                  sx={{ fontWeight: 700, textTransform: 'none' }}
                >
                  Try Again
                </Button>
              }
            >
              {loadError}
            </Alert>
          ) : activeRequest ? (
            <Stack spacing={2.5}>
              <Alert severity="warning" sx={{ borderRadius: '8px' }}>
                Your account deletion request was submitted on{' '}
                <strong>{formatDisplayDate(activeRequest.createdAt)}</strong> and is currently waiting for Administrator approval.
              </Alert>

              {activeRequest.reason && (
                <Box sx={{ py: 1.5, borderTop: `1px solid ${CUSTOMER_COLORS.border}`, borderBottom: `1px solid ${CUSTOMER_COLORS.border}` }}>
                  <Typography sx={{ fontSize: '0.75rem', fontWeight: 700, color: CUSTOMER_COLORS.inkMuted, mb: 0.4 }}>
                    Submitted Reason
                  </Typography>
                  <Typography sx={{ fontSize: '0.88rem', color: CUSTOMER_COLORS.inkPrimary }}>
                    {activeRequest.reason}
                  </Typography>
                </Box>
              )}

              <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
                <Button
                  variant="outlined"
                  onClick={handleOpenCancelDeletionDialog}
                  sx={{ ...customerSecondaryButtonSx, minHeight: 40, px: 2.5 }}
                >
                  Cancel Deletion Request
                </Button>
              </Box>
            </Stack>
          ) : (
            <Stack spacing={2.5}>
              {latestRequest?.status === 'rejected' && (
                <Alert severity="info" sx={{ borderRadius: '8px' }}>
                  Your previous account deletion request ({formatDisplayDate(latestRequest.reviewedAt)}) was not approved.
                  {latestRequest.adminNotes ? ` Administrator note: "${latestRequest.adminNotes}"` : ''}
                </Alert>
              )}

              {!eligibility.eligible ? (
                <Box>
                  <Alert severity="error" sx={{ borderRadius: '8px', mb: 2.5 }}>
                    {eligibility.blockerMessage ||
                      'You cannot request account deletion while you have ongoing orders or incomplete refunds.'}
                  </Alert>

                  {ongoingOrders.length > 0 && (
                    <Box sx={{ mb: 2.5 }}>
                      <Typography sx={{ fontFamily: CUSTOMER_FONTS.heading, fontWeight: 700, fontSize: '0.86rem', color: CUSTOMER_COLORS.inkPrimary, mb: 1 }}>
                        Ongoing Orders ({ongoingOrders.length})
                      </Typography>
                      <Box sx={{ borderTop: `1px solid ${CUSTOMER_COLORS.border}` }}>
                        {ongoingOrders.map((ord) => (
                          <Box
                            key={ord.orderId}
                            sx={{
                              py: 1.25,
                              borderBottom: `1px solid ${CUSTOMER_COLORS.border}`,
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              flexWrap: 'wrap',
                              gap: 1,
                            }}
                          >
                            <Typography sx={{ fontSize: '0.85rem', fontWeight: 700, color: CUSTOMER_COLORS.inkPrimary }}>
                              {ord.orderNumber} ({formatCurrencyPhp(ord.total)})
                            </Typography>
                            <Typography sx={{ fontSize: '0.8rem', fontWeight: 700, color: '#b45309' }}>
                              {ord.statusLabel}
                            </Typography>
                          </Box>
                        ))}
                      </Box>
                    </Box>
                  )}

                  {pendingRefunds.length > 0 && (
                    <Box>
                      <Typography sx={{ fontFamily: CUSTOMER_FONTS.heading, fontWeight: 700, fontSize: '0.86rem', color: CUSTOMER_COLORS.inkPrimary, mb: 1 }}>
                        Ongoing Refunds Not Yet Returned ({pendingRefunds.length})
                      </Typography>
                      <Box sx={{ borderTop: `1px solid ${CUSTOMER_COLORS.border}` }}>
                        {pendingRefunds.map((ref) => (
                          <Box
                            key={`${ref.orderId}-${ref.refundId || 'pending'}`}
                            sx={{
                              py: 1.25,
                              borderBottom: `1px solid ${CUSTOMER_COLORS.border}`,
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              flexWrap: 'wrap',
                              gap: 1,
                            }}
                          >
                            <Typography sx={{ fontSize: '0.85rem', fontWeight: 700, color: CUSTOMER_COLORS.inkPrimary }}>
                              {ref.refundNumber ? `${ref.refundNumber} — ` : ''}Order {ref.orderNumber} ({formatCurrencyPhp(ref.amount)})
                            </Typography>
                            <Typography sx={{ fontSize: '0.8rem', fontWeight: 700, color: '#b91c1c' }}>
                              {ref.statusLabel}
                            </Typography>
                          </Box>
                        ))}
                      </Box>
                    </Box>
                  )}
                </Box>
              ) : (
                <Typography sx={{ fontSize: '0.88rem', color: CUSTOMER_COLORS.inkBody, lineHeight: 1.65 }}>
                  You currently have no ongoing orders and no pending refunds. If you request deletion and an Administrator approves it, your account will be deactivated while past completed order receipts remain archived for billing records.
                </Typography>
              )}

              <Box
                sx={{
                  pt: 2,
                  borderTop: `1px solid ${CUSTOMER_COLORS.border}`,
                  display: 'flex',
                  justifyContent: 'flex-end',
                }}
              >
                <Button
                  variant="contained"
                  disabled={!eligibility.eligible}
                  onClick={handleOpenDeletionRequestModal}
                  sx={{
                    ...customerDangerButtonSx,
                    minHeight: 40,
                    px: 3,
                    boxShadow: 'none',
                    '&:hover': { bgcolor: '#b91c1c', boxShadow: 'none' },
                  }}
                >
                  Request Account Deletion
                </Button>
              </Box>
            </Stack>
          )}
        </Box>
      </Box>

      <AccountDeletionModal
        open={requestModalOpen}
        submitting={submittingRequest}
        errorMessage={submitError}
        onCloseModal={handleCloseDeletionRequestModal}
        onSubmitDeletionRequest={handleSubmitDeletionRequest}
      />

      <Dialog
        open={cancelDialogOpen}
        onClose={handleCloseCancelDeletionDialog}
        maxWidth="xs"
        fullWidth
        PaperProps={{ sx: { ...customerDialogPaperSx } }}
      >
        <DialogTitle sx={{ pr: 6 }}>
          <Typography variant="h6" fontWeight={800}>
            Cancel Deletion Request?
          </Typography>
          <IconButton
            aria-label="Close cancel confirmation dialog"
            onClick={() => {
              if (!cancellingRequest) setCancelDialogOpen(false);
            }}
            disabled={cancellingRequest}
            sx={{ position: 'absolute', top: 12, right: 12, color: 'text.secondary' }}
          >
            <i className="fi fi-rr-cross" style={{ fontSize: 13 }} />
          </IconButton>
        </DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.6 }}>
            Withdrawing this request will notify the Administrator that you want to keep your Mega Pacific customer account active.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button
            variant="contained"
            fullWidth
            disabled={cancellingRequest}
            onClick={handleConfirmCancelDeletionRequest}
            sx={{ ...customerPrimaryButtonSx, minHeight: 42 }}
          >
            {cancellingRequest ? (
              <Stack direction="row" spacing={1} alignItems="center">
                <CircularProgress size={16} color="inherit" />
                <span>Cancelling Request...</span>
              </Stack>
            ) : (
              'Keep My Account Active'
            )}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export default AccountDeletionSection;
