// Controller handling customer-submitted refund requests for orders still in Order Placed

const { submitCustomerRefundRequest } = require("../../services/orderRefundRequestService");
const { notifySalesRefundRequestSubmitted } = require("../../services/notificationManagerService");

// Submit a customer refund request for an eligible order and notify Sales in real time
const requestOrderRefund = async (req, res) => {
  try {
    if (req.user?.role !== "customer") {
      return res.status(403).json({
        success: false,
        message: "Only customer accounts can submit an order refund request.",
        error: "Only customer accounts can submit an order refund request."
      });
    }

    const userId = req.user.userId ?? req.user.id;
    const { order, refundRequest } = await submitCustomerRefundRequest({
      orderId: req.params.id,
      userId,
      reason: req.body?.reason
    });

    const io = req.app?.get("io");
    if (io) {
      io.emit("order_status_updated", {
        orderId: order.id,
        status: order.status,
        paymentStatus: order.paymentStatus,
        refundRequest
      });
      notifySalesRefundRequestSubmitted({ io, order, refundRequest });
    }

    return res.status(201).json({
      success: true,
      message: "Your refund request has been submitted to Sales for review.",
      data: refundRequest
    });
  } catch (error) {
    console.error("Failed to submit customer order refund request:", error);
    const statusCode = error.statusCode || 500;
    const message = error.message || "Unable to submit your refund request right now.";
    return res.status(statusCode).json({
      success: false,
      message,
      error: message
    });
  }
};

module.exports = {
  requestOrderRefund
};
