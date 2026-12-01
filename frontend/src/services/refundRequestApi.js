// API client helpers for customer order refund requests and Sales review actions

import axios from 'axios';

const getApiBaseUrl = () => import.meta.env.VITE_API_URL || '';

// Submit a customer refund request for an order that is still in Order Placed status
export const submitOrderRefundRequest = async (orderId, { reason }, token) => {
  const API_URL = getApiBaseUrl();
  const response = await axios.post(
    `${API_URL}/api/customer/orders/${orderId}/refund-request`,
    { reason },
    { headers: { Authorization: `Bearer ${token}` } }
  );
  return response.data;
};

// Approve a customer refund request from the Sales portal
export const approveOrderRefundRequest = async (orderId, { salesNotes = '' } = {}, token) => {
  const API_URL = getApiBaseUrl();
  const response = await axios.patch(
    `${API_URL}/api/sales/orders/${orderId}/refund-request/approve`,
    { salesNotes },
    { headers: { Authorization: `Bearer ${token}` } }
  );
  return response.data;
};

// Reject a customer refund request from the Sales portal with a required reason
export const rejectOrderRefundRequest = async (orderId, { salesNotes }, token) => {
  const API_URL = getApiBaseUrl();
  const response = await axios.patch(
    `${API_URL}/api/sales/orders/${orderId}/refund-request/reject`,
    { salesNotes },
    { headers: { Authorization: `Bearer ${token}` } }
  );
  return response.data;
};
