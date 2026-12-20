import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext';
import { generateQuotationPDF } from '../../utils/documentGenerator';
import { getZipCodeForLocation } from '../../utils/locationService';
import CheckoutPageHeader from '../../components/checkout/CheckoutPageHeader';
import CheckoutItemsDrawer from '../../components/checkout/CheckoutItemsDrawer';
import CheckoutFulfillmentSection from '../../components/checkout/CheckoutFulfillmentSection';
import CheckoutPaymentPlanSection from '../../components/checkout/CheckoutPaymentPlanSection';
import CheckoutSummaryPanel from '../../components/checkout/CheckoutSummaryPanel';
import AddProductToOrderModal from '../../components/AddProductToOrderModal';
import PaypalCheckoutModal from '../../components/PaypalCheckoutModal';
import {
  CustomOrderSuccessIcon,
  CustomShoppingCartIcon,
  CustomWarningIcon
} from '../../components/icons';
import { isCustomLengthProfile } from './buildProductOptions';
import {
  Box,
  Typography,
  Button,
  Paper,
  Alert,
  Divider,
  Avatar,
  Dialog,
  DialogContent,
  DialogActions,
} from '@mui/material';
import { CheckoutPageSkeleton } from '../../components/common/CustomerSkeletons';
import { CUSTOMER_COLORS } from '../../config/customerThemeTokens';
import { fetchDeliveryFee, computeClientDeliveryFee } from '../../utils/deliveryFeeCalculator';
import { validateRealisticEmail } from '../../utils/emailValidator';
import {
  generateCheckoutRequestId,
  savePendingPaymentRecovery,
  loadPendingPaymentRecovery,
  clearPendingPaymentRecovery,
  isNetworkDisconnectError
} from '../../utils/pendingPaymentRecovery';
import { useCheckoutLivePrices } from '../../hooks/useCheckoutLivePrices';
import { mergeOrderItemIntoList, mergeOrderItems } from '../../utils/orderItemMerger';


// Determine whether an item is priced per linear meter based on profile type and unit settings
const isItemPerMeter = (item) => {
  const isCustomEligible = isCustomLengthProfile(item.product?.type || item.type);
  return Boolean(
    isCustomEligible &&
    (item.product?.unit === 'per meter' || item.product?.unit === 'meter' || item.product?.isPreOrder)
  );
};

// Return the base unit rate (per meter for cut-to-length profiles, or per piece for fixed items)
const getItemBaseUnitPrice = (item) => {
  return Number(item.variant?.price ?? item.product?.price ?? (item.price || 0)) || 0;
};

// Return the single-sheet or single-piece price used for line subtotals and checkout totals
const computeItemUnitPrice = (item) => {
  const len = isItemPerMeter(item) && item.customLength ? Number(item.customLength) : 1;
  return getItemBaseUnitPrice(item) * len;
};

