import { expect, it } from "vitest";
import { inr, toPaise } from "./money";

it("reads whole rupees and one or two fractional digits exactly", () => {
  expect(["0", "120", "120.5", "1.15", "0.01"].map(toPaise)).toEqual([0, 12000, 12050, 115, 1]);
});

it("rejects invalid or unsafe amounts instead of rounding them", () => {
  for (const amount of ["", "-1", "0.001", "1e3", "2.", "100000000000000"]) {
    expect(toPaise(amount)).toBeNull();
  }
});

it("formats paise with two decimal places and Indian digit grouping", () => {
  expect(inr(18850)).toBe("₹188.50");
  expect(inr(0)).toBe("₹0.00");
  expect(inr(12345678)).toBe("₹1,23,456.78");
});
