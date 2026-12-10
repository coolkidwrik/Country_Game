import type { CountryId } from "@/lib/game/types";
import outlinePaths from "./outlines.generated.json";

/**
 * Country outlines for outline mode, built by `npm run build:outlines` (see that script for how
 * far-off territories are dropped). Each is an SVG path in a 200×200 box.
 *
 * This file is deliberately not re-exported from data/index.ts: the outlines are about 560 KB,
 * so only the outline mode page should load them.
 *
 * Countries with no usable outline (Vatican City, and atoll nations that are only scattered
 * specks at this size) aren't in the file, so outline mode never asks about them.
 */
const paths: Readonly<Record<string, string>> = outlinePaths;

export const OUTLINE_SIZE = 200;

export function getOutlinePath(id: CountryId): string | undefined {
  return paths[id];
}

export function hasOutline(id: CountryId): boolean {
  return id in paths;
}
