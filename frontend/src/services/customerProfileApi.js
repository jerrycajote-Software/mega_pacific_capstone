import axios from 'axios';

const getApiBaseUrl = () => import.meta.env.VITE_API_URL || '';

const buildAuthHeaders = (token) => ({
  headers: { Authorization: `Bearer ${token}` },
});

// Fetch the signed-in customer's profile details and saved delivery addresses
export const fetchCustomerProfile = async (token) => {
  const response = await axios.get(`${getApiBaseUrl()}/api/auth/profile`, buildAuthHeaders(token));
  return response.data;
};

// Save or reset the customer's profile avatar image
export const updateCustomerProfilePhoto = async (avatarUrl, token) => {
  const response = await axios.put(
    `${getApiBaseUrl()}/api/auth/profile/photo`,
    { avatarUrl },
    buildAuthHeaders(token)
  );
  return response.data;
};

// Create a new delivery address for the customer
export const createCustomerAddress = async (addressPayload, token) => {
  const response = await axios.post(
    `${getApiBaseUrl()}/api/auth/addresses`,
    addressPayload,
    buildAuthHeaders(token)
  );
  return response.data;
};

// Update an existing saved delivery address
export const updateCustomerAddress = async (addressId, addressPayload, token) => {
  const response = await axios.put(
    `${getApiBaseUrl()}/api/auth/addresses/${addressId}`,
    addressPayload,
    buildAuthHeaders(token)
  );
  return response.data;
};

// Mark one saved delivery address as the default checkout destination
export const setCustomerDefaultAddress = async (addressId, token) => {
  const response = await axios.put(
    `${getApiBaseUrl()}/api/auth/addresses/${addressId}/default`,
    {},
    buildAuthHeaders(token)
  );
  return response.data;
};

// Remove a saved non-default delivery address
export const deleteCustomerAddress = async (addressId, token) => {
  const response = await axios.delete(
    `${getApiBaseUrl()}/api/auth/addresses/${addressId}`,
    buildAuthHeaders(token)
  );
  return response.data;
};
