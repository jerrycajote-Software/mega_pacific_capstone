// Deterministic sample dataset generator for Owner and Finance dashboard previews
// Computes daily orders, 50% downpayments, PayPal fees, and operating expenses relative to today

const PAYPAL_PH_PERCENT_RATE = 0.039;
const PAYPAL_PH_FIXED_FEE_PHP = 15;

const roundCurrency = (value) => Math.round((Number(value) || 0) * 100) / 100;

// Format a Date as a local calendar key so daily buckets stay accurate across timezones
const toLocalDateKey = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const toMonthKey = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
};

// Build a repeatable pseudo-random sequence so toggling views never makes numbers jump randomly
const createSeededRandom = (seedValue) => {
  let state = seedValue % 2147483647;
  if (state <= 0) state += 2147483646;
  return () => {
    state = (state * 16807) % 2147483647;
    return (state - 1) / 2147483646;
  };
};

// Format simulated order IDs consistently with backend #ORD-0001 format
const formatSampleOrderId = (num) => `#ORD-${String(num).padStart(4, '0')}`;

const formatPesoSummary = (value) => `₱${roundCurrency(value).toLocaleString('en-PH')}`;

const SAMPLE_CUSTOMERS = [
  'Ramon Santos Construction',
  'M. Villanueva Builders',
  'Cavite Steelworks Corp.',
  'Elena Reyes',
  'Southgate Hardware',
  'Bacoor Home Renovations',
  'Dasmariñas Warehouse Supply',
  'Laguna Ridge Builders',
  'Tagaytay Crest Homes',
  'Imus Metalcraft Trading',
];

const SAMPLE_PRODUCTS = [
  { name: 'Pico Rib', type: 'Rib Type', unitPrice: 368, weight: 0.31 },
  { name: 'Mega Hi-rib', type: 'Rib Type', unitPrice: 469, weight: 0.24 },
  { name: 'Mega Twin Rib', type: 'Rib Type', unitPrice: 368, weight: 0.19 },
  { name: 'Agua Corr', type: 'Corrugated', unitPrice: 340, weight: 0.15 },
  { name: 'Mega S-Rib', type: 'Rib Type', unitPrice: 256, weight: 0.11 },
];

const PAYMENT_CHANNELS = [
  { channel: 'GCash', modeFull: 'GCash', modePartial: 'GCash 50% Downpayment', allowPartial: true, weight: 0.30 },
  { channel: 'Bank Transfer', modeFull: 'Bank Transfer', modePartial: 'Bank Transfer 50% Downpayment', allowPartial: true, weight: 0.24 },
  { channel: 'PayPal', modeFull: 'PayPal', modePartial: 'PayPal 50% Downpayment', allowPartial: true, weight: 0.18 },
  { channel: 'Cash on Delivery', modeFull: 'Cash on Delivery', modePartial: 'Cash on Delivery', allowPartial: false, weight: 0.14 },
  { channel: 'Maya', modeFull: 'Maya', modePartial: 'Maya 50% Downpayment', allowPartial: true, weight: 0.08 },
  { channel: 'Bank Card', modeFull: 'Bank Card', modePartial: 'Bank Card', allowPartial: false, weight: 0.06 },
];

// Choose a payment channel deterministically using cumulative weights
const pickWeightedChannel = (rng) => {
  const roll = rng();
  let cumulative = 0;
  for (const entry of PAYMENT_CHANNELS) {
    cumulative += entry.weight;
    if (roll <= cumulative) return entry;
  }
  return PAYMENT_CHANNELS[0];
};

// Build a plain-English subtitle describing payment terms recorded inside each channel
const buildChannelSubtitle = (bucket) => {
  if (bucket.name === 'Cash on Delivery') return '100% payment on delivery';
  if (bucket.fullCount > 0 && bucket.partialCount > 0) return 'Full payment & 50% downpayment';
  if (bucket.partialCount > 0) return '50% downpayment + COD';
  return 'Full payment';
};

