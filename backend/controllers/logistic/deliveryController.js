// Controller for loading Logistics delivery and store pick-up records

const { getLogisticDeliveriesOverview } = require('../../services/logisticDeliveryService');

// Fetch live delivery and store pick-up records with summary counts for Logistics
const getLogisticDeliveries = async (req, res) => {
  try {
    const { status, deliveryType, search } = req.query || {};
    const deliveryOverview = await getLogisticDeliveriesOverview({
      status,
      deliveryType,
      search
    });

    res.status(200).json({
      success: true,
      message: 'Logistics delivery records loaded successfully.',
      data: deliveryOverview
    });
  } catch (error) {
    console.error('Failed to load logistics delivery records:', error);
    res.status(500).json({
      success: false,
      message: 'Unable to load delivery records right now. Please try again shortly.'
    });
  }
};

module.exports = {
  getLogisticDeliveries
};
