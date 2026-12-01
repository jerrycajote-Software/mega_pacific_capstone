const express = require("express");
const { verifyToken } = require("../../middleware/authMiddleware");
const { createOrder, createBulkOrder, getOrderById, getMyOrders, calculateShippingFee } = require("../../controllers/customer/orderController");
const { requestOrderRefund } = require("../../controllers/customer/refundRequestController");

const router = express.Router();

router.post("/calculate-shipping", calculateShippingFee);
router.post("/", verifyToken, createOrder);
router.post("/bulk", verifyToken, createBulkOrder);
router.get("/my", verifyToken, getMyOrders);
router.get("/:id", verifyToken, getOrderById);
router.post("/:id/refund-request", verifyToken, requestOrderRefund);

module.exports = router;
