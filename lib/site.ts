/** Site-wide details: used by the metadata, header, footer and social preview image. */
export const SITE = {
  name: "CKWrik's Globe Quiz",
  shortName: "Globe Quiz",
  description:
    "Quick-fire geography challenges on a 3D globe: find countries, name them from their flag or outline, spot merged neighbours, and name them all against the clock.",
  url: "https://ckwrik-country-game.vercel.app",
  repo: "https://github.com/coolkidwrik/Country_Game",
  /** The link-preview picture (docs/og-image.png, served at /og-image.png by app/og-image.png/route.ts). */
  previewImage: {
    path: "/og-image.png",
    width: 1200,
    height: 630,
    alt: "CKWrik's Globe Quiz: geography challenges on a 3D globe",
  },
  author: {
    name: "CKWrik",
    github: "https://github.com/coolkidwrik",
    linkedin: "https://www.linkedin.com/in/wrik-sen/",
    portfolio: "https://ckwrik.vercel.app/",
  },
} as const;

/** The game modes, in the order the home page lists them. Also used for the sitemap. */
export const MODES = [
  {
    href: "/play/find",
    title: "Find",
    description: "We name a country, you click it on the globe. Fast answers score more.",
    available: true,
  },
  {
    href: "/play/name",
    title: "Name",
    description: "The globe flies to a highlighted country. Type its name.",
    available: true,
  },
  {
    href: "/play/outline",
    title: "Outline",
    description: "Name the country from its shape alone.",
    available: true,
  },
  {
    href: "/play/flag",
    title: "Flags",
    description: "We show a flag. Find the country on the globe, or type its name.",
    available: true,
  },
  {
    href: "/play/merge",
    title: "Spot the merge",
    description: "Two neighbours have been fused into one shape. Which two?",
    available: true,
  },
  {
    href: "/play/all",
    title: "Name them all",
    description: "Every country in a region, against the clock.",
    available: true,
  },
] as const;
