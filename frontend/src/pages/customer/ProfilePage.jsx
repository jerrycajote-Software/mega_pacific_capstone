import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  fetchCustomerProfile,
  updateCustomerProfilePhoto,
  createCustomerAddress,
  updateCustomerAddress,
  setCustomerDefaultAddress,
  deleteCustomerAddress,
} from '../../services/customerProfileApi';
import { fetchCustomerDeletionStatus } from '../../services/accountDeletionApi';
import { compressProfilePhoto } from '../../utils/profilePhotoHelper';
import { getZipCodeForLocation } from '../../utils/locationService';
import ProfileIdentityBanner from '../../components/profile/ProfileIdentityBanner';
import SavedAddressesPanel from '../../components/profile/SavedAddressesPanel';
import AddressFormModal from '../../components/profile/AddressFormModal';
import DeleteAddressDialog from '../../components/profile/DeleteAddressDialog';
import AccountDeletionSection from '../../components/profile/AccountDeletionSection';
import {
  ProfilePhotoPreviewModal,
  RemovePhotoConfirmDialog,
} from '../../components/profile/ProfilePhotoModal';
import {
  Alert,
  Box,
  CircularProgress,
  Paper,
  Snackbar,
  Tab,
  Tabs,
  Typography,
} from '@mui/material';
import { CUSTOMER_COLORS, CUSTOMER_FONTS } from '../../config/customerThemeTokens';

const DEFAULT_PROFILE_PHOTO = '/default-profile.png';

const EMPTY_ADDRESS_FORM = {
  contactNumber: '',
  address: '',
  city: '',
  province: 'Cavite',
  zipCode: '',
  isDefault: false,
};

