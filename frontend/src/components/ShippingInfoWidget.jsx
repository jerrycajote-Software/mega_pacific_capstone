import React from 'react';
import {
  Box,
  Button,
  Grid,
  Typography,
  TextField,
  MenuItem,
  Avatar,
  Fade,
} from '@mui/material';

import {
  getAvailableProvinces,
  getLocationsForProvince,
} from '../utils/locationService';
import {
  CustomAccountCircleIcon,
  CustomMailIcon,
  CustomPhoneIcon,
  CustomLocationOnIcon
} from './icons';

const ShippingInfoWidget = ({
  formData,
  errors,
  hasProfile,
  isEditingAddress,
  onEdit,
  onCancelEdit,
  onInputChange,
  addresses = [],
  selectedAddressId,
  onSelectAddress,
  hideHeader = false,
  compactSavedSummary = false,
}) => {
  const showAddressForm = !hasProfile || isEditingAddress;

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

          {!showAddressForm ? (
            <Button
              type="button"
              size="small"
              variant="text"
              onClick={onEdit}
              sx={{ textTransform: 'none', fontWeight: 700, p: 0, minWidth: 'auto' }}
            >
              Change Address
            </Button>
          ) : (
            hasProfile && (
              <Button
                type="button"
                size="small"
                variant="text"
                onClick={onCancelEdit}
                sx={{ textTransform: 'none', fontWeight: 700, p: 0, minWidth: 'auto' }}
              >
                Cancel Changes
              </Button>
            )
          )}
        </Box>
      )}

      <Fade in timeout={300}>
        <Box>
          {showAddressForm ? (
            /* Editable Form */
            <Grid container spacing={2.5}>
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
                  InputProps={{
                    startAdornment: (
                      <CustomAccountCircleIcon size={16} color="#64748b" style={{ marginRight: '8px' }} />
                    ),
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
                  value={formData.customerEmail}
                  onChange={onInputChange}
                  error={!!errors.customerEmail}
                  helperText={errors.customerEmail}
                  InputProps={{
                    startAdornment: (
                      <CustomMailIcon size={16} color="#64748b" style={{ marginRight: '8px' }} />
                    ),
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
                  InputProps={{
                    startAdornment: (
                      <CustomPhoneIcon size={16} color="#64748b" style={{ marginRight: '8px' }} />
                    ),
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
                  {getLocationsForProvince(
                    formData.province || 'Cavite'
                  ).map((loc) => (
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
                  InputProps={{
                    readOnly: true,
                    startAdornment: (
                      <CustomLocationOnIcon size={16} color="#64748b" style={{ marginRight: '8px' }} />
                    ),
                  }}
                  sx={{ bgcolor: 'rgba(0,0,0,0.02)' }}
                  error={!!errors.zipCode}
                  helperText={formData.zipCode ? "Auto-filled based on City / Municipality" : (errors.zipCode || "")}
                />
              </Grid>
              <Grid size={{ xs: 12 }}>
                <TextField
                  fullWidth
                  label="Complete Address (Street, Building, Barangay)"
                  name="address"
                  required
                  placeholder="ex. Unit 4B, 123 Emerald St., Brgy. San Isidro"
                  value={formData.address}
                  onChange={onInputChange}
                  error={!!errors.address}
                  helperText={errors.address}
                  InputProps={{
                    startAdornment: (
                      <CustomLocationOnIcon size={16} color="#64748b" style={{ marginRight: '8px' }} />
                    ),
                  }}
                />
              </Grid>
            </Grid>
          ) : (
            <Box>
              {addresses.length > 1 && (
                <Box sx={{ mb: 1.5 }}>
                  <Typography variant="caption" fontWeight={700} sx={{ display: 'block', mb: 0.75, color: 'text.secondary' }}>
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
                    px: 2,
                    py: 1.5,
                    borderRadius: '10px',
                    bgcolor: '#f8fafc',
                    border: '1px solid #e2e8f0',
                  }}
                >
                  <Typography
                    sx={{
                      fontSize: '0.86rem',
                      color: '#334155',
                      lineHeight: 1.5,
                    }}
                  >
                    <Box component="span" sx={{ fontWeight: 700, color: '#0f172a' }}>
                      {formData.customerName}
                    </Box>
                    {' · '}
                    {formData.contactNumber}
                    {' · '}
                    {formData.address}, {formData.city}, {formData.province} {formData.zipCode}
                  </Typography>
                  {formData.customerEmail && (
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.35 }}>
                      Receipt updates to {formData.customerEmail}
                    </Typography>
                  )}
                </Box>
              ) : (
                <Box
                  sx={{
                    p: 2,
                    borderRadius: '10px',
                    bgcolor: '#f8fafc',
                    border: '1px solid #e2e8f0',
                    transition: 'border-color 0.2s ease',
                    '&:hover': {
                      borderColor: '#1e3a8a',
                    },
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
                      <Box
                        sx={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 0.5,
                          mb: 0.5,
                        }}
                      >
                        <CustomPhoneIcon size={13} color="#94a3b8" />
                        <Typography variant="body2" color="text.secondary">
                          {formData.contactNumber}
                        </Typography>
                      </Box>
                      <Typography variant="body1" sx={{ mb: 0.5 }}>
                        {formData.address}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        {formData.city}, {formData.province} {formData.zipCode}
                      </Typography>
                      <Box
                        sx={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 0.5,
                          mt: 1,
                        }}
                      >
                        <CustomMailIcon size={13} color="#94a3b8" />
                        <Typography variant="body2" color="text.secondary">
                          {formData.customerEmail}
                        </Typography>
                      </Box>
                    </Box>
                  </Box>
                </Box>
              )}
            </Box>
          )}
        </Box>
      </Fade>
    </Box>
  );
};

export default ShippingInfoWidget;
