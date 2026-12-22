import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import cors from "cors";
import express, { type ErrorRequestHandler } from "express";
import { z } from "zod";
import { canteens } from "./canteens.js";
import { calculatePrice, distanceMeters } from "./pricing.js";

const slug = z.string().trim().min(1).max(80);
const quoteInput = z.object({
  canteenSlug: slug,
  cartValue: z.int().nonnegative(),
  userLat: z.number().min(-90).max(90),
  userLon: z.number().min(-180).max(180),
  orderTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Expected HH:MM in 24-hour time"),
});

type Quote = NonNullable<ReturnType<typeof calculatePrice>> & { id: string; canteenSlug: string };
const limit = 20;

export function createApp() {
  const app = express();
  const quotes: Quote[] = [];

  app.disable("x-powered-by");
  app.use(
    cors({ origin: process.env.CLIENT_ORIGIN || "http://localhost:3000", methods: ["GET", "POST"] }),
  );
  app.use(express.json({ limit: "4kb", inflate: false }));

  app.get("/api/canteens", (_req, res) => {
    res.json(canteens);
  });

  app.post("/api/quotes", (req, res) => {
    const input = quoteInput.safeParse(req.body);
    if (!input.success) {
      const issue = input.error.issues[0];
      const field = String(issue.path[0] ?? "body");
      res.status(400).json({ error: `${field}: ${issue.message}` });
      return;
    }

    const { canteenSlug, cartValue, userLat, userLon, orderTime } = input.data;
    const canteen = canteens.find((c) => c.slug === canteenSlug);
    if (!canteen) {
      res.status(404).json({ error: "Unknown canteen" });
      return;
    }

    const meters = distanceMeters(canteen, { lat: userLat, lon: userLon });
    const price = calculatePrice(cartValue, meters, orderTime);
    if (!price) {
      res.status(400).json({ error: "Out of delivery range" });
      return;
    }

    const quote = { id: `q_${randomUUID()}`, canteenSlug, ...price };
    quotes.unshift(quote);
    // Keep 20 per canteen so a busy canteen never evicts another's history.
    const oldest = quotes.filter((q) => q.canteenSlug === canteenSlug)[limit];
    if (oldest) quotes.splice(quotes.indexOf(oldest), 1);

    res.status(201).json(quote);
  });

  app.get("/api/quotes", (req, res) => {
    const filter = slug.optional().safeParse(req.query.canteen);
    if (!filter.success) {
      res.status(400).json({ error: "Provide one non-empty canteen slug" });
      return;
    }
    const name = filter.data;
    if (name && !canteens.some((c) => c.slug === name)) {
      res.status(404).json({ error: "Unknown canteen" });
      return;
    }
    const matches = name ? quotes.filter((q) => q.canteenSlug === name) : quotes;
    res.set("Cache-Control", "no-store").json(matches.slice(0, limit));
  });

  // Serve only the static Next.js export, never the source or environment files.
  app.use(express.static(fileURLToPath(new URL("../../frontend/out/", import.meta.url))));

  app.use((_req, res) => {
    res.status(404).json({ error: "Route not found" });
  });

  const handleError: ErrorRequestHandler = (err, _req, res, _next) => {
    if (err.status === 413) res.status(413).json({ error: "Request body too large" });
    else if (err.status >= 400 && err.status < 500)
      res.status(400).json({ error: "Invalid JSON request" });
    else res.status(500).json({ error: "Could not process the request" });
  };
  app.use(handleError);
  return app;
}
