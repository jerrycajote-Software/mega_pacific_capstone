// Compute BIR 12% VAT-inclusive breakdown from a total peso amount
export const computeVatInclusiveBreakdown = (totalAmount) => {
  const safeTotal = Math.round((Number(totalAmount) || 0) * 100) / 100;
  const vatAmount = Math.round(safeTotal * (0.12 / 1.12) * 100) / 100;
  const vatableSales = Math.round((safeTotal - vatAmount) * 100) / 100;

  return {
    totalAmount: safeTotal,
    vatableSales,
    vatAmount,
    vatRatePercent: 12,
  };
};
