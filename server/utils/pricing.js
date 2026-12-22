/**
 * Server-side authoritative pricing calculation.
 * Never trusts client-submitted prices or totals.
 */
export function calculateSessionTotals({ seatDetails = [], foodItems = [], coupon = null }) {
  const ticketSubtotal = seatDetails.reduce((sum, s) => sum + Number(s.price || 0), 0);
  const foodSubtotal = foodItems.reduce(
    (sum, item) => sum + Number(item.unitPrice || 0) * Number(item.quantity || 0),
    0
  );

  // Convenience fee: ₹28 per ticket (capped cleanly, 0 if no tickets)
  const convenienceFee = seatDetails.length > 0 ? seatDetails.length * 28 : 0;

  // Tax: 18% GST on convenience fee + 5% GST on food
  const taxAmount = Math.round(convenienceFee * 0.18 + foodSubtotal * 0.05);

  const grossBeforeDiscount = ticketSubtotal + foodSubtotal + convenienceFee + taxAmount;

  let discountAmount = 0;
  let appliedCouponCode = '';

  if (coupon && coupon.active && (!coupon.expiryDate || new Date(coupon.expiryDate) > new Date())) {
    const eligibleSubtotal = ticketSubtotal + foodSubtotal;
    if (eligibleSubtotal >= (coupon.minAmount || 0)) {
      if (coupon.discountType === 'percentage') {
        discountAmount = Math.round((eligibleSubtotal * coupon.discountValue) / 100);
        if (coupon.maxDiscount) {
          discountAmount = Math.min(discountAmount, coupon.maxDiscount);
        }
      } else {
        discountAmount = Math.min(coupon.discountValue, eligibleSubtotal);
      }
      appliedCouponCode = coupon.code;
    }
  }

  const totalAmount = Math.max(0, grossBeforeDiscount - discountAmount);

  return {
    ticketSubtotal,
    foodSubtotal,
    convenienceFee,
    taxAmount,
    discountAmount,
    couponCode: appliedCouponCode,
    totalAmount,
  };
}
