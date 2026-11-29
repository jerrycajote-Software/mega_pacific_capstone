// Shared calculation engine for exact profit reconciliation and all-product sales reporting across Owner and Finance

const prisma = require("../config/db");
const {
  roundCurrency,
  isPartial50Order,
  isFullyPaidOrder,
  getCollectedRevenueAmount,
  getPendingBalanceAmount,
  buildPaymentChannelBreakdown,
  classifyPaymentChannel
} = require("./paymentCalculationService");
const {
  PAYPAL_PH_PERCENT_RATE,
  PAYPAL_PH_FIXED_FEE_PHP,
  splitOperatingAndRefundExpenses,
  computeOrderGatewayFee,
  resolveFinancialPeriodRange,
  computeProfitSummary
} = require("./financialSummaryService");
const { loadOrderGatewayFeeMap } = require("./orderIdempotencyService");
const { formatOrderNumber } = require("../utils/orderNumberFormatter");

const CUSTOM_LENGTH_PROFILE_TYPES = ["rib type", "corrugated", "tile profile"];

// Check if a product type supports per-meter custom cut lengths
const isCustomLengthProfile = (type) => {
  if (!type || typeof type !== "string") return false;
  return CUSTOM_LENGTH_PROFILE_TYPES.includes(type.trim().toLowerCase());
};

// Compute billed subtotal and linear meters for a single order line item using checkout pricing rules
const computeOrderItemMetrics = (item) => {
  const product = item?.product || null;
  const isCustomEligible = isCustomLengthProfile(product?.type);
  const isPreOrder = product?.isPreOrder ?? true;
  const unit = String(product?.unit || "per meter").trim().toLowerCase();
  const isPerMeter = isCustomEligible && (unit === "per meter" || unit === "meter" || isPreOrder);
  const rawLength = Number(item?.customLength);
  const hasCustomLength = !Number.isNaN(rawLength) && rawLength > 0;
  const lengthMultiplier = isPerMeter && hasCustomLength ? rawLength : 1;

  const quantity = Number(item?.quantity) || 0;
  const unitPrice = Number(item?.price) || 0;
  const billedSubtotal = roundCurrency(unitPrice * lengthMultiplier * quantity);
  const linearMeters = isPerMeter && hasCustomLength ? roundCurrency(rawLength * quantity) : 0;

  return {
    productId: item?.productId || product?.id || null,
    productName: product?.name || "Product",
    productType: product?.type || "Roofing",
    productStock: product?.stock ?? 0,
    variantName: item?.variantName || item?.variant?.name || null,
    thickness: item?.thickness || item?.variant?.thickness || product?.thickness || null,
    color: item?.color || item?.variant?.color || product?.color || null,
    customLength: hasCustomLength ? rawLength : null,
    isPerMeter,
    quantity,
    unitPrice: roundCurrency(unitPrice),
    billedSubtotal,
    linearMeters
  };
};

