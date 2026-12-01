// Service for handling customer refund requests while orders are still in Order Placed and Sales decisions

const prisma = require("../config/db");
const { roundCurrency } = require("./paymentCalculationService");
const { computeOrderRefundBreakdown } = require("./financialSummaryService");
const { loadOrderGatewayFeeMap } = require("./orderIdempotencyService");
const { restoreCoilsForOrderInTx } = require("./coilInventoryService");
const {
  lockOrderRowById,
  isUniqueConstraintError
} = require("../utils/concurrencyHelper");
const { formatOrderNumber } = require("../utils/orderNumberFormatter");

const ELIGIBLE_REFUND_REQUEST_STATUSES = ["pending"];

// Build a structured service error carrying an HTTP status code and optional details
const createServiceError = (statusCode, message, details = null) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  if (details) err.details = details;
  return err;
};

// Compute the net refundable peso amount after deducting any non-refundable PayPal fee
const calculateRefundableAmount = (order, gatewayFeeMap = {}) => {
  if (!order) return 0;
  return computeOrderRefundBreakdown(order, gatewayFeeMap).netRefundableAmount;
};

// Normalize an OrderRefundRequest record for Customer, Sales, and real-time socket payloads
const formatRefundRequestRecord = (record, order = null, gatewayFeeMap = {}) => {
  if (!record) return null;

  const reviewedByName =
    record.reviewedBy?.salesProfile?.name ||
    record.reviewedBy?.adminProfile?.name ||
    record.reviewedBy?.email ||
    null;

  const breakdown = order ? computeOrderRefundBreakdown(order, gatewayFeeMap) : null;
  const effectiveRequestedAmount =
    breakdown && breakdown.isPaypal && String(record.status || "").trim().toLowerCase() === "pending"
      ? breakdown.netRefundableAmount
      : roundCurrency(record.requestedAmount);

  return {
    id: record.id,
    orderId: record.orderId,
    orderNumber: formatOrderNumber(record.orderId),
    userId: record.userId,
    reason: record.reason,
    requestedAmount: effectiveRequestedAmount,
    ...(breakdown
      ? {
          isPaypal: breakdown.isPaypal,
          grossPaidAmount: breakdown.grossPaidAmount,
          gatewayFeeDeducted: breakdown.gatewayFeeDeducted,
          netRefundableAmount: breakdown.netRefundableAmount,
          feeSource: breakdown.feeSource
        }
      : {}),
    status: record.status,
    salesNotes: record.salesNotes || "",
    reviewedById: record.reviewedById || null,
    reviewedByName,
    reviewedAt: record.reviewedAt ? new Date(record.reviewedAt).toISOString() : null,
    createdAt: record.createdAt ? new Date(record.createdAt).toISOString() : null,
    updatedAt: record.updatedAt ? new Date(record.updatedAt).toISOString() : null
  };
};

