// Controller for loading Logistics product catalog entries and linked coil availability

const { getLogisticProductsOverview } = require('../../services/logisticProductService');

// Fetch live product catalog records, coil stock counts, and summary metrics for Logistics
const getLogisticProducts = async (req, res) => {
  try {
    const { type, isActive, search } = req.query || {};
    const productOverview = await getLogisticProductsOverview({
      type,
      isActive,
      search
    });

    res.status(200).json({
      success: true,
      message: 'Logistics product catalog loaded successfully.',
      data: productOverview
    });
  } catch (error) {
    console.error('Failed to load logistics product catalog:', error);
    res.status(500).json({
      success: false,
      message: 'Unable to load product records right now. Please try again shortly.'
    });
  }
};

module.exports = {
  getLogisticProducts
};
