/**
 * Membership lists used for themed pools.
 *
 * These change over time (countries join and leave). Each list notes when it was last checked;
 * data/countries.test.ts checks that every id here exists and that counts match the notes.
 */
import type { CountryId } from "@/lib/game/types";

export type CountryGroup = {
  id: string;
  label: string;
  description: string;
  /** When the membership list was last verified. */
  asOf: string;
  members: readonly CountryId[];
};

export const COUNTRY_GROUPS = [
  {
    id: "commonwealth",
    label: "Commonwealth",
    description: "The 56 members of the Commonwealth of Nations",
    asOf: "2026-12",
    members: [
      // Africa (21)
      "BWA", "CMR", "GAB", "GMB", "GHA", "KEN", "LSO", "MWI", "MUS", "MOZ", "NAM",
      "NGA", "RWA", "SYC", "SLE", "ZAF", "SWZ", "TGO", "UGA", "TZA", "ZMB",
      // Asia (8)
      "BGD", "BRN", "IND", "MYS", "MDV", "PAK", "SGP", "LKA",
      // Caribbean and Americas (13)
      "ATG", "BHS", "BRB", "BLZ", "CAN", "DMA", "GRD", "GUY", "JAM", "KNA", "LCA", "VCT", "TTO",
      // Europe (3)
      "CYP", "MLT", "GBR",
      // Pacific (11)
      "AUS", "FJI", "KIR", "NRU", "NZL", "PNG", "WSM", "SLB", "TON", "TUV", "VUT",
    ],
  },
  {
    id: "eu",
    label: "European Union",
    description: "The 27 EU member states",
    asOf: "2026-12",
    members: [
      "AUT", "BEL", "BGR", "HRV", "CYP", "CZE", "DNK", "EST", "FIN", "FRA", "DEU", "GRC", "HUN",
      "IRL", "ITA", "LVA", "LTU", "LUX", "MLT", "NLD", "POL", "PRT", "ROU", "SVK", "SVN", "ESP", "SWE",
    ],
  },
  {
    id: "nato",
    label: "NATO",
    description: "The 32 NATO members",
    asOf: "2026-12",
    members: [
      "ALB", "BEL", "BGR", "CAN", "HRV", "CZE", "DNK", "EST", "FIN", "FRA", "DEU", "GRC", "HUN",
      "ISL", "ITA", "LVA", "LTU", "LUX", "MNE", "NLD", "MKD", "NOR", "POL", "PRT", "ROU", "SVK",
      "SVN", "ESP", "SWE", "TUR", "GBR", "USA",
    ],
  },
  {
    id: "g7",
    label: "G7",
    description: "The Group of Seven",
    asOf: "2026-12",
    members: ["CAN", "FRA", "DEU", "ITA", "JPN", "GBR", "USA"],
  },
  {
    id: "g20",
    label: "G20",
    description: "The 19 country members of the G20 (the EU and African Union are also members)",
    asOf: "2026-12",
    members: [
      "ARG", "AUS", "BRA", "CAN", "CHN", "FRA", "DEU", "IND", "IDN", "ITA", "JPN", "KOR", "MEX",
      "RUS", "SAU", "ZAF", "TUR", "GBR", "USA",
    ],
  },
  {
    id: "asean",
    label: "ASEAN",
    description: "The 11 ASEAN members (Timor-Leste joined in October 2025)",
    asOf: "2026-12",
    members: ["BRN", "KHM", "IDN", "LAO", "MYS", "MMR", "PHL", "SGP", "THA", "VNM", "TLS"],
  },
  {
    id: "opec",
    label: "OPEC",
    description: "The 11 OPEC members (the UAE left in May 2026)",
    asOf: "2026-12",
    members: ["DZA", "COG", "GNQ", "GAB", "IRN", "IRQ", "KWT", "LBY", "NGA", "SAU", "VEN"],
  },
  {
    id: "arab-league",
    label: "Arab League",
    description: "The 22 members of the Arab League",
    asOf: "2026-12",
    members: [
      "DZA", "BHR", "COM", "DJI", "EGY", "IRQ", "JOR", "KWT", "LBN", "LBY", "MRT", "MAR", "OMN",
      "PSE", "QAT", "SAU", "SOM", "SDN", "SYR", "TUN", "ARE", "YEM",
    ],
  },
  {
    id: "spanish-speaking",
    label: "Spanish-speaking",
    description: "Countries with Spanish as an official language",
    asOf: "2026-12",
    members: [
      "ARG", "BOL", "CHL", "COL", "CRI", "CUB", "DOM", "ECU", "SLV", "GNQ", "GTM", "HND", "MEX",
      "NIC", "PAN", "PRY", "PER", "ESP", "URY", "VEN", "PRI",
    ],
  },
  {
    id: "portuguese-speaking",
    label: "Portuguese-speaking",
    description: "Countries with Portuguese as an official language",
    asOf: "2026-12",
    members: ["AGO", "BRA", "CPV", "GNB", "GNQ", "MOZ", "PRT", "STP", "TLS", "MAC"],
  },
  {
    id: "landlocked",
    label: "Landlocked",
    description: "Countries with no coastline on the open ocean",
    asOf: "2026-12",
    members: [
      "AFG", "AND", "ARM", "AUT", "AZE", "BLR", "BTN", "BOL", "BWA", "BFA", "BDI", "CAF", "TCD",
      "CZE", "SWZ", "ETH", "HUN", "KAZ", "KGZ", "LAO", "LSO", "LIE", "MWI", "MLI", "MDA", "MNG",
      "NPL", "NER", "MKD", "PRY", "RWA", "SMR", "SRB", "SVK", "SSD", "CHE", "TJK", "TKM", "UGA",
      "UZB", "VAT", "ZMB", "ZWE", "XKX",
    ],
  },
  {
    id: "doubly-landlocked",
    label: "Doubly landlocked",
    description: "Landlocked and surrounded only by landlocked countries",
    asOf: "2026-12",
    members: ["LIE", "UZB"],
  },
  {
    id: "island-nations",
    label: "Island nations",
    description: "Countries made up entirely of islands",
    asOf: "2026-12",
    members: [
      "ATG", "BHS", "BHR", "BRB", "CPV", "COM", "CUB", "CYP", "DMA", "DOM", "FJI", "FSM", "GRD",
      "HTI", "ISL", "IDN", "IRL", "JAM", "JPN", "KIR", "KNA", "LCA", "LKA", "MDG", "MDV", "MLT",
      "MHL", "MUS", "NRU", "NZL", "PHL", "PLW", "PNG", "SGP", "SLB", "STP", "SYC", "TLS", "TON",
      "TTO", "TUV", "GBR", "VCT", "VUT", "WSM", "TWN", "CYN",
    ],
  },
  {
    id: "equator",
    label: "On the equator",
    description: "The 13 countries the equator passes through",
    asOf: "2026-12",
    members: [
      "ECU", "COL", "BRA", "STP", "GAB", "COG", "COD", "UGA", "KEN", "SOM", "MDV", "IDN", "KIR",
    ],
  },
  {
    id: "stans",
    label: "The -stans",
    description: "Countries whose names end in -stan",
    asOf: "2026-12",
    members: ["AFG", "KAZ", "KGZ", "PAK", "TJK", "TKM", "UZB"],
  },
] as const satisfies readonly CountryGroup[];
