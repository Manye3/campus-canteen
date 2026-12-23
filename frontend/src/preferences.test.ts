import { expect, it } from "vitest";
import { leaders, validPlace, validRating } from "./preferences";

const north = { slug: "north-canteen", Quality: 5, Taste: 3, Service: 4 };
const lake = { slug: "lake-cafe", Quality: 4, Taste: 5, Service: 4 };
const owl = { slug: "night-owl", Quality: 5, Taste: 0, Service: 5 };

it("accepts named places with finite coordinates including zero and the bounds", () => {
  expect(validPlace({ name: "Hall", lat: 0, lon: 0 })).toBe(true);
  expect(validPlace({ name: "Gate", lat: -90, lon: 180 })).toBe(true);
  expect(validPlace({ name: " ", lat: 12, lon: 77 })).toBe(false);
  expect(validPlace({ name: "Lab", lat: 91, lon: 77 })).toBe(false);
  expect(validPlace({ name: "Lab", lat: 12, lon: -181 })).toBe(false);
  expect(validPlace({ name: "Lab", lat: NaN, lon: 77 })).toBe(false);
});

it("rejects invalid stored scores", () => {
  expect(validRating(north)).toBe(true);
  for (const Taste of [-1, 1.2, 6, NaN]) expect(validRating({ ...north, Taste })).toBe(false);
});

it("waits for two ratings in the same category", () => {
  expect(leaders([], "Quality")).toEqual([]);
  expect(leaders([north, owl], "Taste")).toEqual([]);
  expect(leaders([north, owl], "Overall")).toEqual([]);
});

it("includes all tied leaders and keeps the categories independent", () => {
  const ratings = [north, lake, owl];
  expect(leaders(ratings, "Quality")).toEqual([north.slug, owl.slug]);
  expect(leaders(ratings, "Taste")).toEqual([lake.slug]);
  expect(leaders(ratings, "Service")).toEqual([owl.slug]);
});

it("compares only complete ratings for the overall result with equal weight", () => {
  expect(leaders([north, lake, owl], "Overall")).toEqual([lake.slug]);
  expect(leaders([north, { ...lake, Service: 3 }], "Overall")).toEqual([north.slug, lake.slug]);
});
