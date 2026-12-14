import { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import { io } from 'socket.io-client';

// Fetches active customer catalog products and live pre-painted coil availability with Socket.IO sync
export const useCustomerCatalogData = () => {
  const [products, setProducts] = useState([]);
  const [coilInventory, setCoilInventory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchCatalogData = useCallback(async () => {
    try {
      const apiUrl = import.meta.env.VITE_API_URL || '';
      const [prodRes, coilRes] = await Promise.all([
        axios.get(`${apiUrl}/api/customer/products`),
        axios
          .get(`${apiUrl}/api/customer/products/coil-availability`)
          .catch(() => ({ data: { data: [] } })),
      ]);

      const prodData = Array.isArray(prodRes.data)
        ? prodRes.data
        : prodRes.data?.products || prodRes.data?.data || [];
      const coilData = Array.isArray(coilRes.data)
        ? coilRes.data
        : coilRes.data?.coils || coilRes.data?.data || [];

      setProducts(prodData);
      setCoilInventory(coilData);
      setError('');
      setLoading(false);
    } catch (err) {
      console.error('Failed to fetch catalog data:', err);
      setError('Failed to load products. Please try again later.');
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const initTimer = setTimeout(() => {
      fetchCatalogData();
    }, 0);

    const apiUrl = import.meta.env.VITE_API_URL || '';
    const socket = io(apiUrl);
    socket.on('product_catalog_updated', () => {
      fetchCatalogData();
    });

    return () => {
      clearTimeout(initTimer);
      socket.close();
    };
  }, [fetchCatalogData]);

  const safeProducts = Array.isArray(products)
    ? products.filter((p) => p?.isPreOrder !== false && p?.isActive !== false)
    : [];

  return {
    safeProducts,
    coilInventory,
    loading,
    error,
    refetchCatalogData: fetchCatalogData,
  };
};
