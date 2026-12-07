const LOCAL_HOST_NAMES = new Set(['localhost', '127.0.0.1']);

// Decode a JWT payload safely without throwing on malformed tokens
export const parseJwt = (token) => {
  try {
    return JSON.parse(atob(token.split('.')[1]));
  } catch (_e) {
    return null;
  }
};

// Return the stored JWT string only when it has a valid 3-part token structure
export const getStoredAuthToken = () => {
  const stored = localStorage.getItem('appToken');
  if (!stored || stored === 'null' || stored === 'undefined' || stored.split('.').length !== 3) {
    return null;
  }
  return stored;
};

// Resolve the auth API base URL and fall back to the Vite proxy when accessed from a non-local dev host
export const resolveAuthApiBaseUrl = () => {
  const configuredUrl = String(import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');
  if (!configuredUrl) {
    return '';
  }

  if (import.meta.env.DEV && typeof window !== 'undefined') {
    try {
      const configuredHost = new URL(configuredUrl).hostname;
      const browserHost = window.location.hostname;
      if (LOCAL_HOST_NAMES.has(configuredHost) && !LOCAL_HOST_NAMES.has(browserHost)) {
        return '';
      }
    } catch {
      return configuredUrl;
    }
  }

  return configuredUrl;
};

// Convert Axios network, timeout, or server errors into clear plain-English messages
export const formatAuthRequestError = (error, fallbackMessage) => {
  const serverMessage = error?.response?.data?.error || error?.response?.data?.message;
  if (serverMessage) {
    return serverMessage;
  }

  if (error?.code === 'ECONNABORTED') {
    return 'The request took too long to reach the server. Please try again in a moment.';
  }

  if (!error?.response || error?.code === 'ERR_NETWORK' || error?.message === 'Network Error') {
    return 'Unable to connect to the server right now. Please check your internet connection or try again in a moment.';
  }

  return fallbackMessage;
};
