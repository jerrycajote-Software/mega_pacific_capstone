import React, { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Divider,
  FormControl,
  IconButton,
  InputLabel,
  MenuItem,
  Modal,
  Paper,
  Select,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import {
  CUSTOMER_COLORS,
  CUSTOMER_FONTS,
  customerDialogPaperSx,
  customerInputSx,
  customerPrimaryButtonSx,
  customerSecondaryButtonSx,
} from '../../config/customerThemeTokens';
import {
  getAvailableProvinces,
  getLocationsForProvince,
} from '../../utils/locationService';
import {
  composeDeliveryAddress,
  parseDeliveryAddress,
} from '../../utils/addressLineFormatter';

// Build a normalized snapshot of address fields so edit mode can detect real changes
const buildAddressSnapshot = (data) =>
  JSON.stringify({
    contactNumber: String(data?.contactNumber || '').trim(),
    province: String(data?.province || 'Cavite').trim(),
    city: String(data?.city || '').trim(),
    zipCode: String(data?.zipCode || '').trim(),
    address: String(data?.address || '').trim(),
  });

// Modal dialog for adding a new jobsite delivery address or editing an existing one
const AddressFormModal = ({
  open,
  editingAddressId,
  formData,
  formError,
  saving,
  onClose,
  onSubmit,
  onInputChange,
  onContactNumberChange,
}) => {
  const [prevDialogState, setPrevDialogState] = useState({ open: false, editingAddressId: null });
  const [initialSnapshot, setInitialSnapshot] = useState('');
  const [streetInput, setStreetInput] = useState('');
  const [landmarkInput, setLandmarkInput] = useState('');

  // Capture a baseline snapshot and split street/landmark whenever the modal opens or switches address
  if (open !== prevDialogState.open || editingAddressId !== prevDialogState.editingAddressId) {
    setPrevDialogState({ open, editingAddressId });
    if (open) {
      setInitialSnapshot(buildAddressSnapshot(formData));
      const parsed = parseDeliveryAddress(formData.address);
      setStreetInput(parsed.street);
      setLandmarkInput(parsed.landmark);
    }
  }

  const handleStreetChange = (event) => {
    const nextStreet = event.target.value;
    setStreetInput(nextStreet);
    onInputChange({
      target: {
        name: 'address',
        value: composeDeliveryAddress({ street: nextStreet, landmark: landmarkInput }),
      },
    });
  };

  const handleLandmarkChange = (event) => {
    const nextLandmark = event.target.value;
    setLandmarkInput(nextLandmark);
    onInputChange({
      target: {
        name: 'address',
        value: composeDeliveryAddress({ street: streetInput, landmark: nextLandmark }),
      },
    });
  };

  const isEditing = Boolean(editingAddressId);
  const hasAddressChanges = !isEditing || buildAddressSnapshot(formData) !== initialSnapshot;
  const isSaveDisabled = saving || (isEditing && !hasAddressChanges);
  return (
    <Modal
      open={open}
      onClose={(_event, reason) => {
        if (reason !== 'backdropClick' && !saving) onClose();
      }}
      sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', p: 2 }}
    >
      <Paper
        elevation={0}
        sx={{
          ...customerDialogPaperSx,
          width: '100%',
          maxWidth: 580,
          maxHeight: '92vh',
          overflowY: 'auto',
          p: { xs: 3, sm: 4 },
          position: 'relative',
        }}
      >
        <IconButton
          onClick={() => {
            if (!saving) onClose();
          }}
          disabled={saving}
          aria-label="Close address dialog"
          sx={{
            position: 'absolute',
            top: 16,
            right: 16,
            bgcolor: CUSTOMER_COLORS.surfaceMuted,
            color: CUSTOMER_COLORS.inkBody,
          }}
        >
          <i className="fi fi-rr-cross" style={{ fontSize: 13 }} />
        </IconButton>

        <Typography
          sx={{
            fontFamily: CUSTOMER_FONTS.heading,
            fontWeight: 900,
            fontSize: '1.35rem',
            color: CUSTOMER_COLORS.inkPrimary,
            pr: 5,
            mb: 0.75,
          }}
        >
          {editingAddressId ? 'Edit Delivery Address' : 'Add New Delivery Address'}
        </Typography>
        <Typography
          sx={{
            fontFamily: CUSTOMER_FONTS.body,
            fontSize: '0.875rem',
            color: CUSTOMER_COLORS.inkMuted,
            mb: 2.5,
          }}
        >
          Save an accurate jobsite or residence address for calculated delivery fees and order drop-off.
        </Typography>
        <Divider sx={{ mb: 3, borderColor: CUSTOMER_COLORS.border }} />

        {formError && (
          <Alert severity="error" sx={{ mb: 2.5, borderRadius: '8px' }}>
            {formError}
          </Alert>
        )}

        <form onSubmit={onSubmit} autoComplete="off">
          <Stack spacing={2.5}>
            <TextField
              fullWidth
              label="Contact Number"
              name="contactNumber"
              value={formData.contactNumber}
              onChange={(e) => onContactNumberChange(e.target.value)}
              placeholder="ex. 09171234567"
              required
              helperText="Format: 09XXXXXXXXX (11-digit Philippine mobile number)"
              sx={customerInputSx}
              slotProps={{
                htmlInput: {
                  maxLength: 11,
                  inputMode: 'tel',
                },
              }}
            />

            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
              <FormControl fullWidth required sx={customerInputSx}>
                <InputLabel id="province-select-label">Province</InputLabel>
                <Select
                  labelId="province-select-label"
                  label="Province"
                  name="province"
                  value={formData.province || 'Cavite'}
                  onChange={onInputChange}
                >
                  {getAvailableProvinces().map((prov) => (
                    <MenuItem key={prov} value={prov}>
                      {prov}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              <FormControl fullWidth required disabled={!formData.province} sx={customerInputSx}>
                <InputLabel id="city-select-label">City / Municipality</InputLabel>
                <Select
                  labelId="city-select-label"
                  label="City / Municipality"
                  name="city"
                  value={formData.city}
                  onChange={onInputChange}
                >
                  <MenuItem value="" disabled>
                    Select City / Municipality
                  </MenuItem>
                  {getLocationsForProvince(formData.province || 'Cavite').map((loc) => (
                    <MenuItem key={loc.name} value={loc.name}>
                      {loc.name}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Box>

            <TextField
              fullWidth
              label="Postal / Zip Code"
              name="zipCode"
              value={formData.zipCode}
              slotProps={{ input: { readOnly: true } }}
              sx={{
                ...customerInputSx,
                '& .MuiOutlinedInput-root': {
                  ...customerInputSx['& .MuiOutlinedInput-root'],
                  bgcolor: CUSTOMER_COLORS.pageBg,
                },
              }}
              helperText={
                formData.zipCode
                  ? 'Auto-filled based on selected City / Municipality'
                  : 'Select a City / Municipality above to auto-fill'
              }
              required
            />

            <TextField
              fullWidth
              label="House / Unit No., Street & Barangay"
              name="street"
              value={streetInput}
              onChange={handleStreetChange}
              placeholder="ex. Lot 12 Blk 4, 123 Aguinaldo St., Brgy. San Agustin"
              helperText="Include house or unit no., street or subdivision, and barangay."
              sx={customerInputSx}
              required
            />

            <TextField
              fullWidth
              label="Landmark (Optional)"
              name="landmark"
              value={landmarkInput}
              onChange={handleLandmarkChange}
              placeholder="ex. Near Water Tower or Blue Gate"
              helperText="Optional clue to help our delivery driver find your location."
              sx={customerInputSx}
            />
          </Stack>

          <Box
            sx={{
              mt: 3.5,
              pt: 2.5,
              borderTop: `1px solid ${CUSTOMER_COLORS.border}`,
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 1.5,
              alignItems: 'stretch',
            }}
          >
            <Button
              onClick={onClose}
              disabled={saving}
              variant="outlined"
              sx={{ ...customerSecondaryButtonSx, minHeight: 44 }}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="contained"
              disabled={isSaveDisabled}
              sx={{ ...customerPrimaryButtonSx, minHeight: 44 }}
            >
              {saving ? (
                <CircularProgress size={20} color="inherit" />
              ) : editingAddressId ? (
                'Save Address Changes'
              ) : (
                'Save New Address'
              )}
            </Button>
          </Box>
        </form>
      </Paper>
    </Modal>
  );
};

export default AddressFormModal;