// Generate one shared 6-month ledger of daily orders and expenses anchored to today
const buildSharedLedger = (anchorDate = new Date()) => {
  const today = new Date(anchorDate.getFullYear(), anchorDate.getMonth(), anchorDate.getDate());
  const sixMonthsStart = new Date(today.getFullYear(), today.getMonth() - 5, 1);
  const thirtyDaysAgo = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 29);

  const seed = today.getFullYear() * 10000 + (today.getMonth() + 1) * 100 + today.getDate();
  const rng = createSeededRandom(seed);

  const orders = [];
  const expenses = [];
  let nextOrderNumber = 101;
  let nextExpenseNumber = 1;

  // Give each month in the 6-month window a slightly different activity level
  const monthScaleByOffset = [0.76, 0.84, 0.72, 0.96, 1.05, 1.16];

  const cursor = new Date(sixMonthsStart);
  while (cursor <= today) {
    const dayDate = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate(), 10, 0, 0);
    const monthOffset = (dayDate.getFullYear() - sixMonthsStart.getFullYear()) * 12
      + (dayDate.getMonth() - sixMonthsStart.getMonth());
    const monthScale = monthScaleByOffset[monthOffset] ?? 1;
    const isRecent30Days = dayDate >= thirtyDaysAgo;
    const dayOfWeek = dayDate.getDay();
    const dayOfMonth = dayDate.getDate();

    // Sundays have lighter order volume; weekdays have steady daily transactions
    const orderCount = dayOfWeek === 0
      ? (rng() > 0.45 ? 1 : 0)
      : (isRecent30Days ? 1 + Math.floor(rng() * 3) : 1 + Math.floor(rng() * 2));

    for (let i = 0; i < orderCount; i += 1) {
      const channelInfo = pickWeightedChannel(rng);
      const isPartial50 = channelInfo.allowPartial && rng() < 0.22;
      const baseAmount = (48000 + Math.floor(rng() * 135000)) * monthScale;
      const roundedTotal = Math.round(baseAmount / 500) * 500;
      const collectedAmount = isPartial50 ? roundCurrency(roundedTotal * 0.5) : roundedTotal;
      const pendingBalance = isPartial50 ? roundCurrency(roundedTotal - collectedAmount) : 0;

      const gatewayFee = channelInfo.channel === 'PayPal'
        ? roundCurrency(collectedAmount * PAYPAL_PH_PERCENT_RATE + PAYPAL_PH_FIXED_FEE_PHP)
        : 0;

      const customer = SAMPLE_CUSTOMERS[Math.floor(rng() * SAMPLE_CUSTOMERS.length)];

      orders.push({
        id: nextOrderNumber++,
        date: dayDate,
        dateKey: toLocalDateKey(dayDate),
        monthKey: toMonthKey(dayDate),
        customer,
        channel: channelInfo.channel,
        paymentMode: isPartial50 ? channelInfo.modePartial : channelInfo.modeFull,
        paymentStatus: isPartial50 ? 'pending_50_payment' : 'paid',
        isPartial50,
        total: roundedTotal,
        collectedAmount,
        pendingBalance,
        gatewayFee,
      });
    }

    // Add realistic recurring operating expenses across payroll, coil restocks, fuel, and utilities
    if (dayOfWeek === 2 || dayOfWeek === 5) {
      expenses.push({
        id: nextExpenseNumber++,
        reference: `EXP-SMP-${String(nextExpenseNumber).padStart(4, '0')}`,
        date: dayDate,
        dateKey: toLocalDateKey(dayDate),
        monthKey: toMonthKey(dayDate),
        category: 'Delivery Fuel',
        description: 'Truck diesel and route toll expenses',
        amount: Math.round((12500 + rng() * 9000) / 100) * 100,
        status: 'Approved',
      });
    }

    if (dayOfMonth === 5 || dayOfMonth === 20) {
      expenses.push({
        id: nextExpenseNumber++,
        reference: `EXP-SMP-${String(nextExpenseNumber).padStart(4, '0')}`,
        date: dayDate,
        dateKey: toLocalDateKey(dayDate),
        monthKey: toMonthKey(dayDate),
        category: 'Steel Coil Restock',
        description: 'Pre-painted galvanized steel coil replenishment',
        amount: Math.round((195000 + rng() * 95000) * monthScale / 500) * 500,
        status: 'Approved',
      });
    }

    if (dayOfMonth === 15 || dayOfMonth === 28) {
      expenses.push({
        id: nextExpenseNumber++,
        reference: `EXP-SMP-${String(nextExpenseNumber).padStart(4, '0')}`,
        date: dayDate,
        dateKey: toLocalDateKey(dayDate),
        monthKey: toMonthKey(dayDate),
        category: 'Payroll',
        description: 'Plant crew and operations staff payroll',
        amount: Math.round((165000 + rng() * 25000) / 500) * 500,
        status: 'Approved',
      });
    }

    if (dayOfMonth === 10) {
      expenses.push({
        id: nextExpenseNumber++,
        reference: `EXP-SMP-${String(nextExpenseNumber).padStart(4, '0')}`,
        date: dayDate,
        dateKey: toLocalDateKey(dayDate),
        monthKey: toMonthKey(dayDate),
        category: 'Utilities',
        description: 'Imus plant electricity, water, and internet',
        amount: Math.round((34000 + rng() * 14000) / 100) * 100,
        status: 'Approved',
      });
    }

    if (dayOfMonth === 24) {
      expenses.push({
        id: nextExpenseNumber++,
        reference: `EXP-SMP-${String(nextExpenseNumber).padStart(4, '0')}`,
        date: dayDate,
        dateKey: toLocalDateKey(dayDate),
        monthKey: toMonthKey(dayDate),
        category: 'Equipment Maintenance',
        description: 'Roll-forming machine servicing and cutting blades',
        amount: Math.round((28000 + rng() * 18000) / 100) * 100,
        status: 'Approved',
      });
    }

    cursor.setDate(cursor.getDate() + 1);
  }

  // Keep a small set of realistic pending orders so Recent Actionable Orders looks active
  const pendingOrders = Array.from({ length: 5 }, (_, index) => {
    const orderDate = new Date(today);
    orderDate.setDate(today.getDate() - index);
    const amount = [148500, 92000, 215000, 64500, 127000][index];
    return {
      id: formatSampleOrderId(nextOrderNumber + index),
      customer: SAMPLE_CUSTOMERS[index % SAMPLE_CUSTOMERS.length],
      date: orderDate.toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' }),
      status: 'Pending',
      total: `₱${amount.toLocaleString('en-PH')}`,
    };
  });

  return { today, thirtyDaysAgo, orders, expenses, pendingOrders };
};