// Decompose an order into exact product items, derived delivery fee, collected share, pending 50%, and gateway fee
const computeOrderFinancialBreakdown = (order, gatewayFeeMap = {}) => {
  const orderTotal = roundCurrency(Number(order?.total) || 0);
  const collectedAmount = getCollectedRevenueAmount(order);
  const pendingBalance = getPendingBalanceAmount(order);
  const isPartial50 = isPartial50Order(order);
  const isFullPaid = isFullyPaidOrder(order);

  const rawItems = Array.isArray(order?.items) ? order.items : [];
  const itemEntries = rawItems.map((rawItem) => ({
    raw: rawItem,
    ...computeOrderItemMetrics(rawItem)
  }));

  const rawItemsSubtotal = roundCurrency(itemEntries.reduce((sum, entry) => sum + entry.billedSubtotal, 0));

  let deliveryFee = 0;
  let orderAdjustment = 0;
  if (itemEntries.length === 0) {
    deliveryFee = 0;
    orderAdjustment = orderTotal;
  } else if (rawItemsSubtotal <= orderTotal) {
    deliveryFee = roundCurrency(orderTotal - rawItemsSubtotal);
  } else {
    deliveryFee = 0;
    orderAdjustment = roundCurrency(orderTotal - rawItemsSubtotal);
  }

  let collectedProductSales = 0;
  let collectedDeliveryFee = 0;
  let collectedAdjustment = 0;

  const itemsWithShares = itemEntries.map((entry) => {
    let itemCollected = 0;
    let itemPending = 0;

    if (collectedAmount > 0) {
      if (isFullPaid) {
        itemCollected = entry.billedSubtotal;
        itemPending = 0;
      } else if (isPartial50) {
        itemCollected = roundCurrency(entry.billedSubtotal * 0.5);
        itemPending = roundCurrency(Math.max(0, entry.billedSubtotal - itemCollected));
      }
    }

    return {
      ...entry,
      collectedAmount: itemCollected,
      pendingBalance: itemPending
    };
  });

  if (collectedAmount > 0) {
    if (isFullPaid) {
      collectedProductSales = roundCurrency(itemsWithShares.reduce((sum, item) => sum + item.collectedAmount, 0));
      collectedDeliveryFee = deliveryFee;
      collectedAdjustment = orderAdjustment;
    } else if (isPartial50) {
      collectedAdjustment = roundCurrency(orderAdjustment * 0.5);
      const rawItemsCollectedSum = roundCurrency(itemsWithShares.reduce((sum, item) => sum + item.collectedAmount, 0));

      if (deliveryFee > 0) {
        collectedDeliveryFee = roundCurrency(collectedAmount - rawItemsCollectedSum - collectedAdjustment);
        collectedProductSales = rawItemsCollectedSum;
      } else {
        const delta = roundCurrency(collectedAmount - rawItemsCollectedSum - collectedAdjustment);
        if (Math.abs(delta) > 0 && itemsWithShares.length > 0) {
          let largestIdx = 0;
          itemsWithShares.forEach((entry, idx) => {
            if (entry.billedSubtotal > itemsWithShares[largestIdx].billedSubtotal) {
              largestIdx = idx;
            }
          });
          itemsWithShares[largestIdx].collectedAmount = roundCurrency(
            itemsWithShares[largestIdx].collectedAmount + delta
          );
          itemsWithShares[largestIdx].pendingBalance = roundCurrency(
            Math.max(0, itemsWithShares[largestIdx].billedSubtotal - itemsWithShares[largestIdx].collectedAmount)
          );
        }
        collectedProductSales = roundCurrency(itemsWithShares.reduce((sum, item) => sum + item.collectedAmount, 0));
      }
    }
  }

  const gatewayDetails = computeOrderGatewayFee(order, gatewayFeeMap);

  return {
    orderId: order?.id,
    orderCode: formatOrderNumber(order?.id),
    createdAt: order?.createdAt,
    customerName:
      order?.customerName ||
      order?.shippingName ||
      order?.user?.customerProfile?.name ||
      (order?.user?.email ? order.user.email.split("@")[0] : "Customer"),
    paymentMode: order?.paymentMode || "Cash on Delivery",
    paymentChannel: classifyPaymentChannel(order?.paymentMode),
    paymentStatus: order?.paymentStatus || "unpaid",
    orderStatus: order?.status || "pending",
    fulfillmentType: order?.fulfillmentType || "Delivery",
    billedTotal: orderTotal,
    productSubtotal: rawItemsSubtotal,
    deliveryFee,
    orderAdjustment,
    collectedAmount,
    pendingBalance,
    collectedProductSales,
    collectedDeliveryFee,
    collectedAdjustment,
    gatewayFee: gatewayDetails.gatewayFee,
    paypalGrossAmount: gatewayDetails.paypalGrossAmount,
    netReceivedAmount: gatewayDetails.netCollectedAmount,
    effectiveFeePercent: gatewayDetails.effectiveFeePercent,
    feeSource: gatewayDetails.feeSource,
    items: itemsWithShares
  };
};

