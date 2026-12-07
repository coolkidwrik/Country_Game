/** Default colours. Override any of them with the `theme` prop. */
export const DEFAULT_THEME = {
  background: "#000000",
  ocean: "#1b4f9c",
  /** Below 1, land on the far side shows faintly through the ocean (the travel blog look). */
  oceanOpacity: 1,
  land: "#666666",
  border: "#111111",
  /** How much hovered countries are lightened (0–1). */
  hoverLighten: 0.25,
} as const;

/** Radius of the globe's land surface. The ocean sits slightly below it. */
export const GLOBE_RADIUS = 1.01;

/**
 * Countries too small to see or click at 1:110m get a clickable marker instead of (or as well
 * as) their outline. Positions are roughly the capital or main island.
 */
export const MICRO_STATES: Record<string, { name: string; lat: number; lng: number }> = {
  // Asia
  SGP: { name: "Singapore", lat: 1.3521, lng: 103.8198 },
  BHR: { name: "Bahrain", lat: 26.0667, lng: 50.5577 },
  HKG: { name: "Hong Kong", lat: 22.3193, lng: 114.1694 },
  MAC: { name: "Macau", lat: 22.1987, lng: 113.5439 },
  // Europe
  MCO: { name: "Monaco", lat: 43.7384, lng: 7.4246 },
  AND: { name: "Andorra", lat: 42.5063, lng: 1.5218 },
  VAT: { name: "Vatican City", lat: 41.9029, lng: 12.4534 },
  SMR: { name: "San Marino", lat: 43.9424, lng: 12.4578 },
  LIE: { name: "Liechtenstein", lat: 47.141, lng: 9.5209 },
};

export const ISLAND_NATIONS: Record<
  string,
  { name: string; lat: number; lng: number; radius: number }
> = {
  // Indian Ocean
  MDV: { name: "Maldives", lat: 3.2028, lng: 73.2207, radius: 0.01 },
  // Africa
  SYC: { name: "Seychelles", lat: -4.6796, lng: 55.492, radius: 0.01 },
  STP: { name: "São Tomé and Príncipe", lat: 0.1864, lng: 6.6131, radius: 0.01 },
  CPV: { name: "Cape Verde", lat: 16.5388, lng: -23.0418, radius: 0.01 },
  COM: { name: "Comoros", lat: -11.6455, lng: 43.3333, radius: 0.01 },
  MUS: { name: "Mauritius", lat: -20.3484, lng: 57.5522, radius: 0.01 },
  // Mediterranean
  MLT: { name: "Malta", lat: 35.9375, lng: 14.3754, radius: 0.007 },
  // Oceania
  TON: { name: "Tonga", lat: -21.179, lng: -175.1982, radius: 0.01 },
  KIR: { name: "Kiribati", lat: 1.8709, lng: -157.363, radius: 0.01 },
  TUV: { name: "Tuvalu", lat: -7.1095, lng: 177.6493, radius: 0.01 },
  PLW: { name: "Palau", lat: 7.515, lng: 134.5825, radius: 0.01 },
  MHL: { name: "Marshall Islands", lat: 7.1315, lng: 171.1845, radius: 0.01 },
  FSM: { name: "Micronesia", lat: 7.4256, lng: 150.5508, radius: 0.01 },
  NRU: { name: "Nauru", lat: -0.5228, lng: 166.9315, radius: 0.01 },
  WSM: { name: "Samoa", lat: -13.759, lng: 172.1046, radius: 0.01 },
  // Caribbean
  ATG: { name: "Antigua and Barbuda", lat: 17.0608, lng: -61.7964, radius: 0.005 },
  BRB: { name: "Barbados", lat: 13.1939, lng: -59.5432, radius: 0.005 },
  DMA: { name: "Dominica", lat: 15.415, lng: -61.371, radius: 0.005 },
  GRD: { name: "Grenada", lat: 12.1165, lng: -61.679, radius: 0.005 },
  KNA: { name: "Saint Kitts and Nevis", lat: 17.3578, lng: -62.783, radius: 0.005 },
  LCA: { name: "Saint Lucia", lat: 13.9094, lng: -60.9789, radius: 0.005 },
  VCT: { name: "Saint Vincent and the Grenadines", lat: 12.9843, lng: -61.2872, radius: 0.005 },
};
