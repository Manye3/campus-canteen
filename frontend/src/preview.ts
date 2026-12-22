// Only used in the static GitHub Pages build, which has no Node server.
import { canteens } from "../../backend/src/canteens";
import { createHistory } from "../../backend/src/history";
import { calculatePrice, distanceMeters } from "../../backend/src/pricing";
import type { QuoteInput } from "./api";

const history = createHistory();

export const preview = {
  async listCanteens() {
    return canteens;
  },
  async listQuotes(slug: string) {
    return history.recent(slug);
  },
  async saveQuote(input: QuoteInput) {
    const { canteenSlug, cartValue, userLat, userLon, orderTime } = input;
    const canteen = canteens.find((c) => c.slug === canteenSlug);
    if (!canteen) throw new Error("Unknown canteen");
    const meters = distanceMeters(canteen, { lat: userLat, lon: userLon });
    const price = calculatePrice(cartValue, meters, orderTime);
    if (!price) throw new Error("Out of delivery range");
    const quote = { id: crypto.randomUUID(), canteenSlug, ...price };
    history.save(quote);
    return quote;
  },
};
