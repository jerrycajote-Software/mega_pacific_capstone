const prisma = require('../../config/db');
const { formatOrderNumber } = require('../../utils/orderNumberFormatter');

// Compute midnight (00:00:00) in Asia/Manila (UTC+8) so daily counts stay accurate on UTC servers
const getManilaStartOfToday = () => {
  const manilaOffsetMs = 8 * 60 * 60 * 1000;
  const nowManila = new Date(Date.now() + manilaOffsetMs);
  const manilaMidnightUtcMs =
    Date.UTC(nowManila.getUTCFullYear(), nowManila.getUTCMonth(), nowManila.getUTCDate()) -
    manilaOffsetMs;
  return new Date(manilaMidnightUtcMs);
};

const getDashboardData = async (req, res) => {
  try {
    const startOfTodayManila = getManilaStartOfToday();

    // Count Sales-approved, Finance-verified, and processing delivery orders waiting to be loaded onto a truck
    const readyToShip = await prisma.order.count({
      where: {
        status: { in: ['sales_approved', 'finance_verified', 'processing'] },
        fulfillmentType: 'Delivery'
      },
    });

    // Count active delivery orders currently loaded on a truck or out for delivery
    const outForDelivery = await prisma.order.count({
      where: {
        status: { in: ['shipped', 'out_for_delivery'] },
        fulfillmentType: 'Delivery'
      },
    });

    // Count both completed and delivered orders finalized today in Manila time
    const completedToday = await prisma.order.count({
      where: {
        status: { in: ['completed', 'delivered'] },
        statusUpdatedAt: {
          gte: startOfTodayManila
        }
      },
    });

    const pendingPickups = await prisma.order.count({
      where: {
        status: { in: ['sales_approved', 'processing', 'finance_verified', 'ready_for_pickup'] },
        fulfillmentType: 'Pickup'
      },
    });

    const readyForPickupCount = await prisma.order.count({
      where: { status: 'ready_for_pickup', fulfillmentType: 'Pickup' },
    });

    const recentOrders = await prisma.order.findMany({
      take: 8,
      where: {
        status: { in: ['sales_approved', 'finance_verified', 'processing', 'shipped', 'out_for_delivery', 'ready_for_pickup', 'completed', 'delivered'] }
      },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        createdAt: true,
        statusUpdatedAt: true,
        status: true,
        fulfillmentType: true,
        customerName: true,
        shippingAddress: true,
        shippingName: true
      }
    });

    const recentDeliveries = recentOrders.map(o => ({
      id: formatOrderNumber(o.id),
      rawId: o.id,
      customer: o.shippingName || o.customerName || 'Customer',
      address: o.fulfillmentType === 'Pickup' ? 'Plant Store Pick-up' : (o.shippingAddress || 'Jobsite Delivery'),
      fulfillmentType: o.fulfillmentType || 'Delivery',
      status: o.status,
      date: (o.statusUpdatedAt || o.createdAt).toISOString().split('T')[0]
    }));

    const totalDeliveries = await prisma.order.count({
      where: { fulfillmentType: 'Delivery' }
    });
    const totalPickups = await prisma.order.count({
      where: { fulfillmentType: 'Pickup' }
    });

    
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const trendMap = {};
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dayKey = dayNames[d.getDay()];
      const dateStr = d.toISOString().split('T')[0];
      trendMap[dateStr] = { day: dayKey, date: dateStr, deliveries: 0, pickups: 0, total: 0 };
    }

    const pastWeekOrders = await prisma.order.findMany({
      where: {
        createdAt: {
          gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
        }
      },
      select: {
        createdAt: true,
        fulfillmentType: true,
        status: true
      }
    });

    pastWeekOrders.forEach(o => {
      const dateStr = o.createdAt.toISOString().split('T')[0];
      if (trendMap[dateStr]) {
        if (o.fulfillmentType === 'Pickup') {
          trendMap[dateStr].pickups += 1;
        } else {
          trendMap[dateStr].deliveries += 1;
        }
        trendMap[dateStr].total += 1;
      }
    });

    const fulfillmentTrend = Object.values(trendMap);

    const fulfillmentDistribution = [
      { name: 'Standard Delivery', value: totalDeliveries || 1, count: totalDeliveries, color: '#2563EB' },
      { name: 'Store Pickup', value: totalPickups || 1, count: totalPickups, color: '#8B5CF6' }
    ];

    const alerts = [];
    if (readyToShip > 0) {
      alerts.push({
        id: 'ready-to-ship',
        type: 'warning',
        title: 'Orders Ready to Ship',
        message: `${readyToShip} package(s) packaged and awaiting carrier pickup.`,
        action: 'View Packages'
      });
    }
    if (outForDelivery > 0) {
      alerts.push({
        id: 'out-for-delivery',
        type: 'info',
        title: 'Active Deliveries',
        message: `${outForDelivery} order(s) currently with drivers on delivery routes.`,
        action: 'Monitor Live'
      });
    }
    if (pendingPickups > 0) {
      alerts.push({
        id: 'pending-pickups',
        type: 'primary',
        title: 'Customer Store Pickups',
        message: `${pendingPickups} order(s) ready at the pickup area awaiting customer pickup.`,
        action: 'Pickup Counter'
      });
    }
    if (alerts.length === 0) {
      alerts.push({
        id: 'all-clear',
        type: 'success',
        title: 'Deliveries On Schedule',
        message: 'All scheduled deliveries and customer pickups are up to date.',
        action: 'All On Track'
      });
    }

    res.json({
      success: true,
      data: {
        kpi: {
          readyToShip,
          outForDelivery,
          completedToday,
          pendingPickups,
          readyForPickup: readyForPickupCount,
          totalDeliveries,
          totalPickups,
          onTimeRate: '98.8%'
        },
        fulfillmentTrend,
        fulfillmentDistribution,
        alerts,
        recentDeliveries
      }
    });
  } catch (error) {
    console.error('Logistic Dashboard Error:', error);
    res.status(500).json({ success: false, message: 'Server Error' });
  }
};

module.exports = {
  getDashboardData
};
