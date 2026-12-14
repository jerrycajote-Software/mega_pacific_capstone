// Service for querying and summarizing Logistics delivery and store pick-up records

const prisma = require('../config/db');
const { checkAndExtendDeliveryDates } = require('../utils/deliveryHelper');
const { buildOrderPaymentSummary } = require('./paymentCalculationService');
const { formatOrderNumber } = require('../utils/orderNumberFormatter');

const LOGISTIC_DELIVERY_STATUSES = [
  'sales_approved',
  'finance_verified',
  'processing',
  'shipped',
  'out_for_delivery',
  'ready_for_pickup',
  'delivered',
  'completed'
];

const DELIVERY_STATUS_LABELS = {
  sales_approved: 'Ready to Prepare',
  finance_verified: 'Ready to Prepare',
  processing: 'Preparing',
  shipped: 'In Transit',
  out_for_delivery: 'Out for Delivery',
  ready_for_pickup: 'Ready for Pick-up',
  delivered: 'Delivered',
  completed: 'Completed'
};

// Format order line items into a concise readable specification summary
const buildOrderProductsSummary = (items = []) =>
  (Array.isArray(items) ? items : [])
    .map((item) => {
      const productName = item?.product?.name || 'Roofing Product';
      const specParts = [
        item?.customLength ? `${item.customLength}m` : null,
        item?.thickness || item?.variantName || item?.variant?.name,
        item?.color
      ].filter(Boolean);
      const specText = specParts.length > 0 ? ` — ${specParts.join(' · ')}` : '';
      return `${productName}${specText} (x${item?.quantity || 0})`;
    })
    .join(', ');

// Convert a Prisma order record into a normalized Logistics delivery entry
const mapOrderToDeliveryRecord = (order) => {
  const items = Array.isArray(order?.items) ? order.items : [];
  const paymentSummary = buildOrderPaymentSummary(order);
  const statusKey = String(order?.status || '').trim().toLowerCase();
  const deliveryType = order?.fulfillmentType === 'Pickup' ? 'Pickup' : 'Delivery';
  const city = order?.shippingCity || '';
  const province = order?.shippingProvince || '';
  const cityProvince = province ? (city ? `${city}, ${province}` : province) : (city || 'N/A');

  return {
    id: formatOrderNumber(order?.id),
    rawId: order?.id ?? null,
    customerName: order?.customerName || order?.shippingName || 'Customer',
    customerEmail: order?.customerEmail || order?.user?.email || 'N/A',
    contactNumber: order?.shippingContactNumber || order?.user?.customerProfile?.contactNumber || 'N/A',
    deliveryType,
    orderStatus: order?.status || 'finance_verified',
    deliveryStatus: DELIVERY_STATUS_LABELS[statusKey] || 'Pending',
    address: deliveryType === 'Pickup' ? 'Plant Store Pick-up' : (order?.shippingAddress || 'N/A'),
    cityProvince,
    zipCode: order?.shippingZipCode || '',
    estimatedDeliveryDate: order?.estimatedDeliveryDate
      ? new Date(order.estimatedDeliveryDate).toISOString()
      : null,
    productsSummary: buildOrderProductsSummary(items),
    totalQuantity: items.reduce((sum, item) => sum + (Number(item?.quantity) || 0), 0),
    totalAmount: paymentSummary.totalAmount,
    collectedAmount: paymentSummary.collectedAmount,
    pendingBalanceAmount: paymentSummary.pendingBalanceAmount,
    isPending50Payment: paymentSummary.isPending50Payment,
    paymentStatus: order?.paymentStatus || 'unpaid',
    paymentMode: order?.paymentMode || 'Cash on Delivery',
    paymentSummary,
    paymentProofUrl: order?.paymentProofUrl || null,
    balanceConfirmedAt: order?.balanceConfirmedAt
      ? new Date(order.balanceConfirmedAt).toISOString()
      : null,
    balanceConfirmedByName: order?.balanceConfirmedByName || null,
    createdAt: order?.createdAt ? new Date(order.createdAt).toISOString() : null,
    items: items.map((item) => ({
      id: item?.id ?? null,
      productName: item?.product?.name || 'Roofing Product',
      productType: item?.product?.type || null,
      variantName: item?.variantName || item?.variant?.name || null,
      customLength: item?.customLength ?? null,
      thickness: item?.thickness || null,
      color: item?.color || null,
      quantity: item?.quantity ?? 0,
      price: item?.price ?? 0
    }))
  };
};

