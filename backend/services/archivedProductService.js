// Service for listing and restoring archived roofing products in Sales
const prisma = require("../config/db");

// Fetch products archived when deleting a catalog item that already has customer order history
const getArchivedProducts = async () => {
  const archivedRows = await prisma.product.findMany({
    where: {
      isPreOrder: false,
      isActive: false
    },
    include: {
      variants: {
        orderBy: { price: "asc" }
      },
      reviews: {
        select: { rating: true }
      },
      _count: {
        select: { orderItems: true }
      }
    },
    orderBy: { updatedAt: "desc" }
  });

  return archivedRows.map((product) => {
    const reviews = Array.isArray(product.reviews) ? product.reviews : [];
    const totalRating = reviews.reduce((sum, review) => sum + (review?.rating || 0), 0);
    const averageRating = reviews.length > 0 ? Math.round((totalRating / reviews.length) * 10) / 10 : 0;

    return {
      ...product,
      averageRating,
      reviewCount: reviews.length,
      orderItemCount: product._count?.orderItems ?? 0
    };
  });
};

// Restore an archived product and its variants back to the active pre-order catalog
const restoreArchivedProduct = async (rawProductId) => {
  const productId = parseInt(rawProductId, 10);
  if (!Number.isInteger(productId) || productId <= 0) {
    const error = new Error("Invalid product ID provided for restore.");
    error.statusCode = 400;
    throw error;
  }

  return prisma.$transaction(async (tx) => {
    const existing = await tx.product.findUnique({
      where: { id: productId },
      include: { variants: true }
    });

    if (!existing) {
      const error = new Error("Archived product not found.");
      error.statusCode = 404;
      throw error;
    }

    if (existing.isPreOrder !== false || existing.isActive !== false) {
      const error = new Error("This product is not archived and does not need to be restored.");
      error.statusCode = 400;
      throw error;
    }

    await tx.product.update({
      where: { id: productId },
      data: {
        isPreOrder: true,
        isActive: true
      }
    });

    await tx.productVariant.updateMany({
      where: { productId },
      data: { status: "available" }
    });

    return tx.product.findUnique({
      where: { id: productId },
      include: {
        variants: {
          orderBy: { price: "asc" }
        },
        reviews: {
          select: { rating: true }
        }
      }
    });
  });
};

module.exports = {
  getArchivedProducts,
  restoreArchivedProduct
};
