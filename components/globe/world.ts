import type { MultiPolygon, Polygon } from "geojson";
import { feature } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import { ISLAND_NATIONS, MICRO_STATES } from "./constants";
import worldTopology from "./data/world.topo.json";
import { anchorFor } from "./geo";
import type { GlobeCountry, LatLng } from "./types";

type CountryProperties = { name: string };

const topology = worldTopology as unknown as Topology<{
  countries: GeometryCollection<CountryProperties>;
}>;

export type WorldFeature = GlobeCountry & { geometry: Polygon | MultiPolygon };

/** Country outlines decoded from the bundled TopoJSON. */
export const WORLD_FEATURES: readonly WorldFeature[] = feature(
  topology,
  topology.objects.countries,
).features.map((f) => ({
  id: String(f.id),
  name: f.properties.name,
  geometry: f.geometry as Polygon | MultiPolygon,
}));

const anchors = new Map<string, LatLng>();
const names = new Map<string, string>();

for (const f of WORLD_FEATURES) {
  anchors.set(f.id, anchorFor(f.geometry));
  names.set(f.id, f.name);
}
for (const [id, marker] of Object.entries({ ...MICRO_STATES, ...ISLAND_NATIONS })) {
  anchors.set(id, { lat: marker.lat, lng: marker.lng });
  names.set(id, marker.name);
}

/** Every id the globe can draw (outlines and markers). */
export const GLOBE_COUNTRY_IDS: ReadonlySet<string> = new Set(anchors.keys());

/** A good point to look at for a country, or undefined for an unknown id. */
export function getCountryAnchor(id: string): LatLng | undefined {
  return anchors.get(id);
}

/** The map data's name for an id, e.g. for "you clicked …" messages. */
export function getGlobeCountryName(id: string): string | undefined {
  return names.get(id);
}
