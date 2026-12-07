// API client helpers for viewing and restoring archived products in the Sales portal

import axios from 'axios';

const getApiBaseUrl = () => import.meta.env.VITE_API_URL || '';

// Fetch all archived products hidden from the active pre-order catalog
export const fetchArchivedProducts = async (token) => {
  const API_URL = getApiBaseUrl();
  const response = await axios.get(`${API_URL}/api/sales/pre-order-products/archived`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  return response.data;
};

// Restore an archived product and its variants back to the active pre-order catalog
export const restoreArchivedProduct = async (productId, token) => {
  const API_URL = getApiBaseUrl();
  const response = await axios.patch(
    `${API_URL}/api/sales/pre-order-products/${productId}/restore`,
    {},
    { headers: { Authorization: `Bearer ${token}` } }
  );
  return response.data;
};
