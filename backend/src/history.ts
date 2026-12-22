import type { calculatePrice } from "./pricing.js";

export type Quote = NonNullable<ReturnType<typeof calculatePrice>> & { id: string; canteenSlug: string };

export function createHistory() {
  const quotes: Quote[] = [];
  const limit = 20;

  function save(quote: Quote) {
    quotes.unshift(quote);
    // Keep 20 per canteen so a busy canteen never evicts another's history.
    const oldest = quotes.filter((q) => q.canteenSlug === quote.canteenSlug)[limit];
    if (oldest) quotes.splice(quotes.indexOf(oldest), 1);
  }

  function recent(slug?: string) {
    const matches = slug ? quotes.filter((q) => q.canteenSlug === slug) : quotes;
    return matches.slice(0, limit);
  }

  return { save, recent };
}
