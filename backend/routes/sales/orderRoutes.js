const express = require("express");
const { getSalesOrders, approveOrder, rejectOrder } = require("../../controllers/sales/orderController");
const { approveOrderRefundRequest, rejectOrderRefundRequest } = require("../../controllers/sales/refundRequestController");
const { verifySales } = require("../../middleware/authMiddleware");

const router = express.Router();

router.get("/", verifySales, getSalesOrders);
router.patch("/:id/approve", verifySales, approveOrder);
router.patch("/:id/reject", verifySales, rejectOrder);
router.patch("/:id/refund-request/approve", verifySales, approveOrderRefundRequest);
router.patch("/:id/refund-request/reject", verifySales, rejectOrderRefundRequest);

module.exports = router;
