// Controller for loading Finance payment records and collection summaries

const { getFinancePaymentsOverview } = require('../../services/financePaymentService');

// Fetch live Finance payment records, channel totals, and summary figures
const getFinancePayments = async (req, res) => {
  try {
    const { status, paymentStatus, channel, search } = req.query || {};
    const paymentOverview = await getFinancePaymentsOverview({
      status,
      paymentStatus,
      channel,
      search
    });

    res.status(200).json({
      success: true,
      message: 'Finance payment records loaded successfully.',
      data: paymentOverview
    });
  } catch (error) {
    console.error('Failed to load finance payment records:', error);
    res.status(500).json({
      success: false,
      message: 'Unable to load payment records right now. Please try again shortly.'
    });
  }
};

module.exports = {
  getFinancePayments
};
