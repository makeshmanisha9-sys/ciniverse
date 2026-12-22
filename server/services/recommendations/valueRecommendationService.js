/**
 * valueRecommendationService.js
 * Calculates a 0-100 ValueScore balancing optical ViewScore against ticket price,
 * rewarding comfortable seats without high-tier price markups while penalizing uncomfortably
 * skewed front-corner seats. Never recommends unavailable seats.
 */

export function evaluateBestValue(scoredSeats) {
  const available = scoredSeats.filter((s) => s.available);
  if (available.length === 0) return [];

  const prices = available.map((s) => s.price);
  const minPrice = Math.min(...prices);
  const maxPrice = Math.max(...prices);
  const priceRange = Math.max(1, maxPrice - minPrice);

  const ratioValues = available.map((s) => s.viewScore / Math.max(1, s.price));
  const maxRatio = Math.max(...ratioValues, 0.01);

  const withValue = available.map((s) => {
    const ratio = s.viewScore / Math.max(1, s.price);
    const ratioScore = (ratio / maxRatio) * 100;

    // Affordability savings relative to hall's price band
    const priceSavingsScore = ((maxPrice - s.price) / priceRange) * 100;

    // Comfort threshold penalty: discourage ultra-cheap extreme side/front seats with ViewScore < 60
    const comfortPenalty = s.viewScore < 60 ? (60 - s.viewScore) * 0.9 : 0;

    // Balanced value score (view quality weighted strongly alongside price efficiency)
    const rawValue =
      s.viewScore * 0.45 + ratioScore * 0.35 + priceSavingsScore * 0.20 - comfortPenalty;
    const valueScore = Math.round(Math.max(1, Math.min(100, rawValue)));

    const priceTierNote =
      s.price <= minPrice + priceRange * 0.25
        ? 'entry ticket pricing'
        : 'mid-tier value pricing';

    return {
      ...s,
      valueScore,
      reason: `High value (${valueScore}/100): achieves ${s.viewScore}/100 view comfort at ₹${s.price} (${priceTierNote}).`,
    };
  });

  return withValue
    .sort((a, b) => b.valueScore - a.valueScore || b.viewScore - a.viewScore)
    .slice(0, 6);
}