// Aggregate all products sold across valid collected orders, including order-level line items for drill-down audit
const buildAllProductSalesBreakdown = (orders = [], gatewayFeeMap = {}) => {
  const safeOrders = Array.isArray(orders) ? orders : [];
  const productMap = {};

  safeOrders.forEach((order) => {
    const breakdown = computeOrderFinancialBreakdown(order, gatewayFeeMap);
    if (breakdown.collectedAmount <= 0) return;

    const seenInOrder = new Set();

    breakdown.items.forEach((item) => {
      const key = item.productId ? `prod_${item.productId}` : `name_${item.productName}`;
      if (!productMap[key]) {
        productMap[key] = {
          productId: item.productId,
          name: item.productName,
          type: item.productType,
          stock: item.productStock,
          ordersCount: 0,
          unitsSold: 0,
          totalMeters: 0,
          billedSubtotal: 0,
          collectedRevenue: 0,
          pendingBalance: 0,
          orderLineItems: []
        };
      }

      const bucket = productMap[key];
      if (!seenInOrder.has(key)) {
        bucket.ordersCount += 1;
        seenInOrder.add(key);
      }

      bucket.unitsSold += item.quantity;
      bucket.totalMeters = roundCurrency(bucket.totalMeters + item.linearMeters);
      bucket.billedSubtotal = roundCurrency(bucket.billedSubtotal + item.billedSubtotal);
      bucket.collectedRevenue = roundCurrency(bucket.collectedRevenue + item.collectedAmount);
      bucket.pendingBalance = roundCurrency(bucket.pendingBalance + item.pendingBalance);

      bucket.orderLineItems.push({
        orderId: breakdown.orderId,
        orderCode: breakdown.orderCode,
        createdAt: breakdown.createdAt,
        customerName: breakdown.customerName,
        paymentMode: breakdown.paymentMode,
        paymentStatus: breakdown.paymentStatus,
        orderStatus: breakdown.orderStatus,
        variantName: item.variantName,
        thickness: item.thickness,
        color: item.color,
        customLength: item.customLength,
        isPerMeter: item.isPerMeter,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        billedSubtotal: item.billedSubtotal,
        collectedAmount: item.collectedAmount,
        pendingBalance: item.pendingBalance
      });
    });
  });

  const allProducts = Object.values(productMap);
  const grandTotalCollected = roundCurrency(allProducts.reduce((sum, p) => sum + p.collectedRevenue, 0));

  return allProducts
    .map((entry) => ({
      ...entry,
      sharePercent: grandTotalCollected > 0 ? Number(((entry.collectedRevenue / grandTotalCollected) * 100).toFixed(1)) : 0,
      orderLineItems: entry.orderLineItems.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    }))
    .sort((a, b) => b.collectedRevenue - a.collectedRevenue || b.unitsSold - a.unitsSold);
};

