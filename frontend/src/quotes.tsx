import { ChevronDown, History, Lightbulb, MapPinned, ReceiptText, Truck } from "lucide-react";
import { useEffect, useState } from "react";
import { api, type Canteen, type Quote } from "./api";
import { cartTip } from "./cart-tip";
import { inr } from "./money";

function distance(meters: number) {
  return `${meters.toLocaleString("en-IN")} m`;
}

export function QuoteSummary({ quote, busy }: { quote: Quote | null; busy: boolean }) {
  const tip = quote && cartTip(quote);
  const charges = [
    ["Cart value", quote?.cartValue],
    ["Small order surcharge", quote?.smallOrderSurcharge],
    ["Delivery fee", quote?.deliveryFee],
    ["Night fee", quote?.nightFee],
  ] as const;

  return (
    <>
      <h2>
        <ReceiptText />
        Quote summary
      </h2>
      <div role="status" className="flex flex-col flex-1">
        <p className="text-sm mt-2 text-[#c2ddd4]">
          {busy
            ? "Calculating your quote…"
            : quote
              ? "Quote saved to recent quotes."
              : "Your breakdown will appear here."}
        </p>
        <div className="row distance">
          <span className="flex gap-2 items-center">
            <MapPinned size={18} />
            Distance
          </span>
          <strong>{quote ? distance(quote.distanceMeters) : "—"}</strong>
        </div>
        <dl className="grid gap-4">
          {charges.map(([label, amount]) => (
            <div className="row" key={label}>
              <dt>{label}</dt>
              <dd>{amount === undefined ? "—" : inr(amount)}</dd>
            </div>
          ))}
          <div className="row total">
            <dt>Total</dt>
            <dd>{quote ? inr(quote.total) : "—"}</dd>
          </div>
        </dl>
      </div>
      <div aria-live="polite" className="flex items-center gap-2 text-sm text-[#c2efcc] mt-5">
        {tip ? (
          <>
            <Lightbulb size={19} className="shrink-0" />
            {tip}
          </>
        ) : (
          <>
            <Truck size={18} /> Free delivery on orders of ₹500 or more
          </>
        )}
      </div>
    </>
  );
}

export function RecentQuotes({ canteens, lastSaved }: { canteens: Canteen[]; lastSaved: string }) {
  const [filter, setFilter] = useState("");
  const [quotes, setQuotes] = useState<Quote[] | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  // biome-ignore lint/correctness/useExhaustiveDependencies: A save or retry refreshes the list even if the filter stays the same.
  useEffect(() => {
    if (!canteens.length) return;
    let active = true;
    setQuotes(null);
    setError("");
    api
      .listQuotes(filter)
      .then((data) => {
        if (active) setQuotes(data);
      })
      .catch((e) => {
        if (active) setError(e.message);
      });
    // A slow response from a previous filter must not overwrite the latest result.
    return () => {
      active = false;
    };
  }, [filter, lastSaved, attempt, canteens]);

  return (
    <section className="panel mt-6">
      <div className="row flex-wrap gap-3">
        <h2>
          <History />
          Recent quotes
        </h2>
        <span className="field filter">
          <select
            aria-label="Filter by canteen"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="">All canteens</option>
            {canteens.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
          <ChevronDown size={16} className="end" />
        </span>
      </div>
      {error ? (
        <p role="alert" className="mt-5 text-red-800 text-sm">
          {error}{" "}
          <button type="button" className="underline" onClick={() => setAttempt(attempt + 1)}>
            Retry
          </button>
        </p>
      ) : !quotes?.length ? (
        <p className="text-center text-muted py-6 text-sm">
          {!canteens.length
            ? "Waiting for canteens."
            : !quotes
              ? "Loading quotes…"
              : filter
                ? "No quotes yet for this canteen."
                : "No quotes yet. Get a delivery quote to see it here."}
        </p>
      ) : (
        <table className="w-full text-left mt-5 text-sm">
          <thead>
            <tr>
              <th>Canteen</th>
              <th className="hidden sm:table-cell">Cart</th>
              <th>Distance</th>
              <th>Total</th>
            </tr>
          </thead>
          <tbody>
            {quotes.map((q) => (
              <tr key={q.id}>
                <td>{canteens.find((c) => c.slug === q.canteenSlug)?.name}</td>
                <td className="hidden sm:table-cell">{inr(q.cartValue)}</td>
                <td>{distance(q.distanceMeters)}</td>
                <td>{inr(q.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
