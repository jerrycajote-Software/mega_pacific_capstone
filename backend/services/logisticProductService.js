// Service for querying Logistics product catalog entries and linked raw coil stock

const prisma = require('../config/db');
const {
  roundMeters,
  resolveCoilAvailableMeters,
  computeRollCountFromMeters,
  getCoilStockStatus
} = require('./coilInventoryService');

// Precompute linear meters, roll counts, and stock statuses for raw coil records
const indexCoilsByThickness = (coils = []) => {
  const coilsByThickness = new Map();

  (Array.isArray(coils) ? coils : []).forEach((coil) => {
    const linearMeters = resolveCoilAvailableMeters(coil);
    const rollCount = computeRollCountFromMeters(linearMeters);
    const stockStatus = getCoilStockStatus({
      ...coil,
      availableMeters: linearMeters,
      coilCount: rollCount
    });
    const thicknessKey = String(coil?.thickness || '').trim().toLowerCase();
    if (!thicknessKey) return;

    if (!coilsByThickness.has(thicknessKey)) {
      coilsByThickness.set(thicknessKey, []);
    }

    coilsByThickness.get(thicknessKey).push({
      thickness: coil.thickness,
      color: String(coil?.color || '').trim(),
      linearMeters,
      rollCount,
      stockStatus
    });
  });

  return coilsByThickness;
};

// Collect unique thickness options defined on the product or its variants
const collectThicknessOptions = (product, variants = []) => {
  const seen = new Map();
  const addThickness = (value) => {
    const trimmed = String(value || '').trim();
    if (!trimmed) return;
    const key = trimmed.toLowerCase();
    if (!seen.has(key)) {
      seen.set(key, trimmed);
    }
  };

  variants.forEach((variant) => addThickness(variant?.thickness));
  addThickness(product?.thickness);

  return Array.from(seen.values());
};

// Find matching coil rows for a product based on thickness options and configured colors
const findMatchingCoils = (thicknessOptions = [], colors = [], coilsByThickness) => {
  const matched = [];
  const normalizedColors = new Set(
    (Array.isArray(colors) ? colors : [])
      .map((color) => String(color || '').trim().toLowerCase())
      .filter(Boolean)
  );

  thicknessOptions.forEach((thickness) => {
    const rows = coilsByThickness.get(thickness.toLowerCase()) || [];
    rows.forEach((row) => {
      if (normalizedColors.size === 0 || normalizedColors.has(row.color.toLowerCase())) {
        matched.push(row);
      }
    });
  });

  return matched;
};

// Derive a single stock status label exclusively from matching raw steel coil inventory
const resolveProductStockStatus = (product, variants = [], matchingCoils = []) => {
  if (product?.isActive === false) {
    return 'Out of Stock';
  }

  if (matchingCoils.length > 0) {
    const totalCoilMeters = matchingCoils.reduce((sum, coil) => sum + coil.linearMeters, 0);
    const totalCoilRolls = matchingCoils.reduce((sum, coil) => sum + coil.rollCount, 0);
    if (totalCoilMeters <= 0) {
      return 'Out of Stock';
    }
    const inStockCoils = matchingCoils.filter((coil) => coil.linearMeters > 0);
    const allInStockAreLow =
      inStockCoils.length > 0 && inStockCoils.every((coil) => coil.stockStatus === 'Low Stock');
    if (allInStockAreLow || totalCoilRolls <= 1) {
      return 'Low Stock';
    }
    return 'Available';
  }

  // Non-coil items without thickness specifications stay available unless all variants are disabled
  const hasThicknessRequirement = Boolean(product?.thickness) || variants.some((v) => Boolean(v?.thickness));
  if (hasThicknessRequirement) {
    return 'Out of Stock';
  }

  if (variants.length > 0 && variants.every((v) => v?.status === 'out_of_stock')) {
    return 'Out of Stock';
  }

  return 'Available';
};

