import { describe, expect, it } from "vitest";
import { calculatePrice, distanceMeters } from "../src/pricing.js";

describe("delivery quote", () => {
  it("reproduces the North Canteen example from coordinates", () => {
    const meters = distanceMeters({ lat: 12.9716, lon: 77.5946 }, { lat: 12.98149, lon: 77.5946 });
    expect(calculatePrice(12_000, meters, "22:30")).toEqual({
      cartValue: 12_000,
      distanceMeters: 1100,
      smallOrderSurcharge: 3000,
      deliveryFee: 3500,
      nightFee: 350,
      total: 18_850,
    });
  });

  it("uses latitude when measuring east-west distances", () => {
    expect(distanceMeters({ lat: 60, lon: 0 }, { lat: 60, lon: 1 })).toBe(55_597);
  });

  it.each([
    [0, 2000],
    [500, 2000],
    [501, 2500],
    [750, 2500],
    [751, 3000],
    [3000, 7000],
  ])("charges for each started step at %i m", (meters, expected) => {
    expect(calculatePrice(20_000, meters, "12:00")?.deliveryFee).toBe(expected);
  });

  it.each([12_000, 50_000])("rejects 3001 m even for a cart of %i paise", (cart) => {
    expect(calculatePrice(cart, 3001, "23:00")).toBeNull();
  });

  it.each([
    [0, 15_000],
    [14_999, 1],
    [15_000, 0],
    [15_001, 0],
  ])("tops up a cart of %i paise only below the minimum", (cart, fee) => {
    expect(calculatePrice(cart, 500, "12:00")?.smallOrderSurcharge).toBe(fee);
  });

  it.each(["21:59", "06:00"])("charges no night fee at %s", (time) => {
    expect(calculatePrice(20_000, 501, time)?.nightFee).toBe(0);
  });

  it.each(["22:00", "00:00", "05:59"])("charges 10 percent at %s", (time) => {
    expect(calculatePrice(20_000, 501, time)?.nightFee).toBe(250);
  });

  it("waives both fees starting at exactly 500 rupees", () => {
    expect(calculatePrice(49_999, 500, "23:00")?.total).toBe(52_199);
    expect(calculatePrice(50_000, 500, "23:00")).toMatchObject({
      deliveryFee: 0,
      nightFee: 0,
      total: 50_000,
    });
  });
});
