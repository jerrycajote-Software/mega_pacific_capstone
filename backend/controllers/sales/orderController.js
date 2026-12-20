const prisma = require("../../config/db");
const { checkAndExtendDeliveryDates } = require("../../utils/deliveryHelper");
const { buildOrderPaymentSummary } = require("../../services/paymentCalculationService");
const { computeOrderRefundBreakdown } = require("../../services/financialSummaryService");
const { loadOrderGatewayFeeMap } = require("../../services/orderIdempotencyService");
const { formatRefundRequestRecord } = require("../../services/orderRefundRequestService");
const {
  restoreCoilsForOrderInTx,
  emitCoilInventoryUpdates
} = require("../../services/coilInventoryService");
const {
  notifyOrderRejected,
  notifyOrderApprovedForLogistics,
  notifyFinanceRefundRequired
} = require("../../services/notificationManagerService");
const { formatOrderNumber } = require("../../utils/orderNumberFormatter");
const {
  STAFF_ORDER_ROLES,
  STAFF_FINANCE_ROLES,
  emitToAuthenticatedRoles,
  emitToOwnerAndRoles
} = require("../../utils/socketEmitHelper");

const getSalesOrders = async (req, res) => {
  try {
    const orders = await prisma.order.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        user: { select: { email: true } },
        items: {
          include: {
            product: { select: { name: true, type: true } },
            variant: { select: { name: true } }
          }
        },
        refundRequest: {
          include: {
            reviewedBy: {
              select: {
                email: true,
                salesProfile: { select: { name: true } },
                adminProfile: { select: { name: true } }
              }
            }
          }
        }
      }
    });

    const updatedOrders = await checkAndExtendDeliveryDates(orders);
    const gatewayFeeMap = await loadOrderGatewayFeeMap(updatedOrders.map((o) => o.id));

    const formattedOrders = updatedOrders.map(o => {
      const productsSummary = o.items.map(item => {
        const spec = [
          item.customLength ? `${item.customLength}m` : null,
          item.thickness || item.variantName || item.variant?.name,
          item.color
        ].filter(Boolean).join(" · ");
        const suffix = spec ? ` — ${spec}` : "";
        return `${item.product.name}${suffix} (x${item.quantity})`;
      }).join(", ");

      const paymentSummary = buildOrderPaymentSummary(o);
      const refundBreakdown = computeOrderRefundBreakdown(o, gatewayFeeMap);

      return {
        id: formatOrderNumber(o.id),
        rawId: o.id,
        customerName: o.customerName || o.shippingName || "Unknown",
        customerEmail: o.customerEmail || (o.user && o.user.email) || "Unknown",
        shippingName: o.shippingName || o.customerName || "Unknown",
        shippingContactNumber: o.shippingContactNumber || "N/A",
        shippingAddress: o.shippingAddress || "N/A",
        productsSummary,
        totalQuantity: o.items.reduce((acc, item) => acc + item.quantity, 0),
        totalAmount: o.total,
        total: o.total,
        collectedAmount: paymentSummary.collectedAmount,
        pendingBalanceAmount: paymentSummary.pendingBalanceAmount,
        isPending50Payment: paymentSummary.isPending50Payment,
        paymentSummary,
        refundBreakdown,
        paymentProofUrl: o.paymentProofUrl || null,
        balanceConfirmedAt: o.balanceConfirmedAt || null,
        balanceConfirmedByName: o.balanceConfirmedByName || null,
        orderStatus: o.status,
        paymentStatus: o.paymentStatus,
        paymentMode: o.paymentMode || 'Cash on Delivery',
        fulfillmentType: o.fulfillmentType,
        deliveryStatus: o.status === "shipped" || o.status === "completed" || o.status === "delivered" || o.status === "out_for_delivery" ? o.status.replace(/_/g, " ") : "Pending",
        estimatedDeliveryDate: o.estimatedDeliveryDate,
        dateOrdered: new Date(o.createdAt).toISOString(),
        createdAt: o.createdAt,
        contactNumber: o.shippingContactNumber,
        address: o.shippingAddress,
        cityProvince: o.shippingProvince ? `${o.shippingCity || ''}, ${o.shippingProvince}` : o.shippingCity,
        zipCode: o.shippingZipCode,
        notes: o.notes,
        refundRequest: formatRefundRequestRecord(o.refundRequest, o, gatewayFeeMap),
        hasPendingRefundRequest: o.refundRequest?.status === "pending",
        items: o.items.map(item => ({
          id: item.id,
          productName: item.product.name,
          productType: item.product.type,
          variantName: item.variantName || item.variant?.name || null,
          customLength: item.customLength,
          thickness: item.thickness,
          color: item.color,
          quantity: item.quantity,
          price: item.price,
        }))
      };
    });

    res.status(200).json({ success: true, data: formattedOrders });
  } catch (error) {
    console.error("Failed to fetch sales orders:", error);
    res.status(500).json({ success: false, error: "Failed to fetch orders" });
  }
};

