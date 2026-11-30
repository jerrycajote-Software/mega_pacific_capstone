const express = require("express");
const router = express.Router();
const systemController = require("../controllers/superadmin/systemController");
const { verifySuperAdmin } = require("../middleware/authMiddleware");

// Public portal availability check used on initial app load and latency checks
router.get("/status", systemController.getSystemStatus);

// Require Super Admin authentication for email readiness diagnostics and test email delivery
router.get("/email-status", verifySuperAdmin, systemController.getEmailStatus);
router.post("/test-email", verifySuperAdmin, systemController.testEmailDelivery);

module.exports = router;