// Customer profile workspace using Option A: Identity Header Banner + Workspace Tabs
const ProfilePage = () => {
  const { user, token, updateUser } = useAuth();

  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('addresses');
  const [addresses, setAddresses] = useState([]);
  const [deletionStatusData, setDeletionStatusData] = useState(null);

  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl || DEFAULT_PROFILE_PHOTO);
  const [pendingPhoto, setPendingPhoto] = useState(null);
  const [photoPreviewOpen, setPhotoPreviewOpen] = useState(false);
  const [savingPhoto, setSavingPhoto] = useState(false);
  const [removePhotoOpen, setRemovePhotoOpen] = useState(false);
  const [removingPhoto, setRemovingPhoto] = useState(false);

  const [isAddressModalOpen, setIsAddressModalOpen] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState(null);
  const [formData, setFormData] = useState(EMPTY_ADDRESS_FORM);
  const [formError, setFormError] = useState('');
  const [savingAddress, setSavingAddress] = useState(false);

  const [deleteConfirmId, setDeleteConfirmId] = useState(null);
  const [isDeletingAddress, setIsDeletingAddress] = useState(false);

  const [toast, setToast] = useState({ open: false, message: '', severity: 'success' });

  const loadCustomerProfile = useCallback(async () => {
    try {
      const [profileRes, deletionRes] = await Promise.allSettled([
        fetchCustomerProfile(token),
        fetchCustomerDeletionStatus(token),
      ]);

      if (profileRes.status === 'fulfilled' && profileRes.value?.data) {
        const profileData = profileRes.value.data;
        setAddresses(profileData.addresses || []);

        if (profileData.avatarUrl !== undefined) {
          const fetchedAvatar = profileData.avatarUrl || DEFAULT_PROFILE_PHOTO;
          setAvatarUrl(fetchedAvatar);
          updateUser?.({ avatarUrl: fetchedAvatar });
        }
      } else {
        setToast({
          open: true,
          message: 'Failed to load your saved delivery addresses.',
          severity: 'error',
        });
      }

      if (deletionRes.status === 'fulfilled' && deletionRes.value?.success) {
        setDeletionStatusData(deletionRes.value.data);
      }
    } catch (err) {
      console.error('Failed to load customer profile:', err);
      setToast({
        open: true,
        message: 'Failed to load your profile information.',
        severity: 'error',
      });
    } finally {
      setLoading(false);
    }
  }, [token, updateUser]);

  useEffect(() => {
    if (token) loadCustomerProfile();
  }, [token, loadCustomerProfile]);

  useEffect(() => {
    if (user?.avatarUrl !== undefined) {
      setAvatarUrl(user.avatarUrl || DEFAULT_PROFILE_PHOTO);
    }
  }, [user?.avatarUrl]);

  const handleSelectProfileTab = (_event, nextTab) => {
    setActiveTab(nextTab);
  };

  const handleSelectPhotoFile = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const compressedDataUrl = await compressProfilePhoto(file);
      setPendingPhoto(compressedDataUrl);
      setPhotoPreviewOpen(true);
    } catch (err) {
      setToast({
        open: true,
        message: err.message || 'Failed to process selected photo.',
        severity: 'error',
      });
    } finally {
      if (event.target) event.target.value = '';
    }
  };

  const handleSaveProfilePhoto = async () => {
    if (!pendingPhoto) return;
    setSavingPhoto(true);
    try {
      const response = await updateCustomerProfilePhoto(pendingPhoto, token);
      if (response?.success) {
        setAvatarUrl(pendingPhoto);
        updateUser?.({ avatarUrl: pendingPhoto });
        setPhotoPreviewOpen(false);
        setPendingPhoto(null);
        setToast({
          open: true,
          message: 'Profile photo updated successfully.',
          severity: 'success',
        });
      } else {
        setToast({
          open: true,
          message: response?.message || 'Failed to update profile photo.',
          severity: 'error',
        });
      }
    } catch (err) {
      console.error('Error saving profile photo:', err);
      setToast({
        open: true,
        message: err.response?.data?.message || 'Failed to save profile photo.',
        severity: 'error',
      });
    } finally {
      setSavingPhoto(false);
    }
  };

  const handleConfirmRemovePhoto = async () => {
    setRemovingPhoto(true);
    try {
      const response = await updateCustomerProfilePhoto(null, token);
      if (response?.success) {
        setAvatarUrl(DEFAULT_PROFILE_PHOTO);
        updateUser?.({ avatarUrl: DEFAULT_PROFILE_PHOTO });
        setRemovePhotoOpen(false);
        setToast({
          open: true,
          message: 'Profile photo reset to default successfully.',
          severity: 'success',
        });
      } else {
        setToast({
          open: true,
          message: response?.message || 'Failed to remove profile photo.',
          severity: 'error',
        });
      }
    } catch (err) {
      console.error('Error removing profile photo:', err);
      setToast({
        open: true,
        message: err.response?.data?.message || 'Failed to remove profile photo.',
        severity: 'error',
      });
    } finally {
      setRemovingPhoto(false);
    }
  };

  const handleAddressInputChange = (event) => {
    const { name, value } = event.target;

    if (name === 'province') {
      setFormData((prev) => ({
        ...prev,
        province: value,
        city: '',
        zipCode: '',
      }));
      setFormError('');
      return;
    }

    if (name === 'city') {
      const zipCode = getZipCodeForLocation(formData.province || 'Cavite', value);
      setFormData((prev) => ({ ...prev, city: value, zipCode }));
      setFormError('');
      return;
    }

    setFormData((prev) => ({ ...prev, [name]: value }));
    setFormError('');
  };

  // Normalize Philippine mobile input to 11 digits starting with 09
  const handleAddressContactNumberChange = (rawValue) => {
    let digits = rawValue.replace(/[^0-9]/g, '');
    if (digits.startsWith('63')) digits = `0${digits.slice(2)}`;
    else if (digits.length > 0 && !digits.startsWith('0') && digits.startsWith('9')) digits = `0${digits}`;
    if (digits.length > 0 && !digits.startsWith('0')) return;
    if (digits.length > 1 && !digits.startsWith('09')) return;
    setFormData((prev) => ({ ...prev, contactNumber: digits.slice(0, 11) }));
    setFormError('');
  };

  const validateAddressForm = () => {
    if (!formData.contactNumber || !formData.address || !formData.city || !formData.province || !formData.zipCode) {
      setFormError('Please fill in all required address fields.');
      return false;
    }
    if (!/^09[0-9]{9}$/.test(formData.contactNumber)) {
      setFormError('Contact number must be an 11-digit Philippine mobile number starting with 09.');
      return false;
    }
    if (!/^[0-9]{4}$/.test(formData.zipCode)) {
      setFormError('Postal / Zip Code must be a 4-digit number.');
      return false;
    }
    return true;
  };

  const handleOpenAddAddressModal = () => {
    setEditingAddressId(null);
    setFormData({
      contactNumber: user?.contactNumber || '',
      address: '',
      city: '',
      province: 'Cavite',
      zipCode: '',
      isDefault: addresses.length === 0,
    });
    setFormError('');
    setIsAddressModalOpen(true);
  };

  const handleOpenEditAddressModal = (addr) => {
    setEditingAddressId(addr.id);
    setFormData({
      contactNumber: addr.contactNumber || '',
      address: addr.address || '',
      city: addr.city || '',
      province: addr.province || 'Cavite',
      zipCode: addr.zipCode || '',
      isDefault: Boolean(addr.isDefault),
    });
    setFormError('');
    setIsAddressModalOpen(true);
  };

  const handleCloseAddressModal = () => {
    setIsAddressModalOpen(false);
    setFormError('');
  };

  const handleSaveAddress = async (event) => {
    event.preventDefault();
    if (!validateAddressForm()) return;
    setSavingAddress(true);
    setFormError('');

    try {
      if (editingAddressId) {
        await updateCustomerAddress(editingAddressId, formData, token);
        setToast({
          open: true,
          message: 'Delivery address updated successfully.',
          severity: 'success',
        });
      } else {
        await createCustomerAddress(formData, token);
        setToast({
          open: true,
          message: 'New delivery address added successfully.',
          severity: 'success',
        });
      }
      setIsAddressModalOpen(false);
      await loadCustomerProfile();
    } catch (err) {
      console.error('Failed to save delivery address:', err);
      setFormError(err.response?.data?.error || 'Failed to save address. Please check your details and try again.');
    } finally {
      setSavingAddress(false);
    }
  };

  const handleSetDefaultAddress = async (addressId) => {
    try {
      await setCustomerDefaultAddress(addressId, token);
      await loadCustomerProfile();
      setToast({
        open: true,
        message: 'Default delivery address updated.',
        severity: 'success',
      });
    } catch (err) {
      console.error('Failed to update default address:', err);
      setToast({
        open: true,
        message: 'Failed to update default delivery address.',
        severity: 'error',
      });
    }
  };

  const handleConfirmDeleteAddress = async () => {
    if (!deleteConfirmId) return;
    setIsDeletingAddress(true);
    try {
      await deleteCustomerAddress(deleteConfirmId, token);
      await loadCustomerProfile();
      setToast({
        open: true,
        message: 'Delivery address removed successfully.',
        severity: 'success',
      });
    } catch (err) {
      console.error('Failed to delete delivery address:', err);
      setToast({
        open: true,
        message: 'Failed to remove delivery address.',
        severity: 'error',
      });
    } finally {
      setIsDeletingAddress(false);
      setDeleteConfirmId(null);
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', py: 15, gap: 2 }}>
        <CircularProgress sx={{ color: CUSTOMER_COLORS.navy }} />
        <Typography variant="body2" color="text.secondary">
          Loading your profile...
        </Typography>
      </Box>
    );
  }

  const defaultAddress = addresses.find((a) => a.isDefault) || addresses[0];
  const hasCustomPhoto = Boolean(avatarUrl && avatarUrl !== DEFAULT_PROFILE_PHOTO);

  const deletionIndicatorColor = deletionStatusData?.activeRequest
    ? CUSTOMER_COLORS.warning
    : deletionStatusData?.eligibility?.eligible
      ? CUSTOMER_COLORS.success
      : CUSTOMER_COLORS.danger;

  return (
    <Box
      sx={{
        pb: 10,
        maxWidth: 1120,
        mx: 'auto',
        px: { xs: 1.5, sm: 2.5, md: 0 },
      }}
    >
      <Box sx={{ mb: 3 }}>
        <Typography
          variant="h4"
          sx={{
            fontFamily: CUSTOMER_FONTS.heading,
            fontWeight: 800,
            color: CUSTOMER_COLORS.inkPrimary,
            letterSpacing: '-0.02em',
            fontSize: { xs: '1.5rem', sm: '1.85rem' },
          }}
        >
          My Profile
        </Typography>
        <Typography
          sx={{
            fontFamily: CUSTOMER_FONTS.body,
            fontSize: '0.9rem',
            color: CUSTOMER_COLORS.inkMuted,
            mt: 0.35,
          }}
        >
          Manage your account details, jobsite delivery locations, and account status.
        </Typography>
      </Box>

      {/* Single unified settings sheet separating identity, navigation tabs, and active workspace by hairlines */}
      <Paper
        elevation={0}
        sx={{
          bgcolor: '#ffffff',
          border: `1px solid ${CUSTOMER_COLORS.border}`,
          borderRadius: '10px',
          overflow: 'hidden',
          boxShadow: 'none',
        }}
      >
        <ProfileIdentityBanner
          user={user}
          avatarUrl={avatarUrl || DEFAULT_PROFILE_PHOTO}
          hasCustomPhoto={hasCustomPhoto}
          addressCount={addresses.length}
          defaultAddress={defaultAddress}
          onSelectPhotoFile={handleSelectPhotoFile}
          onOpenRemovePhotoDialog={() => setRemovePhotoOpen(true)}
        />

        <Box sx={{ borderBottom: `1px solid ${CUSTOMER_COLORS.border}`, px: { xs: 2, sm: 3.5 }, bgcolor: '#fcfcfd' }}>
          <Tabs
            value={activeTab}
            onChange={handleSelectProfileTab}
            aria-label="Customer profile sections"
            sx={{
              minHeight: 46,
              '& .MuiTabs-indicator': {
                backgroundColor: CUSTOMER_COLORS.navy,
                height: 2,
              },
            }}
          >
            <Tab
              value="addresses"
              label={
                <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75 }}>
                  <span>Delivery Addresses</span>
                  <Box
                    component="span"
                    sx={{
                      fontSize: '0.78rem',
                      fontWeight: 600,
                      color: activeTab === 'addresses' ? CUSTOMER_COLORS.navy : '#94a3b8',
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    ({addresses.length})
                  </Box>
                </Box>
              }
              sx={{
                textTransform: 'none',
                fontFamily: CUSTOMER_FONTS.heading,
                fontWeight: 700,
                fontSize: '0.85rem',
                minHeight: 46,
                px: 0,
                mr: 3.5,
                color: CUSTOMER_COLORS.inkMuted,
                '&.Mui-selected': { color: CUSTOMER_COLORS.navy },
              }}
            />

            <Tab
              value="account"
              label={
                <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.85 }}>
                  <span>Account Deletion</span>
                  {deletionStatusData && (
                    <Box
                      component="span"
                      aria-hidden="true"
                      sx={{
                        width: 8,
                        height: 8,
                        borderRadius: '50%',
                        bgcolor: deletionIndicatorColor,
                        display: 'inline-block',
                      }}
                    />
                  )}
                </Box>
              }
              sx={{
                textTransform: 'none',
                fontFamily: CUSTOMER_FONTS.heading,
                fontWeight: 700,
                fontSize: '0.85rem',
                minHeight: 46,
                px: 0,
                color: CUSTOMER_COLORS.inkMuted,
                '&.Mui-selected': { color: CUSTOMER_COLORS.navy },
              }}
            />
          </Tabs>
        </Box>

        {activeTab === 'addresses' ? (
          <SavedAddressesPanel
            addresses={addresses}
            onOpenAddAddressModal={handleOpenAddAddressModal}
            onOpenEditAddressModal={handleOpenEditAddressModal}
            onSetDefaultAddress={handleSetDefaultAddress}
            onRequestDeleteAddress={(id) => setDeleteConfirmId(id)}
          />
        ) : (
          <AccountDeletionSection
            token={token}
            initialStatusData={deletionStatusData}
            onStatusChange={setDeletionStatusData}
            onShowFeedback={(message, severity = 'success') => setToast({ open: true, message, severity })}
          />
        )}
      </Paper>

      <AddressFormModal
        open={isAddressModalOpen}
        editingAddressId={editingAddressId}
        formData={formData}
        formError={formError}
        saving={savingAddress}
        onClose={handleCloseAddressModal}
        onSubmit={handleSaveAddress}
        onInputChange={handleAddressInputChange}
        onContactNumberChange={handleAddressContactNumberChange}
      />

      <DeleteAddressDialog
        open={Boolean(deleteConfirmId)}
        deleting={isDeletingAddress}
        onClose={() => setDeleteConfirmId(null)}
        onConfirmDelete={handleConfirmDeleteAddress}
      />

      <ProfilePhotoPreviewModal
        open={photoPreviewOpen}
        previewUrl={pendingPhoto}
        onClose={() => {
          setPhotoPreviewOpen(false);
          setPendingPhoto(null);
        }}
        onConfirmSave={handleSaveProfilePhoto}
        saving={savingPhoto}
      />

      <RemovePhotoConfirmDialog
        open={removePhotoOpen}
        onClose={() => setRemovePhotoOpen(false)}
        onConfirmRemove={handleConfirmRemovePhoto}
        removing={removingPhoto}
      />

      <Snackbar
        open={toast.open}
        autoHideDuration={3500}
        onClose={() => setToast((prev) => ({ ...prev, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          onClose={() => setToast((prev) => ({ ...prev, open: false }))}
          severity={toast.severity}
          variant="filled"
          sx={{ borderRadius: '8px', fontWeight: 700 }}
        >
          {toast.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default ProfilePage;
