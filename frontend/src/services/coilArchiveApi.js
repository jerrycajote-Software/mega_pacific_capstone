import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || '';

const buildAuthHeaders = (token) => ({
  headers: { Authorization: `Bearer ${token}` },
});

// Fetch coils that Logistics has moved into the archive
export const fetchArchivedCoils = async (token) => {
  const response = await axios.get(
    `${API_URL}/api/logistic/coils?archived=true`,
    buildAuthHeaders(token)
  );
  return Array.isArray(response.data?.data) ? response.data.data : [];
};

// Soft-archive an active coil material so Sales and customers cannot use it
export const archiveCoilMaterial = async (coilId, reason, token) => {
  const response = await axios.patch(
    `${API_URL}/api/logistic/coils/${coilId}/archive`,
    { reason: String(reason || '').trim() },
    buildAuthHeaders(token)
  );
  return response.data;
};

// Restore an archived coil material back to active Coil Inventory
export const restoreArchivedCoilMaterial = async (coilId, reason, token) => {
  const response = await axios.patch(
    `${API_URL}/api/logistic/coils/${coilId}/restore`,
    { reason: String(reason || '').trim() },
    buildAuthHeaders(token)
  );
  return response.data;
};
