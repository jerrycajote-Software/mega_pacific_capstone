import React from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Box,
  Typography,
  Button,
  Avatar,
  CircularProgress,
} from '@mui/material';

export const ProfilePhotoPreviewModal = ({
  open,
  previewUrl,
  onClose,
  onConfirmSave,
  saving = false,
}) => {
  return (
    <Dialog
      open={open}
      onClose={(_event, reason) => {
        if (reason !== 'backdropClick' && !saving) onClose?.();
      }}
      maxWidth="xs"
      fullWidth
      slotProps={{
        paper: {
          sx: {
            borderRadius: '12px',
            border: '1px solid #e2e8f0',
            boxShadow: '0 20px 44px rgba(15, 23, 42, 0.16)',
            p: 1,
            textAlign: 'center',
          },
        },
      }}
    >
      <DialogTitle sx={{ fontFamily: '"Roboto", sans-serif', fontWeight: 800, fontSize: '1.15rem', pb: 1, color: '#0f172a' }}>
        Update Profile Photo
      </DialogTitle>

      <DialogContent sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', py: 2 }}>
        <Box sx={{ position: 'relative', mb: 2 }}>
          <Avatar
            src={previewUrl || undefined}
            sx={{
              width: 136,
              height: 136,
              border: '3px solid #1e3a8a',
              bgcolor: '#eff6ff',
            }}
          />
        </Box>

        <Typography sx={{ fontFamily: '"Roboto", sans-serif', fontSize: '13.5px', color: '#475569', maxWidth: 290, lineHeight: 1.55 }}>
          Preview of your new profile photo. It will appear on your profile card, header menu, and support chat.
        </Typography>
      </DialogContent>

      <DialogActions
        sx={{
          px: 3,
          pb: 2.5,
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '12px',
          alignItems: 'stretch',
        }}
      >
        <Button
          onClick={onClose}
          disabled={saving}
          variant="outlined"
          sx={{
            minHeight: 44,
            borderRadius: '8px',
            textTransform: 'none',
            fontFamily: '"Roboto", sans-serif',
            fontWeight: 700,
            borderColor: '#cbd5e1',
            color: '#0f172a',
          }}
        >
          Cancel
        </Button>

        <Button
          onClick={onConfirmSave}
          disabled={saving}
          variant="contained"
          sx={{
            minHeight: 44,
            borderRadius: '8px',
            textTransform: 'none',
            fontFamily: '"Roboto", sans-serif',
            fontWeight: 700,
            background: 'none',
            bgcolor: '#1e3a8a',
            color: '#ffffff',
            boxShadow: 'none',
            '&:hover': { background: 'none', bgcolor: '#172554', boxShadow: 'none' },
          }}
        >
          {saving ? <CircularProgress size={18} color="inherit" /> : 'Save Profile Photo'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export const RemovePhotoConfirmDialog = ({
  open,
  onClose,
  onConfirmRemove,
  removing = false,
}) => {
  return (
    <Dialog
      open={open}
      onClose={(_event, reason) => {
        if (reason !== 'backdropClick' && !removing) onClose?.();
      }}
      maxWidth="xs"
      fullWidth
      slotProps={{
        paper: {
          sx: {
            borderRadius: '12px',
            border: '1px solid #e2e8f0',
            boxShadow: '0 20px 44px rgba(15, 23, 42, 0.16)',
            p: 1,
          },
        },
      }}
    >
      <DialogTitle sx={{ fontFamily: '"Roboto", sans-serif', fontWeight: 800, fontSize: '1.15rem', color: '#0f172a' }}>
        Remove Profile Photo?
      </DialogTitle>

      <DialogContent>
        <Typography sx={{ fontFamily: '"Roboto", sans-serif', fontSize: '13.5px', color: '#475569', lineHeight: 1.6 }}>
          Are you sure you want to remove your custom profile photo? Your account will revert to the default profile picture across all screens.
        </Typography>
      </DialogContent>

      <DialogActions
        sx={{
          px: 3,
          pb: 2.5,
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '12px',
          alignItems: 'stretch',
        }}
      >
        <Button
          onClick={onClose}
          disabled={removing}
          variant="outlined"
          sx={{
            minHeight: 44,
            borderRadius: '8px',
            textTransform: 'none',
            fontFamily: '"Roboto", sans-serif',
            fontWeight: 700,
            borderColor: '#cbd5e1',
            color: '#0f172a',
          }}
        >
          Keep Photo
        </Button>

        <Button
          onClick={onConfirmRemove}
          disabled={removing}
          variant="contained"
          color="error"
          sx={{
            minHeight: 44,
            borderRadius: '8px',
            textTransform: 'none',
            fontFamily: '"Roboto", sans-serif',
            fontWeight: 700,
            boxShadow: 'none',
          }}
        >
          {removing ? <CircularProgress size={18} color="inherit" /> : 'Remove Photo'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};
