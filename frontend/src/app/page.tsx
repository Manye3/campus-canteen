"use client";

import {
  Bike,
  Bookmark,
  BookOpen,
  ChevronDown,
  ClipboardList,
  Crosshair,
  ReceiptText,
  Star,
  Store,
  X,
} from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { api, type Canteen, isPreview, type Quote } from "../api";
import { toPaise } from "../money";
import { Ratings, SavedLocations } from "../personal";
import { QuoteSummary, RecentQuotes } from "../quotes";

function Header() {
  const guide = useRef<HTMLDialogElement>(null);
  return (
    <header className="bg-white border-b border-line">
      <div className="wrap flex items-center justify-between h-17">
        <div className="flex items-center gap-2.5 font-bold text-[22px] tracking-tight">
          <span className="grid place-items-center bg-brand rounded-xl text-white size-10">
            <Bike size={26} />
          </span>
          <span>
            Campus<span className="text-brand">Bite</span>
          </span>
        </div>
        <button type="button" className="link" onClick={() => guide.current?.showModal()}>
          <BookOpen size={17} /> Fee guide
        </button>
        <dialog ref={guide} className="panel m-auto w-[min(420px,92vw)] backdrop:bg-black/40">
          <div className="row">
            <h2>How fees work</h2>
            <button type="button" aria-label="Close fee guide" onClick={() => guide.current?.close()}>
              <X />
            </button>
          </div>
          <ul className="list-disc pl-5 space-y-3 mt-5 text-sm leading-6">
            <li>
              Delivery is available within 3,000 m of the canteen, measured in a straight line and
              rounded to the nearest metre.
            </li>
            <li>Orders below ₹150 are topped up to ₹150.</li>
            <li>
              Delivery costs ₹20 for the first 500 m, then ₹5 for each additional 250 m or part of it.
            </li>
            <li>From 22:00 to 05:59, the night fee is 10% of delivery, rounded up to a paisa.</li>
            <li>At ₹500 or more, delivery and night fees are waived.</li>
          </ul>
        </dialog>
      </div>
    </header>
  );
}

function currentTime() {
  const now = new Date();
  return [now.getHours(), now.getMinutes()].map((n) => String(n).padStart(2, "0")).join(":");
}

