import { expect, it } from "vitest";
import { calculatePrice } from "../../backend/src/pricing";
import { cartTip } from "./cart-tip";

function tip(cart: number, time = "12:00") {
  const price = calculatePrice(cart, 1100, time);
  if (!price) throw new Error("Expected an in-range price");
  return cartTip({ ...price, id: "test", canteenSlug: "north-canteen" });
}

it("suggests replacing the surcharge with food, down to the last paisa", () => {
  expect(tip(12000, "22:30")).toContain("₹30.00");
  expect(tip(14999)).toContain("₹0.01");
  expect(tip(15000)).toBeNull();
});

it("deducts the price of extra food from the fees saved", () => {
  expect(tip(48000)).toBe("Add ₹20.00 for free delivery and save ₹15.00 overall.");
  expect(tip(48000, "22:00")).toContain("₹18.50 overall");
});

it("distinguishes breaking even from spending more", () => {
  expect(tip(46500)).toContain("same total");
  expect(tip(46499)).toBeNull();
  expect(tip(46150, "05:59")).toContain("same total");
});

it("never suggests adding more food after delivery becomes free", () => {
  expect(tip(49999)).toContain("Add ₹0.01");
  expect(tip(50000)).toMatch(/^You qualify/);
  expect(tip(60000)).toMatch(/^You qualify/);
});
