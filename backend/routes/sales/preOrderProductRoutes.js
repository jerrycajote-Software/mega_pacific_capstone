const express = require("express");
const router = express.Router();
const { verifySales } = require("../../middleware/authMiddleware");
const {
  getPreOrderProducts,
  createPreOrderProduct,
  updatePreOrderProduct,
  updatePreOrderProductDiscount,
  deletePreOrderProduct,
  addVariant,
  deleteVariant,
  togglePreOrderProductStatus
} = require("../../controllers/sales/preOrderProductController");
const {
  getArchivedPreOrderProducts,
  restoreArchivedPreOrderProduct
} = require("../../controllers/sales/archivedProductController");

router.get("/", verifySales, getPreOrderProducts);
router.get("/archived", verifySales, getArchivedPreOrderProducts);
router.post("/", verifySales, createPreOrderProduct);
router.put("/:id", verifySales, updatePreOrderProduct);
router.patch("/:id/status", verifySales, togglePreOrderProductStatus);
router.patch("/:id/discount", verifySales, updatePreOrderProductDiscount);
router.patch("/:id/restore", verifySales, restoreArchivedPreOrderProduct);
router.delete("/:id", verifySales, deletePreOrderProduct);
router.post("/:id/variants", verifySales, addVariant);
router.delete("/:id/variants/:variantId", verifySales, deleteVariant);

module.exports = router;
