const prisma = require("../../config/db");
const { getBusinessSalesQuotaSummary } = require("../../services/salesQuotaService");
const {
  getGlobalDiscountOverview,
  applyGlobalProductDiscount
} = require("../../services/discountService");
const {
  isPartial50Order,
  getCollectedRevenueAmount,
  getPendingBalanceAmount
} = require("../../services/paymentCalculationService");
const { buildTopProductsSummary } = require("../../services/profitBreakdownService");
const { formatOrderNumber } = require("../../utils/orderNumberFormatter");
const {
  resolveCoilAvailableMeters,
  computeRollCountFromMeters,
  getCoilStockStatus
} = require("../../services/coilInventoryService");

// Fetch all metrics and KPIs for the Sales dashboard, including the Owner's quota target
const getSalesDashboardStats = async (req, res) => {
  try {
    const pendingOrdersCount = await prisma.order.count({ where: { status: "pending" } });
    // Count approved, verified, processing, and ready-for-pickup orders as active in-production work
    const processingOrdersCount = await prisma.order.count({
      where: {
        status: { in: ["sales_approved", "finance_verified", "processing", "ready_for_pickup"] }
      }
    });
    const outForDeliveryCount = await prisma.order.count({ 
      where: { status: { in: ["shipped", "out_for_delivery"] } } 
    });
    const completedOrdersCount = await prisma.order.count({
      where: { status: { in: ["completed", "delivered"] } }
    });
    const cancelledOrdersCount = await prisma.order.count({
      where: { status: { in: ["cancelled", "rejected"] } }
    });
    const rejectedOrdersCount = await prisma.order.count({
      where: { status: "rejected" }
    });

    const products = await prisma.product.findMany({
      include: { variants: true }
    });

    const totalProducts = products.length;
    const validOrdersCount = await prisma.order.count({
      where: { status: { notIn: ["cancelled", "rejected"] } }
    });
    
    const completedOrders = await prisma.order.findMany({
      where: {
        status: { notIn: ["cancelled", "rejected"] },
        paymentStatus: { notIn: ["refunded", "refund_pending"] }
      },
      select: { total: true, createdAt: true, status: true, paymentStatus: true, paymentMode: true }
    });
    const totalRevenue = completedOrders.reduce((sum, order) => sum + getCollectedRevenueAmount(order), 0);
    const pendingBalanceTotal = completedOrders.reduce((sum, order) => sum + getPendingBalanceAmount(order), 0);
    const pending50OrdersCount = completedOrders.filter(isPartial50Order).length;

    const coils = await prisma.coilInventory.findMany({
      orderBy: [{ thickness: "asc" }, { color: "asc" }]
    });

    let totalCoilRolls = 0;
    let totalCoilMeters = 0;
    let lowStockCount = 0;
    let outOfStockCount = 0;
    const lowStockProductsList = [];

    coils.forEach((c) => {
      const meters = resolveCoilAvailableMeters(c);
      const rolls = computeRollCountFromMeters(meters);
      const status = getCoilStockStatus({ ...c, availableMeters: meters, coilCount: rolls });

      totalCoilRolls += rolls;
      totalCoilMeters += meters;

      if (status === "Out of Stock") {
        outOfStockCount++;
      }

      if (status === "Low Stock" || status === "Out of Stock") {
        lowStockCount++;
        lowStockProductsList.push({
          id: c.id,
          name: `${c.color} (${c.thickness})`,
          stock: rolls,
          availableMeters: meters,
          category: c.thickness,
          status
        });
      }
    });

    lowStockProductsList.sort((a, b) => {
      if (a.stock !== b.stock) return a.stock - b.stock;
      return (a.availableMeters || 0) - (b.availableMeters || 0);
    });
    const lowStockProducts = lowStockProductsList.slice(0, 5);

    const categories = [...new Set(products.map(p => p.type))];

    const recentlyAddedData = await prisma.product.findMany({
      take: 5,
      orderBy: { createdAt: "desc" }
    });

    const recentlyAdded = recentlyAddedData.map(p => ({
      id: p.id,
      name: p.name,
      type: p.type,
      price: p.price,
      unit: p.unit,
      dateAdded: new Date(p.createdAt).toLocaleDateString("en-PH", { month: "short", day: "numeric" })
    }));

    const recentOrdersData = await prisma.order.findMany({
      take: 6,
      orderBy: { createdAt: "desc" },
      include: {
        user: {
          select: {
            email: true,
            customerProfile: { select: { name: true, avatarUrl: true } }
          }
        },
        items: {
          select: { quantity: true }
        }
      }
    });

    const recentOrders = recentOrdersData.map(o => {
      const itemCount = o.items ? o.items.reduce((acc, it) => acc + (it.quantity || 1), 0) : 1;
      const customerName = o.customerName || o.shippingName || o.user?.customerProfile?.name || (o.user ? o.user.email.split('@')[0] : "Customer");
      return {
        id: formatOrderNumber(o.id),
        rawId: o.id,
        customer: customerName,
        avatarUrl: o.user?.customerProfile?.avatarUrl || "/default-profile.png",
        date: new Date(o.createdAt).toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric" }),
        status: o.status,
        paymentMode: o.paymentMode || "Cash on Delivery",
        paymentStatus: o.paymentStatus || "unpaid",
        itemCount,
        total: `₱${o.total.toLocaleString()}`,
        rawTotal: o.total
      };
    });

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const ordersPlacedToday = await prisma.order.count({
      where: {
        createdAt: { gte: todayStart },
        status: { notIn: ["cancelled", "rejected"] }
      }
    });

    const ordersDeliveredToday = await prisma.order.count({
      where: {
        status: "delivered",
        OR: [
          { estimatedDeliveryDate: { gte: todayStart } },
          { createdAt: { gte: todayStart } }
        ]
      }
    });

    const todayOrders = await prisma.order.findMany({
      where: {
        createdAt: { gte: todayStart },
        status: { notIn: ["cancelled", "rejected"] },
        paymentStatus: { not: "refunded" }
      },
      include: { items: true }
    });

    let itemsSoldToday = 0;
    let todayRevenue = 0;
    todayOrders.forEach(o => {
      todayRevenue += getCollectedRevenueAmount(o);
      o.items.forEach(item => {
        itemsSoldToday += item.quantity;
      });
    });

    const ordersForTopProducts = await prisma.order.findMany({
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

    const topProducts = buildTopProductsSummary(ordersForTopProducts, {}, 4).map((item) => ({
      name: item.name,
      type: item.type,
      sold: item.sold,
      revenue: item.revenueStr
    }));

    if (topProducts.length === 0) {
      const fallbackProducts = await prisma.product.findMany({ take: 4, orderBy: { createdAt: "desc" } });
      fallbackProducts.forEach(p => {
        topProducts.push({
          name: p.name,
          type: p.type,
          sold: 0,
          revenue: "₱0.00"
        });
      });
    }

    
    const last7Days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      d.setHours(0, 0, 0, 0);
      const nextD = new Date(d);
      nextD.setDate(d.getDate() + 1);
      last7Days.push({
        dayName: d.toLocaleDateString("en-PH", { weekday: "short" }),
        dateStr: d.toLocaleDateString("en-PH", { month: "short", day: "numeric" }),
        start: d,
        end: nextD
      });
    }

    let pastWeekOrders = [];
    try {
      pastWeekOrders = await prisma.order.findMany({
        where: {
          createdAt: { gte: last7Days[0].start },
          status: { notIn: ["cancelled", "rejected"] },
          paymentStatus: { not: "refunded" }
        },
        select: { createdAt: true, total: true, status: true, paymentStatus: true, paymentMode: true }
      });
    } catch (e) {
      console.warn("Could not fetch past week orders:", e.message);
    }

    const salesTrend = last7Days.map(slot => {
      const dayOrders = pastWeekOrders.filter(o => o.createdAt >= slot.start && o.createdAt < slot.end);
      const dayRev = dayOrders
        .reduce((sum, o) => sum + getCollectedRevenueAmount(o), 0);
      return {
        day: slot.dayName,
        date: slot.dateStr,
        orders: dayOrders.length,
        revenue: dayRev
      };
    });

    let openInquiriesCount = 0;
    try {
      openInquiriesCount = await prisma.inquiry.count({
        where: { status: { in: ["Open", "In Progress"] } }
      });
    } catch (e) {
      console.warn("Could not count open inquiries:", e.message);
    }

    let pendingReviewsCount = 0;
    let averageRating = 4.9;
    let totalReviewsCount = 0;
    try {
      totalReviewsCount = await prisma.review.count();
      pendingReviewsCount = await prisma.review.count({
        where: { reply: null }
      });
      const avg = await prisma.review.aggregate({ _avg: { rating: true } });
      if (avg && avg._avg && avg._avg.rating) {
        averageRating = Number(avg._avg.rating.toFixed(1));
      }
    } catch (e) {
      console.warn("Could not compute review stats:", e.message);
    }

    // Fetch the Owner's active sales quota and current progress
    const salesQuota = await getBusinessSalesQuotaSummary();

    res.status(200).json({
      success: true,
      data: {
        totals: {
          revenue: `₱${totalRevenue.toLocaleString()}`,
          rawRevenue: totalRevenue,
          pendingBalanceTotal: `₱${pendingBalanceTotal.toLocaleString()}`,
          rawPendingBalanceTotal: pendingBalanceTotal,
          pending50OrdersCount,
          products: totalProducts,
          orders: validOrdersCount
        },
        salesQuota,
        topProducts,
        counts: {
          pending: pendingOrdersCount,
          processing: processingOrdersCount,
          delivery: outForDeliveryCount,
          completed: completedOrdersCount,
          cancelled: cancelledOrdersCount,
          rejected: rejectedOrdersCount
        },
        lowStockCount,
        outOfStockCount,
        inventorySummary: {
          totalProducts: products.length,
          totalCategories: categories.length,
          totalStock: totalCoilRolls,
          totalMeters: Math.round(totalCoilMeters),
          outOfStock: outOfStockCount,
          lowStock: lowStockCount
        },
        lowStockProducts,
        recentlyAdded,
        recentOrders,
        dailyActivity: {
          placed: ordersPlacedToday,
          delivered: ordersDeliveredToday,
          itemsSold: itemsSoldToday,
          todayRevenue: `₱${todayRevenue.toLocaleString()}`
        },
        salesTrend,
        customerService: {
          openInquiries: openInquiriesCount,
          pendingReviews: pendingReviewsCount,
          averageRating: averageRating,
          totalReviews: totalReviewsCount
        }
      }
    });

  } catch (error) {
    console.error("Sales dashboard stats error:", error);
    res.status(500).json({ success: false, error: "Failed to fetch sales dashboard statistics" });
  }
};

// Fetch the latest target sales quota for Sales staff
const getSalesQuotaForStaff = async (req, res) => {
  try {
    const salesQuota = await getBusinessSalesQuotaSummary();
    res.status(200).json({
      success: true,
      data: salesQuota
    });
  } catch (error) {
    console.error("Sales get quota error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to load the current sales quota target."
    });
  }
};