const Checkout = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, token } = useAuth();

  const state = location.state || {};
  let initialOrderItems = [];
  
  if (state.isBulk && state.items) {
    const normalizedBulkItems = state.items.map((item, idx) => ({
      ...item,
      orderItemId: item.orderItemId || item.id || `bulk-${item.product?.id || item.productId}-${item.variantId || 'base'}-${idx}-${Date.now()}`
    }));
    initialOrderItems = mergeOrderItems(normalizedBulkItems);
  } else if (state.isSingle && state.item) {
    const singleItm = {
      ...state.item,
      orderItemId: state.item.orderItemId || state.item.id || `single-${state.item.product?.id || state.item.productId}-${Date.now()}`
    };
    initialOrderItems = [singleItm];
  } else if (state.product) {
    initialOrderItems = [{
      orderItemId: `product-${state.product.id}-${state.variant?.id || 'base'}-${state.customLength || '1'}-${state.color || 'def'}-${Date.now()}`,
      product: state.product,
      variant: state.variant,
      variantId: state.variant?.id || null,
      quantity: state.quantity || 1,
      price: state.price || (state.variant?.price ?? state.product.price),
      originalPrice: state.originalPrice,
      color: state.color || null,
      customLength: state.customLength ? Number(state.customLength) : null,
      thickness: state.thickness || null
    }];
  }

  const [orderItems, setOrderItems] = useState(initialOrderItems);
  const [itemsDrawerOpen, setItemsDrawerOpen] = useState(false);
  const [addProductModalOpen, setAddProductModalOpen] = useState(false);
  const [modalInitialProductId, setModalInitialProductId] = useState(null);
  const submittingRef = useRef(false);
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const isLeavingRef = useRef(false);

  
  const getItemDiscountPercent = (item) => {
    const rawPct = item.variant?.discountPercent ?? item.product?.discountPercent ?? item.discountPercent ?? 0;
    const numericPct = Number(rawPct);
    return Number.isNaN(numericPct) ? 0 : Math.max(0, Math.min(95, numericPct));
  };

  const computeItemOriginalPrice = (item) => {
    const isCustomEligible = isCustomLengthProfile(item.product?.type || item.type);
    const isPerMeter = isCustomEligible && (item.product?.unit === 'per meter' || item.product?.unit === 'meter' || item.product?.isPreOrder);
    const len = isPerMeter && item.customLength ? Number(item.customLength) : 1;
    const unitP = item.variant?.price ?? item.product?.price ?? (item.price || 0);
    const itemDiscountPct = getItemDiscountPercent(item);
    if (itemDiscountPct <= 0) {
      return unitP * len;
    }
    const origP =
      item.variant?.originalPrice ??
      item.product?.originalPrice ??
      item.originalPrice ??
      (unitP && itemDiscountPct < 100 ? Math.round((unitP / (1 - itemDiscountPct / 100)) * 100) / 100 : unitP);
    return origP * len;
  };

  const orderTotal = useMemo(() => {
    return orderItems.reduce((sum, item) => sum + (computeItemUnitPrice(item) * (parseInt(item.quantity, 10) || 1)), 0);
  }, [orderItems]);



  const handleUpdateItemQuantity = (orderItemId, newQty) => {
    if (newQty <= 0) {
      handleRemoveItem(orderItemId);
      return;
    }
    setOrderItems(prev => prev.map(item => {
      if (item.orderItemId === orderItemId) {
        return { ...item, quantity: newQty };
      }
      return item;
    }));
  };

  const handleRemoveItem = (orderItemId) => {
    const itemToRemove = orderItems.find(i => i.orderItemId === orderItemId);
    const itemName = itemToRemove?.product?.name || 'this item';
    if (orderItems.length === 1) {
      if (!window.confirm(`Are you sure you want to remove ${itemName}? This will empty your checkout order.`)) {
        return;
      }
    }
    setOrderItems(prev => prev.filter(i => i.orderItemId !== orderItemId));
  };

  const handleAddProductToOrder = (newItem) => {
    setOrderItems((prev) => mergeOrderItemIntoList(prev, newItem));
  };

  const handleOpenAddModal = (productId = null) => {
    setModalInitialProductId(productId);
    setAddProductModalOpen(true);
  };

  const [shippingCalculation, setShippingCalculation] = useState(null);
  const [isCalculatingShipping, setIsCalculatingShipping] = useState(false);

  const [formData, setFormData] = useState({
    customerName: user?.name || '',
    customerEmail: user?.email || '',
    contactNumber: '',
    address: '',
    city: '',
    province: 'Cavite',
    zipCode: '',
    notes: '',
    paymentPlan: 'COD_50',
    paymentChannel: 'PayPal',
    fulfillmentType: 'Delivery'
  });

  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [paypalConfig, setPaypalConfig] = useState({
    enabled: false,
    settingEnabled: true,
    configured: false,
    mode: 'sandbox',
    clientId: '',
    defenseTestCheckoutEnabled: false,
    defenseTestCheckoutAmountPhp: 20
  });
  const [paypalModalOpen, setPaypalModalOpen] = useState(false);
  
  const [isLoadingProfile, setIsLoadingProfile] = useState(true);
  const [hasProfile, setHasProfile] = useState(false);
  const [isEditingAddress, setIsEditingAddress] = useState(false);
  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState(null);

  useEffect(() => {
    if (formData.fulfillmentType === 'Pickup') {
      setShippingCalculation(null);
      return;
    }

    const province = formData.province || 'Cavite';
    const city = formData.city || 'Imus';

    const clientEstimate = computeClientDeliveryFee({
      province,
      city,
      items: orderItems
    });
    setShippingCalculation(clientEstimate);

    let isMounted = true;
    setIsCalculatingShipping(true);
    fetchDeliveryFee({ province, city, items: orderItems })
      .then((result) => {
        if (isMounted && result) {
          setShippingCalculation(result);
        }
      })
      .catch((err) => {
        console.warn('Shipping fee fetch failed:', err);
      })
      .finally(() => {
        if (isMounted) setIsCalculatingShipping(false);
      });

    return () => {
      isMounted = false;
    };
  }, [formData.province, formData.city, formData.fulfillmentType, orderItems]);

  const shippingFee = formData.fulfillmentType === 'Pickup' ? 0 : (shippingCalculation?.totalDeliveryCharge || 0);
  const grandTotal = Math.round(((orderTotal || 0) + shippingFee) * 100) / 100;
  const downpaymentAmount = Math.round(grandTotal * 0.5 * 100) / 100;
  const balanceUponDeliveryAmount = Math.round(Math.max(0, grandTotal - downpaymentAmount) * 100) / 100;
  const payableNowAmount = formData.paymentPlan === 'COD_50' ? downpaymentAmount : grandTotal;
  const gatewayPayableNowAmount = paypalConfig.defenseTestCheckoutEnabled
    ? (Number(paypalConfig.defenseTestCheckoutAmountPhp) || 20)
    : payableNowAmount;
  const originalItemsTotal = orderItems.reduce((acc, item) => acc + computeItemOriginalPrice(item) * item.quantity, 0);
  const totalSavings = Math.max(0, originalItemsTotal - orderTotal);

  useEffect(() => {
    if (success) return;

    
    window.history.pushState({ isCheckoutLock: true }, '', window.location.href);

    const handlePopState = () => {
      if (isLeavingRef.current) return;
      
      window.history.pushState({ isCheckoutLock: true }, '', window.location.href);
      setShowExitConfirm(true);
    };

    const handleBeforeUnload = (e) => {
      if (isLeavingRef.current) return;
      e.preventDefault();
      e.returnValue = '';
      return '';
    };

    window.addEventListener('popstate', handlePopState);
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [success]);

  const handleConfirmExit = () => {
    isLeavingRef.current = true;
    setShowExitConfirm(false);
    navigate('/dashboard');
  };

  useEffect(() => {
    if (!token) {
      setIsLoadingProfile(false);
      return;
    }

    const fetchProfile = async () => {
      try {
        const API_URL = import.meta.env.VITE_API_URL || '';
        const [res, gatewayRes] = await Promise.all([
          axios.get(`${API_URL}/api/auth/profile`, {
            headers: { Authorization: `Bearer ${token}` }
          }),
          axios.get(`${API_URL}/api/payments/config`).catch(() => null)
        ]);
        if (gatewayRes?.data?.data) {
          const cfg = gatewayRes.data.data;
          setPaypalConfig({
            enabled: Boolean(cfg.paypalEnabled),
            settingEnabled: cfg.paypalSettingEnabled !== false,
            configured: Boolean(cfg.paypalConfigured),
            mode: cfg.paypalMode || 'sandbox',
            clientId: cfg.paypalClientId || '',
            defenseTestCheckoutEnabled: Boolean(cfg.defenseTestCheckoutEnabled),
            defenseTestCheckoutAmountPhp: Number(cfg.defenseTestCheckoutAmountPhp) || 20
          });
        }
        if (res.data.data) {
          const profile = res.data.data;
          const userAddresses = profile.addresses || [];
          setAddresses(userAddresses);

          const defaultAddr = userAddresses.find(a => a.isDefault) || userAddresses[0];

          if (defaultAddr) {
            setSelectedAddressId(defaultAddr.id);
            setFormData(prev => ({
              ...prev,
              customerName: profile.name || prev.customerName,
              customerEmail: profile.email || prev.customerEmail,
              contactNumber: defaultAddr.contactNumber || '',
              address: defaultAddr.address || '',
              city: defaultAddr.city || '',
              province: defaultAddr.province || 'Cavite',
              zipCode: defaultAddr.zipCode || ''
            }));
            setHasProfile(true);
          } else {
            setFormData(prev => ({
              ...prev,
              customerName: profile.name || prev.customerName,
              customerEmail: profile.email || prev.customerEmail
            }));
            setHasProfile(false);
          }
        }
      } catch (err) {
        console.error("Failed to load profile", err);
      } finally {
        setIsLoadingProfile(false);
      }
    };

    fetchProfile();
  }, [token]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;

    // Keep the customer's account email locked during checkout
    if (name === 'customerEmail' && user?.email) {
      return;
    }
    
    if (name === 'province') {
      setFormData(prev => ({ ...prev, province: value, city: '', zipCode: '' }));
      if (errors.province) setErrors(prev => ({ ...prev, province: '' }));
      if (errors.city) setErrors(prev => ({ ...prev, city: '' }));
      if (errors.zipCode) setErrors(prev => ({ ...prev, zipCode: '' }));
      return;
    }

    if (name === 'city') {
      const zipCode = getZipCodeForLocation(formData.province || 'Cavite', value);
      setFormData(prev => ({ ...prev, city: value, zipCode }));
      if (errors.city) setErrors(prev => ({ ...prev, city: '' }));
      if (errors.zipCode) setErrors(prev => ({ ...prev, zipCode: '' }));
      return;
    }

    if (name === 'contactNumber') {
      let digits = value.replace(/[^0-9]/g, '');
      if (digits.startsWith('63')) digits = '0' + digits.slice(2);
      else if (digits.length > 0 && !digits.startsWith('0') && digits.startsWith('9')) digits = '0' + digits;
      if (digits.length > 0 && !digits.startsWith('0')) return;
      if (digits.length > 1 && !digits.startsWith('09')) return;
      setFormData(prev => ({ ...prev, contactNumber: digits.slice(0, 11) }));
      if (errors.contactNumber) setErrors(prev => ({ ...prev, contactNumber: '' }));
      return;
    }

    if (name === 'notes') {
      setFormData(prev => ({ ...prev, notes: String(value || '').slice(0, 300) }));
      if (errors.notes) setErrors(prev => ({ ...prev, notes: '' }));
      return;
    }

    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors(prev => ({ ...prev, [name]: '' }));
  };

  const validateForm = () => {
    const newErrors = {};
    if (!formData.customerName.trim()) newErrors.customerName = 'Full Name is required';
    if (!formData.customerEmail.trim()) {
      newErrors.customerEmail = 'Email is required';
    } else {
      const emailCheck = validateRealisticEmail(formData.customerEmail.trim());
      if (!emailCheck.isValid) {
        newErrors.customerEmail = emailCheck.error;
      }
    }

    if (formData.fulfillmentType === 'Delivery') {
      if (!formData.contactNumber?.trim()) {
        newErrors.contactNumber = 'Contact Number is required';
      } else if (!/^09[0-9]{9}$/.test(formData.contactNumber.trim())) {
        newErrors.contactNumber = 'Must be an 11-digit Philippine mobile number starting with 09 (ex. 09171234567)';
      }
      if (!formData.address?.trim()) newErrors.address = 'Complete Address is required';
      if (!formData.city?.trim()) newErrors.city = 'City is required';
      if (!formData.province?.trim()) newErrors.province = 'Province is required';
      if (!formData.zipCode?.trim()) newErrors.zipCode = 'Zip Code is required';
    }

    if (formData.notes && formData.notes.trim().length > 300) {
      newErrors.notes = 'Delivery or pick-up notes must be 300 characters or fewer.';
    }

    if (
      formData.fulfillmentType === 'Delivery' &&
      hasProfile &&
      ['contactNumber', 'address', 'city', 'province', 'zipCode'].some((field) => field in newErrors)
    ) {
      setIsEditingAddress(true);
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const saveProfileAddress = async () => {
    try {
      const API_URL = import.meta.env.VITE_API_URL || '';
      let res;
      if (selectedAddressId && hasProfile) {
        res = await axios.put(`${API_URL}/api/auth/addresses/${selectedAddressId}`, {
          contactNumber: formData.contactNumber,
          address: formData.address,
          city: formData.city,
          province: formData.province,
          zipCode: formData.zipCode
        }, {
          headers: { Authorization: `Bearer ${token}` }
        });
      } else {
        res = await axios.post(`${API_URL}/api/auth/addresses`, {
          contactNumber: formData.contactNumber,
          address: formData.address,
          city: formData.city,
          province: formData.province,
          zipCode: formData.zipCode,
          isDefault: true
        }, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.data.data) {
          setSelectedAddressId(res.data.data.id);
        }
      }
      setHasProfile(true);
      setIsEditingAddress(false);
    } catch (err) {
      console.error("Failed to save profile address", err);
    }
  };

  const handleSelectAddress = (id) => {
    setSelectedAddressId(id);
    const addr = addresses.find(a => a.id === id);
    if (addr) {
      setFormData(prev => ({
        ...prev,
        contactNumber: addr.contactNumber || '',
        address: addr.address || '',
        city: addr.city || '',
        province: addr.province || 'Cavite',
        zipCode: addr.zipCode || ''
      }));
    }
  };

  const handleCancelAddressEdit = () => {
    setIsEditingAddress(false);
    setErrors({});
    if (selectedAddressId) {
      handleSelectAddress(selectedAddressId);
    }
  };

  const handleApplyAddressEdit = () => {
    if (validateForm()) {
      setIsEditingAddress(false);
    }
  };

  const handleSelectFulfillmentType = (type) => {
    setFormData(prev => ({ ...prev, fulfillmentType: type }));
  };

  const handleExportProjectQuotationPdf = () => {
    const fullSiteAddress = formData.fulfillmentType === 'Pickup'
      ? 'Store / Plant Pick-up (379 Aguinaldo Hwy, Anabu 1-C, Imus City, Cavite)'
      : `${formData.address || ''}, ${formData.city || ''}, ${formData.province || ''} ${formData.zipCode || ''}`
          .replace(/\s+/g, ' ')
          .replace(/^,\s*|,\s*$/g, '')
          .trim() || 'CALABARZON / Metro Manila Area';

    generateQuotationPDF({
      customerName: formData.customerName || user?.customerProfile?.name || user?.name || 'Valued Client',
      customerEmail: formData.customerEmail || user?.email || '',
      customerPhone: formData.contactNumber || '',
      deliveryLocation: fullSiteAddress,
      fulfillmentType: formData.fulfillmentType,
      paymentPlan: formData.paymentPlan,
      itemsSubtotal: orderTotal,
      shippingFee,
      items: orderItems.map((itm) => {
        const qty = parseInt(itm.quantity, 10) || 1;
        const perMeter = isItemPerMeter(itm);
        const baseRate = getItemBaseUnitPrice(itm);
        const sheetPrice = computeItemUnitPrice(itm);
        const lineTotal = Math.round(sheetPrice * qty * 100) / 100;

        return {
          name: itm.product?.name || itm.name || 'Roofing Item',
          thickness: itm.thickness || itm.variant?.thickness || '0.35mm',
          color: itm.color || 'Standard',
          customLength: itm.customLength || null,
          isPerMeter: perMeter,
          quantity: qty,
          // Pass the per-meter rate for cut-to-length profiles so the PDF rate column and line amount match
          unitPrice: perMeter ? baseRate : sheetPrice,
          total: lineTotal
        };
      }),
      total: grandTotal
    });
  };

  const clientRequestIdRef = useRef(generateCheckoutRequestId());
  const pendingVerifiedPaymentRef = useRef(null);
  const paypalModalOpenRef = useRef(false);
  const [modalClosedDueToPriceChange, setModalClosedDueToPriceChange] = useState(false);
  const [isOffline, setIsOffline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine === false : false
  );
  const [recoveringPendingPayment, setRecoveringPendingPayment] = useState(false);

  useEffect(() => {
    paypalModalOpenRef.current = paypalModalOpen;
  }, [paypalModalOpen]);

  // Keep checkout item prices and discounts synchronized in real time when Sales updates the catalog
  const {
    priceUpdateNotice,
    isRefreshingPrices,
    refreshLivePrices,
    dismissPriceUpdateNotice
  } = useCheckoutLivePrices({
    orderItems,
    setOrderItems,
    token,
    disabled: Boolean(success),
    onPricesChanged: () => {
      // Close any open unpaid PayPal session so the customer gets the updated total
      if (paypalModalOpenRef.current && !pendingVerifiedPaymentRef.current) {
        setPaypalModalOpen(false);
        clearPendingPaymentRecovery();
        setModalClosedDueToPriceChange(true);
      } else {
        setModalClosedDueToPriceChange(false);
      }
      // Rotate client request ID so the refreshed price submission is treated as a fresh intent
      clientRequestIdRef.current = generateCheckoutRequestId();
    }
  });

  const buildOrderRequestConfig = ({ paypalOrderId = null, paypalCaptureId = null } = {}) => {
    const paymentModeDescription = formData.paymentPlan === 'COD_50'
      ? 'Cash on Delivery (50% Downpayment)'
      : 'PayPal - Full Payment';

    const paymentDetails = {
      paymentPlan: formData.paymentPlan,
      paymentChannel: 'PayPal',
      paymentMode: paymentModeDescription,
      shippingFee: shippingFee,
      expectedItemsTotal: Math.round((orderTotal || 0) * 100) / 100,
      paypalOrderId: paypalOrderId || undefined,
      paypalCaptureId: paypalCaptureId || undefined,
      clientRequestId: clientRequestIdRef.current
    };

    const isBulkRequest = Boolean(state.isBulk || orderItems.length > 1);
    if (isBulkRequest) {
      return {
        isBulk: true,
        payload: {
          userId: user?.id || user?.userId,
          fulfillmentType: formData.fulfillmentType,
          customerEmail: formData.customerEmail,
          shippingName: formData.customerName,
          shippingContactNumber: formData.contactNumber || '',
          shippingAddress: formData.address,
          shippingCity: formData.city,
          shippingProvince: formData.province,
          shippingZipCode: formData.zipCode,
          notes: formData.notes,
          ...paymentDetails,
          items: orderItems.map(item => ({
            productId: item?.product?.id || item?.productId || item?.id,
            variantId: item?.variant?.id || item?.variantId || null,
            quantity: item?.quantity || 1,
            customLength: item?.customLength ? Number(item.customLength) : null,
            thickness: item?.thickness || null,
            color: item?.color || null
          }))
        }
      };
    }

    const singleItem = orderItems[0];
    return {
      isBulk: false,
      payload: {
        userId: user?.id || user?.userId,
        productId: singleItem?.product?.id || singleItem?.productId || singleItem?.id,
        variantId: singleItem?.variant?.id || singleItem?.variantId || null,
        quantity: singleItem?.quantity || 1,
        customLength: singleItem?.customLength ? Number(singleItem.customLength) : null,
        thickness: singleItem?.thickness || null,
        color: singleItem?.color || null,
        fulfillmentType: formData.fulfillmentType,
        customerEmail: formData.customerEmail,
        shippingName: formData.customerName,
        shippingContactNumber: formData.contactNumber || '',
        shippingAddress: formData.address,
        shippingCity: formData.city,
        shippingProvince: formData.province,
        shippingZipCode: formData.zipCode,
        notes: formData.notes,
        ...paymentDetails
      }
    };
  };

  const executeOrderCreation = async ({ paypalOrderId = null, paypalCaptureId = null } = {}) => {
    if (submittingRef.current || isSubmitting) return;
    submittingRef.current = true;
    setIsSubmitting(true);

    if (formData.fulfillmentType === 'Delivery' && (isEditingAddress || !hasProfile)) {
      await saveProfileAddress();
    }

    try {
      const API_URL = import.meta.env.VITE_API_URL || '';
      const { isBulk, payload } = buildOrderRequestConfig({ paypalOrderId, paypalCaptureId });
      const endpoint = isBulk ? `${API_URL}/api/customer/orders/bulk` : `${API_URL}/api/customer/orders`;

      const res = await axios.post(endpoint, payload, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (res.data.success) {
        clearPendingPaymentRecovery();
        pendingVerifiedPaymentRef.current = null;
        isLeavingRef.current = true;
        setPaypalModalOpen(false);
        setSuccess(res.data.data.id);
      }
    } catch (err) {
      console.error('Failed to submit order', err);
      setPaypalModalOpen(false);
      if (isNetworkDisconnectError(err)) {
        if (paypalCaptureId || paypalOrderId) {
          pendingVerifiedPaymentRef.current = {
            paypalOrderId,
            paypalCaptureId
          };
          setErrors({
            submit: `Your PayPal payment was verified (Ref: ${paypalCaptureId || paypalOrderId}), but your internet disconnected while saving your order. Keep this page open — your order will finish saving automatically once you reconnect, or click Pay again to retry safely without being charged twice.`
          });
        } else {
          setErrors({
            submit: 'Your internet connection dropped while sending your order. Once you reconnect, click Pay again — duplicate-order protection ensures you will not be ordered or charged twice.'
          });
        }
      } else if (
        err.response?.status === 409 &&
        (err.response?.data?.code === 'PRICE_CHANGED' || err.response?.data?.details?.type === 'PRICE_CHANGED')
      ) {
        await refreshLivePrices({ silentIfUnchanged: false });
        setErrors({
          submit: 'Product prices or discounts were just updated. Your order summary has been refreshed — please review the updated total and click Pay again to confirm.'
        });
      } else if (err.response?.status === 409 && err.response?.data?.details?.type === 'STOCK_ERROR') {
         const { itemName, available, requested, unit, message } = err.response.data.details;
         if (unit === 'meters') {
           setErrors({
             submit:
               message ||
               (available === 0
                 ? `The item "${itemName}" is currently out of coil stock. Please choose another color or thickness.`
                 : `Not enough coil length in stock for "${itemName}". Only ${Number(available).toFixed(2)}m remains, but your order needs ${Number(requested).toFixed(2)}m. Please lower your cut length or sheet quantity and try again.`)
           });
         } else if (available === 0) {
           setErrors({ submit: `The item "${itemName}" is Out of Stock, please find another item available.` });
         } else {
           setErrors({ submit: `The item "${itemName}" only has ${available} units left (you requested ${requested}). We've adjusted your quantity. Please review and try again.` });
           
           setOrderItems(orderItems.map(item => {
             const nameMatches = item.variant ? item.variant.name === itemName : item.product.name === itemName;
             return nameMatches ? { ...item, quantity: available } : item;
           }));
         }
      } else {
        const serverError = err.response?.data?.error || err.response?.data?.message || (typeof err.response?.data === 'string' ? err.response.data : null) || err.message;
        setErrors({ submit: serverError || 'Failed to place order. Please try again.' });
      }
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  const executeOrderCreationRef = useRef(executeOrderCreation);

  // Keep latest order creation handler so reconnect recovery always uses fresh form values
  useEffect(() => {
    executeOrderCreationRef.current = executeOrderCreation;
  });

  // Monitor browser online/offline state and auto-recover any verified PayPal payment on reconnect
  useEffect(() => {
    const handleOfflineEvent = () => setIsOffline(true);

    const handleOnlineRecovery = async () => {
      setIsOffline(false);

      // Resume an already-captured PayPal payment that failed to reach the server while offline
      if (pendingVerifiedPaymentRef.current && !submittingRef.current) {
        setErrors({});
        await executeOrderCreationRef.current(pendingVerifiedPaymentRef.current);
        return;
      }

      // Check localStorage for a previously initiated PayPal session
      const saved = loadPendingPaymentRecovery(user?.id || user?.userId);
      if (!saved?.paypalOrderId || !saved?.orderPayload || !token || submittingRef.current) return;

      try {
        setRecoveringPendingPayment(true);
        const API_URL = import.meta.env.VITE_API_URL || '';
        const statusRes = await axios.get(
          `${API_URL}/api/payments/paypal/status/${saved.paypalOrderId}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        const statusData = statusRes.data?.data;
        if (statusData?.isPaid) {
          const endpoint = saved.isBulk
            ? `${API_URL}/api/customer/orders/bulk`
            : `${API_URL}/api/customer/orders`;
          const orderRes = await axios.post(
            endpoint,
            {
              ...saved.orderPayload,
              clientRequestId: saved.clientRequestId,
              paypalOrderId: statusData.paypalOrderId,
              paypalCaptureId: statusData.captureId
            },
            { headers: { Authorization: `Bearer ${token}` } }
          );
          if (orderRes.data?.success && orderRes.data?.data?.id) {
            clearPendingPaymentRecovery();
            isLeavingRef.current = true;
            setPaypalModalOpen(false);
            setSuccess(orderRes.data.data.id);
          }
        }
      } catch (recoveryErr) {
        console.warn('Checkout reconnect recovery check skipped:', recoveryErr?.message);
      } finally {
        setRecoveringPendingPayment(false);
      }
    };

    window.addEventListener('offline', handleOfflineEvent);
    window.addEventListener('online', handleOnlineRecovery);

    // Also run once on mount in case the user refreshed after completing PayPal payment
    if (typeof navigator === 'undefined' || navigator.onLine !== false) {
      handleOnlineRecovery();
    }

    return () => {
      window.removeEventListener('offline', handleOfflineEvent);
      window.removeEventListener('online', handleOnlineRecovery);
    };
  }, [token, user?.id, user?.userId]);

  const handleConfirmCheckoutOrder = async (e) => {
    e.preventDefault();
    if (submittingRef.current || isSubmitting) return;
    if (!validateForm()) return;

    if (pendingVerifiedPaymentRef.current) {
      await executeOrderCreation(pendingVerifiedPaymentRef.current);
      return;
    }

    if (!paypalConfig.settingEnabled) {
      setErrors({
        submit: 'PayPal checkout is currently paused by the system administrator. Please try again later.'
      });
      return;
    }

    // Check live prices before opening PayPal so the charged total always matches the latest discount
    const liveCheck = await refreshLivePrices({ silentIfUnchanged: true });
    if (liveCheck.changed) {
      setErrors({
        submit: 'Product prices or discounts were just updated. Your total has been refreshed — please review the new amount and click Pay again to open PayPal.'
      });
      return;
    }

    setModalClosedDueToPriceChange(false);
    setErrors({});
    setPaypalModalOpen(true);
  };

  const handlePaypalSessionCreated = (session) => {
    if (!session?.paypalOrderId) return;
    const { isBulk, payload } = buildOrderRequestConfig({ paypalOrderId: session.paypalOrderId });
    savePendingPaymentRecovery({
      userId: user?.id || user?.userId,
      clientRequestId: clientRequestIdRef.current,
      paypalOrderId: session.paypalOrderId,
      amountPhp: gatewayPayableNowAmount,
      paymentPlan: formData.paymentPlan,
      isBulk,
      orderPayload: payload
    });
  };

  const handlePaypalPaymentConfirmed = async (paymentInfo) => {
    await executeOrderCreation({
      paypalOrderId: paymentInfo?.paypalOrderId || null,
      paypalCaptureId: paymentInfo?.captureId || null
    });
  };

  // Render access, completion, empty, and loading states only after all React hooks have run
  if (!user) {
    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', py: 10, textAlign: 'center' }}>
        <Avatar sx={{ bgcolor: 'warning.light', width: 64, height: 64, mb: 3 }}>
          <Alert color="warning" icon={false} sx={{ bgcolor: 'transparent' }} />
        </Avatar>
        <Typography variant="h4" fontWeight="bold" gutterBottom>Authentication Required</Typography>
        <Typography color="text.secondary" sx={{ mb: 4, maxWidth: 400 }}>
          You must be logged in to your account to proceed with the checkout and place an order.
        </Typography>
        <Button variant="contained" color="primary" onClick={() => navigate('/login')}>
          Login to Proceed
        </Button>
      </Box>
    );
  }

  if (success) {
    return (
      <Box sx={{ py: 8, px: 2, display: 'flex', justifyContent: 'center' }}>
        <Paper
          elevation={0}
          sx={{
            p: { xs: 3, sm: 5 },
            maxWidth: 520,
            width: '100%',
            textAlign: 'center',
            borderRadius: '12px',
            border: '1px solid #e2e8f0',
            bgcolor: '#ffffff',
            boxShadow: 'none',
          }}
        >
          <Box sx={{ display: 'flex', justifyContent: 'center', mb: 2.5 }}>
            <CustomOrderSuccessIcon size={80} />
          </Box>
          <Typography
            component="h1"
            sx={{
              fontFamily: '"Roboto", sans-serif',
              fontWeight: 800,
              fontSize: { xs: '1.5rem', sm: '1.75rem' },
              color: '#0f172a',
              mb: 1,
            }}
          >
            Order Placed Successfully
          </Typography>
          <Typography
            sx={{
              fontFamily: '"Roboto", sans-serif',
              fontSize: '14px',
              lineHeight: 1.65,
              color: '#475569',
              mb: 3.5,
            }}
          >
            Thank you for ordering with Mega Pacific. We have received your order and will keep you updated as it moves forward.
          </Typography>
          <Button
            onClick={() => navigate(`/order/${success}`)}
            sx={{
              background: 'none',
              bgcolor: '#1e3a8a',
              color: '#ffffff',
              minHeight: 46,
              px: 3.5,
              borderRadius: '8px',
              fontFamily: '"Roboto", sans-serif',
              fontWeight: 700,
              fontSize: '14px',
              textTransform: 'none',
              boxShadow: 'none',
              '&:hover': { background: 'none', bgcolor: '#172554', boxShadow: 'none' },
            }}
          >
            View Order Details
          </Button>
        </Paper>
      </Box>
    );
  }

  if (orderItems.length === 0) {
    return (
      <Box sx={{ py: 10, px: 2, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <Paper
          elevation={0}
          sx={{
            p: { xs: 3, sm: 5 },
            textAlign: 'center',
            maxWidth: 480,
            width: '100%',
            borderRadius: '12px',
            border: '1px solid #e2e8f0',
            bgcolor: '#ffffff',
            boxShadow: 'none',
          }}
        >
          <Box sx={{ width: 64, height: 64, borderRadius: '12px', bgcolor: '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center', mx: 'auto', mb: 2 }}>
            <CustomShoppingCartIcon size={28} color="#64748b" />
          </Box>
          <Typography sx={{ fontFamily: '"Roboto", sans-serif', fontWeight: 800, fontSize: '1.35rem', color: '#0f172a', mb: 1 }}>
            Your Order is Empty
          </Typography>
          <Typography sx={{ fontFamily: '"Roboto", sans-serif', fontSize: '14px', color: '#475569', mb: 3.5, lineHeight: 1.6 }}>
            You currently have no items selected for checkout. Browse our roofing catalog to configure a product and start an order.
          </Typography>
          <Box sx={{ display: 'flex', justifyContent: 'center' }}>
            <Button
              onClick={() => navigate('/products')}
              sx={{
                background: 'none',
                bgcolor: '#1e3a8a',
                color: '#ffffff',
                minHeight: 46,
                borderRadius: '8px',
                textTransform: 'none',
                fontFamily: '"Roboto", sans-serif',
                fontWeight: 700,
                px: 3.5,
                boxShadow: 'none',
                '&:hover': { background: 'none', bgcolor: '#172554', boxShadow: 'none' },
              }}
            >
              Browse Product Catalog
            </Button>
          </Box>
        </Paper>
      </Box>
    );
  }

  if (isLoadingProfile) {
    return <CheckoutPageSkeleton />;
  }

  return (
    <Box sx={{ pb: 4 }}>
      <CheckoutPageHeader onRequestExitCheckout={() => setShowExitConfirm(true)} />

      {/* Seamless Stripe/Tailwind split-screen checkout sheet: white form left, slate billing rail right */}
      <Paper
        elevation={0}
        sx={{
          bgcolor: '#ffffff',
          border: `1px solid ${CUSTOMER_COLORS.border}`,
          borderRadius: '10px',
          boxShadow: 'none',
          overflow: 'clip',
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: 'minmax(0, 1fr) 390px', lg: 'minmax(0, 1fr) 420px' },
          alignItems: 'stretch',
        }}
      >
        <Box sx={{ bgcolor: '#ffffff', minWidth: 0 }}>
          <form id="checkout-form" onSubmit={handleConfirmCheckoutOrder}>
            <CheckoutFulfillmentSection
              embedded
              stepTitle="1. Delivery or Pick-up"
              formData={formData}
              notesError={errors.notes}
              onSelectFulfillmentType={handleSelectFulfillmentType}
              onInputChange={handleInputChange}
              shippingWidgetProps={{
                formData,
                errors,
                hasProfile,
                isEditingAddress,
                onEdit: () => setIsEditingAddress(true),
                onCancelEdit: handleCancelAddressEdit,
                onApplyAddress: handleApplyAddressEdit,
                onInputChange: handleInputChange,
                addresses,
                selectedAddressId,
                onSelectAddress: handleSelectAddress
              }}
            />

            <Divider sx={{ borderColor: CUSTOMER_COLORS.border }} />

            <CheckoutPaymentPlanSection
              embedded
              stepTitle="2. Payment Plan"
              paymentPlan={formData.paymentPlan}
              fulfillmentType={formData.fulfillmentType}
              grandTotal={grandTotal}
              downpaymentAmount={downpaymentAmount}
              balanceAmount={balanceUponDeliveryAmount}
              paypalMode={paypalConfig.mode}
              paypalConfigured={paypalConfig.configured}
              defenseTestCheckoutEnabled={paypalConfig.defenseTestCheckoutEnabled}
              defenseTestCheckoutAmountPhp={paypalConfig.defenseTestCheckoutAmountPhp}
              onInputChange={handleInputChange}
            />
          </form>
        </Box>

        <Box
          sx={{
            bgcolor: '#f8fafc',
            borderTop: { xs: `1px solid ${CUSTOMER_COLORS.border}`, md: 'none' },
            borderLeft: { xs: 'none', md: `1px solid ${CUSTOMER_COLORS.border}` },
            minWidth: 0,
          }}
        >
          <Box
            sx={{
              position: { xs: 'static', md: 'sticky' },
              top: { md: 76 },
            }}
          >
            <CheckoutSummaryPanel
              orderItems={orderItems}
              itemCount={orderItems.length}
              originalItemsTotal={originalItemsTotal}
              orderTotal={orderTotal}
              totalSavings={totalSavings}
              shippingFee={shippingFee}
              isCalculatingShipping={isCalculatingShipping}
              shippingCalculation={shippingCalculation}
              fulfillmentType={formData.fulfillmentType}
              city={formData.city}
              paymentPlan={formData.paymentPlan}
              grandTotal={grandTotal}
              downpaymentAmount={downpaymentAmount}
              balanceAmount={balanceUponDeliveryAmount}
              defenseTestCheckoutEnabled={paypalConfig.defenseTestCheckoutEnabled}
              defenseTestCheckoutAmountPhp={paypalConfig.defenseTestCheckoutAmountPhp}
              isSubmitting={isSubmitting}
              isRefreshingPrices={isRefreshingPrices}
              priceUpdateNotice={priceUpdateNotice}
              modalClosedDueToPriceChange={modalClosedDueToPriceChange}
              onDismissPriceUpdateNotice={() => {
                dismissPriceUpdateNotice();
                setModalClosedDueToPriceChange(false);
              }}
              isOffline={isOffline}
              recoveringPendingPayment={recoveringPendingPayment}
              submitError={errors.submit}
              onOpenItemsDrawer={() => setItemsDrawerOpen(true)}
              onOpenAddProductModal={() => handleOpenAddModal(null)}
              onExportProjectQuotationPdf={handleExportProjectQuotationPdf}
            />
          </Box>
        </Box>
      </Paper>

      <CheckoutItemsDrawer
        open={itemsDrawerOpen}
        onClose={() => setItemsDrawerOpen(false)}
        orderItems={orderItems}
        orderTotal={orderTotal}
        computeItemUnitPrice={computeItemUnitPrice}
        computeItemOriginalPrice={computeItemOriginalPrice}
        getItemDiscountPercent={getItemDiscountPercent}
        onUpdateItemQuantity={handleUpdateItemQuantity}
        onRemoveItem={handleRemoveItem}
        onOpenAddProductModal={handleOpenAddModal}
      />

      <AddProductToOrderModal
        open={addProductModalOpen}
        onClose={() => setAddProductModalOpen(false)}
        onAddProduct={handleAddProductToOrder}
        currentItems={orderItems}
        initialProductId={modalInitialProductId}
      />

      <PaypalCheckoutModal
        open={paypalModalOpen}
        onClose={() => setPaypalModalOpen(false)}
        token={token}
        paypalClientId={paypalConfig.clientId}
        paypalMode={paypalConfig.mode}
        amountPhp={gatewayPayableNowAmount}
        isDefenseTestCharge={paypalConfig.defenseTestCheckoutEnabled}
        realOrderPayablePhp={payableNowAmount}
        paymentPlan={formData.paymentPlan}
        customerName={formData.customerName}
        onOrderSessionCreated={handlePaypalSessionCreated}
        onPaymentConfirmed={handlePaypalPaymentConfirmed}
      />

      <Dialog
        open={showExitConfirm}
        onClose={(_event, reason) => {
          if (reason !== 'backdropClick') setShowExitConfirm(false);
        }}
        maxWidth="xs"
        fullWidth
        slotProps={{
          paper: {
            sx: {
              borderRadius: '12px',
              border: '1px solid #e2e8f0',
              bgcolor: '#ffffff',
              boxShadow: '0 20px 44px rgba(15, 23, 42, 0.14)',
              p: 1,
              textAlign: 'center'
            }
          }
        }}
      >
        <DialogContent sx={{ pt: 3.5, pb: 2 }}>
          <Box
            sx={{
              width: 56,
              height: 56,
              borderRadius: '12px',
              bgcolor: '#fffbeb',
              border: '1px solid #fde68a',
              color: '#d97706',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              mx: 'auto',
              mb: 2
            }}
          >
            <CustomWarningIcon size={26} color="#d97706" />
          </Box>
          <Typography sx={{ fontFamily: '"Roboto", sans-serif', fontWeight: 800, fontSize: '1.15rem', color: '#0f172a', mb: 1 }}>
            Leave Checkout?
          </Typography>
          <Typography sx={{ fontFamily: '"Roboto", sans-serif', fontSize: '13.5px', color: '#475569', px: 1, lineHeight: 1.6 }}>
            You have an active order in progress. If you leave now, your selected items and delivery details on this page will not be saved.
          </Typography>
        </DialogContent>
        <DialogActions
          sx={{
            px: 3,
            pb: 2.5,
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '12px',
            alignItems: 'stretch',
          }}
        >
          <Button
            fullWidth
            onClick={handleConfirmExit}
            sx={{
              minHeight: 44,
              borderRadius: '8px',
              color: '#b91c1c',
              border: '1px solid #fecaca',
              bgcolor: '#fef2f2',
              textTransform: 'none',
              fontFamily: '"Roboto", sans-serif',
              fontWeight: 700,
              fontSize: '13px',
              boxShadow: 'none',
              '&:hover': { borderColor: '#dc2626', bgcolor: '#fee2e2', boxShadow: 'none' }
            }}
          >
            Discard &amp; Leave
          </Button>
          <Button
            fullWidth
            onClick={() => setShowExitConfirm(false)}
            sx={{
              minHeight: 44,
              borderRadius: '8px',
              textTransform: 'none',
              fontFamily: '"Roboto", sans-serif',
              fontWeight: 700,
              fontSize: '13px',
              bgcolor: '#1e3a8a',
              color: '#ffffff',
              boxShadow: 'none',
              '&:hover': { bgcolor: '#172554', boxShadow: 'none' }
            }}
          >
            Stay on Checkout
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default Checkout;
