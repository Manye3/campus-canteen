import type { Quote } from "../../backend/src/history";
import { preview } from "./preview";

export type { Quote };
export type Canteen = { slug: string; name: string; lat: number; lon: number };

export type QuoteInput = {
  canteenSlug: string;
  cartValue: number;
  userLat: number;
  userLon: number;
  orderTime: string;
};

// Express serves the built page and API together. Development uses two ports.
const defaultOrigin = process.env.NODE_ENV === "development" ? "http://localhost:4000" : "";
const base = (process.env.NEXT_PUBLIC_API_URL || defaultOrigin).replace(/\/$/, "");

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${base}/api/${path}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
      ...options,
    });
  } catch {
    throw new Error("Cannot reach the canteen API. Check your connection and try again.");
  }
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) throw new Error(data?.error || "Request failed. Please try again.");
  return data;
}

export const isPreview = process.env.NEXT_PUBLIC_PREVIEW === "true";
export const api = isPreview
  ? preview
  : {
      listCanteens: () => request<Canteen[]>("canteens"),
      listQuotes(slug: string) {
        const query = slug ? `?canteen=${encodeURIComponent(slug)}` : "";
        return request<Quote[]>(`quotes${query}`);
      },
      saveQuote(input: QuoteInput) {
        return request<Quote>("quotes", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input),
        });
      },
    };
