// Controller for viewing and restoring archived pre-order products in the Sales portal
const {
  getArchivedProducts,
  restoreArchivedProduct
} = require("../../services/archivedProductService");

// Return all archived roofing products that were hidden to preserve customer order history
const getArchivedPreOrderProducts = async (req, res) => {
  try {
    const archivedProducts = await getArchivedProducts();
    res.status(200).json({
      success: true,
      data: archivedProducts
    });
  } catch (error) {
    console.error("Failed to fetch archived pre-order products:", error);
    res.status(500).json({
      success: false,
      message: "Failed to load archived products. Please try again."
    });
  }
};

// Restore an archived roofing product back into the active pre-order catalog
const restoreArchivedPreOrderProduct = async (req, res) => {
  try {
    const restoredProduct = await restoreArchivedProduct(req.params.id);

    const io = req.app.get("io");
    if (io) {
      io.emit("product_catalog_updated", {
        action: "product_restored",
        productId: restoredProduct.id,
        product: restoredProduct
      });
    }

    res.status(200).json({
      success: true,
      message: `${restoredProduct.name} has been restored to the active pre-order catalog.`,
      data: restoredProduct
    });
  } catch (error) {
    console.error("Failed to restore archived product:", error);
    const statusCode = error.statusCode || 500;
    res.status(statusCode).json({
      success: false,
      message: error.message || "Failed to restore archived product."
    });
  }
};

module.exports = {
  getArchivedPreOrderProducts,
  restoreArchivedPreOrderProduct
};
