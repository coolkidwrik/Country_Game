import { geoDistance, geoInterpolate } from "d3-geo";
import type { LatLng } from "@/components/globe/types";
import { getCountryAnchor } from "@/components/globe/world";
import { COUNTRIES, getCountry } from "@/data";
import type { Continent, CountryId } from "@/lib/game/types";

type LngLat = [number, number];

/** The pair must be within this angle of the view's centre to be comfortably visible. */
const MAX_OFFSET = (40 * Math.PI) / 180;
const toRadians = Math.PI / 180;

/** The average direction of a set of points on the sphere (their "centre of mass"). */
function sphericalMean(points: readonly LngLat[]): LngLat {
  let x = 0;
  let y = 0;
  let z = 0;
  for (const [lng, lat] of points) {
    x += Math.cos(lat * toRadians) * Math.cos(lng * toRadians);
    y += Math.cos(lat * toRadians) * Math.sin(lng * toRadians);
    z += Math.sin(lat * toRadians);
  }
  return [Math.atan2(y, x) / toRadians, Math.atan2(z, Math.hypot(x, y)) / toRadians];
}

type ContinentView = { centre: LngLat; distance: number };
const views = new Map<Continent, ContinentView>();

/**
 * Where to look to see a whole continent: the average of its countries' anchor points, and a
 * camera distance that grows with how spread out the countries are (Europe closer, Asia
 * further away). Cached, since it only depends on static data.
 */
export function continentView(continent: Continent): ContinentView {
  const cached = views.get(continent);
  if (cached) return cached;

  const points = COUNTRIES.filter((c) => c.continent === continent)
    .map((c) => getCountryAnchor(c.id))
    .filter((a) => a !== undefined)
    .map((a): LngLat => [a.lng, a.lat]);
  const centre = sphericalMean(points);
  // How far most countries are from the centre (80th percentile, so one outlier like Russia's
  // Siberian anchor doesn't push the camera out).
  const spreads = points.map((p) => geoDistance(centre, p)).sort((a, b) => a - b);
  const spread = spreads[Math.floor(spreads.length * 0.8)] ?? 0;
  const view = { centre, distance: Math.min(3.2, Math.max(2.2, 1.6 + spread * 2.4)) };
  views.set(continent, view);
  return view;
}

/**
 * The camera view for a merge round: the centre of the first country's continent, so the view
 * gives nothing away about where the pair is. If that would leave the pair near the edge of the
 * globe (big continents, i.e. Asia), the view is moved towards the pair just enough to bring it
 * within MAX_OFFSET of the centre.
 */
export function mergeView(a: CountryId, b: CountryId): (LatLng & { distance: number }) | null {
  const country = getCountry(a);
  const from = getCountryAnchor(a);
  const to = getCountryAnchor(b);
  if (!country || !from || !to) return null;

  const pair = geoInterpolate([from.lng, from.lat], [to.lng, to.lat])(0.5) as LngLat;
  const { centre, distance } = continentView(country.continent);
  const offset = geoDistance(centre, pair);
  const [lng, lat] =
    offset > MAX_OFFSET
      ? (geoInterpolate(centre, pair)(1 - MAX_OFFSET / offset) as LngLat)
      : centre;
  return { lat, lng, distance };
}
