const prisma = require("../../config/db");
const { getBusinessSalesQuotaSummary } = require("../../services/salesQuotaService");
const {
  isPartial50Order,
  getCollectedRevenueAmount,
  getPendingBalanceAmount
} = require("../../services/paymentCalculationService");
const {
  roundCurrency,
  splitOperatingAndRefundExpenses,
  computeOrderGatewayFee,
  computeProfitSummary
} = require("../../services/financialSummaryService");
const { buildTopProductsSummary } = require("../../services/profitBreakdownService");
const { loadOrderGatewayFeeMap } = require("../../services/orderIdempotencyService");
const { formatOrderNumber } = require("../../utils/orderNumberFormatter");


const getOwnerDashboardStats = async (req, res) => {
  try {
    const totalUsers = await prisma.user.count({ where: { role: "customer" } });
    const totalProducts = await prisma.product.count();
    const totalOrders = await prisma.order.count({
      where: { status: { notIn: ["cancelled", "rejected"] } }
    });
    
    const completedOrders = await prisma.order.findMany({
      where: {
        status: { notIn: ["cancelled", "rejected"] },
        paymentStatus: { notIn: ["refunded", "refund_pending"] }
      },
      include: {
        items: {
          include: {
            product: {
              select: { id: true, name: true, type: true, unit: true, isPreOrder: true }
            }
          }
        }
      }
    });

    const gatewayFeeMap = await loadOrderGatewayFeeMap(completedOrders.map((o) => o.id));
    const totalRevenue = roundCurrency(
      completedOrders.reduce((sum, order) => sum + getCollectedRevenueAmount(order), 0)
    );
    const totalGatewayFees = roundCurrency(
      completedOrders.reduce((sum, order) => sum + computeOrderGatewayFee(order, gatewayFeeMap).gatewayFee, 0)
    );
    const pendingBalanceTotal = roundCurrency(
      completedOrders.reduce((sum, order) => sum + getPendingBalanceAmount(order), 0)
    );
    const pending50OrdersCount = completedOrders.filter(isPartial50Order).length;

    
    const approvedExpenses = await prisma.expense.findMany({
      where: { status: "Approved" },
      orderBy: [{ date: "desc" }, { createdAt: "desc" }]
    });
    const { operatingExpenses } = splitOperatingAndRefundExpenses(approvedExpenses);
    const profitSummary = computeProfitSummary({
      totalRevenue,
      totalGatewayFees,
      expenses: approvedExpenses
    });

    const now = new Date();
    const thirtyDaysAgo = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 29);

    const chartDataMap = {};
    for (let i = 0; i < 30; i++) {
      const d = new Date(thirtyDaysAgo);
      d.setDate(d.getDate() + i);
      const dateStr = d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
      chartDataMap[dateStr] = { revenue: 0, gatewayFees: 0, expenses: 0 };
    }

    completedOrders.forEach(order => {
      const orderDate = new Date(order.createdAt);
      if (orderDate >= thirtyDaysAgo) {
        const dateStr = orderDate.toLocaleDateString("en-US", { month: "short", day: "numeric" });
        if (chartDataMap[dateStr] !== undefined) {
          chartDataMap[dateStr].revenue += getCollectedRevenueAmount(order);
          chartDataMap[dateStr].gatewayFees += computeOrderGatewayFee(order, gatewayFeeMap).gatewayFee;
        }
      }
    });

    operatingExpenses.forEach(expense => {
      const expenseDate = new Date(expense.date || expense.createdAt);
      if (expenseDate >= thirtyDaysAgo) {
        const dateStr = expenseDate.toLocaleDateString("en-US", { month: "short", day: "numeric" });
        if (chartDataMap[dateStr] !== undefined) {
          chartDataMap[dateStr].expenses += Number(expense.amount) || 0;
        }
      }
    });

    const revenueChartData = Object.keys(chartDataMap).map(key => {
      const dailyRevenue = roundCurrency(chartDataMap[key].revenue);
      const dailyGatewayFees = roundCurrency(chartDataMap[key].gatewayFees);
      const dailyExpenses = roundCurrency(chartDataMap[key].expenses);
      return {
        date: key,
        revenue: dailyRevenue,
        gatewayFees: dailyGatewayFees,
        expenses: dailyExpenses,
        netProfit: roundCurrency(dailyRevenue - dailyGatewayFees - dailyExpenses)
      };
    });

    const recentOrdersData = await prisma.order.findMany({
      where: { status: "pending" },
      take: 5,
      orderBy: { createdAt: "desc" },
      include: { user: { select: { email: true } } }
    });

    const recentOrders = recentOrdersData.map(o => ({
      id: formatOrderNumber(o.id),
      customer: o.customerName || o.shippingName || (o.user ? o.user.email.split('@')[0] : "Anonymous"),
      date: new Date(o.createdAt).toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric" }),
      status: o.status.charAt(0).toUpperCase() + o.status.slice(1),
      total: `₱${o.total.toLocaleString()}`
    }));

    // Build combined latest 8 orders and approved operating expenses for the Owner overview
    const latestAllOrders = await prisma.order.findMany({
      take: 8,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        createdAt: true,
        customerName: true,
        shippingName: true,
        status: true,
        paymentMode: true,
        paymentStatus: true,
        total: true,
        user: { select: { email: true } }
      }
    });

    const recentTransactions = [
      ...latestAllOrders.map((order) => ({
        id: formatOrderNumber(order.id),
        rawId: order.id,
        type: "order",
        party:
          order.customerName ||
          order.shippingName ||
          (order.user ? order.user.email.split("@")[0] : "Customer"),
        detail: order.paymentMode || "PayPal",
        status: order.status || "pending",
        date: new Date(order.createdAt).toLocaleDateString("en-PH", {
          month: "short",
          day: "numeric",
          year: "numeric"
        }),
        amount: roundCurrency(order.total),
        isOutflow: false,
        timestamp: new Date(order.createdAt).getTime()
      })),
      ...operatingExpenses.slice(0, 8).map((expense) => ({
        id: expense.reference || `EXP-${expense.id}`,
        rawId: expense.id,
        type: "expense",
        party: expense.category || "Operations",
        detail: expense.description || "Company expense",
        status: expense.status || "Approved",
        date: new Date(expense.date || expense.createdAt).toLocaleDateString("en-PH", {
          month: "short",
          day: "numeric",
          year: "numeric"
        }),
        amount: roundCurrency(expense.amount),
        isOutflow: true,
        timestamp: new Date(expense.date || expense.createdAt).getTime()
      }))
    ]
      .sort((a, b) => b.timestamp - a.timestamp)
      .slice(0, 8);

    
    const topProducts = buildTopProductsSummary(completedOrders, gatewayFeeMap, 5);

    if (topProducts.length === 0) {
      const fallbackProducts = await prisma.product.findMany({ take: 5, orderBy: { createdAt: "desc" } });
      fallbackProducts.forEach(p => {
        topProducts.push({
          name: p.name,
          type: p.type,
          sold: 0,
          revenue: 0,
          revenueStr: "₱0.00"
        });
      });
    }

    const totalVariants = await prisma.coilInventory.count();
    const coils = await prisma.coilInventory.findMany();
    const totalRolls = coils.reduce((sum, c) => sum + (c.coilCount != null ? c.coilCount : 0), 0);
    const totalAvailableMeters = coils.reduce((sum, c) => sum + (Number(c.availableMeters) || 0), 0);
    const uniqueColorCount = new Set(coils.map((c) => c.color).filter(Boolean)).size;
    const lowCoils = coils.filter(c => (c.coilCount != null ? c.coilCount : 0) <= (c.minAlertCount || 1) && (c.coilCount != null ? c.coilCount : 0) > 0);
    const criticalCoils = coils.filter(c => (c.coilCount != null ? c.coilCount : 0) === 0);

    
    const stockAlerts = [...criticalCoils, ...lowCoils].slice(0, 10).map(c => ({
      name: `${c.color} (${c.thickness})`,
      stock: c.coilCount != null ? c.coilCount : 0,
      type: "Steel Coil"
    }));

    const avgOrderValue = totalOrders > 0 ? (totalRevenue / totalOrders) : 0;

   
    const salesQuota = await getBusinessSalesQuotaSummary();

    res.status(200).json({
      success: true,
      data: {
        totals: {
          revenue: `₱${totalRevenue.toLocaleString()}`,
          rawRevenue: totalRevenue,
          totalGatewayFees: `₱${profitSummary.totalGatewayFees.toLocaleString()}`,
          rawTotalGatewayFees: profitSummary.totalGatewayFees,
          netRevenueAfterGatewayFees: `₱${profitSummary.netRevenueAfterGatewayFees.toLocaleString()}`,
          rawNetRevenueAfterGatewayFees: profitSummary.netRevenueAfterGatewayFees,
          totalExpenses: `₱${profitSummary.totalExpenses.toLocaleString()}`,
          rawTotalExpenses: profitSummary.totalExpenses,
          netProfit: `₱${profitSummary.netProfit.toLocaleString()}`,
          rawNetProfit: profitSummary.netProfit,
          profitMargin: profitSummary.profitMargin,
          expenseRatio: profitSummary.expenseRatio,
          gatewayFeeRatio: profitSummary.gatewayFeeRatio,
          expensesCount: profitSummary.expensesCount,
          expenseCategoriesCount: profitSummary.expenseCategoriesCount,
          refundAuditTotal: `₱${profitSummary.refundAuditTotal.toLocaleString()}`,
          rawRefundAuditTotal: profitSummary.refundAuditTotal,
          refundAuditCount: profitSummary.refundAuditCount,
          pendingBalanceTotal: `₱${pendingBalanceTotal.toLocaleString()}`,
          rawPendingBalanceTotal: pendingBalanceTotal,
          pending50OrdersCount,
          products: totalProducts,
          orders: totalOrders,
          users: totalUsers,
          avgOrderValue: `₱${Math.round(avgOrderValue).toLocaleString()}`,
          rawAvgOrderValue: avgOrderValue,
          rawCoilMeters: `${totalRolls} Coils`
        },
        expenseSummary: {
          categoryBreakdown: profitSummary.categoryBreakdown,
          recentExpenses: operatingExpenses.slice(0, 5).map(e => ({
            id: e.id,
            reference: e.reference || `EXP-${e.id}`,
            category: e.category || "Operations",
            description: e.description || "Company expense",
            amount: roundCurrency(e.amount),
            status: e.status || "Approved",
            date: e.date || e.createdAt
          }))
        },
        coilHealth: {
          totalCoils: totalRolls,
          totalVariants,
          uniqueColorCount,
          totalAvailableMeters,
          totalCoilMeters: totalRolls,
          lowCount: lowCoils.length,
          criticalCount: criticalCoils.length,
          lowCoils: [...criticalCoils, ...lowCoils].slice(0, 6).map(c => ({
            name: `${c.color} (${c.thickness})`,
            availableMeters: c.coilCount != null ? c.coilCount : 0,
            coilCount: c.coilCount != null ? c.coilCount : 0,
            minAlertMeters: c.minAlertCount || 1
          }))
        },
        salesQuota,
        revenueChartData,
        recentOrders,
        recentTransactions,
        stockAlerts,
        topProducts
      }
    });

  } catch (error) {
    console.error("Owner Dashboard stats error:", error);
    res.status(500).json({ success: false, error: "Failed to fetch owner dashboard statistics" });
  }
};

module.exports = {
  getOwnerDashboardStats
};
