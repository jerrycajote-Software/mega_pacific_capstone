// Controller handling Sales review decisions (approve or reject) on customer refund requests

const {
  approveCustomerRefundRequest,
  rejectCustomerRefundRequest
} = require("../../services/orderRefundRequestService");
const { emitCoilInventoryUpdates } = require("../../services/coilInventoryService");
const {
  notifyFinanceRefundRequired,
  notifyCustomerRefundRequestApproved,
  notifyCustomerRefundRequestRejected
} = require("../../services/notificationManagerService");
const { formatOrderNumber } = require("../../utils/orderNumberFormatter");

// Approve a customer refund request, cancel the order, restore reserved steel coils, and notify Finance and the customer
const approveOrderRefundRequest = async (req, res) => {
  try {
    const salesUserId = req.user?.userId ?? req.user?.id ?? null;
    const {
      updatedOrder,
      refundBreakdown,
      refundRequest,
      refund,
      restoredCoils,
      refundableAmount,
      originalOrder
    } = await approveCustomerRefundRequest({
      orderId: req.params.id,
      salesUserId,
      salesNotes: req.body?.salesNotes
    });

    const io = req.app?.get("io");
    if (io) {
      emitCoilInventoryUpdates(io, restoredCoils);
      io.emit("order_status_updated", {
        orderId: updatedOrder.id,
        status: updatedOrder.status,
        paymentStatus: updatedOrder.paymentStatus,
        refundRequest
      });

      if (refund && refundableAmount > 0) {
        io.emit("new_refund_request", {
          refundId: refund.id,
          orderId: updatedOrder.id,
          orderNumber: formatOrderNumber(updatedOrder.id),
          customerName: originalOrder.customerName || originalOrder.shippingName || "Customer",
          customerEmail: originalOrder.customerEmail || originalOrder.user?.email,
          amount: refund.amount,
          paymentMethod: refund.paymentMethod,
          reason: refund.reason,
          createdAt: refund.createdAt
        });
        notifyFinanceRefundRequired({ io, order: updatedOrder, refund });
      }
    }

    notifyCustomerRefundRequestApproved({
      io,
      order: {
        ...updatedOrder,
        customerEmail: originalOrder.customerEmail,
        customerName: originalOrder.customerName,
        shippingName: originalOrder.shippingName,
        user: originalOrder.user
      },
      refundRequest,
      refundableAmount,
      refundBreakdown
    }).catch((err) => {
      console.error("[REFUND REQUEST APPROVED NOTIFICATION ERROR]:", err.message);
    });

    return res.status(200).json({
      success: true,
      message: refundableAmount > 0
        ? "Refund request approved. Order cancelled and forwarded to Finance for payment return."
        : "Refund request approved and order cancelled.",
      data: {
        order: updatedOrder,
        refundRequest,
        refund
      }
    });
  } catch (error) {
    console.error("Failed to approve customer refund request:", error);
    const statusCode = error.statusCode || 500;
    const message = error.message || "Unable to approve this refund request right now.";
    return res.status(statusCode).json({
      success: false,
      message,
      error: message
    });
  }
};

// Reject a customer refund request with a reason and keep the order active
const rejectOrderRefundRequest = async (req, res) => {
  try {
    const salesUserId = req.user?.userId ?? req.user?.id ?? null;
    const { order, refundRequest } = await rejectCustomerRefundRequest({
      orderId: req.params.id,
      salesUserId,
      salesNotes: req.body?.salesNotes || req.body?.reason
    });

    const io = req.app?.get("io");
    if (io) {
      io.emit("order_status_updated", {
        orderId: order.id,
        status: order.status,
        paymentStatus: order.paymentStatus,
        refundRequest
      });
    }

    notifyCustomerRefundRequestRejected({
      io,
      order,
      refundRequest,
      salesNotes: refundRequest.salesNotes
    }).catch((err) => {
      console.error("[REFUND REQUEST REJECTED NOTIFICATION ERROR]:", err.message);
    });

    return res.status(200).json({
      success: true,
      message: "Refund request rejected and customer has been notified. The order remains active.",
      data: {
        order,
        refundRequest
      }
    });
  } catch (error) {
    console.error("Failed to reject customer refund request:", error);
    const statusCode = error.statusCode || 500;
    const message = error.message || "Unable to reject this refund request right now.";
    return res.status(statusCode).json({
      success: false,
      message,
      error: message
    });
  }
};

module.exports = {
  approveOrderRefundRequest,
  rejectOrderRefundRequest
};
