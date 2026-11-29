const prisma = require('../../config/db');
const {
  isPartial50Order,
  isFullyPaidOrder,
  getCollectedRevenueAmount,
  getPendingBalanceAmount,
  buildPaymentChannelBreakdown
} = require('../../services/paymentCalculationService');
const {
  roundCurrency,
  splitOperatingAndRefundExpenses,
  computeOrderGatewayFee,
  computeProfitSummary
} = require('../../services/financialSummaryService');
const { getProfitAndProductSalesReportData } = require('../../services/profitBreakdownService');
const { loadOrderGatewayFeeMap } = require('../../services/orderIdempotencyService');
const { formatOrderNumber } = require('../../utils/orderNumberFormatter');

const getDashboardData = async (req, res) => {
  try {
    const activeOrders = await prisma.order.findMany({
      where: {
        status: { notIn: ['cancelled', 'rejected'] },
        paymentStatus: { notIn: ['refunded', 'refund_pending'] }
      },
    });

    const collectedOrders = activeOrders.filter((order) => getCollectedRevenueAmount(order) > 0);
    const gatewayFeeMap = await loadOrderGatewayFeeMap(collectedOrders.map((o) => o.id));

    const totalRevenue = roundCurrency(
      collectedOrders.reduce((sum, order) => sum + getCollectedRevenueAmount(order), 0)
    );
    const totalGatewayFees = roundCurrency(
      collectedOrders.reduce((sum, order) => sum + computeOrderGatewayFee(order, gatewayFeeMap).gatewayFee, 0)
    );
    const pendingBalanceTotal = roundCurrency(
      activeOrders.reduce((sum, order) => sum + getPendingBalanceAmount(order), 0)
    );
    const pending50OrdersCount = activeOrders.filter(isPartial50Order).length;
    const paidOrdersCount = activeOrders.filter(isFullyPaidOrder).length;

    const pendingBankTransferCount = await prisma.order.count({
      where: {
        paymentStatus: 'pending',
        paymentMode: 'Bank Transfer',
        status: { notIn: ['cancelled', 'rejected'] }
      },
    });
    const pendingOrders = pendingBankTransferCount + pending50OrdersCount;

    const expenses = await prisma.expense.findMany({
      where: { status: 'Approved' },
    });
    const { operatingExpenses, refundAuditTotal, refundAuditCount } =
      splitOperatingAndRefundExpenses(expenses);
    const profitSummary = computeProfitSummary({
      totalRevenue,
      totalGatewayFees,
      expenses
    });

    const recentOrders = await prisma.order.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        createdAt: true,
        total: true,
        paymentMode: true,
        paymentStatus: true,
        customerName: true
      }
    });

    const recentExpenses = await prisma.expense.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' }
    });

    const activity = [
      ...recentOrders.map(o => {
        const collected = getCollectedRevenueAmount(o);
        const partial50 = isPartial50Order(o);
        return {
          id: formatOrderNumber(o.id),
          date: o.createdAt.toISOString().split('T')[0],
          amount: partial50
            ? `₱${collected.toLocaleString()} / ₱${(o.total || 0).toLocaleString()}`
            : `₱${(o.total || 0).toLocaleString()}`,
          method: o.paymentMode || 'Cash on Delivery',
          status: o.paymentStatus === 'paid' ? 'verified' : partial50 ? 'pending 50% payment' : o.paymentStatus,
          by: o.customerName || 'Customer',
          type: 'order',
          timestamp: o.createdAt
        };
      }),
      ...recentExpenses.map(e => ({
        id: e.reference || `#EXP-${e.id}`,
        date: e.date.toISOString().split('T')[0],
        amount: `₱${e.amount.toLocaleString()}`,
        method: 'Expense',
        status: e.status.toLowerCase(),
        by: e.category,
        type: 'expense',
        timestamp: e.createdAt
      }))
    ].sort((a, b) => b.timestamp - a.timestamp).slice(0, 8);

    const now = new Date();
    const sixMonthsStart = new Date(now.getFullYear(), now.getMonth() - 5, 1);
    const trendMap = {};
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleString('en-US', { month: 'short' });
      trendMap[monthKey] = { month: label, revenue: 0, gatewayFees: 0, expenses: 0, profit: 0 };
    }

    collectedOrders.forEach(o => {
      const orderDate = new Date(o.createdAt);
      if (orderDate >= sixMonthsStart) {
        const monthKey = `${orderDate.getFullYear()}-${String(orderDate.getMonth() + 1).padStart(2, '0')}`;
        if (trendMap[monthKey]) {
          trendMap[monthKey].revenue += getCollectedRevenueAmount(o);
          trendMap[monthKey].gatewayFees += computeOrderGatewayFee(o, gatewayFeeMap).gatewayFee;
        }
      }
    });

    operatingExpenses.forEach(e => {
      const expenseDate = new Date(e.date || e.createdAt);
      if (expenseDate >= sixMonthsStart) {
        const monthKey = `${expenseDate.getFullYear()}-${String(expenseDate.getMonth() + 1).padStart(2, '0')}`;
        if (trendMap[monthKey]) {
          trendMap[monthKey].expenses += (Number(e.amount) || 0);
        }
      }
    });

    const revenueVsExpensesTrend = Object.values(trendMap).map(item => {
      const revenue = roundCurrency(item.revenue);
      const gatewayFees = roundCurrency(item.gatewayFees);
      const itemExpenses = roundCurrency(item.expenses);
      return {
        month: item.month,
        revenue,
        gatewayFees,
        expenses: itemExpenses,
        profit: roundCurrency(revenue - gatewayFees - itemExpenses)
      };
    });

    // Group collected orders into clean, normalized payment channels
    const paymentBreakdown = buildPaymentChannelBreakdown(collectedOrders);

    const expenseCategoryBreakdown = profitSummary.categoryBreakdown.map(item => ({
      name: item.name,
      value: item.amount,
      count: item.count
    }));

    const avgOrderValue = collectedOrders.length > 0 ? Math.round(totalRevenue / collectedOrders.length) : 0;

    res.json({
      success: true,
      data: {
        kpi: {
          totalRevenue,
          totalGatewayFees: profitSummary.totalGatewayFees,
          netRevenueAfterGatewayFees: profitSummary.netRevenueAfterGatewayFees,
          pendingPayments: pendingOrders,
          pendingBalanceTotal,
          pending50OrdersCount,
          totalExpenses: profitSummary.totalExpenses,
          netProfit: profitSummary.netProfit,
          profitMargin: profitSummary.profitMargin,
          expenseRatio: profitSummary.expenseRatio,
          gatewayFeeRatio: profitSummary.gatewayFeeRatio,
          refundAuditTotal,
          refundAuditCount,
          avgOrderValue,
          paidOrdersCount
        },
        revenueVsExpensesTrend,
        paymentBreakdown,
        expenseCategoryBreakdown,
        recentActivity: activity
      }
    });
  } catch (error) {
    console.error('Finance Dashboard Error:', error);
    res.status(500).json({ success: false, message: 'Server Error' });
  }
};