// Return top-selling products formatted cleanly for Owner and Sales dashboards
const buildTopProductsSummary = (orders = [], gatewayFeeMap = {}, limit = 5) => {
  return buildAllProductSalesBreakdown(orders, gatewayFeeMap)
    .slice(0, limit)
    .map((item) => ({
      productId: item.productId,
      name: item.name,
      type: item.type,
      sold: item.unitsSold,
      totalMeters: item.totalMeters,
      revenue: item.collectedRevenue,
      revenueStr: `₱${item.collectedRevenue.toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      stock: item.stock
    }));
};

// Group non-revenue orders (unpaid, cancelled, rejected, refund pending, refunded) for audit transparency
const buildExcludedOrdersSummary = (allOrders = [], completedRefunds = []) => {
  const buckets = {
    unpaid: { key: "unpaid", label: "Unpaid / Pending Checkout", count: 0, total: 0 },
    cancelled: { key: "cancelled", label: "Cancelled Orders", count: 0, total: 0 },
    rejected: { key: "rejected", label: "Rejected Orders", count: 0, total: 0 },
    refundPending: { key: "refund_pending", label: "Refund Pending Orders", count: 0, total: 0 },
    refunded: { key: "refunded", label: "Refunded Orders", count: 0, total: 0 }
  };

  allOrders.forEach((order) => {
    const orderStatus = String(order?.status || "").trim().toLowerCase();
    const paymentStatus = String(order?.paymentStatus || "").trim().toLowerCase();
    const amount = roundCurrency(Number(order?.total) || 0);

    if (paymentStatus === "refunded") {
      buckets.refunded.count += 1;
      buckets.refunded.total = roundCurrency(buckets.refunded.total + amount);
    } else if (paymentStatus === "refund_pending") {
      buckets.refundPending.count += 1;
      buckets.refundPending.total = roundCurrency(buckets.refundPending.total + amount);
    } else if (orderStatus === "cancelled") {
      buckets.cancelled.count += 1;
      buckets.cancelled.total = roundCurrency(buckets.cancelled.total + amount);
    } else if (orderStatus === "rejected") {
      buckets.rejected.count += 1;
      buckets.rejected.total = roundCurrency(buckets.rejected.total + amount);
    } else if (getCollectedRevenueAmount(order) <= 0) {
      buckets.unpaid.count += 1;
      buckets.unpaid.total = roundCurrency(buckets.unpaid.total + amount);
    }
  });

  const refundsTotalAmount = roundCurrency(
    (Array.isArray(completedRefunds) ? completedRefunds : []).reduce((sum, r) => sum + (Number(r?.amount) || 0), 0)
  );

  return {
    buckets: Object.values(buckets),
    totalExcludedOrders:
      buckets.unpaid.count +
      buckets.cancelled.count +
      buckets.rejected.count +
      buckets.refundPending.count +
      buckets.refunded.count,
    completedRefundsCount: Array.isArray(completedRefunds) ? completedRefunds.length : 0,
    completedRefundsAmount: refundsTotalAmount
  };
};

// Build the complete profit reconciliation and all-product sales report for Owner and Finance
const getProfitAndProductSalesReportData = async ({ period = "all" } = {}) => {
  const { period: resolvedPeriod, periodLabel, startDate, endDate } = resolveFinancialPeriodRange(period);

  const dateRangeFilter = {};
  if (startDate) dateRangeFilter.gte = startDate;
  if (endDate) dateRangeFilter.lt = endDate;
  const hasDateFilter = Object.keys(dateRangeFilter).length > 0;

  const [allPeriodOrders, periodApprovedExpenses, periodCompletedRefunds, totalCatalogProducts] = await Promise.all([
    prisma.order.findMany({
      where: hasDateFilter ? { createdAt: dateRangeFilter } : undefined,
      orderBy: { createdAt: "desc" },
      include: {
        user: {
          select: {
            email: true,
            customerProfile: { select: { name: true } }
          }
        },
        items: {
          include: {
            product: {
              select: { id: true, name: true, type: true, unit: true, isPreOrder: true, stock: true, thickness: true, color: true }
            },
            variant: {
              select: { id: true, name: true, thickness: true, color: true }
            }
          }
        }
      }
    }),
    prisma.expense.findMany({
      where: {
        status: "Approved",
        ...(hasDateFilter ? { date: dateRangeFilter } : {})
      },
      orderBy: [{ date: "desc" }, { createdAt: "desc" }]
    }),
    prisma.refund.findMany({
      where: {
        status: "completed",
        ...(hasDateFilter ? { refundedAt: dateRangeFilter } : {})
      },
      orderBy: { refundedAt: "desc" }
    }),
    prisma.product.count()
  ]);

  const validCollectedOrders = allPeriodOrders.filter((order) => getCollectedRevenueAmount(order) > 0);
  const gatewayFeeMap = await loadOrderGatewayFeeMap(validCollectedOrders.map((o) => o.id));

  const orderBreakdowns = validCollectedOrders.map((order) => computeOrderFinancialBreakdown(order, gatewayFeeMap));

  let collectedProductSales = 0;
  let collectedDeliveryFees = 0;
  let collectedOrderAdjustments = 0;
  let grossCollectedRevenue = 0;
  let pendingBalanceTotal = 0;
  let totalGatewayFees = 0;
  let paypalOrdersCount = 0;
  let paypalCapturedFeeCount = 0;
  let deliveryRevenue = 0;
  let pickupRevenue = 0;

  orderBreakdowns.forEach((b) => {
    collectedProductSales = roundCurrency(collectedProductSales + b.collectedProductSales);
    collectedDeliveryFees = roundCurrency(collectedDeliveryFees + b.collectedDeliveryFee);
    collectedOrderAdjustments = roundCurrency(collectedOrderAdjustments + b.collectedAdjustment);
    grossCollectedRevenue = roundCurrency(grossCollectedRevenue + b.collectedAmount);
    pendingBalanceTotal = roundCurrency(pendingBalanceTotal + b.pendingBalance);
    totalGatewayFees = roundCurrency(totalGatewayFees + b.gatewayFee);

    if (b.paymentChannel === "PayPal") {
      paypalOrdersCount += 1;
      if (b.feeSource === "paypal_capture") {
        paypalCapturedFeeCount += 1;
      }
    }

    if (String(b.fulfillmentType || "").trim().toLowerCase() === "pickup") {
      pickupRevenue = roundCurrency(pickupRevenue + b.collectedAmount);
    } else {
      deliveryRevenue = roundCurrency(deliveryRevenue + b.collectedAmount);
    }
  });

  const pending50OrdersCount = validCollectedOrders.filter(isPartial50Order).length;
  const { operatingExpenses, refundAuditExpenses, refundAuditTotal, refundAuditCount } =
    splitOperatingAndRefundExpenses(periodApprovedExpenses);

  const profitSummary = computeProfitSummary({
    totalRevenue: grossCollectedRevenue,
    totalGatewayFees,
    expenses: periodApprovedExpenses
  });

  const reconciliationDiff = roundCurrency(
    grossCollectedRevenue - (collectedProductSales + collectedDeliveryFees + collectedOrderAdjustments)
  );
  const isBalanced = Math.abs(reconciliationDiff) <= 0.01;

  const productSales = buildAllProductSalesBreakdown(validCollectedOrders, gatewayFeeMap);
  const productTypes = Array.from(new Set(productSales.map((p) => p.type).filter(Boolean))).sort();
  const paymentChannelBreakdown = buildPaymentChannelBreakdown(validCollectedOrders);
  const excludedOrders = buildExcludedOrdersSummary(allPeriodOrders, periodCompletedRefunds);

  const deliveryOrdersCount = orderBreakdowns.filter((b) => b.collectedDeliveryFee > 0).length;

  const equationRows = [
    {
      key: "product_sales",
      sign: "+",
      category: "Revenue Source",
      label: "Collected Product Sales",
      detail: `Across ${productSales.length} sold ${productSales.length === 1 ? "product" : "products"} in ${orderBreakdowns.length} valid ${orderBreakdowns.length === 1 ? "order" : "orders"}`,
      amount: collectedProductSales,
      type: "revenue_component"
    },
    {
      key: "delivery_fees",
      sign: "+",
      category: "Revenue Source",
      label: "Collected Delivery Fees",
      detail: `Delivery charges collected across ${deliveryOrdersCount} delivery ${deliveryOrdersCount === 1 ? "order" : "orders"}`,
      amount: collectedDeliveryFees,
      type: "revenue_component"
    },
    ...(Math.abs(collectedOrderAdjustments) > 0
      ? [
          {
            key: "order_adjustments",
            sign: collectedOrderAdjustments >= 0 ? "+" : "-",
            category: "Revenue Source",
            label: "Order Price & Rounding Adjustments",
            detail: "Difference between stored order total and item subtotals on legacy orders",
            amount: collectedOrderAdjustments,
            type: "revenue_component"
          }
        ]
      : []),
    {
      key: "gross_revenue",
      sign: "=",
      category: "Gross Total",
      label: "Gross Collected Revenue",
      detail: isBalanced
        ? "Balanced to ₱0.00 across product sales and delivery fees"
        : `Reconciliation variance: ₱${reconciliationDiff.toFixed(2)}`,
      amount: grossCollectedRevenue,
      type: "gross_revenue",
      isBold: true
    },
    {
      key: "gateway_fees",
      sign: "-",
      category: "Gateway Fee",
      label: "PayPal Gateway Fees (3.9% + ₱15.00)",
      detail:
        paypalOrdersCount > 0
          ? `${paypalOrdersCount} PayPal ${paypalOrdersCount === 1 ? "payment" : "payments"} (${paypalCapturedFeeCount} exact capture ${paypalCapturedFeeCount === 1 ? "fee" : "fees"})`
          : "No PayPal payments in this period",
      amount: totalGatewayFees,
      type: "gateway_fee"
    },
    {
      key: "net_after_gateway",
      sign: "=",
      category: "Net Collected",
      label: "Net Revenue After Gateway Fees",
      detail: "Actual cash retained after online payment processing deductions",
      amount: profitSummary.netRevenueAfterGatewayFees,
      type: "net_after_gateway",
      isBold: true
    },
    ...profitSummary.categoryBreakdown.map((cat) => ({
      key: `expense_${cat.name}`,
      sign: "-",
      category: "Operating Expense",
      label: `${cat.name} Expense`,
      detail: `${cat.count} approved ${cat.count === 1 ? "entry" : "entries"} (${cat.sharePercent}% of operating expenses)`,
      amount: cat.amount,
      type: "expense"
    })),
    {
      key: "total_operating_expenses",
      sign: "-",
      category: "Operating Expense",
      label: "Total Approved Operating Expenses",
      detail: `Across ${operatingExpenses.length} approved operating ${operatingExpenses.length === 1 ? "expense" : "expenses"} (refund records excluded)`,
      amount: profitSummary.totalExpenses,
      type: "total_expense",
      isBold: true
    },
    {
      key: "net_profit",
      sign: "=",
      category: "Bottom Line",
      label: "Overall Net Profit",
      detail: `Profit Margin: ${profitSummary.profitMargin}% of Gross Collected Revenue`,
      amount: profitSummary.netProfit,
      type: "net_profit",
      isBold: true
    }
  ];

  const formattedOperatingExpenses = operatingExpenses.map((e) => ({
    id: e.id,
    reference: e.reference || `EXP-${e.id}`,
    date: e.date || e.createdAt,
    dateStr: (e.date || e.createdAt).toISOString().split("T")[0],
    category: e.category || "Operations",
    description: e.description || "Company expense",
    amount: roundCurrency(e.amount),
    status: e.status || "Approved"
  }));

  const formattedRefundAuditItems = refundAuditExpenses.map((e) => ({
    id: e.id,
    reference: e.reference || `EXP-REF-${e.id}`,
    date: e.date || e.createdAt,
    dateStr: (e.date || e.createdAt).toISOString().split("T")[0],
    category: e.category || "Refund",
    description: e.description || "Customer refund audit record",
    amount: roundCurrency(e.amount),
    status: e.status || "Approved"
  }));

  const settledOrders = orderBreakdowns.map((b) => ({
    id: b.orderCode,
    rawId: b.orderId,
    date: b.createdAt ? new Date(b.createdAt).toISOString().split("T")[0] : "",
    customer: b.customerName,
    paymentMode: b.paymentMode,
    paymentChannel: b.paymentChannel,
    paymentStatus: b.paymentStatus,
    orderStatus: b.orderStatus,
    fulfillmentType: b.fulfillmentType,
    productSubtotal: b.productSubtotal,
    deliveryFee: b.deliveryFee,
    billedTotal: b.billedTotal,
    total: b.billedTotal,
    collectedAmount: b.collectedAmount,
    pendingBalance: b.pendingBalance,
    gatewayFee: b.gatewayFee,
    netReceivedAmount: b.netReceivedAmount,
    effectiveFeePercent: b.effectiveFeePercent,
    feeSource: b.feeSource
  }));

  return {
    period: resolvedPeriod,
    periodLabel,
    generatedAt: new Date().toISOString(),
    reconciliation: {
      collectedProductSales,
      collectedDeliveryFees,
      collectedOrderAdjustments,
      grossCollectedRevenue,
      totalGatewayFees,
      paypalOrdersCount,
      paypalCapturedFeeCount,
      paypalFeeFormulaLabel: `${(PAYPAL_PH_PERCENT_RATE * 100).toFixed(1)}% + ₱${PAYPAL_PH_FIXED_FEE_PHP.toFixed(2)} per PayPal payment`,
      netRevenueAfterGatewayFees: profitSummary.netRevenueAfterGatewayFees,
      totalOperatingExpenses: profitSummary.totalExpenses,
      netProfit: profitSummary.netProfit,
      profitMargin: profitSummary.profitMargin,
      expenseRatio: profitSummary.expenseRatio,
      gatewayFeeRatio: profitSummary.gatewayFeeRatio,
      vat12: profitSummary.vat12,
      netSales: profitSummary.netSales,
      pendingBalanceTotal,
      pending50OrdersCount,
      validOrdersCount: orderBreakdowns.length,
      soldProductsCount: productSales.length,
      totalCatalogProducts,
      operatingExpensesCount: operatingExpenses.length,
      expenseCategoriesCount: profitSummary.expenseCategoriesCount,
      reconciliationDiff,
      isBalanced
    },
    equationRows,
    productSales,
    productTypes,
    revenueByMethod: {
      deliveryRevenue,
      pickupRevenue
    },
    paymentChannelBreakdown,
    operatingExpenses: {
      total: profitSummary.totalExpenses,
      count: operatingExpenses.length,
      categoryBreakdown: profitSummary.categoryBreakdown,
      items: formattedOperatingExpenses
    },
    refundAudit: {
      total: refundAuditTotal,
      count: refundAuditCount,
      items: formattedRefundAuditItems
    },
    excludedOrders,
    settledOrders
  };
};

module.exports = {
  CUSTOM_LENGTH_PROFILE_TYPES,
  isCustomLengthProfile,
  computeOrderItemMetrics,
  computeOrderFinancialBreakdown,
  buildAllProductSalesBreakdown,
  buildTopProductsSummary,
  buildExcludedOrdersSummary,
  getProfitAndProductSalesReportData
};
