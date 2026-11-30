// Service for querying and summarizing Finance payment records from Prisma orders

const prisma = require('../config/db');
const {
  roundCurrency,
  buildOrderPaymentSummary,
  classifyPaymentChannel,
  buildPaymentChannelBreakdown
} = require('./paymentCalculationService');
const { computeOrderGatewayFee } = require('./financialSummaryService');
const { loadOrderGatewayFeeMap } = require('./orderIdempotencyService');
const { formatOrderNumber } = require('../utils/orderNumberFormatter');

// Convert a Prisma order record into a normalized Finance payment item
const mapOrderToFinancePaymentRecord = (order, gatewayFeeMap) => {
  const paymentSummary = buildOrderPaymentSummary(order);
  const gatewayFeeDetails = computeOrderGatewayFee(order, gatewayFeeMap);

  return {
    id: formatOrderNumber(order?.id),
    rawId: order?.id ?? null,
    customerName: order?.customerName || order?.shippingName || 'Customer',
    customerEmail: order?.customerEmail || order?.user?.email || 'N/A',
    orderStatus: order?.status || 'pending',
    paymentStatus: order?.paymentStatus || 'unpaid',
    paymentStatusKey: paymentSummary.statusKey,
    paymentStatusLabel: paymentSummary.shortLabel,
    paymentStatusDetail: paymentSummary.detailedLabel,
    paymentMode: order?.paymentMode || 'Cash on Delivery',
    paymentChannel: classifyPaymentChannel(order?.paymentMode),
    deliveryMethod: order?.fulfillmentType || 'Delivery',
    totalAmount: paymentSummary.totalAmount,
    collectedAmount: paymentSummary.collectedAmount,
    pendingBalanceAmount: paymentSummary.pendingBalanceAmount,
    gatewayFee: gatewayFeeDetails.gatewayFee,
    netCollectedAmount: gatewayFeeDetails.netCollectedAmount,
    isPending50Payment: paymentSummary.isPending50Payment,
    isFullyPaid: paymentSummary.isFullyPaid,
    paymentProofUrl: order?.paymentProofUrl || null,
    balanceConfirmedAt: order?.balanceConfirmedAt
      ? new Date(order.balanceConfirmedAt).toISOString()
      : null,
    balanceConfirmedByName: order?.balanceConfirmedByName || null,
    refundStatus: order?.refund?.status || null,
    createdAt: order?.createdAt ? new Date(order.createdAt).toISOString() : null
  };
};

// Check if a normalized payment record matches optional query filters
const matchesPaymentFilters = (record, { paymentStatus, channel, search }) => {
  const normalizedPaymentStatus = String(paymentStatus || '').trim().toLowerCase();
  if (normalizedPaymentStatus && normalizedPaymentStatus !== 'all') {
    const rawStatus = String(record.paymentStatus || '').trim().toLowerCase();
    const statusKey = String(record.paymentStatusKey || '').trim().toLowerCase();
    if (rawStatus !== normalizedPaymentStatus && statusKey !== normalizedPaymentStatus) {
      return false;
    }
  }

  const normalizedChannel = String(channel || '').trim().toLowerCase();
  if (normalizedChannel && normalizedChannel !== 'all') {
    if (String(record.paymentChannel || '').trim().toLowerCase() !== normalizedChannel) {
      return false;
    }
  }

  const normalizedSearch = String(search || '').trim().toLowerCase();
  if (normalizedSearch) {
    const searchableFields = [
      record.id,
      record.customerName,
      record.customerEmail,
      record.paymentMode,
      record.paymentChannel
    ];
    const hasMatch = searchableFields.some((field) =>
      String(field || '').toLowerCase().includes(normalizedSearch)
    );
    if (!hasMatch) {
      return false;
    }
  }

  return true;
};

// Compute aggregate totals and status counts for the filtered payment list
const buildFinancePaymentsSummary = (records = []) => {
  let totalOrderAmount = 0;
  let totalCollectedAmount = 0;
  let totalPendingBalanceAmount = 0;
  let totalGatewayFees = 0;
  let netCollectedAfterGatewayFees = 0;
  let fullyPaidCount = 0;
  let pending50Count = 0;
  let pendingVerificationCount = 0;
  let refundedCount = 0;

  records.forEach((record) => {
    totalOrderAmount += Number(record.totalAmount) || 0;
    totalCollectedAmount += Number(record.collectedAmount) || 0;
    totalPendingBalanceAmount += Number(record.pendingBalanceAmount) || 0;
    totalGatewayFees += Number(record.gatewayFee) || 0;
    netCollectedAfterGatewayFees += Number(record.netCollectedAmount) || 0;

    if (record.isFullyPaid) fullyPaidCount += 1;
    if (record.isPending50Payment) pending50Count += 1;
    if (String(record.orderStatus || '').trim().toLowerCase() === 'sales_approved') {
      pendingVerificationCount += 1;
    }
    if (record.paymentStatusKey === 'refunded') {
      refundedCount += 1;
    }
  });

  return {
    totalRecords: records.length,
    totalOrderAmount: roundCurrency(totalOrderAmount),
    totalCollectedAmount: roundCurrency(totalCollectedAmount),
    totalPendingBalanceAmount: roundCurrency(totalPendingBalanceAmount),
    totalGatewayFees: roundCurrency(totalGatewayFees),
    netCollectedAfterGatewayFees: roundCurrency(netCollectedAfterGatewayFees),
    fullyPaidCount,
    pending50Count,
    pendingVerificationCount,
    refundedCount
  };
};

// Load live Finance payment records, channel breakdown, and summary totals from Prisma
const getFinancePaymentsOverview = async (filters = {}) => {
  const { status, paymentStatus, channel, search } = filters || {};
  const normalizedStatus = String(status || '').trim();

  const where = {};
  if (normalizedStatus && normalizedStatus.toLowerCase() !== 'all') {
    where.status = normalizedStatus;
  } else {
    where.status = { notIn: ['cancelled', 'rejected'] };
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
      paymentProofUrl: true,
      balanceConfirmedAt: true,
      balanceConfirmedByName: true,
      createdAt: true,
      statusUpdatedAt: true,
      user: { select: { email: true } },
      refund: {
        select: {
          id: true,
          status: true,
          amount: true,
          refundedAt: true
        }
      }
    }
  });

  const gatewayFeeMap = orders.length > 0
    ? await loadOrderGatewayFeeMap(orders.map((order) => order.id))
    : {};

  const filteredPairs = orders
    .map((order) => ({
      rawOrder: order,
      paymentRecord: mapOrderToFinancePaymentRecord(order, gatewayFeeMap)
    }))
    .filter(({ paymentRecord }) =>
      matchesPaymentFilters(paymentRecord, { paymentStatus, channel, search })
    );

  const payments = filteredPairs.map(({ paymentRecord }) => paymentRecord);
  const filteredRawOrders = filteredPairs.map(({ rawOrder }) => rawOrder);
  const summary = buildFinancePaymentsSummary(payments);
  const paymentChannelBreakdown = buildPaymentChannelBreakdown(filteredRawOrders);

  return {
    summary,
    paymentChannelBreakdown,
    payments
  };
};

module.exports = {
  getFinancePaymentsOverview
};
