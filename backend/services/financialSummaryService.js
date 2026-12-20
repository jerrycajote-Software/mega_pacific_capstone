
const {
  roundCurrency,
  isPartial50Order,
  getCollectedRevenueAmount,
  classifyPaymentChannel
} = require("./paymentCalculationService");

const PAYPAL_PH_PERCENT_RATE = 0.039;
const PAYPAL_PH_FIXED_FEE_PHP = 15.0;


const isRefundAuditExpense = (expense) => {
  if (!expense) return false;
  const category = String(expense.category || "").trim().toLowerCase();
  const reference = String(expense.reference || "").trim().toUpperCase();
  return category === "refund" || reference.startsWith("EXP-REF-");
};


const splitOperatingAndRefundExpenses = (expenses = []) => {
  const safeExpenses = Array.isArray(expenses) ? expenses : [];
  const operatingExpenses = [];
  const refundAuditExpenses = [];

  safeExpenses.forEach((expense) => {
    if (isRefundAuditExpense(expense)) {
      refundAuditExpenses.push(expense);
    } else {
      operatingExpenses.push(expense);
    }
  });

  const refundAuditTotal = roundCurrency(
    refundAuditExpenses.reduce((sum, item) => sum + (Number(item?.amount) || 0), 0)
  );

  return {
    operatingExpenses,
    refundAuditExpenses,
    refundAuditTotal,
    refundAuditCount: refundAuditExpenses.length
  };
};


const computeOrderGatewayFee = (order, gatewayFeeMap = {}) => {
  const collectedAmount = getCollectedRevenueAmount(order);
  if (!order || collectedAmount <= 0) {
    return {
      gatewayFee: 0,
      paypalGrossAmount: 0,
      netCollectedAmount: roundCurrency(collectedAmount),
      effectiveFeePercent: 0,
      feeSource: "none"
    };
  }

  const channel = classifyPaymentChannel(order.paymentMode);
  if (channel !== "PayPal") {
    return {
      gatewayFee: 0,
      paypalGrossAmount: 0,
      netCollectedAmount: roundCurrency(collectedAmount),
      effectiveFeePercent: 0,
      feeSource: "none"
    };
  }

  const orderTotal = roundCurrency(Number(order.total) || 0);
  const modeLower = String(order.paymentMode || "").trim().toLowerCase();
  const paid50ViaPaypal = modeLower.includes("50%") || isPartial50Order(order);
  const paypalGrossAmount = paid50ViaPaypal ? roundCurrency(orderTotal * 0.5) : orderTotal;

  const persisted = gatewayFeeMap && order.id ? gatewayFeeMap[order.id] : null;
  let gatewayFee = 0;
  let feeSource = "paypal_ph_formula";

  if (persisted && typeof persisted.gatewayFeePhp === "number" && persisted.gatewayFeePhp >= 0) {
    gatewayFee = roundCurrency(Math.min(collectedAmount, persisted.gatewayFeePhp));
    feeSource = "paypal_capture";
  } else if (paypalGrossAmount > 0) {
    const computedFee = roundCurrency(paypalGrossAmount * PAYPAL_PH_PERCENT_RATE + PAYPAL_PH_FIXED_FEE_PHP);
    gatewayFee = roundCurrency(Math.min(collectedAmount, computedFee));
  }

  const netCollectedAmount = roundCurrency(collectedAmount - gatewayFee);
  const effectiveFeePercent = paypalGrossAmount > 0 ? Number(((gatewayFee / paypalGrossAmount) * 100).toFixed(2)) : 0;

  return {
    gatewayFee,
    paypalGrossAmount,
    netCollectedAmount,
    effectiveFeePercent,
    feeSource
  };
};


const computeOrderRefundBreakdown = (order, gatewayFeeMap = {}) => {
  if (!order) {
    return {
      isPaypal: false,
      grossPaidAmount: 0,
      gatewayFeeDeducted: 0,
      netRefundableAmount: 0,
      feeSource: "none"
    };
  }

  const orderTotal = roundCurrency(Number(order.total) || 0);
  const pStatus = String(order.paymentStatus || "").trim().toLowerCase();
  const pMode = String(order.paymentMode || "").trim().toLowerCase();
  const channel = classifyPaymentChannel(order.paymentMode);
  const isPaypal = channel === "PayPal";

  let grossPaidAmount = 0;
  if (pStatus === "unpaid") {
    grossPaidAmount = 0;
  } else {
    const isUnsettled50Downpayment =
      !order.balanceConfirmedAt &&
      (pStatus.includes("50%") ||
        pStatus === "pending_50_payment" ||
        (pMode.includes("50%") && pStatus !== "paid"));

    grossPaidAmount = isUnsettled50Downpayment
      ? roundCurrency(orderTotal * 0.5)
      : orderTotal;
  }

  if (!isPaypal || grossPaidAmount <= 0) {
    return {
      isPaypal,
      grossPaidAmount,
      gatewayFeeDeducted: 0,
      netRefundableAmount: grossPaidAmount,
      feeSource: "none"
    };
  }

  const persisted = gatewayFeeMap && order.id ? gatewayFeeMap[order.id] : null;
  let gatewayFeeDeducted = 0;
  let feeSource = "paypal_ph_formula";

  if (persisted && typeof persisted.gatewayFeePhp === "number" && persisted.gatewayFeePhp >= 0) {
    gatewayFeeDeducted = roundCurrency(Math.min(grossPaidAmount, persisted.gatewayFeePhp));
    feeSource = "paypal_capture";
  } else {
    const computedFee = roundCurrency(grossPaidAmount * PAYPAL_PH_PERCENT_RATE + PAYPAL_PH_FIXED_FEE_PHP);
    gatewayFeeDeducted = roundCurrency(Math.min(grossPaidAmount, computedFee));
  }

  const netRefundableAmount = roundCurrency(Math.max(0, grossPaidAmount - gatewayFeeDeducted));

  return {
    isPaypal: true,
    grossPaidAmount,
    gatewayFeeDeducted,
    netRefundableAmount,
    feeSource
  };
};