// Summarize shared totals, categories, and ratios identically for both Owner and Finance
const summarizeLedger = (ledger) => {
  const { orders, expenses } = ledger;
  const totalRevenue = roundCurrency(orders.reduce((sum, order) => sum + order.collectedAmount, 0));
  const totalGatewayFees = roundCurrency(orders.reduce((sum, order) => sum + order.gatewayFee, 0));
  const netRevenueAfterGatewayFees = roundCurrency(totalRevenue - totalGatewayFees);
  const totalExpenses = roundCurrency(expenses.reduce((sum, exp) => sum + exp.amount, 0));
  const netProfit = roundCurrency(netRevenueAfterGatewayFees - totalExpenses);
  const pendingBalanceTotal = roundCurrency(orders.reduce((sum, order) => sum + order.pendingBalance, 0));
  const pending50OrdersCount = orders.filter((order) => order.isPartial50).length;
  const paidOrdersCount = orders.filter((order) => !order.isPartial50).length;
  const profitMargin = totalRevenue > 0 ? Number(((netProfit / totalRevenue) * 100).toFixed(1)) : 0;
  const expenseRatio = totalRevenue > 0 ? Number(((totalExpenses / totalRevenue) * 100).toFixed(1)) : 0;
  const gatewayFeeRatio = totalRevenue > 0 ? Number(((totalGatewayFees / totalRevenue) * 100).toFixed(1)) : 0;
  const avgOrderValue = orders.length > 0 ? roundCurrency(totalRevenue / orders.length) : 0;

  const categoryMap = {};
  expenses.forEach((expense) => {
    if (!categoryMap[expense.category]) {
      categoryMap[expense.category] = { name: expense.category, amount: 0, count: 0 };
    }
    categoryMap[expense.category].amount = roundCurrency(categoryMap[expense.category].amount + expense.amount);
    categoryMap[expense.category].count += 1;
  });

  const categoryBreakdown = Object.values(categoryMap)
    .map((entry) => ({
      ...entry,
      sharePercent: totalExpenses > 0 ? Number(((entry.amount / totalExpenses) * 100).toFixed(1)) : 0,
    }))
    .sort((a, b) => b.amount - a.amount);

  return {
    totalRevenue,
    totalGatewayFees,
    netRevenueAfterGatewayFees,
    totalExpenses,
    netProfit,
    pendingBalanceTotal,
    pending50OrdersCount,
    paidOrdersCount,
    profitMargin,
    expenseRatio,
    gatewayFeeRatio,
    avgOrderValue,
    categoryBreakdown,
  };
};