// Return synchronized financial reports, profit equation, and all product sales for Finance
const getFinancialReports = async (req, res) => {
  try {
    const period = req.query?.period || 'month';
    const report = await getProfitAndProductSalesReportData({ period });
    const rec = report.reconciliation;

    const incomeStatementRows = report.equationRows.map((row) => ({
      category: row.category,
      item: row.label,
      detail: row.detail,
      sign: row.sign,
      amount: row.amount,
      type: row.type,
      isBold: Boolean(row.isBold)
    }));

    res.json({
      success: true,
      data: {
        period: report.period,
        periodLabel: report.periodLabel,
        generatedAt: report.generatedAt,
        summary: {
          grossRevenue: rec.grossCollectedRevenue,
          collectedProductSales: rec.collectedProductSales,
          collectedDeliveryFees: rec.collectedDeliveryFees,
          totalGatewayFees: rec.totalGatewayFees,
          netRevenueAfterGatewayFees: rec.netRevenueAfterGatewayFees,
          totalExpenses: rec.totalOperatingExpenses,
          netIncome: rec.netProfit,
          vat12: rec.vat12,
          netSales: rec.netSales,
          profitMargin: rec.profitMargin,
          expenseRatio: rec.expenseRatio,
          gatewayFeeRatio: rec.gatewayFeeRatio,
          ordersCount: rec.validOrdersCount,
          soldProductsCount: rec.soldProductsCount,
          pendingBalanceTotal: rec.pendingBalanceTotal,
          pending50OrdersCount: rec.pending50OrdersCount,
          expensesCount: rec.operatingExpensesCount,
          refundAuditTotal: report.refundAudit.total,
          refundAuditCount: report.refundAudit.count
        },
        reconciliation: report.reconciliation,
        equationRows: report.equationRows,
        incomeStatementRows,
        productSales: report.productSales,
        productTypes: report.productTypes,
        revenueByMethod: report.revenueByMethod,
        paymentChannelBreakdown: report.paymentChannelBreakdown,
        expensesByCategory: report.operatingExpenses.categoryBreakdown.map((c) => ({
          name: c.name,
          amount: c.amount,
          count: c.count,
          sharePercent: c.sharePercent
        })),
        recentExpenses: report.operatingExpenses.items.map((e) => ({
          reference: e.reference,
          date: e.dateStr,
          category: e.category,
          description: e.description,
          amount: e.amount,
          status: e.status
        })),
        refundAudit: report.refundAudit,
        excludedOrders: report.excludedOrders,
        recentPaidOrders: report.settledOrders
      }
    });
  } catch (error) {
    console.error('Financial Reports Error:', error);
    res.status(500).json({ success: false, message: 'Server Error' });
  }
};

const getExpenses = async (req, res) => {
  try {
    const expenses = await prisma.expense.findMany({
      orderBy: { date: 'desc' }
    });
    res.json({ success: true, data: expenses });
  } catch (error) {
    console.error('Get Expenses Error:', error);
    res.status(500).json({ success: false, message: 'Server Error' });
  }
};

