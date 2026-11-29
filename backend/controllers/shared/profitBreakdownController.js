// Shared controller serving the profit computation and all-product sales breakdown for Owner and Finance

const { getProfitAndProductSalesReportData } = require("../../services/profitBreakdownService");

// Return the reconciled profit equation, PayPal gateway fee breakdown, and all product sales for a reporting period
const getProfitAndProductSalesBreakdown = async (req, res) => {
  try {
    const period = req.query?.period || "all";
    const data = await getProfitAndProductSalesReportData({ period });

    return res.status(200).json({
      success: true,
      data
    });
  } catch (error) {
    console.error("Failed to build profit and product sales breakdown:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to load the profit computation and product sales breakdown right now. Please try again."
    });
  }
};

module.exports = {
  getProfitAndProductSalesBreakdown
};
