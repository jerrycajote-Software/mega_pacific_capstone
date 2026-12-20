import { useEffect, useState } from 'react';
import axios from 'axios';
import { createAppSocket } from '../utils/socketClient';

// Shared store so header, mobile drawer, and support dock share one presence stream
let currentPresence = {
  isSalesOnline: false,
  onlineSalesCount: 0,
  isLoaded: false,
};

const listeners = new Set();
let sharedSocket = null;
let hasFetchedInitial = false;

const notifyListeners = () => {
  listeners.forEach((listener) => listener({ ...currentPresence }));
};

const updatePresenceState = (payload) => {
  if (!payload || typeof payload !== 'object') return;
  const nextCount = Number(payload.onlineSalesCount) || 0;
  const nextOnline = Boolean(payload.isSalesOnline) || nextCount > 0;
  currentPresence = {
    isSalesOnline: nextOnline,
    onlineSalesCount: nextCount,
    isLoaded: true,
  };
  notifyListeners();
};

const fetchInitialSalesPresence = async () => {
  if (hasFetchedInitial) return;
  hasFetchedInitial = true;
  try {
    const API_URL = import.meta.env.VITE_API_URL || '';
    const res = await axios.get(`${API_URL}/api/inquiries/sales-status`);
    if (res.data?.success && res.data?.data) {
      updatePresenceState(res.data.data);
    }
  } catch (err) {
    console.warn('[SUPPORT PRESENCE] Unable to check Sales status:', err.message);
  }
};

const ensureSharedSocket = () => {
  if (sharedSocket) return;
  sharedSocket = createAppSocket();
  sharedSocket.on('sales_presence_updated', updatePresenceState);
};

const releaseSharedSocketIfUnused = () => {
  if (listeners.size > 0) return;
  if (sharedSocket) {
    sharedSocket.off('sales_presence_updated', updatePresenceState);
    sharedSocket.close();
    sharedSocket = null;
  }
  hasFetchedInitial = false;
};

// Subscribe to live Sales consultant online/offline status across Customer Support UI
export const useSalesSupportPresence = () => {
  const [presence, setPresence] = useState(() => ({ ...currentPresence }));

  useEffect(() => {
    listeners.add(setPresence);
    setPresence({ ...currentPresence });
    fetchInitialSalesPresence();
    ensureSharedSocket();

    return () => {
      listeners.delete(setPresence);
      releaseSharedSocketIfUnused();
    };
  }, []);

  return presence;
};