const createExpense = async (req, res) => {
  try {
    const { category, description, amount } = req.body;
    const expense = await prisma.expense.create({
      data: {
        reference: `EXP-${Date.now().toString().slice(-6)}`,
        category,
        description,
        amount: parseFloat(amount),
        status: 'Approved'
      }
    });
    res.json({ success: true, data: expense });
  } catch (error) {
    console.error('Create Expense Error:', error);
    res.status(500).json({ success: false, message: 'Server Error' });
  }
};

const {
  getDeliveryConfig,
  PLANT_ORIGIN,
  DEFAULT_VEHICLE_SPECS,
  sanitizeVehicleSpecs
} = require('../../services/deliveryFeeService');

const getDeliverySettings = async (req, res) => {
  try {
    const config = await getDeliveryConfig();
    res.json({
      success: true,
      data: {
        ...config,
        plantOriginDetails: PLANT_ORIGIN,
        defaultVehicleSpecs: DEFAULT_VEHICLE_SPECS
      }
    });
  } catch (error) {
    console.error('Get Delivery Settings Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to load delivery fee and truck rate settings.'
    });
  }
};

const updateDeliverySettings = async (req, res) => {
  try {
    const {
      dieselPrice,
      adminCostPct,
      includeDepreciation,
      plantOrigin,
      useDefaultFleetRates,
      vehicleSpecs,
      customVehicleSpecs
    } = req.body;

    const updates = [];
    if (dieselPrice !== undefined) {
      updates.push(prisma.systemSetting.upsert({
        where: { key: 'delivery_diesel_price' },
        update: { value: String(dieselPrice), description: 'Current Diesel unit price per liter (PHP)' },
        create: { key: 'delivery_diesel_price', value: String(dieselPrice), description: 'Current Diesel unit price per liter (PHP)' }
      }));
    }
    if (adminCostPct !== undefined) {
      updates.push(prisma.systemSetting.upsert({
        where: { key: 'delivery_admin_cost_pct' },
        update: { value: String(adminCostPct), description: 'Admin operation cost percentage for PMS and incidentals' },
        create: { key: 'delivery_admin_cost_pct', value: String(adminCostPct), description: 'Admin operation cost percentage for PMS and incidentals' }
      }));
    }
    if (includeDepreciation !== undefined) {
      updates.push(prisma.systemSetting.upsert({
        where: { key: 'delivery_include_depreciation' },
        update: { value: String(includeDepreciation), description: 'Include vehicle depreciation in delivery charge calculation' },
        create: { key: 'delivery_include_depreciation', value: String(includeDepreciation), description: 'Include vehicle depreciation in delivery charge calculation' }
      }));
    }
    if (plantOrigin !== undefined) {
      updates.push(prisma.systemSetting.upsert({
        where: { key: 'delivery_plant_origin' },
        update: { value: String(plantOrigin), description: 'Manufacturing Plant Origin for delivery distance calculation' },
        create: { key: 'delivery_plant_origin', value: String(plantOrigin), description: 'Manufacturing Plant Origin for delivery distance calculation' }
      }));
    }
    if (useDefaultFleetRates !== undefined) {
      updates.push(prisma.systemSetting.upsert({
        where: { key: 'delivery_use_default_fleet_rates' },
        update: { value: String(Boolean(useDefaultFleetRates)), description: 'Use official default guideline fleet rates for delivery calculations' },
        create: { key: 'delivery_use_default_fleet_rates', value: String(Boolean(useDefaultFleetRates)), description: 'Use official default guideline fleet rates for delivery calculations' }
      }));
    }

    const incomingSpecs = Array.isArray(customVehicleSpecs)
      ? customVehicleSpecs
      : Array.isArray(vehicleSpecs)
        ? vehicleSpecs
        : null;

    if (incomingSpecs) {
      const sanitized = sanitizeVehicleSpecs(incomingSpecs);
      updates.push(prisma.systemSetting.upsert({
        where: { key: 'delivery_fleet_rates' },
        update: { value: JSON.stringify(sanitized), description: 'Custom delivery fleet rate matrix overrides (JSON)' },
        create: { key: 'delivery_fleet_rates', value: JSON.stringify(sanitized), description: 'Custom delivery fleet rate matrix overrides (JSON)' }
      }));
    }

    if (updates.length > 0) {
      await prisma.$transaction(updates);
    }
    const updatedConfig = await getDeliveryConfig();

    res.json({
      success: true,
      message: 'Delivery fee parameters and truck rates updated successfully.',
      data: {
        ...updatedConfig,
        plantOriginDetails: PLANT_ORIGIN,
        defaultVehicleSpecs: DEFAULT_VEHICLE_SPECS
      }
    });
  } catch (error) {
    console.error('Update Delivery Settings Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to save delivery fee and truck rate settings.'
    });
  }
};

module.exports = {
  getDashboardData,
  getFinancialReports,
  getExpenses,
  createExpense,
  getDeliverySettings,
  updateDeliverySettings
};
