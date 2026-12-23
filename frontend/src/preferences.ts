export type Place = { name: string; lat: number; lon: number };

export function validPlace(place: Place) {
  return (
    typeof place?.name === "string" &&
    !!place.name.trim() &&
    place.name.length <= 40 &&
    Number.isFinite(place.lat) &&
    Math.abs(place.lat) <= 90 &&
    Number.isFinite(place.lon) &&
    Math.abs(place.lon) <= 180
  );
}

export const categories = ["Quality", "Taste", "Service"] as const;
export type Category = (typeof categories)[number];
export type Rating = { slug: string } & Record<Category, number>;

export function validRating(rating: Rating) {
  return (
    typeof rating?.slug === "string" &&
    categories.every((key) => Number.isInteger(rating[key]) && rating[key] >= 0 && rating[key] <= 5)
  );
}

// Zero means unrated. Compare totals instead of rounded averages to preserve ties.
export function leaders(ratings: Rating[], category: Category | "Overall") {
  function score(rating: Rating) {
    if (category !== "Overall") return rating[category];
    if (categories.some((key) => !rating[key])) return 0;
    return rating.Quality + rating.Taste + rating.Service;
  }

  const rated = ratings.filter((r) => score(r) > 0);
  if (rated.length < 2) return [];
  const best = Math.max(...rated.map(score));
  return rated.filter((r) => score(r) === best).map((r) => r.slug);
}
