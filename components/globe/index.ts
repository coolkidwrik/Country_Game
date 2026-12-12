/**
 * Public API of the globe. Import from "@/components/globe" rather than individual files so the
 * internals can change freely. This folder has no dependency on the rest of the app (or on
 * Next.js), so it can be copied into another project or published as a package as-is.
 */
export { default as InteractiveGlobe } from "./InteractiveGlobe";
export type { GlobeCountry, GlobeFocus, GlobeTheme, InteractiveGlobeProps, LatLng } from "./types";
export { DEFAULT_THEME } from "./constants";
export { GLOBE_COUNTRY_IDS, getCountryAnchor, getGlobeCountryName, getNeighbours } from "./world";
export type { GlobeTestApi } from "./E2EHooks";
export { supportsWebGL, useWebGLSupport } from "./webgl";