const approveOrder = async (req, res) => {
  const { id } = req.params;
  const orderId = parseInt(id, 10);
  if (isNaN(orderId)) {
    return res.status(400).json({ success: false, error: "Invalid order ID specified." });
  }

  try {
    const existingOrder = await prisma.order.findUnique({ where: { id: orderId } });
    if (!existingOrder) {
      return res.status(404).json({ success: false, error: "Order not found" });
    }

    const currentStatus = (existingOrder.status || '').trim().toLowerCase();
    if (currentStatus === "sales_approved") {
      return res.status(200).json({
        success: true,
        data: existingOrder,
        message: "Order is already approved by sales and sent to Logistics."
      });
    }

    if (currentStatus !== "pending") {
      return res.status(400).json({
        success: false,
        error: `Only pending orders can be approved by sales (current status: ${existingOrder.status})`
      });
    }

    const pendingRefundRequest = await prisma.orderRefundRequest.findUnique({
      where: { orderId }
    });
    if (pendingRefundRequest && String(pendingRefundRequest.status || "").trim().toLowerCase() === "pending") {
      return res.status(409).json({
        success: false,
        error: "This order has a pending customer refund request. Please approve or reject the refund request first."
      });
    }

    
    const claimed = await prisma.order.updateMany({
      where: { id: orderId, status: "pending" },
      data: {
        status: "sales_approved",
        statusUpdatedAt: new Date()
      }
    });

    if (claimed.count === 0) {
      const latestOrder = await prisma.order.findUnique({ where: { id: orderId } });
      if (latestOrder && (latestOrder.status || "").trim().toLowerCase() === "sales_approved") {
        return res.status(200).json({
          success: true,
          data: latestOrder,
          message: "Order is already approved by sales and sent to Logistics."
        });
      }
      return res.status(409).json({
        success: false,
        error: `This order was already updated by another staff member (current status: ${latestOrder?.status || "unknown"}). Please refresh.`
      });
    }

    const updatedOrder = await prisma.order.findUnique({ where: { id: orderId } });
    
    const io = req.app.get("io");
    if (io) {
      emitToOwnerAndRoles(io, {
        ownerUserId: updatedOrder.userId,
        allowedRoles: STAFF_ORDER_ROLES,
        eventName: "order_status_updated",
        payload: { orderId: updatedOrder.id, status: updatedOrder.status }
      });
      notifyOrderApprovedForLogistics({ io, order: updatedOrder });
    }

    res.status(200).json({ success: true, data: updatedOrder, message: "Order approved and sent straight to Logistics." });
  } catch (error) {
    console.error("Failed to approve order:", error);
    res.status(500).json({ success: false, error: "Failed to approve order due to an internal server error." });
  }
};

