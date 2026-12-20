const express = require("express");
const { getOwnerDashboardStats } = require("../../controllers/owner/dashboardController");
const { getOwnerSalesQuota, updateAndSendSalesQuota } = require("../../controllers/owner/salesQuotaController");
const { getOwnerExpenses } = require("../../controllers/owner/expenseController");
const { getProfitAndProductSalesBreakdown } = require("../../controllers/shared/profitBreakdownController");
const { verifyOwner } = require("../../middleware/authMiddleware");

const router = express.Router();


router.get("/dashboard", verifyOwner, getOwnerDashboardStats);
router.get("/expenses", verifyOwner, getOwnerExpenses);
router.get("/profit-breakdown", verifyOwner, getProfitAndProductSalesBreakdown);
router.get("/sales-quota", verifyOwner, getOwnerSalesQuota);
router.put("/sales-quota", verifyOwner, updateAndSendSalesQuota);

module.exports = router;