// Build sample data matching the Owner Dashboard API contract
export const buildMockOwnerDashboardData = (anchorDate = new Date()) => {
  const ledger = buildSharedLedger(anchorDate);
  const summary = summarizeLedger(ledger);
  const { thirtyDaysAgo, orders, expenses, pendingOrders } = ledger;

  const dailyBuckets = {};
  for (let i = 0; i < 30; i += 1) {
    const dayDate = new Date(thirtyDaysAgo);
    dayDate.setDate(thirtyDaysAgo.getDate() + i);
    const key = toLocalDateKey(dayDate);
    dailyBuckets[key] = {
      date: dayDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      revenue: 0,
      gatewayFees: 0,
      expenses: 0,
    };
  }

  orders.forEach((order) => {
    if (dailyBuckets[order.dateKey]) {
      dailyBuckets[order.dateKey].revenue += order.collectedAmount;
      dailyBuckets[order.dateKey].gatewayFees += order.gatewayFee;
    }
  });

  expenses.forEach((expense) => {
    if (dailyBuckets[expense.dateKey]) {
      dailyBuckets[expense.dateKey].expenses += expense.amount;
    }
  });

  const revenueChartData = Object.values(dailyBuckets).map((bucket) => {
    const revenue = roundCurrency(bucket.revenue);
    const gatewayFees = roundCurrency(bucket.gatewayFees);
    const dailyExpenses = roundCurrency(bucket.expenses);
    return {
      date: bucket.date,
      revenue,
      gatewayFees,
      expenses: dailyExpenses,
      netProfit: roundCurrency(revenue - gatewayFees - dailyExpenses),
    };
  });

  const topProducts = SAMPLE_PRODUCTS.map((product) => {
    const revenue = roundCurrency(summary.totalRevenue * product.weight);
    const sold = Math.max(1, Math.round(revenue / product.unitPrice));
    return {
      name: product.name,
      type: product.type,
      sold,
      revenue,
      revenueStr: formatPesoSummary(revenue),
    };
  });

  return {
    totals: {
      revenue: formatPesoSummary(summary.totalRevenue),
      rawRevenue: summary.totalRevenue,
      totalGatewayFees: formatPesoSummary(summary.totalGatewayFees),
      rawTotalGatewayFees: summary.totalGatewayFees,
      netRevenueAfterGatewayFees: formatPesoSummary(summary.netRevenueAfterGatewayFees),
      rawNetRevenueAfterGatewayFees: summary.netRevenueAfterGatewayFees,
      totalExpenses: formatPesoSummary(summary.totalExpenses),
      rawTotalExpenses: summary.totalExpenses,
      netProfit: formatPesoSummary(summary.netProfit),
      rawNetProfit: summary.netProfit,
      profitMargin: summary.profitMargin,
      expenseRatio: summary.expenseRatio,
      gatewayFeeRatio: summary.gatewayFeeRatio,
      expensesCount: expenses.length,
      expenseCategoriesCount: summary.categoryBreakdown.length,
      pendingBalanceTotal: formatPesoSummary(summary.pendingBalanceTotal),
      rawPendingBalanceTotal: summary.pendingBalanceTotal,
      pending50OrdersCount: summary.pending50OrdersCount,
      orders: orders.length,
      avgOrderValue: formatPesoSummary(Math.round(summary.avgOrderValue)),
      rawAvgOrderValue: summary.avgOrderValue,
      rawCoilMeters: '112 Coils',
    },
    expenseSummary: {
      categoryBreakdown: summary.categoryBreakdown,
      recentExpenses: [...expenses].slice(-5).reverse(),
    },
    coilHealth: {
      totalCoils: 112,
      totalVariants: 56,
      uniqueColorCount: 14,
      lowCount: 2,
      criticalCount: 1,
      lowCoils: [
        { name: 'Marshall Dark Gray (0.60mm)', availableMeters: 0, coilCount: 0, minAlertMeters: 1 },
        { name: 'Tongan Red (0.40mm)', availableMeters: 1, coilCount: 1, minAlertMeters: 1 },
        { name: 'Hawaiian Blue (0.50mm)', availableMeters: 1, coilCount: 1, minAlertMeters: 1 },
      ],
    },
    revenueChartData,
    recentOrders: pendingOrders,
    recentTransactions: [
      ...orders.slice(-8).map((order) => ({
        id: formatSampleOrderId(order.id),
        rawId: order.id,
        type: 'order',
        party: order.customer,
        detail: order.paymentMode,
        status: order.isPartial50 ? 'processing' : 'completed',
        date: order.date.toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' }),
        amount: roundCurrency(order.total),
        isOutflow: false,
        timestamp: order.date.getTime(),
      })),
      ...expenses.slice(-8).map((expense) => ({
        id: expense.reference,
        rawId: expense.id,
        type: 'expense',
        party: expense.category,
        detail: expense.description,
        status: expense.status || 'Approved',
        date: expense.date.toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' }),
        amount: roundCurrency(expense.amount),
        isOutflow: true,
        timestamp: expense.date.getTime(),
      })),
    ]
      .sort((a, b) => b.timestamp - a.timestamp)
      .slice(0, 8),
    topProducts,
  };
};

