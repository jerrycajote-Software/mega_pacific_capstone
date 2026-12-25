import React, { useState } from 'react';
import {
  Avatar,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  IconButton,
  MenuItem,
  TextField,
  Typography,
} from '@mui/material';
import {
  getAvailableProvinces,
  getLocationsForProvince,
} from '../utils/locationService';
import {
  composeDeliveryAddress,
  parseDeliveryAddress,
} from '../utils/addressLineFormatter';
import {
  CustomAccountCircleIcon,
  CustomLocationOnIcon,
  CustomMailIcon,
  CustomPhoneIcon,
} from './icons';
import {
  CUSTOMER_COLORS,
  CUSTOMER_FONTS,
  customerDialogPaperSx,
  customerPairedDialogActionsSx,
  customerPrimaryButtonSx,
  customerSecondaryButtonSx,
} from '../config/customerThemeTokens';

// Shared delivery address form reused both inline (new customer) and inside the Change Address pop-up
const AddressFormFields = ({ formData, errors, onInputChange, resetKey }) => {
  const [prevResetKey, setPrevResetKey] = useState(resetKey);
  const [streetInput, setStreetInput] = useState(() => parseDeliveryAddress(formData.address).street);
  const [landmarkInput, setLandmarkInput] = useState(() => parseDeliveryAddress(formData.address).landmark);

  // Re-seed local inputs when opening the dialog or switching saved addresses so typing spaces is never stripped
  if (resetKey !== prevResetKey) {
    setPrevResetKey(resetKey);
    const parsed = parseDeliveryAddress(formData.address);
    setStreetInput(parsed.street);
    setLandmarkInput(parsed.landmark);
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

  return (
  <Grid container spacing={2}>
    <Grid size={{ xs: 12, sm: 6 }}>
      <TextField
        fullWidth
        label="Full Name"
        name="customerName"
        required
        value={formData.customerName}
        onChange={onInputChange}
        error={!!errors.customerName}
        helperText={errors.customerName}
        slotProps={{
          input: {
            startAdornment: (
              <CustomAccountCircleIcon size={16} color="#64748b" style={{ marginRight: '8px' }} />
            ),
          },
        }}
      />
    </Grid>
    <Grid size={{ xs: 12, sm: 6 }}>
      <TextField
        fullWidth
        label="Email Address"
        name="customerEmail"
        type="email"
        required
        disabled
        value={formData.customerEmail}
        error={!!errors.customerEmail}
        helperText={errors.customerEmail || 'Linked to your account (cannot be changed)'}
        sx={{ bgcolor: '#f8fafc' }}
        slotProps={{
          input: {
            readOnly: true,
            startAdornment: (
              <CustomMailIcon size={16} color="#64748b" style={{ marginRight: '8px' }} />
            ),
          },
        }}
      />
    </Grid>
    <Grid size={{ xs: 12, sm: 6 }}>
      <TextField
        fullWidth
        label="Contact Number"
        name="contactNumber"
        required
        placeholder="09123456789"
        value={formData.contactNumber}
        onChange={onInputChange}
        error={!!errors.contactNumber}
        helperText={errors.contactNumber || 'Format: 09XXXXXXXXX (11 digits)'}
        slotProps={{
          htmlInput: {
            maxLength: 11,
            inputMode: 'tel',
          },
        }}
        slotProps={{
          input: {
            startAdornment: (
              <CustomPhoneIcon size={16} color="#64748b" style={{ marginRight: '8px' }} />
            ),
          },
        }}
      />
    </Grid>
    <Grid size={{ xs: 12, sm: 6 }}>
      <TextField
        select
        fullWidth
        label="Province"
        name="province"
        required
        value={formData.province || 'Cavite'}
        onChange={onInputChange}
        error={!!errors.province}
        helperText={errors.province}
      >
        {getAvailableProvinces().map((prov) => (
          <MenuItem key={prov} value={prov}>
            {prov}
          </MenuItem>
        ))}
      </TextField>
    </Grid>
    <Grid size={{ xs: 12, sm: 6 }}>
      <TextField
        select
        fullWidth
        label="City / Municipality"
        name="city"
        required
        value={formData.city}
        onChange={onInputChange}
        error={!!errors.city}
        helperText={errors.city}
        disabled={!formData.province}
      >
        <MenuItem value="" disabled>
          Select City / Municipality
        </MenuItem>
        {getLocationsForProvince(formData.province || 'Cavite').map((loc) => (
          <MenuItem key={loc.name} value={loc.name}>
            {loc.name}
          </MenuItem>
        ))}
      </TextField>
    </Grid>
    <Grid size={{ xs: 12, sm: 6 }}>
      <TextField
        fullWidth
        label="Zip Code"
        name="zipCode"
        required
        value={formData.zipCode}
        slotProps={{
          input: {
            readOnly: true,
            startAdornment: (
              <CustomLocationOnIcon size={16} color="#64748b" style={{ marginRight: '8px' }} />
            ),
          },
        }}
        sx={{ bgcolor: 'rgba(0,0,0,0.02)' }}
        error={!!errors.zipCode}
        helperText={formData.zipCode ? 'Auto-filled based on City / Municipality' : errors.zipCode || ''}
      />
    </Grid>
    <Grid size={{ xs: 12 }}>
      <TextField
        fullWidth
        label="House / Unit No., Street & Barangay"
        name="street"
        required
        placeholder="ex. Unit 4B, 123 Emerald St., Brgy. San Isidro"
        value={streetInput}
        onChange={handleStreetChange}
        error={!!errors.address}
        helperText={errors.address || 'Include house or unit no., street or subdivision, and barangay.'}
        slotProps={{
          input: {
            startAdornment: (
              <CustomLocationOnIcon size={16} color="#64748b" style={{ marginRight: '8px' }} />
            ),
          },
        }}
      />
    </Grid>
    <Grid size={{ xs: 12 }}>
      <TextField
        fullWidth
        label="Landmark (Optional)"
        name="landmark"
        placeholder="ex. Near Brgy. Hall or Blue Gate"
        value={landmarkInput}
        onChange={handleLandmarkChange}
        helperText="Optional clue to help our delivery driver find your location."
      />
    </Grid>
  </Grid>
  );
};

// Build a normalized snapshot of checkout delivery fields to disable Apply when nothing changed
const buildCheckoutAddressSnapshot = (data) =>
  JSON.stringify({
    customerName: String(data?.customerName || '').trim(),
    customerEmail: String(data?.customerEmail || '').trim(),
    contactNumber: String(data?.contactNumber || '').trim(),
    province: String(data?.province || 'Cavite').trim(),
    city: String(data?.city || '').trim(),
    zipCode: String(data?.zipCode || '').trim(),
    address: String(data?.address || '').trim(),
  });

// Displays saved delivery address on checkout and opens a pop-up dialog when editing so the page never expands
const ShippingInfoWidget = ({
  formData,
  errors,
  hasProfile,
  isEditingAddress,
  onEdit,
  onCancelEdit,
  onApplyAddress,
  onInputChange,
  addresses = [],
  selectedAddressId,
  onSelectAddress,
  hideHeader = false,
  compactSavedSummary = false,
}) => {
  const showInlineForm = !hasProfile;
  const isAddressDialogOpen = Boolean(hasProfile && isEditingAddress);
  const [prevDialogOpen, setPrevDialogOpen] = useState(false);
  const [initialDialogSnapshot, setInitialDialogSnapshot] = useState('');

  // Capture a baseline snapshot whenever the address dialog opens
  if (isAddressDialogOpen !== prevDialogOpen) {
    setPrevDialogOpen(isAddressDialogOpen);
    if (isAddressDialogOpen) {
      setInitialDialogSnapshot(buildCheckoutAddressSnapshot(formData));
    }
  }

  const hasAddressChanges = buildCheckoutAddressSnapshot(formData) !== initialDialogSnapshot;

  return (
    <Box>
      {!hideHeader && (
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            mb: 1.5,
          }}
        >
          <Typography variant="subtitle2" fontWeight={700}>
            Delivery Address
          </Typography>

          {hasProfile && (
            <Button
              type="button"
              size="small"
              variant="text"
              onClick={onEdit}
              sx={{
                textTransform: 'none',
                fontWeight: 700,
                p: 0,
                minWidth: 'auto',
                color: CUSTOMER_COLORS.navy,
                textDecoration: 'none',
                '&:hover': { bgcolor: 'transparent', color: CUSTOMER_COLORS.navyHover, textDecoration: 'none' },
              }}
            >
              Change Address
            </Button>
          )}
        </Box>
      )}

      {showInlineForm ? (
        <AddressFormFields
          formData={formData}
          errors={errors}
          onInputChange={onInputChange}
          resetKey={`inline-${selectedAddressId || 'new'}`}
        />
      ) : (
        <Box>
          {addresses.length > 1 && (
            <Box sx={{ mb: 1.25 }}>
              <Typography variant="caption" fontWeight={700} sx={{ display: 'block', mb: 0.5, color: 'text.secondary' }}>
                Select Delivery Address
              </Typography>
              <TextField
                select
                fullWidth
                value={selectedAddressId || ''}
                onChange={(e) => onSelectAddress(e.target.value)}
                size="small"
              >
                {addresses.map((addr) => (
                  <MenuItem key={addr.id} value={addr.id}>
                    {addr.address}, {addr.city} {addr.isDefault && '(Default)'}
                  </MenuItem>
                ))}
              </TextField>
            </Box>
          )}

          {compactSavedSummary ? (
            <Box
              sx={{
                px: 1.75,
                py: 1.25,
                borderRadius: '6px',
                bgcolor: '#f8fafc',
                border: `1px solid ${CUSTOMER_COLORS.border}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 1.5,
              }}
            >
              <Box sx={{ minWidth: 0, flex: '1 1 240px' }}>
                <Typography
                  sx={{
                    fontSize: '0.84rem',
                    color: '#0f172a',
                    fontWeight: 700,
                    lineHeight: 1.4,
                  }}
                >
                  Delivering to: {formData.customerName} · {formData.contactNumber}
                </Typography>
                <Typography
                  sx={{
                    fontSize: '0.8rem',
                    color: '#475569',
                    lineHeight: 1.4,
                    mt: 0.25,
                  }}
                >
                  {formData.address}, {formData.city}, {formData.province} {formData.zipCode}
                </Typography>
                {formData.customerEmail && (
                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.2 }}>
                    Receipt updates to {formData.customerEmail}
                  </Typography>
                )}
              </Box>

              {hasProfile && (
                <Button
                  type="button"
                  size="small"
                  variant="text"
                  onClick={onEdit}
                  sx={{
                    p: 0,
                    minWidth: 'auto',
                    textTransform: 'none',
                    fontFamily: CUSTOMER_FONTS.heading,
                    fontWeight: 700,
                    fontSize: '0.82rem',
                    color: CUSTOMER_COLORS.navy,
                    textDecoration: 'none',
                    flexShrink: 0,
                    '&:hover': { bgcolor: 'transparent', color: CUSTOMER_COLORS.navyHover, textDecoration: 'none' },
                  }}
                >
                  Change Address
                </Button>
              )}
            </Box>
          ) : (
            <Box
              sx={{
                p: 2,
                borderRadius: '10px',
                bgcolor: '#f8fafc',
                border: '1px solid #e2e8f0',
              }}
            >
              <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5 }}>
                <Avatar
                  sx={{
                    bgcolor: '#eff6ff',
                    color: '#1e3a8a',
                    border: '1px solid #bfdbfe',
                    width: 36,
                    height: 36,
                  }}
                >
                  <CustomLocationOnIcon size={18} color="#1e3a8a" />
                </Avatar>
                <Box sx={{ flex: 1 }}>
                  <Typography variant="subtitle1" fontWeight={700} gutterBottom>
                    {formData.customerName}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {formData.contactNumber}
                  </Typography>
                  <Typography variant="body1" sx={{ my: 0.5 }}>
                    {formData.address}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {formData.city}, {formData.province} {formData.zipCode}
                  </Typography>
                </Box>
              </Box>
            </Box>
          )}
        </Box>
      )}

      {/* Pop-up modal for editing the delivery address without expanding the checkout page */}
      <Dialog
        open={isAddressDialogOpen}
        onClose={(_event, reason) => {
          if (reason !== 'backdropClick') onCancelEdit?.();
        }}
        maxWidth="sm"
        fullWidth
        slotProps={{ paper: { sx: customerDialogPaperSx } }}
      >
        <DialogTitle
          sx={{
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: 2,
            px: { xs: 2.5, sm: 3 },
            pt: 2.5,
            pb: 1.5,
            borderBottom: `1px solid ${CUSTOMER_COLORS.border}`,
          }}
        >
          <Box>
            <Typography
              sx={{
                fontFamily: CUSTOMER_FONTS.heading,
                fontWeight: 800,
                fontSize: '1.1rem',
                color: CUSTOMER_COLORS.inkPrimary,
              }}
            >
              Change Delivery Address
            </Typography>
            <Typography
              sx={{
                fontFamily: CUSTOMER_FONTS.body,
                fontSize: '12.5px',
                color: CUSTOMER_COLORS.inkMuted,
                mt: 0.35,
              }}
            >
              Update your delivery details below. Delivery fee updates automatically based on your city.
            </Typography>
          </Box>
          <IconButton
            onClick={onCancelEdit}
            size="small"
            aria-label="Close delivery address modal"
            sx={{
              color: CUSTOMER_COLORS.inkBody,
              bgcolor: CUSTOMER_COLORS.surfaceMuted,
              borderRadius: '6px',
              '&:hover': { bgcolor: CUSTOMER_COLORS.border },
            }}
          >
            <i className="fi fi-rr-cross" style={{ fontSize: '12px' }} />
          </IconButton>
        </DialogTitle>

        <DialogContent sx={{ px: { xs: 2.5, sm: 3 }, pt: '20px !important', pb: 2.5 }}>
          <AddressFormFields
            formData={formData}
            errors={errors}
            onInputChange={onInputChange}
            resetKey={`dialog-${isAddressDialogOpen ? 'open' : 'closed'}-${selectedAddressId || 'new'}`}
          />
        </DialogContent>

        <DialogActions
          sx={{
            ...customerPairedDialogActionsSx,
            pt: 1.75,
            borderTop: `1px solid ${CUSTOMER_COLORS.border}`,
          }}
        >
          <Button
            type="button"
            fullWidth
            onClick={onCancelEdit}
            sx={{ ...customerSecondaryButtonSx, borderRadius: '6px' }}
          >
            Cancel Changes
          </Button>
          <Button
            type="button"
            fullWidth
            disabled={!hasAddressChanges}
            onClick={onApplyAddress || onCancelEdit}
            sx={{ ...customerPrimaryButtonSx, borderRadius: '6px' }}
          >
            Apply Delivery Address
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default ShippingInfoWidget;