// Fetch the storewide default discount setting and product discount summary for Sales staff
const getGlobalDiscountSettings = async (req, res) => {
  try {
    const overview = await getGlobalDiscountOverview();
    res.status(200).json({
      success: true,
      data: overview
    });
  } catch (error) {
    console.error("Sales get global discount error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to load the global product discount settings."
    });
  }
};

// Update the global product discount percentage and apply it across all products and variants
const updateGlobalDiscountForAllProducts = async (req, res) => {
  try {
    const { discountPercent } = req.body;
    const summary = await applyGlobalProductDiscount(discountPercent);
    const overview = await getGlobalDiscountOverview();

    const io = req.app.get("io");
    if (io) {
      io.emit("product_catalog_updated", {
        action: "global_discount_updated",
        discountPercent: summary.globalDiscountPercent
      });
    }

    const message =
      summary.globalDiscountPercent === 0
        ? `Removed discount for all ${summary.updatedProductCount} products. Regular prices are now active.`
        : `Updated discount to ${summary.globalDiscountPercent}% OFF for all ${summary.updatedProductCount} products.`;

    res.status(200).json({
      success: true,
      message,
      data: {
        ...overview,
        updatedProductCount: summary.updatedProductCount,
        updatedVariantCount: summary.updatedVariantCount
      }
    });
  } catch (error) {
    console.error("Sales update global discount error:", error);
    const statusCode = error.statusCode || 500;
    res.status(statusCode).json({
      success: false,
      message: error.message || "Failed to update the global product discount."
    });
  }
};

module.exports = {
  getSalesDashboardStats,
  getSalesQuotaForStaff,
  getGlobalDiscountSettings,
  updateGlobalDiscountForAllProducts
};