// Submit a new customer refund request while the order is still pending Sales approval
const submitCustomerRefundRequest = async ({ orderId, userId, reason }) => {
  const parsedOrderId = parseInt(orderId, 10);
  const parsedUserId = parseInt(userId, 10);

  if (Number.isNaN(parsedOrderId)) {
    throw createServiceError(400, "Invalid order ID specified.");
  }
  if (Number.isNaN(parsedUserId)) {
    throw createServiceError(401, "Please log in again before requesting a refund.");
  }

  const cleanReason = String(reason || "").trim().slice(0, 500);
  if (!cleanReason) {
    throw createServiceError(400, "Please tell us why you are requesting a refund.");
  }

  const gatewayFeeMap = await loadOrderGatewayFeeMap([parsedOrderId]);

  try {
    return await prisma.$transaction(async (tx) => {
      // Lock the order row so status transitions by Sales/Finance cannot race with this request
      await lockOrderRowById(tx, parsedOrderId);

      const order = await tx.order.findUnique({
        where: { id: parsedOrderId },
        include: {
          refundRequest: true,
          user: {
            select: {
              id: true,
              email: true,
              customerProfile: { select: { name: true } }
            }
          }
        }
      });

      if (!order) {
        throw createServiceError(404, "Order not found.");
      }

      if (order.userId !== parsedUserId) {
        throw createServiceError(403, "You can only request a refund for your own orders.");
      }

      if (order.refundRequest) {
        const existingStatus = String(order.refundRequest.status || "").trim().toLowerCase();
        if (existingStatus === "pending") {
          throw createServiceError(409, "A refund request for this order is already pending Sales review.");
        }
        if (existingStatus === "approved") {
          throw createServiceError(409, "A refund request for this order has already been approved.");
        }
        throw createServiceError(
          409,
          "A refund request for this order was already reviewed and declined by Sales."
        );
      }

      const normalizedStatus = String(order.status || "").trim().toLowerCase();
      if (!ELIGIBLE_REFUND_REQUEST_STATUSES.includes(normalizedStatus)) {
        throw createServiceError(
          400,
          "Refund requests can only be submitted while your order is still pending and before Sales approves it."
        );
      }

      const refundBreakdown = computeOrderRefundBreakdown(order, gatewayFeeMap);
      const requestedAmount = refundBreakdown.netRefundableAmount;

      const created = await tx.orderRefundRequest.create({
        data: {
          orderId: parsedOrderId,
          userId: parsedUserId,
          reason: cleanReason,
          requestedAmount,
          status: "pending"
        }
      });

      return {
        order,
        refundBreakdown,
        refundRequest: formatRefundRequestRecord(created, order, gatewayFeeMap)
      };
    });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw createServiceError(
        409,
        "A refund request has already been submitted for this order."
      );
    }
    throw error;
  }
};

// Approve a pending customer refund request, cancel the order, restore reserved steel coils, and queue Finance payout if paid
const approveCustomerRefundRequest = async ({ orderId, salesUserId, salesNotes = "" }) => {
  const parsedOrderId = parseInt(orderId, 10);
  const parsedSalesUserId = salesUserId ? parseInt(salesUserId, 10) : null;

  if (Number.isNaN(parsedOrderId)) {
    throw createServiceError(400, "Invalid order ID specified.");
  }

  const cleanSalesNotes = String(salesNotes || "").trim().slice(0, 500);
  const gatewayFeeMap = await loadOrderGatewayFeeMap([parsedOrderId]);

  return prisma.$transaction(async (tx) => {
    await lockOrderRowById(tx, parsedOrderId);

    const order = await tx.order.findUnique({
      where: { id: parsedOrderId },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            customerProfile: { select: { name: true } }
          }
        },
        refundRequest: true
      }
    });

    if (!order) {
      throw createServiceError(404, "Order not found.");
    }

    if (!order.refundRequest) {
      throw createServiceError(404, "No customer refund request was found for this order.");
    }

    const requestStatus = String(order.refundRequest.status || "").trim().toLowerCase();
    if (requestStatus !== "pending") {
      throw createServiceError(
        400,
        `This refund request has already been ${requestStatus} and cannot be approved again.`
      );
    }

    const normalizedOrderStatus = String(order.status || "").trim().toLowerCase();
    if (!ELIGIBLE_REFUND_REQUEST_STATUSES.includes(normalizedOrderStatus)) {
      throw createServiceError(
        409,
        "This order has already been approved by Sales and can no longer be refunded. Please reject the refund request instead."
      );
    }

    const refundBreakdown = computeOrderRefundBreakdown(order, gatewayFeeMap);
    const refundableAmount = refundBreakdown.netRefundableAmount;
    const now = new Date();
    const noteSegments = [`Customer Refund Approved by Sales: ${order.refundRequest.reason}`];
    if (cleanSalesNotes) {
      noteSegments.push(`Sales Note: ${cleanSalesNotes}`);
    }
    const updatedOrderNotes = order.notes
      ? `${order.notes} | ${noteSegments.join(" | ")}`
      : noteSegments.join(" | ");

    const updatedOrder = await tx.order.update({
      where: { id: parsedOrderId },
      data: {
        status: "cancelled",
        paymentStatus: refundableAmount > 0 ? "refund_pending" : order.paymentStatus,
        statusUpdatedAt: now,
        notes: updatedOrderNotes
      }
    });

    const updatedRequest = await tx.orderRefundRequest.update({
      where: { id: order.refundRequest.id },
      data: {
        status: "approved",
        reviewedById: Number.isNaN(parsedSalesUserId) ? null : parsedSalesUserId,
        reviewedAt: now,
        salesNotes: cleanSalesNotes || null,
        requestedAmount: refundableAmount
      },
      include: {
        reviewedBy: {
          select: {
            email: true,
            salesProfile: { select: { name: true } },
            adminProfile: { select: { name: true } }
          }
        }
      }
    });

    const restoredCoils = await restoreCoilsForOrderInTx(tx, {
      orderId: parsedOrderId,
      staffUserId: Number.isNaN(parsedSalesUserId) ? null : parsedSalesUserId,
      reason: `Restored coil length from approved customer refund for Order ${formatOrderNumber(parsedOrderId)}`
    });

    let createdRefund = null;
    if (refundableAmount > 0) {
      const refundReason = `Customer refund request approved by Sales: ${order.refundRequest.reason}`;
      createdRefund = await tx.refund.upsert({
        where: { orderId: parsedOrderId },
        create: {
          orderId: parsedOrderId,
          userId: order.userId,
          amount: refundableAmount,
          paymentMethod: order.paymentMode || "Cash on Delivery",
          reason: refundReason,
          status: "pending"
        },
        update: {
          amount: refundableAmount,
          paymentMethod: order.paymentMode || "Cash on Delivery",
          reason: refundReason,
          status: "pending"
        }
      });
    }

    return {
      updatedOrder,
      refundBreakdown,
      refundRequest: formatRefundRequestRecord(updatedRequest, order, gatewayFeeMap),
      refund: createdRefund,
      restoredCoils,
      refundableAmount,
      originalOrder: order
    };
  });
};

