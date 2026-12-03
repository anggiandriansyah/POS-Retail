export interface PriceShieldResult {
  currentMarginPercent: number;
  isEroded: boolean;
  rawTargetPrice: number;
  suggestedPrice: number;
  newMarginPercent: number;
  roundingStep: number;
}

/**
 * ALPHOS PriceShield (Epik 10):
 * Detects margin erosion when supplier cost (buyPrice) rises and suggests a
 * clean Indonesian Rupiah change-friendly selling price rounded up to Rp 500 or Rp 1.000.
 */
export function evaluatePriceShield(
  buyPrice: number,
  sellPrice: number,
  minMarginPercent = 15,
  roundingStep = 500
): PriceShieldResult {
  const safeBuy = Math.max(0, Number(buyPrice) || 0);
  const safeSell = Math.max(0, Number(sellPrice) || 0);
  const safeMinMargin = Math.min(80, Math.max(1, Number(minMarginPercent) || 15));
  const safeStep = roundingStep === 1000 ? 1000 : 500;

  const currentMarginPercent =
    safeSell > 0 ? ((safeSell - safeBuy) / safeSell) * 100 : safeBuy > 0 ? -100 : 0;

  const rawTargetPrice = safeBuy > 0 ? safeBuy / (1 - safeMinMargin / 100) : safeSell;
  const suggestedPrice =
    rawTargetPrice > 0 ? Math.ceil(rawTargetPrice / safeStep) * safeStep : safeSell;
  const newMarginPercent =
    suggestedPrice > 0 ? ((suggestedPrice - safeBuy) / suggestedPrice) * 100 : 0;

  return {
    currentMarginPercent,
    isEroded: safeBuy > 0 && currentMarginPercent < safeMinMargin,
    rawTargetPrice: Math.round(rawTargetPrice),
    suggestedPrice,
    newMarginPercent,
    roundingStep: safeStep,
  };
}
