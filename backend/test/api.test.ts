import request from "supertest";
import { expect, it } from "vitest";
import { createApp } from "../src/app.js";

const valid = {
  canteenSlug: "north-canteen",
  cartValue: 12000,
  userLat: 12.98149,
  userLon: 77.5946,
  orderTime: "22:30",
};

it("lists all canteens and starts with no quotes", async () => {
  const api = request(createApp());
  const { body } = await api.get("/api/canteens").expect(200);
  expect(body).toEqual([
    { slug: "north-canteen", name: "North Canteen", lat: 12.9716, lon: 77.5946 },
    { slug: "lake-cafe", name: "Lake Cafe", lat: 12.9801, lon: 77.6012 },
    { slug: "night-owl", name: "Night Owl Kitchen", lat: 12.9655, lon: 77.588 },
  ]);
  await api.get("/api/quotes").expect(200, []);
});

it("saves exactly the public quote fields and never returns coordinates", async () => {
  const api = request(createApp());
  const { body } = await api.post("/api/quotes").send(valid).expect(201);
  expect(body).toEqual({
    id: expect.any(String),
    canteenSlug: "north-canteen",
    cartValue: 12000,
    distanceMeters: 1100,
    smallOrderSurcharge: 3000,
    deliveryFee: 3500,
    nightFee: 350,
    total: 18850,
  });
  await api.get("/api/quotes").expect(200, [body]);
});

it.each([
  { cartValue: -1 },
  { cartValue: 0.5 },
  { cartValue: "120" },
  { cartValue: null },
  { canteenSlug: "" },
  { userLat: -91 },
  { userLon: 181 },
  { userLat: undefined },
  { orderTime: "24:00" },
  { orderTime: "12:60" },
  { orderTime: "5:30" },
])("rejects invalid fields %j", async (fields) => {
  const api = request(createApp());
  const { body } = await api
    .post("/api/quotes")
    .send({ ...valid, ...fields })
    .expect(400);
  expect(body.error).toBeTruthy();
  await api.get("/api/quotes").expect(200, []);
});

it("rejects malformed and oversized requests without exposing a stack trace", async () => {
  const api = request(createApp());
  await api.post("/api/quotes").type("json").send("{").expect(400, { error: "Invalid JSON request" });
  await api
    .post("/api/quotes")
    .send({ data: "x".repeat(5000) })
    .expect(413);
});

it("does not reflect an arbitrary browser origin in the CORS response", async () => {
  const res = await request(createApp()).get("/api/canteens").set("Origin", "https://other.example");
  expect(res.headers["access-control-allow-origin"]).toBe(
    process.env.CLIENT_ORIGIN || "http://localhost:3000",
  );
});

it("rejects compressed bodies instead of expanding untrusted data", async () => {
  await request(createApp())
    .post("/api/quotes")
    .set("Content-Encoding", "gzip")
    .send(valid)
    .expect(400, { error: "Invalid JSON request" });
});

it("rejects unknown canteens, ambiguous filters and free orders outside the radius", async () => {
  const api = request(createApp());
  await api
    .post("/api/quotes")
    .send({ ...valid, canteenSlug: "absent" })
    .expect(404);
  await api.get("/api/quotes?canteen=absent").expect(404);
  await api.get("/api/quotes?canteen=a&canteen=b").expect(400);
  await api
    .post("/api/quotes")
    .send({ ...valid, userLat: 90, cartValue: 50000 })
    .expect(400, { error: "Out of delivery range" });
  await api.get("/api/quotes").expect(200, []);
});

it("filters before limiting and returns newest first, independent of order time", async () => {
  const api = request(createApp());
  const lake = await api
    .post("/api/quotes")
    .send({ ...valid, canteenSlug: "lake-cafe" })
    .expect(201);
  const saved = [];
  for (let i = 0; i < 22; i++) {
    const result = await api
      .post("/api/quotes")
      .send({ ...valid, cartValue: i, orderTime: "01:00" })
      .expect(201);
    saved.unshift(result.body);
  }
  await api.get("/api/quotes").expect(200, saved.slice(0, 20));
  await api.get("/api/quotes?canteen=north-canteen").expect(200, saved.slice(0, 20));
  await api.get("/api/quotes?canteen=lake-cafe").expect(200, [lake.body]);
  await api.get("/api/quotes?canteen=night-owl").expect(200, []);
});