// Convert a Prisma product and its variants into a normalized Logistics catalog item
const mapProductToLogisticRecord = (product, coilsByThickness) => {
  const colors = Array.isArray(product?.colors) ? product.colors : [];
  const variants = (Array.isArray(product?.variants) ? product.variants : []).map((variant) => ({
    id: variant?.id ?? null,
    name: variant?.name || 'Standard',
    thickness: variant?.thickness || null,
    color: variant?.color || null,
    price: Number(variant?.price) || 0,
    sku: variant?.sku || null,
    status: variant?.status || 'available'
  }));

  const thicknessOptions = collectThicknessOptions(product, variants);
  const matchingCoils = findMatchingCoils(thicknessOptions, colors, coilsByThickness);
  const matchingCoilRolls = matchingCoils.reduce((sum, coil) => sum + coil.rollCount, 0);
  const matchingCoilMeters = roundMeters(
    matchingCoils.reduce((sum, coil) => sum + coil.linearMeters, 0)
  );

  return {
    id: product?.id ?? null,
    name: product?.name || 'Roofing Product',
    type: product?.type || 'Roofing',
    unit: product?.unit || 'per meter',
    price: Number(product?.price) || 0,
    originalPrice: product?.originalPrice ?? null,
    discountPercent: Number(product?.discountPercent) || 0,
    imageUrl: product?.imageUrl || null,
    thickness: product?.thickness || null,
    color: product?.color || null,
    colors,
    isPreOrder: Boolean(product?.isPreOrder),
    isActive: Boolean(product?.isActive),
    effectiveWidth: product?.effectiveWidth ?? null,
    nominalWidth: product?.nominalWidth ?? null,
    ribHeight: product?.ribHeight ?? null,
    maxMeters: product?.maxMeters ?? null,
    updatedAt: product?.updatedAt ? new Date(product.updatedAt).toISOString() : null,
    thicknessOptions,
    matchingCoilRolls,
    matchingCoilMeters,
    stockStatus: resolveProductStockStatus(product, variants, matchingCoils),
    variants
  };
};

// Filter normalized product records by optional search text
const matchesProductSearch = (record, search) => {
  const normalizedSearch = String(search || '').trim().toLowerCase();
  if (!normalizedSearch) return true;

  const baseMatches = [record.name, record.type, record.thickness, record.color].some((field) =>
    String(field || '').toLowerCase().includes(normalizedSearch)
  );
  if (baseMatches) return true;

  return (record.variants || []).some((variant) =>
    [variant.name, variant.thickness, variant.sku].some((field) =>
      String(field || '').toLowerCase().includes(normalizedSearch)
    )
  );
};

// Compute summary counts across the matched Logistics products
const buildLogisticProductSummary = (records = []) => {
  let activeProductsCount = 0;
  let inactiveProductsCount = 0;
  let preOrderProductsCount = 0;
  let totalVariantsCount = 0;
  let availableCount = 0;
  let lowStockCount = 0;
  let outOfStockCount = 0;

  records.forEach((record) => {
    if (record.isActive) {
      activeProductsCount += 1;
    } else {
      inactiveProductsCount += 1;
    }

    if (record.isPreOrder) {
      preOrderProductsCount += 1;
    }

    totalVariantsCount += Array.isArray(record.variants) ? record.variants.length : 0;

    if (record.stockStatus === 'Out of Stock') {
      outOfStockCount += 1;
    } else if (record.stockStatus === 'Low Stock') {
      lowStockCount += 1;
    } else {
      availableCount += 1;
    }
  });

  return {
    totalProducts: records.length,
    activeProductsCount,
    inactiveProductsCount,
    preOrderProductsCount,
    totalVariantsCount,
    availableCount,
    lowStockCount,
    outOfStockCount
  };
};

// Load live Logistics product catalog records and coil stock availability from Prisma
const getLogisticProductsOverview = async (filters = {}) => {
  const { type, isActive, search } = filters || {};
  const normalizedType = String(type || '').trim();
  const normalizedIsActive = String(isActive ?? '').trim().toLowerCase();

  const where = {};
  if (normalizedType && normalizedType.toLowerCase() !== 'all') {
    where.type = { equals: normalizedType, mode: 'insensitive' };
  }
  if (normalizedIsActive === 'true' || normalizedIsActive === 'false') {
    where.isActive = normalizedIsActive === 'true';
  }

  const [rawProducts, rawCoils] = await Promise.all([
    prisma.product.findMany({
      where,
      orderBy: { name: 'asc' },
      select: {
        id: true,
        name: true,
        type: true,
        price: true,
        originalPrice: true,
        discountPercent: true,
        unit: true,
        imageUrl: true,
        thickness: true,
        color: true,
        colors: true,
        isPreOrder: true,
        isActive: true,
        effectiveWidth: true,
        nominalWidth: true,
        ribHeight: true,
        maxMeters: true,
        updatedAt: true,
        variants: {
          orderBy: { id: 'asc' },
          select: {
            id: true,
            name: true,
            thickness: true,
            color: true,
            price: true,
            sku: true,
            status: true
          }
        }
      }
    }),
    prisma.coilInventory.findMany({
      select: {
        thickness: true,
        color: true,
        coilCount: true,
        minAlertCount: true,
        availableMeters: true,
        minAlertMeters: true
      }
    })
  ]);

  const coilsByThickness = indexCoilsByThickness(rawCoils);
  const products = rawProducts
    .map((product) => mapProductToLogisticRecord(product, coilsByThickness))
    .filter((record) => matchesProductSearch(record, search));
  const summary = buildLogisticProductSummary(products);

  return {
    summary,
    products
  };
};

module.exports = {
  getLogisticProductsOverview
};
