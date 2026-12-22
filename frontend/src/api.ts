export type Canteen = { slug: string; name: string; lat: number; lon: number };

export type Quote = {
  id: string;
  canteenSlug: string;
  cartValue: number;
  distanceMeters: number;
  smallOrderSurcharge: number;
  deliveryFee: number;
  nightFee: number;
  total: number;
};

// Express serves the built page and API together. Development uses two ports.
const defaultOrigin = process.env.NODE_ENV === "development" ? "http://localhost:4000" : "";
const base = (process.env.NEXT_PUBLIC_API_URL || defaultOrigin).replace(/\/$/, "");

export async function request<T>(path: string, options?: RequestInit): Promise<T> {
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