// Build sample data matching the Finance Dashboard API contract
export const buildMockFinanceDashboardData = (anchorDate = new Date()) => {
  const ledger = buildSharedLedger(anchorDate);
  const summary = summarizeLedger(ledger);
  const { today, orders, expenses } = ledger;

  const monthlyBuckets = {};
  for (let i = 5; i >= 0; i -= 1) {
    const monthDate = new Date(today.getFullYear(), today.getMonth() - i, 1);
    const key = toMonthKey(monthDate);
    monthlyBuckets[key] = {
      month: monthDate.toLocaleString('en-US', { month: 'short' }),
      revenue: 0,
      gatewayFees: 0,
      expenses: 0,
    };
  }

  orders.forEach((order) => {
    if (monthlyBuckets[order.monthKey]) {
      monthlyBuckets[order.monthKey].revenue += order.collectedAmount;
      monthlyBuckets[order.monthKey].gatewayFees += order.gatewayFee;
    }
  });

  expenses.forEach((expense) => {
    if (monthlyBuckets[expense.monthKey]) {
      monthlyBuckets[expense.monthKey].expenses += expense.amount;
    }
  });

  const revenueVsExpensesTrend = Object.values(monthlyBuckets).map((bucket) => {
    const revenue = roundCurrency(bucket.revenue);
    const gatewayFees = roundCurrency(bucket.gatewayFees);
    const monthExpenses = roundCurrency(bucket.expenses);
    return {
      month: bucket.month,
      revenue,
      gatewayFees,
      expenses: monthExpenses,
      profit: roundCurrency(revenue - gatewayFees - monthExpenses),
    };
  });

  const channelMap = {};
  orders.forEach((order) => {
    if (!channelMap[order.channel]) {
      channelMap[order.channel] = {
        name: order.channel,
        value: 0,
        count: 0,
        fullCount: 0,
        partialCount: 0,
      };
    }
    const bucket = channelMap[order.channel];
    bucket.value = roundCurrency(bucket.value + order.collectedAmount);
    bucket.count += 1;
    if (order.isPartial50) {
      bucket.partialCount += 1;
    } else {
      bucket.fullCount += 1;
    }
  });

  const paymentBreakdown = Object.values(channelMap)
    .map((bucket) => ({
      name: bucket.name,
      value: bucket.value,
      count: bucket.count,
      subtitle: buildChannelSubtitle(bucket),
    }))
    .sort((a, b) => b.value - a.value);

  const expenseCategoryBreakdown = summary.categoryBreakdown.map((entry) => ({
    name: entry.name,
    value: entry.amount,
    count: entry.count,
  }));

  return {
    kpi: {
      totalRevenue: summary.totalRevenue,
      totalGatewayFees: summary.totalGatewayFees,
      netRevenueAfterGatewayFees: summary.netRevenueAfterGatewayFees,
      pendingPayments: summary.pending50OrdersCount,
      pendingBalanceTotal: summary.pendingBalanceTotal,
      pending50OrdersCount: summary.pending50OrdersCount,
      totalExpenses: summary.totalExpenses,
      netProfit: summary.netProfit,
      profitMargin: summary.profitMargin,
      expenseRatio: summary.expenseRatio,
      gatewayFeeRatio: summary.gatewayFeeRatio,
      avgOrderValue: Math.round(summary.avgOrderValue),
      paidOrdersCount: summary.paidOrdersCount,
    },
    revenueVsExpensesTrend,
    paymentBreakdown,
    expenseCategoryBreakdown,
    recentActivity: [
      ...orders.slice(-8).map((order) => ({
        id: formatSampleOrderId(order.id),
        date: order.dateKey,
        amount: order.isPartial50
          ? `₱${order.collectedAmount.toLocaleString()} / ₱${order.total.toLocaleString()}`
          : `₱${order.total.toLocaleString()}`,
        method: order.paymentMode,
        status: order.isPartial50 ? 'pending 50% payment' : 'verified',
        by: order.customer,
        type: 'order',
        timestamp: order.date.getTime(),
      })),
      ...expenses.slice(-8).map((expense) => ({
        id: expense.reference,
        date: expense.dateKey,
        amount: `₱${expense.amount.toLocaleString()}`,
        method: 'Expense',
        status: String(expense.status || 'Approved').toLowerCase(),
        by: expense.category,
        type: 'expense',
        timestamp: expense.date.getTime(),
      })),
    ]
      .sort((a, b) => b.timestamp - a.timestamp)
      .slice(0, 8),
  };
};