// Filter normalized delivery records by optional free-text search query
const matchesDeliverySearch = (record, search) => {
  const normalizedSearch = String(search || '').trim().toLowerCase();
  if (!normalizedSearch) return true;

  const searchableValues = [
    record.id,
    record.customerName,
    record.customerEmail,
    record.address,
    record.cityProvince,
    record.productsSummary
  ];

  return searchableValues.some((value) =>
    String(value || '').toLowerCase().includes(normalizedSearch)
  );
};

// Compute live summary metrics for Logistics delivery and store pick-up operations
const buildLogisticDeliverySummary = (records = []) => {
  let truckDeliveryCount = 0;
  let storePickupCount = 0;
  let pendingPreparationCount = 0;
  let inTransitCount = 0;
  let readyForPickupCount = 0;
  let completedCount = 0;
  let pending50BalanceCount = 0;

  records.forEach((record) => {
    const statusKey = String(record.orderStatus || '').trim().toLowerCase();
    if (record.deliveryType === 'Pickup') {
      storePickupCount += 1;
    } else {
      truckDeliveryCount += 1;
    }

    if (statusKey === 'finance_verified' || statusKey === 'processing') {
      pendingPreparationCount += 1;
    } else if (statusKey === 'shipped' || statusKey === 'out_for_delivery') {
      inTransitCount += 1;
    } else if (statusKey === 'ready_for_pickup') {
      readyForPickupCount += 1;
    } else if (statusKey === 'delivered' || statusKey === 'completed') {
      completedCount += 1;
    }

    if (record.isPending50Payment) {
      pending50BalanceCount += 1;
    }
  });

  return {
    totalDeliveries: records.length,
    truckDeliveryCount,
    storePickupCount,
    pendingPreparationCount,
    inTransitCount,
    readyForPickupCount,
    completedCount,
    pending50BalanceCount
  };
};

// Load live Logistics delivery and store pick-up records with summary counts from Prisma
const getLogisticDeliveriesOverview = async (filters = {}) => {
  const { status, deliveryType, search } = filters || {};
  const normalizedStatus = String(status || '').trim();
  const normalizedType = String(deliveryType || '').trim().toLowerCase();

  const where = {};
  if (normalizedStatus && normalizedStatus.toLowerCase() !== 'all') {
    where.status = normalizedStatus;
  } else {
    where.status = { in: LOGISTIC_DELIVERY_STATUSES };
  }

  if (normalizedType && normalizedType !== 'all') {
    where.fulfillmentType = normalizedType === 'pickup' ? 'Pickup' : 'Delivery';
  }

  const orders = await prisma.order.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      total: true,
      status: true,
      paymentStatus: true,
      paymentMode: true,
      fulfillmentType: true,
      customerName: true,
      customerEmail: true,
      shippingName: true,
      shippingContactNumber: true,
      shippingAddress: true,
      shippingCity: true,
      shippingProvince: true,
      shippingZipCode: true,
      estimatedDeliveryDate: true,
      statusUpdatedAt: true,
      paymentProofUrl: true,
      balanceConfirmedAt: true,
      balanceConfirmedByName: true,
      createdAt: true,
      user: {
        select: {
          email: true,
          customerProfile: { select: { contactNumber: true } }
        }
      },
      items: {
        select: {
          id: true,
          quantity: true,
          price: true,
          variantName: true,
          customLength: true,
          thickness: true,
          color: true,
          product: { select: { name: true, type: true } },
          variant: { select: { name: true } }
        }
      }
    }
  });

  const syncedOrders = await checkAndExtendDeliveryDates(orders);
  const deliveries = syncedOrders
    .map(mapOrderToDeliveryRecord)
    .filter((record) => matchesDeliverySearch(record, search));
  const summary = buildLogisticDeliverySummary(deliveries);

  return {
    summary,
    deliveries
  };
};

module.exports = {
  getLogisticDeliveriesOverview
};
