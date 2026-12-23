import { Bookmark, ChevronDown, Star, Trash2, X } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import type { Canteen } from "./api";
import {
  categories,
  leaders,
  validPlace,
  validRating,
  type Category,
  type Place,
} from "./preferences";

// These dialogs only mount when opened. Re-read the browser's copy on each open.
function useSavedList<T>(key: string, valid: (item: T) => boolean) {
  const [items, setItems] = useState<T[]>(() => {
    try {
      const stored = JSON.parse(localStorage.getItem(key) ?? "[]");
      return Array.isArray(stored) ? stored.filter(valid) : [];
    } catch {
      return [];
    }
  });
  const [error, setError] = useState("");

  function save(next: T[]) {
    try {
      if (next.length) localStorage.setItem(key, JSON.stringify(next));
      else localStorage.removeItem(key);
      setItems(next);
      setError("");
      return true;
    } catch {
      setError("Unable to save changes. Please allow storage for this site.");
      return false;
    }
  }
  return { items, save, error };
}

type PanelProps = { onClose: () => void };

function Panel({ onClose, title, children }: PanelProps & { title: ReactNode; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-labelledby="panel-title"
      className="panel m-auto w-[min(480px,94vw)] max-h-[90dvh] text-inherit backdrop:bg-black/40"
    >
      <div className="row">
        <h2 id="panel-title">{title}</h2>
        <button type="button" aria-label="Close" className="p-1" onClick={() => ref.current?.close()}>
          <X size={21} />
        </button>
      </div>
      {children}
    </dialog>
  );
}

type PlaceProps = PanelProps & { lat: string; lon: string; onUse: (place: Place) => void };

export function SavedLocations({ lat, lon, onUse, onClose }: PlaceProps) {
  const { items, save, error } = useSavedList("campusbite.places", validPlace);
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const point = { lat: Number(lat), lon: Number(lon) };
  const canSave = lat.trim() && lon.trim() && validPlace({ name: "Current", ...point });

  function add(event: FormEvent) {
    event.preventDefault();
    const place = { name: name.trim(), ...point };
    if (!canSave || !validPlace(place)) return;
    if (items.some((item) => item.name.toLowerCase() === place.name.toLowerCase())) {
      setMessage("This name is already saved. Choose another name.");
      return;
    }
    if (save([...items, place])) {
      setName("");
      setMessage(`${place.name} saved.`);
    }
  }

  return (
    <Panel
      title={
        <>
          <Bookmark />
          Saved locations
        </>
      }
      onClose={onClose}
    >
      <p className="mt-2 text-sm text-muted">
        Names and coordinates are saved only in this browser. Anyone using it can see them.
      </p>
      <ul className="my-4">
        {items.map((item) => (
          <li key={item.name} className="row gap-2 border-t border-line py-2">
            <button
              type="button"
              className="text-left flex-1 min-w-0 py-1"
              onClick={() => onUse(item)}
              aria-label={`Use ${item.name}`}
            >
              <span className="block font-semibold text-brand wrap-anywhere">{item.name}</span>
              <span className="block text-sm text-muted wrap-anywhere">
                {item.lat}, {item.lon}
              </span>
            </button>
            <button
              type="button"
              className="p-3 text-muted hover:text-red-800"
              aria-label={`Remove ${item.name}`}
              onClick={() => {
                if (save(items.filter((p) => p !== item))) setMessage(`${item.name} removed.`);
              }}
            >
              <Trash2 size={18} />
            </button>
          </li>
        ))}
      </ul>
      {canSave ? (
        <form onSubmit={add} className="border-t border-line pt-4">
          <h3>Save current coordinates</h3>
          <p className="text-sm text-muted mb-3 wrap-anywhere">
            {lat}, {lon}
          </p>
          <label>
            Location name
            <input
              placeholder="e.g. Library"
              required
              maxLength={40}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setMessage("");
              }}
            />
          </label>
          <button type="submit" className="primary w-full mt-3!" disabled={!name.trim()}>
            Save location
          </button>
        </form>
      ) : (
        <p className="rounded-lg bg-emerald-50 p-3 text-sm">
          To save a place, first enter valid coordinates on the order form or choose “Use my location”.
        </p>
      )}
      <p aria-live="polite" className="text-sm mt-2 wrap-anywhere">
        {error || message}
      </p>
    </Panel>
  );
}

type RatingProps = PanelProps & { canteens: Canteen[]; onUse: (slug: string) => void };

export function Ratings({ canteens, onUse, onClose }: RatingProps) {
  const { items, save, error } = useSavedList("campusbite.ratings", validRating);
  const rows = canteens.map(
    ({ slug }) => items.find((item) => item.slug === slug) ?? { slug, Quality: 0, Taste: 0, Service: 0 },
  );
  const picks = (["Overall", ...categories] as const)
    .map((category) => {
      const ids = leaders(rows, category);
      return { category, names: canteens.filter((c) => ids.includes(c.slug)).map((c) => c.name) };
    })
    .filter((p) => p.names.length > 0);

  function rate(slug: string, category: Category, score: number) {
    const next = rows.map((row) => (row.slug === slug ? { ...row, [category]: score } : row));
    save(next.filter((row) => categories.some((key) => row[key] > 0)));
  }

  return (
    <Panel
      title={
        <>
          <Star />
          My canteen ratings
        </>
      }
      onClose={onClose}
    >
      <p className="text-sm text-muted mt-2">
        Rate each shop from 1 to 5. Your scores stay in this browser. Choose “–” to clear a score.
      </p>
      {canteens.map(({ name, slug }, i) => (
        <section key={slug} className="border-t border-line mt-3 pt-2">
          <div className="row gap-2">
            <h3>{name}</h3>
            <button
              type="button"
              className="link"
              aria-label={`Choose ${name}`}
              onClick={() => onUse(slug)}
            >
              Choose
            </button>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {categories.map((key) => (
              <label key={key} className="text-muted">
                {key}
                <span className="field score">
                  <select
                    aria-label={`${name} ${key}`}
                    value={rows[i][key]}
                    onChange={(e) => rate(slug, key, Number(e.target.value))}
                  >
                    <option value={0}>–</option>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                  <ChevronDown size={16} className="end" />
                </span>
              </label>
            ))}
          </div>
        </section>
      ))}
      {error && (
        <p role="alert" className="text-sm text-red-800 mt-3">
          {error}
        </p>
      )}
      <div aria-live="polite" className="mt-4 bg-emerald-50 p-3 rounded-xl text-sm">
        <h3 className="text-brand">Your top picks</h3>
        <dl>
          {picks.map(({ category, names }) => (
            <div className="row gap-3 mt-1" key={category}>
              <dt>
                {category}
                {names.length > 1 && " (tie)"}
              </dt>
              <dd className="text-right font-semibold">{names.join(" · ")}</dd>
            </div>
          ))}
        </dl>
        <p className="text-muted mt-1">
          {picks.length
            ? "Overall uses all three scores equally for fully rated shops."
            : "Rate at least two shops in the same category to compare them."}
        </p>
      </div>
    </Panel>
  );
}
