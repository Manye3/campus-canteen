import type { Quote } from "./api";
import { inr } from "./money";

export function cartTip(quote: Quote) {
  if (quote.smallOrderSurcharge > 0) {
    return `Add ${inr(quote.smallOrderSurcharge)} of food instead of paying the surcharge. Your total stays the same.`;
  }

  const extraFood = 50_000 - quote.cartValue;
  if (extraFood <= 0) return "You qualify for free delivery and no night fee.";

  // The extra items cost money too. Only suggest them if the final bill won't go up.
  const savings = quote.deliveryFee + quote.nightFee - extraFood;
  if (savings < 0) return null;
  const benefit = savings === 0 ? "at the same total" : `and save ${inr(savings)} overall`;
  return `Add ${inr(extraFood)} for free delivery ${benefit}.`;
}
