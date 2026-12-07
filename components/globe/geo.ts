import { geoArea, geoBounds, geoCentroid, geoContains } from "d3-geo";
import type { Feature, MultiPolygon, Polygon } from "geojson";
import * as THREE from "three";
import { GLOBE_RADIUS } from "./constants";
import type { LatLng } from "./types";

/** Converts latitude/longitude in degrees to a point on a sphere of the given radius. */
export function latLngToVector3(lat: number, lng: number, radius = GLOBE_RADIUS): THREE.Vector3 {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lng + 180) * (Math.PI / 180);
  return new THREE.Vector3(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta),
  );
}

type CountryGeometry = Polygon | MultiPolygon;

/**
 * A point inside a country to aim the camera at. Uses the centre of its largest polygon (so
 * France points at France, not between mainland France and French Guiana). If that centre falls
 * outside the shape (e.g. a crescent-shaped country), it picks the nearest inside point on a grid.
 */
export function anchorFor(geometry: CountryGeometry): LatLng {
  const polygons: Polygon[] =
    geometry.type === "Polygon"
      ? [geometry]
      : geometry.coordinates.map((coordinates) => ({ type: "Polygon", coordinates }));

  let largest = polygons[0] as Polygon;
  let largestArea = -1;
  for (const polygon of polygons) {
    const area = geoArea(polygon);
    if (area > largestArea) {
      largest = polygon;
      largestArea = area;
    }
  }

  const feature: Feature<Polygon> = { type: "Feature", properties: {}, geometry: largest };
  const [lng, lat] = geoCentroid(feature);
  if (geoContains(feature, [lng, lat])) return { lat, lng };

  const [[minLng, minLat], [maxLng, maxLat]] = geoBounds(feature);
  const steps = 24;
  let best: LatLng | null = null;
  let bestDistance = Infinity;
  for (let i = 1; i < steps; i++) {
    for (let j = 1; j < steps; j++) {
      const candidate: [number, number] = [
        minLng + ((maxLng - minLng) * i) / steps,
        minLat + ((maxLat - minLat) * j) / steps,
      ];
      if (!geoContains(feature, candidate)) continue;
      const distance = (candidate[0] - lng) ** 2 + (candidate[1] - lat) ** 2;
      if (distance < bestDistance) {
        bestDistance = distance;
        best = { lng: candidate[0], lat: candidate[1] };
      }
    }
  }
  return best ?? { lat, lng };
}
