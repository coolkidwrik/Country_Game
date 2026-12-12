import type { ReactNode } from "react";

/** A clickable place on the globe: a country outline or a marker for a small country. */
export type GlobeCountry = {
  /** ISO 3166-1 alpha-3 id (see scripts/build-world-topology.mjs). */
  id: string;
  /** Name from the map data. Consumers usually show their own name for the id. */
  name: string;
};

export type LatLng = { lat: number; lng: number };

/**
 * Where the camera should fly. Pass a new object each time you want it to move, even to the
 * same place (the globe reacts to the object changing, not to its contents).
 */
export type GlobeFocus =
  | (({ id: string } | LatLng) & {
      /** Camera distance from the centre. Defaults to the current distance. */
      distance?: number;
    })
  /** Zoom smoothly back to the starting distance (fitted to the screen) without turning. */
  | { zoom: "default" };

export type GlobeTheme = {
  background: string;
  ocean: string;
  oceanOpacity: number;
  land: string;
  border: string;
  hoverLighten: number;
};

export type InteractiveGlobeProps = {
  /** Fill colour per country id. Countries not listed use `theme.land`. */
  countryColors?: Readonly<Record<string, string>>;
  /** Called when a country or marker is clicked or tapped (drags are ignored). */
  onCountryClick?: (country: GlobeCountry) => void;
  /** When false, countries can't be clicked or hovered. The globe can still be rotated. */
  interactive?: boolean;
  /** Fly the camera to a country or a coordinate. */
  focus?: GlobeFocus | null;
  /** Where the camera starts. */
  initialView?: LatLng & { distance?: number };
  showBorders?: boolean;
  /**
   * Pairs of countries whose shared border isn't drawn, so they read as one shape (spot the
   * merge). Coastlines and other borders are unaffected.
   */
  hiddenBorders?: readonly (readonly [string, string])[];
  /** Lighten countries under the pointer. */
  hoverHighlight?: boolean;
  autoRotate?: boolean;
  /** Pointer movement in px above which a press counts as a drag, not a click. */
  dragThresholdPx?: number;
  starCount?: number;
  theme?: Partial<GlobeTheme>;
  className?: string;
  /** Accessible description of the globe. */
  ariaLabel?: string;
  /**
   * Shown instead of the globe when the browser can't draw it (no WebGL, or creating the 3D
   * context fails). Defaults to nothing.
   */
  fallback?: ReactNode;
  /** Stop drawing frames (e.g. while the globe is hidden). The scene is kept. */
  paused?: boolean;
  /** HTML overlays drawn on top of the globe (HUDs, legends, ...). */
  children?: ReactNode;
};