const resolveFinancialPeriodRange = (rawPeriod = "all") => {
  const normalized = String(rawPeriod || "all").trim().toLowerCase();
  const now = new Date();

  if (normalized === "month") {
    const startDate = new Date(now.getFullYear(), now.getMonth(), 1);
    return {
      period: "month",
      periodLabel: `This Month (${now.toLocaleString("en-US", { month: "long", year: "numeric" })})`,
      startDate,
      endDate: null
    };
  }

  if (normalized === "last_month") {
    const startDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const endDate = new Date(now.getFullYear(), now.getMonth(), 1);
    return {
      period: "last_month",
      periodLabel: `Last Month (${startDate.toLocaleString("en-US", { month: "long", year: "numeric" })})`,
      startDate,
      endDate
    };
  }

  if (normalized === "quarter") {
    const currentQuarter = Math.floor(now.getMonth() / 3);
    const startDate = new Date(now.getFullYear(), currentQuarter * 3, 1);
    return {
      period: "quarter",
      periodLabel: `Q${currentQuarter + 1} ${now.getFullYear()}`,
      startDate,
      endDate: null
    };
  }

  if (normalized === "year") {
    const startDate = new Date(now.getFullYear(), 0, 1);
    return {
      period: "year",
      periodLabel: `Year to Date (${now.getFullYear()})`,
      startDate,
      endDate: null
    };
  }

  return {
    period: "all",
    periodLabel: "All Time",
    startDate: null,
    endDate: null
  };
};


const buildExpenseCategoryBreakdown = (expenses = []) => {
  const { operatingExpenses } = splitOperatingAndRefundExpenses(expenses);
  const totalExpenses = operatingExpenses.reduce((sum, item) => sum + (Number(item?.amount) || 0), 0);
  const categoryMap = {};

  operatingExpenses.forEach((expense) => {
    const categoryName = String(expense?.category || "Operations").trim() || "Operations";
    if (!categoryMap[categoryName]) {
      categoryMap[categoryName] = { name: categoryName, amount: 0, count: 0 };
    }
    categoryMap[categoryName].amount += Number(expense?.amount) || 0;
    categoryMap[categoryName].count += 1;
  });

  return Object.values(categoryMap)
    .map((entry) => ({
      name: entry.name,
      amount: roundCurrency(entry.amount),
      count: entry.count,
      sharePercent: totalExpenses > 0 ? Number(((entry.amount / totalExpenses) * 100).toFixed(1)) : 0
    }))
    .sort((a, b) => b.amount - a.amount);
};


const computeProfitSummary = ({ totalRevenue = 0, totalGatewayFees = 0, expenses = [] }) => {
  const safeRevenue = roundCurrency(totalRevenue);
  const safeGatewayFees = roundCurrency(totalGatewayFees);
  const { operatingExpenses, refundAuditTotal, refundAuditCount } = splitOperatingAndRefundExpenses(expenses);

  const totalExpenses = roundCurrency(
    operatingExpenses.reduce((sum, item) => sum + (Number(item?.amount) || 0), 0)
  );
  const netRevenueAfterGatewayFees = roundCurrency(safeRevenue - safeGatewayFees);
  const netProfit = roundCurrency(netRevenueAfterGatewayFees - totalExpenses);
  const profitMargin = safeRevenue > 0 ? Number(((netProfit / safeRevenue) * 100).toFixed(1)) : 0;
  const expenseRatio = safeRevenue > 0 ? Number(((totalExpenses / safeRevenue) * 100).toFixed(1)) : 0;
  const gatewayFeeRatio = safeRevenue > 0 ? Number(((safeGatewayFees / safeRevenue) * 100).toFixed(1)) : 0;
  const vat12 = roundCurrency(safeRevenue * (0.12 / 1.12));
  const netSales = roundCurrency(safeRevenue - vat12);
  const categoryBreakdown = buildExpenseCategoryBreakdown(operatingExpenses);

  return {
    totalRevenue: safeRevenue,
    totalGatewayFees: safeGatewayFees,
    netRevenueAfterGatewayFees,
    totalExpenses,
    netProfit,
    profitMargin,
    expenseRatio,
    gatewayFeeRatio,
    vat12,
    netSales,
    expensesCount: operatingExpenses.length,
    expenseCategoriesCount: categoryBreakdown.length,
    categoryBreakdown,
    refundAuditTotal,
    refundAuditCount
  };
};

module.exports = {
  PAYPAL_PH_PERCENT_RATE,
  PAYPAL_PH_FIXED_FEE_PHP,
  roundCurrency,
  isRefundAuditExpense,
  splitOperatingAndRefundExpenses,
  computeOrderGatewayFee,
  computeOrderRefundBreakdown,
  resolveFinancialPeriodRange,
  buildExpenseCategoryBreakdown,
  computeProfitSummary
};
