import { ROOFING_COLORS } from '../../constants/roofingSpecs';
import { buildProductOptions, getDefaultOption } from '../../pages/customer/buildProductOptions';

export const DEFAULT_SWATCH_NAMES = ROOFING_COLORS.slice(0, 5).map((c) => c.name);

export const formatCategoryAndSpec = (product) => {
  const category = product?.type || 'Steel Profile';
  const effMm = product?.effectiveWidth ? Math.round(Number(product.effectiveWidth) * 1000) : null;
  const ribMm = product?.ribHeight ? Math.round(Number(product.ribHeight)) : null;

  if (effMm && ribMm) return `${category} · ${effMm}mm width · ${ribMm}mm crest`;
  if (effMm) return `${category} · ${effMm}mm effective width`;
  return category;
};

export const formatCleanUnitLabel = (rawUnit, productUnit) => {
  const source = String(productUnit || rawUnit || 'meter').toLowerCase();
  if (source.includes('meter')) return '/ meter';
  if (source.includes('piece') || source.includes('pc')) return '/ piece';
  if (source.includes('box')) return '/ box';
  return `/ ${String(productUnit || rawUnit || 'pc').replace(/^per\s+/i, '')}`;
};

export const deriveProductCardPricing = (product) => {
  const options = buildProductOptions(product);
  const defaultOpt = getDefaultOption(options);
  const discountPct = defaultOpt?.discountPercent ?? product?.discountPercent ?? 30;
  const displayPrice = defaultOpt ? defaultOpt.price : product?.price;
  const displayOrigPrice =
    discountPct > 0
      ? defaultOpt
        ? defaultOpt.originalPrice || Math.round((defaultOpt.price / (1 - discountPct / 100)) * 100) / 100
        : product?.originalPrice || Math.round(((product?.price || 0) / (1 - discountPct / 100)) * 100) / 100
      : displayPrice;

  const hasDiscount = discountPct > 0 && displayOrigPrice > displayPrice;
  const unitLabel = formatCleanUnitLabel(defaultOpt?.name, product?.unit);
  const thicknessNote = defaultOpt?.thickness || product?.thickness || '';

  return {
    discountPct,
    displayPrice,
    displayOrigPrice,
    hasDiscount,
    unitLabel,
    thicknessNote,
  };
};