// Reject a pending customer refund request with Sales' reason and keep the order active
const rejectCustomerRefundRequest = async ({ orderId, salesUserId, salesNotes }) => {
  const parsedOrderId = parseInt(orderId, 10);
  const parsedSalesUserId = salesUserId ? parseInt(salesUserId, 10) : null;

  if (Number.isNaN(parsedOrderId)) {
    throw createServiceError(400, "Invalid order ID specified.");
  }

  const cleanSalesNotes = String(salesNotes || "").trim().slice(0, 500);
  if (!cleanSalesNotes) {
    throw createServiceError(400, "Please provide a clear reason before rejecting this refund request.");
  }

  return prisma.$transaction(async (tx) => {
    await lockOrderRowById(tx, parsedOrderId);

    const order = await tx.order.findUnique({
      where: { id: parsedOrderId },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            customerProfile: { select: { name: true } }
          }
        },
        refundRequest: true
      }
    });

    if (!order) {
      throw createServiceError(404, "Order not found.");
    }

    if (!order.refundRequest) {
      throw createServiceError(404, "No customer refund request was found for this order.");
    }

    const requestStatus = String(order.refundRequest.status || "").trim().toLowerCase();
    if (requestStatus !== "pending") {
      throw createServiceError(
        400,
        `This refund request has already been ${requestStatus} and cannot be rejected.`
      );
    }

    const updatedRequest = await tx.orderRefundRequest.update({
      where: { id: order.refundRequest.id },
      data: {
        status: "rejected",
        reviewedById: Number.isNaN(parsedSalesUserId) ? null : parsedSalesUserId,
        reviewedAt: new Date(),
        salesNotes: cleanSalesNotes
      },
      include: {
        reviewedBy: {
          select: {
            email: true,
            salesProfile: { select: { name: true } },
            adminProfile: { select: { name: true } }
          }
        }
      }
    });

    return {
      order,
      refundRequest: formatRefundRequestRecord(updatedRequest)
    };
  });
};

module.exports = {
  ELIGIBLE_REFUND_REQUEST_STATUSES,
  calculateRefundableAmount,
  formatRefundRequestRecord,
  submitCustomerRefundRequest,
  approveCustomerRefundRequest,
  rejectCustomerRefundRequest
};