const rejectOrder = async (req, res) => {
  const { id } = req.params;
  const orderId = parseInt(id, 10);
  if (isNaN(orderId)) {
    return res.status(400).json({ success: false, error: "Invalid order ID specified." });
  }
  const { reason } = req.body || {};

  try {
    const existingOrder = await prisma.order.findUnique({
      where: { id: orderId },
      include: { user: { select: { email: true } } }
    });
    if (!existingOrder) {
      return res.status(404).json({ success: false, error: "Order not found" });
    }

    const currentStatus = (existingOrder.status || '').trim().toLowerCase();
    if (currentStatus === "rejected") {
      return res.status(200).json({
        success: true,
        data: existingOrder,
        message: "Order is already rejected and recorded in Finance."
      });
    }

    if (currentStatus !== "pending") {
      return res.status(400).json({
        success: false,
        error: `Only pending orders can be rejected or cancelled (current status: ${existingOrder.status})`
      });
    }

    const gatewayFeeMap = await loadOrderGatewayFeeMap([orderId]);
    const refundBreakdown = computeOrderRefundBreakdown(existingOrder, gatewayFeeMap);
    const refundableAmount = refundBreakdown.netRefundableAmount;

    const txOutcome = await prisma.$transaction(async (tx) => {
      
      const claimed = await tx.order.updateMany({
        where: { id: orderId, status: "pending" },
        data: {
          status: "rejected",
          paymentStatus: refundableAmount > 0 ? "refund_pending" : existingOrder.paymentStatus,
          statusUpdatedAt: new Date(),
          notes: reason ? `${existingOrder.notes ? existingOrder.notes + ' | ' : ''}Rejection Reason: ${reason}` : existingOrder.notes
        }
      });

      if (claimed.count === 0) {
        const latestOrder = await tx.order.findUnique({ where: { id: orderId } });
        return { conflict: true, latestOrder };
      }

      const ord = await tx.order.findUnique({ where: { id: orderId } });

      const ref = await tx.refund.upsert({
        where: { orderId: orderId },
        create: {
          orderId: orderId,
          userId: existingOrder.userId,
          amount: refundableAmount,
          paymentMethod: existingOrder.paymentMode || 'Cash on Delivery',
          reason: reason || 'Order rejected by Sales staff',
          status: 'pending'
        },
        update: {
          amount: refundableAmount,
          paymentMethod: existingOrder.paymentMode || 'Cash on Delivery',
          reason: reason || 'Order rejected by Sales staff',
          status: 'pending'
        }
      });

      const restored = await restoreCoilsForOrderInTx(tx, {
        orderId,
        staffUserId: req.user?.userId || req.user?.id || null,
        reason: `Restored coil length from rejected Order ${formatOrderNumber(orderId)}${reason ? ` (${reason})` : ""}`
      });

      
      const pendingRefundReq = await tx.orderRefundRequest.findUnique({
        where: { orderId }
      });
      if (pendingRefundReq && String(pendingRefundReq.status || "").trim().toLowerCase() === "pending") {
        await tx.orderRefundRequest.update({
          where: { id: pendingRefundReq.id },
          data: {
            status: "approved",
            reviewedById: req.user?.userId || req.user?.id || null,
            reviewedAt: new Date(),
            salesNotes: reason || "Order cancelled by Sales"
          }
        });
      }

      return { conflict: false, updatedOrder: ord, refund: ref, restoredCoils: restored };
    });

    if (txOutcome.conflict) {
      const latestStatus = (txOutcome.latestOrder?.status || "").trim().toLowerCase();
      if (latestStatus === "rejected") {
        return res.status(200).json({
          success: true,
          data: txOutcome.latestOrder,
          message: "Order is already rejected and recorded in Finance."
        });
      }
      return res.status(409).json({
        success: false,
        error: `This order was already updated by another staff member (current status: ${txOutcome.latestOrder?.status || "unknown"}). Please refresh.`
      });
    }

    const { updatedOrder, refund, restoredCoils } = txOutcome;

    const io = req.app.get("io");
    if (io) {
      emitCoilInventoryUpdates(io, restoredCoils);
      emitToOwnerAndRoles(io, {
        ownerUserId: updatedOrder.userId,
        allowedRoles: STAFF_ORDER_ROLES,
        eventName: "order_status_updated",
        payload: {
          orderId: updatedOrder.id,
          status: updatedOrder.status,
          paymentStatus: updatedOrder.paymentStatus
        }
      });
      emitToAuthenticatedRoles(io, STAFF_FINANCE_ROLES, "new_refund_request", {
        refundId: refund.id,
        orderId: updatedOrder.id,
        orderNumber: formatOrderNumber(updatedOrder.id),
        customerName: existingOrder.customerName || existingOrder.shippingName || "Customer",
        customerEmail: existingOrder.customerEmail || existingOrder.user?.email,
        amount: refund.amount,
        paymentMethod: refund.paymentMethod,
        reason: refund.reason,
        createdAt: refund.createdAt
      });
      if (refundableAmount > 0) {
        notifyFinanceRefundRequired({ io, order: updatedOrder, refund });
      }
    }

    
    notifyOrderRejected({
      io,
      order: {
        ...updatedOrder,
        customerEmail: existingOrder.customerEmail,
        customerName: existingOrder.customerName,
        shippingName: existingOrder.shippingName,
        user: existingOrder.user
      },
      reason,
      refundableAmount,
      refundBreakdown
    }).catch((err) => {
      console.error("[ORDER REJECTED NOTIFICATION ERROR]:", err.message);
    });

    res.status(200).json({
      success: true,
      data: updatedOrder,
      refund,
      message: "Order rejected and recorded in Finance refund list for processing."
    });
  } catch (error) {
    console.error("Failed to reject order:", error);
    res.status(500).json({ success: false, error: "Failed to reject order" });
  }
};

module.exports = {
  getSalesOrders,
  approveOrder,
  rejectOrder
};
