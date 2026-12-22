type Point = { lat: number; lon: number };

function radians(degrees: number) {
  return (degrees * Math.PI) / 180;
}

export function distanceMeters(from: Point, to: Point) {
  const earthRadius = 6_371_000;
  const dLat = radians(to.lat - from.lat);
  const dLon = radians(to.lon - from.lon);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(radians(from.lat)) * Math.cos(radians(to.lat)) * Math.sin(dLon / 2) ** 2;

  // Rounding error at opposite points on Earth can put a just above 1.
  return Math.round(2 * earthRadius * Math.asin(Math.min(1, Math.sqrt(a))));
}

// All money is in paise. The caller supplies rounded metres and validated HH:MM.
export function calculatePrice(cartValue: number, meters: number, orderTime: string) {
  if (meters > 3000) return null;

  const smallOrderSurcharge = Math.max(0, 15_000 - cartValue);
  const extraSteps = Math.ceil(Math.max(0, meters - 500) / 250);
  const deliveryFee = cartValue >= 50_000 ? 0 : 2000 + extraSteps * 500;
  const isNight = orderTime >= "22:00" || orderTime < "06:00";
  const nightFee = isNight ? Math.ceil(deliveryFee / 10) : 0;
  const total = cartValue + smallOrderSurcharge + deliveryFee + nightFee;

  return { cartValue, distanceMeters: meters, smallOrderSurcharge, deliveryFee, nightFee, total };
}
