import React from 'react';
import {
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
} from '@mui/material';
import {
  CUSTOMER_COLORS,
  CUSTOMER_FONTS,
  customerDangerButtonSx,
  customerDialogPaperSx,
  customerPairedDialogActionsSx,
  customerSecondaryButtonSx,
} from '../../config/customerThemeTokens';

// Confirmation dialog before permanently removing a saved delivery address
const DeleteAddressDialog = ({ open, deleting, onClose, onConfirmDelete }) => {
  return (
    <Dialog
      open={open}
      onClose={(_event, reason) => {
        if (reason !== 'backdropClick' && !deleting) onClose();
      }}
      maxWidth="xs"
      fullWidth
      slotProps={{ paper: { sx: { ...customerDialogPaperSx, p: 1 } } }}
    >
      <DialogTitle
        sx={{
          fontFamily: CUSTOMER_FONTS.heading,
          fontWeight: 800,
          color: CUSTOMER_COLORS.inkPrimary,
        }}
      >
        Remove Saved Delivery Address?
      </DialogTitle>
      <DialogContent>
        <DialogContentText
          sx={{
            fontFamily: CUSTOMER_FONTS.body,
            fontSize: '0.9rem',
            color: CUSTOMER_COLORS.inkBody,
            lineHeight: 1.6,
          }}
        >
          Are you sure you want to remove this saved delivery address from your account? This action cannot be undone.
        </DialogContentText>
      </DialogContent>
      <DialogActions sx={customerPairedDialogActionsSx}>
        <Button
          onClick={onClose}
          disabled={deleting}
          variant="outlined"
          sx={{ ...customerSecondaryButtonSx, minHeight: 42 }}
        >
          Keep Address
        </Button>
        <Button
          onClick={onConfirmDelete}
          disabled={deleting}
          variant="contained"
          sx={{ ...customerDangerButtonSx, minHeight: 42 }}
        >
          {deleting ? <CircularProgress size={18} color="inherit" /> : 'Remove Address'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default DeleteAddressDialog;