export default function Home() {
  const [canteens, setCanteens] = useState<Canteen[]>([]);
  const [loadError, setLoadError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [slug, setSlug] = useState("");
  const [cart, setCart] = useState("");
  const [time, setTime] = useState("");
  const [lat, setLat] = useState("");
  const [lon, setLon] = useState("");
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [lastSaved, setLastSaved] = useState("");
  const [panel, setPanel] = useState<"places" | "ratings" | null>(null);
  const locationRequest = useRef(0);
  const summary = useRef<HTMLElement>(null);

  useEffect(() => {
    setTime(currentTime());
  }, []);

  // biome-ignore lint/correctness/useExhaustiveDependencies: Retry must refetch the same URL.
  useEffect(() => {
    let active = true;
    api
      .listCanteens()
      .then((list) => {
        if (!active) return;
        if (!list.length) throw new Error("No canteens are available.");
        setCanteens(list);
        setSlug(list[0].slug);
      })
      .catch((e) => {
        if (active) setLoadError(e.message);
      });
    return () => {
      active = false;
    };
  }, [attempt]);

  function clearResult() {
    setQuote(null);
    setError("");
  }

  function cancelLocation() {
    locationRequest.current++;
    setLocating(false);
  }

  function loadExample() {
    cancelLocation();
    clearResult();
    setSlug("north-canteen");
    setTime("22:30");
    setCart("120.00");
    setLat("12.98149");
    setLon("77.59460");
  }

  function locate() {
    clearResult();
    if (!navigator.geolocation) {
      setError("Location is unavailable. Enter your coordinates manually.");
      return;
    }
    const id = ++locationRequest.current;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (id !== locationRequest.current) return;
        setLat(String(coords.latitude));
        setLon(String(coords.longitude));
        setLocating(false);
      },
      (e) => {
        if (id !== locationRequest.current) return;
        setLocating(false);
        setError(
          e.code === 1
            ? "Location permission denied. Enter coordinates manually or use the example."
            : "Could not find your location. Enter coordinates manually or use the example.",
        );
      },
      { timeout: 10000 },
    );
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || locating) return;
    clearResult();
    const cartValue = toPaise(cart);
    if (cartValue === null) {
      setError("Enter a non-negative rupee amount with up to two decimal places.");
      return;
    }
    setBusy(true);
    try {
      const result = await api.saveQuote({
        canteenSlug: slug,
        cartValue,
        userLat: Number(lat),
        userLon: Number(lon),
        orderTime: time,
      });
      setQuote(result);
      setLastSaved(result.id);
      if (window.matchMedia("(max-width: 767px)").matches) summary.current?.focus();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not get a quote.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Header />
      <main className="wrap pb-12">
        <div className="hero">
          <h1>Delivery quote</h1>
          <p>Check the cost of delivery from your campus canteen.</p>
          {isPreview && (
            <p className="text-sm">Browser preview · Quotes stay in this tab until you reload.</p>
          )}
        </div>
        <div className="grid items-stretch md:grid-cols-[1.2fr_1fr] gap-6">
          <form className="panel" onSubmit={submit} onChange={clearResult}>
            <div className="row mb-5">
              <h2>
                <ClipboardList />
                Order details
              </h2>
              <button type="button" className="link" disabled={!slug || busy} onClick={loadExample}>
                Load example
              </button>
            </div>
            {loadError && (
              <div role="alert" className="mb-3 text-sm text-red-800">
                {loadError}{" "}
                <button
                  className="underline"
                  type="button"
                  onClick={() => {
                    setLoadError("");
                    setAttempt(attempt + 1);
                  }}
                >
                  Retry
                </button>
              </div>
            )}
            <fieldset className="grid gap-4 min-w-0" disabled={busy}>
              <div>
                <div className="row">
                  <label htmlFor="canteen">Canteen</label>
                  <button
                    type="button"
                    className="link"
                    disabled={!slug}
                    onClick={() => setPanel("ratings")}
                  >
                    <Star size={16} /> Rate &amp; compare
                  </button>
                </div>
                <span className="field">
                  <Store size={18} />
                  <select
                    id="canteen"
                    required
                    disabled={!slug}
                    value={slug}
                    onChange={(e) => setSlug(e.target.value)}
                  >
                    {!slug && (
                      <option value="">{loadError ? "Unavailable" : "Loading canteens…"}</option>
                    )}
                    {canteens.map((c) => (
                      <option key={c.slug} value={c.slug}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <ChevronDown size={17} className="end" />
                </span>
              </div>
              <div className="pair">
                <label>
                  Cart value
                  <span className="field">
                    <span className="currency">₹</span>
                    <input
                      required
                      inputMode="decimal"
                      placeholder="0.00"
                      value={cart}
                      onChange={(e) => setCart(e.target.value)}
                    />
                  </span>
                </label>
                <label>
                  Order time
                  <input type="time" required value={time} onChange={(e) => setTime(e.target.value)} />
                </label>
              </div>
              <h3 className="border-t border-line pt-4">Delivery location</h3>
              <div className="pair">
                <label>
                  Latitude
                  <input
                    type="number"
                    step="any"
                    min="-90"
                    max="90"
                    required
                    placeholder="12.97160"
                    value={lat}
                    onChange={(e) => {
                      cancelLocation();
                      setLat(e.target.value);
                    }}
                  />
                </label>
                <label>
                  Longitude
                  <input
                    type="number"
                    step="any"
                    min="-180"
                    max="180"
                    required
                    placeholder="77.59460"
                    value={lon}
                    onChange={(e) => {
                      cancelLocation();
                      setLon(e.target.value);
                    }}
                  />
                </label>
              </div>
              <div className="row flex-wrap gap-x-2">
                <button
                  type="button"
                  className="link"
                  onClick={() => {
                    cancelLocation();
                    setPanel("places");
                  }}
                >
                  <Bookmark size={16} /> Saved locations
                </button>
                <button type="button" className="link" onClick={locate} disabled={locating}>
                  <Crosshair size={16} />
                  {locating ? "Locating…" : "Use my location"}
                </button>
              </div>
              {error && (
                <p role="alert" className="bg-red-50 rounded-lg p-3 text-sm text-red-800">
                  {error}
                  {error === "Out of delivery range" &&
                    ". Choose a location within 3 km of the canteen."}
                </p>
              )}
              <button type="submit" disabled={!slug || locating || busy} className="primary">
                <ReceiptText size={19} />
                {busy ? "Calculating…" : "Get delivery quote"}
              </button>
            </fieldset>
          </form>
          <section className="summary" tabIndex={-1} ref={summary} aria-label="Quote summary">
            <QuoteSummary quote={quote} busy={busy} />
          </section>
        </div>
        <RecentQuotes canteens={canteens} lastSaved={lastSaved} />
        {panel === "places" && (
          <SavedLocations
            lat={lat}
            lon={lon}
            onClose={() => setPanel(null)}
            onUse={(place) => {
              setLat(String(place.lat));
              setLon(String(place.lon));
              clearResult();
              setPanel(null);
            }}
          />
        )}
        {panel === "ratings" && (
          <Ratings
            canteens={canteens}
            onClose={() => setPanel(null)}
            onUse={(next) => {
              if (next !== slug) clearResult();
              setSlug(next);
              setPanel(null);
            }}
          />
        )}
      </main>
    </>
  );
}
