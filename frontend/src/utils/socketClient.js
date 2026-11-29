import { io } from 'socket.io-client';

const getStoredAuthToken = () => {
  const stored = localStorage.getItem('appToken');
  if (!stored || stored === 'null' || stored === 'undefined' || stored.split('.').length !== 3) {
    return null;
  }
  return stored;
};

// Create a Socket.IO client that attaches the signed-in user's JWT for server-side verification
export const createAppSocket = (user = null, options = {}) => {
  const API_URL = import.meta.env.VITE_API_URL || '';
  const token = getStoredAuthToken();

  return io(API_URL, {
    ...options,
    auth: {
      ...(token ? { token } : {}),
      ...(user ? { user } : {}),
      ...(options.auth || {})
    }
  });
};
