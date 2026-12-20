const express = require("express");
const router = express.Router();
const inquiryController = require("../controllers/inquiryController");
const { verifyToken, verifySales } = require("../middleware/authMiddleware");

// Require authentication before returning live Sales consultant availability
router.get("/sales-status", verifyToken, inquiryController.getSalesSupportStatus);
router.post("/", verifyToken, inquiryController.createInquiry);
router.get("/customer", verifyToken, inquiryController.getCustomerInquiries);

router.get("/:id", verifyToken, inquiryController.getInquiry);
router.post("/:id/messages", verifyToken, inquiryController.addMessage);


router.get("/", verifySales, inquiryController.getAllInquiries);
router.put("/:id/status", verifySales, inquiryController.updateInquiryStatus);

module.exports = router;
