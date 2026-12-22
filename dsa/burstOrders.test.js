import { expect, it } from "vitest";
import { firstBurstCustomer } from "./burstOrders.js";

const order = (customerId, time) => ({ customerId, time });

it("has no winner without any orders", () => {
  expect(firstBurstCustomer([], 2, 30)).toBeNull();
});

it("returns the first customer when one order is enough", () => {
  expect(firstBurstCustomer([order("Z", "00:00"), order("A", "00:00")], 1, 1)).toBe("Z");
});

it("excludes an exact boundary across an hour", () => {
  expect(firstBurstCustomer([order("C", "09:58"), order("C", "10:03")], 2, 5)).toBeNull();
});

it("can start a new burst after an old order expires", () => {
  const orders = ["18:00", "18:04", "18:05", "18:08"].map((time) => order("M", time));
  expect(firstBurstCustomer(orders, 3, 5)).toBe("M");
});

it("prefers the first completion even if another customer started earlier", () => {
  const orders = [
    order("X", "14:56"),
    order("Y", "14:57"),
    order("X", "14:58"),
    order("Y", "14:59"),
    order("Y", "15:00"),
    order("X", "15:00"),
  ];
  expect(firstBurstCustomer(orders, 3, 6)).toBe("Y");
});

it("keeps simultaneous orders and removes expired customers independently", () => {
  const orders = [
    order("A", "08:20"),
    order("B", "08:20"),
    order("A", "08:21"),
    order("B", "08:21"),
    order("B", "08:21"),
  ];
  expect(firstBurstCustomer(orders, 2, 1)).toBe("B");
});

it("handles 100,000 orders without combining unrelated customers", () => {
  const orders = Array.from({ length: 100000 }, (_, i) => order(String(i % 101), "23:59"));
  expect(firstBurstCustomer(orders, 1000, 1440)).toBeNull();
});
