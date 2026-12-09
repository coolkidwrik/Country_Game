// Turns each country into a ready-to-draw outline for outline mode.
//
//   npm run build:outlines
//
// Source: the 1:10m Natural Earth map from the world-atlas package (more detail than the globe's
// 1:110m map, which matters for small countries). For each country the script:
// 1. Keeps the main landmass plus nearby islands, and drops far-off territories (Hawaii and
//    Alaska for the US, French Guiana for France, the Canaries for Spain, ...). Parts are kept if
//    their coast is within MAX_GAP_DEGREES of a part already kept, starting from the largest.
// 2. Projects it with an equal-area projection centred on the country, so shapes aren't
//    stretched the way a world map stretches countries near the poles.
// 3. Scales it to fit a 200×200 box and simplifies it (Douglas–Peucker: drops points that are
//    within SIMPLIFY_PX of the line through their neighbours; specks under a pixel are dropped),
//    then writes an SVG path with whole-pixel coordinates.
//
// Output: data/outlines.generated.json ({ "KEN": "M…Z" }). Commit it; rerun only when this
// script, data/iso-numeric.json or the world-atlas version changes.
import { readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { geoArea, geoAzimuthalEqualArea, geoCentroid, geoDistance } from "d3-geo";
import { feature } from "topojson-client";

const require = createRequire(import.meta.url);
const root = new URL("..", import.meta.url);
const SIZE = 200;
const PADDING = 6;
const MAX_GAP_DEGREES = 5; // ≈ 550 km
/**
 * Exceptions to that rule:
 * - Malaysia: peninsular Malaysia and Malaysian Borneo are about 5.3° apart; both belong.
 * - Norway: Svalbard chains on through Bear Island (about 3.6° off North Cape) and would shrink
 *   the mainland.
 */
const MAX_GAP_OVERRIDES = { MYS: 7, NOR: 3 };
const SIMPLIFY_PX = 0.35;
const MIN_RING_AREA_PX = 1;

/** Countries the source map has no numeric code for, matched by name instead. */
const BY_NAME = { XKX: "Kosovo", CYN: "N. Cyprus", SOL: "Somaliland" };
/**
 * Outlines that fill less than this share of the box are only specks (atoll nations spread over
 * thousands of kilometres) and are left out of outline mode.
 */
const MIN_FILL = 0.005;

const topology = require("world-atlas/countries-10m.json");
const numeric = JSON.parse(await readFile(new URL("data/iso-numeric.json", root), "utf8"));
const features = feature(topology, topology.objects.countries).features;

/**
 * The polygons of a geometry, with any ring wound the wrong way round fixed. d3 reads a reversed
 * ring as "the whole world except this shape" (an area over half the sphere), which would shrink
 * the country to a dot when it is fitted to the box. A few source shapes (e.g. the Maldives) have
 * such rings.
 */
function polygonsOf(geometry) {
  const polygons = geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates;
  return polygons.map((polygon) =>
    geoArea({ type: "Polygon", coordinates: polygon }) > 2 * Math.PI
      ? polygon.map((ring) => [...ring].reverse())
      : polygon,
  );
}

/** Up to `max` evenly spaced points of a ring, for distance checks. */
function sample(ring, max) {
  const step = Math.max(1, Math.floor(ring.length / max));
  return ring.filter((_, i) => i % step === 0);
}

/** A bounding circle (centre and radius in radians) plus sampled coastline points. */
function describePart(polygon) {
  const shape = { type: "Polygon", coordinates: polygon };
  const centre = geoCentroid(shape);
  const coast = sample(polygon[0], 200);
  const radius = Math.max(...coast.map((p) => geoDistance(centre, p)));
  return { polygon, centre, radius, coast, area: geoArea(shape) };
}

/**
 * Are two parts within `maxGap` radians of each other? The bounding circles rule out most pairs
 * cheaply; for the rest, the closest pair of sampled coastline points decides. (Circles alone
 * are too generous for big, sprawling parts: the lower 48 and Alaska's circles overlap.)
 */
function within(a, b, maxGap) {
  if (geoDistance(a.centre, b.centre) - a.radius - b.radius > maxGap) return false;
  for (const p of a.coast) {
    for (const q of b.coast) if (geoDistance(p, q) <= maxGap) return true;
  }
  return false;
}

/** Keeps the largest part and every part chained to it by gaps of at most `gapDegrees`. */
function nearbyParts(polygons, gapDegrees) {
  const parts = polygons.map(describePart);
  const maxGap = (gapDegrees * Math.PI) / 180;
  const largest = parts.reduce((a, b) => (b.area > a.area ? b : a));
  const kept = [largest];
  let remaining = parts.filter((p) => p !== largest);
  let added = true;
  while (added) {
    added = false;
    remaining = remaining.filter((part) => {
      const close = kept.some((k) => within(k, part, maxGap));
      if (close) {
        kept.push(part);
        added = true;
      }
      return !close;
    });
  }
  return { kept: kept.map((p) => p.polygon), dropped: remaining.length };
}

const round = (n) => Math.round(n * 2) / 2; // half-pixel precision

/**
 * Douglas–Peucker line simplification on a closed ring of projected points. A ring starts and
 * ends at the same point, so it is split at the point farthest from the start and each half is
 * simplified on its own.
 */
function simplify(points, tolerance) {
  if (points.length <= 4) return points;
  const last = points.length - 1;
  let far = 1;
  for (let i = 1; i < last; i++) {
    const d = Math.hypot(points[i][0] - points[0][0], points[i][1] - points[0][1]);
    if (d > Math.hypot(points[far][0] - points[0][0], points[far][1] - points[0][1])) far = i;
  }
  const keep = new Uint8Array(points.length);
  keep[0] = keep[far] = keep[last] = 1;
  const stack = [
    [0, far],
    [far, last],
  ];
  while (stack.length) {
    const [first, last] = stack.pop();
    const [ax, ay] = points[first];
    const [bx, by] = points[last];
    const length = Math.hypot(bx - ax, by - ay) || 1;
    let worst = -1;
    let worstDistance = tolerance;
    for (let i = first + 1; i < last; i++) {
      const [px, py] = points[i];
      const distance = Math.abs((bx - ax) * (ay - py) - (ax - px) * (by - ay)) / length;
      if (distance > worstDistance) {
        worst = i;
        worstDistance = distance;
      }
    }
    if (worst !== -1) {
      keep[worst] = 1;
      stack.push([first, worst], [worst, last]);
    }
  }
  return points.filter((_, i) => keep[i]);
}

function ringArea(points) {
  let sum = 0;
  for (let i = 0; i < points.length; i++) {
    const [x1, y1] = points[i];
    const [x2, y2] = points[(i + 1) % points.length];
    sum += x1 * y2 - x2 * y1;
  }
  return Math.abs(sum) / 2;
}

function toPath(polygons) {
  const shape = { type: "MultiPolygon", coordinates: polygons };
  const [lng, lat] = geoCentroid(shape);
  const projection = geoAzimuthalEqualArea()
    .rotate([-lng, -lat])
    .fitExtent(
      [
        [PADDING, PADDING],
        [SIZE - PADDING, SIZE - PADDING],
      ],
      shape,
    );

  let d = "";
  let filled = 0;
  for (const polygon of polygons) {
    for (const ring of polygon) {
      const projected = ring.map((coordinate) => projection(coordinate)).filter(Boolean);
      if (projected.length < 3 || ringArea(projected) < MIN_RING_AREA_PX) continue;
      const points = simplify(projected, SIMPLIFY_PX).map(([x, y]) => [round(x), round(y)]);
      // Rounding can make neighbouring points identical; skip the repeats.
      const unique = points.filter(
        ([x, y], i) => i === 0 || x !== points[i - 1][0] || y !== points[i - 1][1],
      );
      if (unique.length < 3) continue;
      filled += ringArea(unique);
      d += `M${unique.map(([x, y]) => `${x} ${y}`).join(" ")}Z`;
    }
  }
  // Holes are subtracted twice over here (they're added as rings), which only makes the
  // estimate conservative; it's just used to spot specks.
  return { d, fill: filled / (SIZE * SIZE) };
}

const outlines = {};
for (const [id, code] of Object.entries(numeric)) {
  const match = features.find((f) => f.id === code);
  if (!match) throw new Error(`No shape for ${id} (${code})`);
  outlines[id] = match;
}
for (const [id, name] of Object.entries(BY_NAME)) {
  const match = features.find((f) => f.properties.name === name);
  if (!match) throw new Error(`No shape for ${id} (${name})`);
  outlines[id] = match;
}

const paths = {};
const report = [];
const specks = [];
for (const [id, f] of Object.entries(outlines).sort(([a], [b]) => a.localeCompare(b))) {
  const gap = MAX_GAP_OVERRIDES[id] ?? MAX_GAP_DEGREES;
  const { kept, dropped } = nearbyParts(polygonsOf(f.geometry), gap);
  const { d, fill } = toPath(kept);
  // Shapes with no real outline are left out, so outline mode never asks about them: Vatican
  // City is a 4-point triangle in the source, and atoll nations are scattered specks.
  if (d && fill >= MIN_FILL) paths[id] = d;
  else specks.push(`${id} (${(fill * 100).toFixed(2)}%)`);
  if (dropped) report.push(`${id} -${dropped}`);
}

const json = JSON.stringify(paths);
await writeFile(new URL("data/outlines.generated.json", root), json);
console.log(`${Object.keys(paths).length} outlines, ${(json.length / 1024).toFixed(0)} KB`);
console.log(`No usable outline: ${specks.join(", ") || "none"}`);
console.log(`Far-off parts dropped: ${report.join(", ") || "none"}`);
