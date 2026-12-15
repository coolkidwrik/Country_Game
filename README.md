<div align="center">

# 🌍 CKWrik's Globe Quiz

**Quick-fire geography challenges on a 3D globe, in the spirit of BradyYourTutor's street quizzes.**

[**Live Site →**](https://ckwrik-country-game.vercel.app) &nbsp;·&nbsp; [Portfolio](https://ckwrik.vercel.app) &nbsp;·&nbsp; [LinkedIn](https://www.linkedin.com/in/wrik-sen/)

![Next.js](https://img.shields.io/badge/Next.js_16-000000?logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React_19-20232A?logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![Three.js](https://img.shields.io/badge/Three.js-000000?logo=threedotjs&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_v4-06B6D4?logo=tailwindcss&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-6E9F18?logo=vitest&logoColor=white)
![Playwright](https://img.shields.io/badge/Playwright-2EAD33?logo=playwright&logoColor=white)
![Vercel](https://img.shields.io/badge/Deployed_on_Vercel-000000?logo=vercel&logoColor=white)
[![CI](https://github.com/coolkidwrik/Country_Game/actions/workflows/ci.yml/badge.svg)](https://github.com/coolkidwrik/Country_Game/actions/workflows/ci.yml)

<img src="docs/demo.gif" alt="Demo: picking Find mode from the home page, choosing South American G20 countries, clicking Brazil and Argentina on the globe, the results screen, then back to the home page" width="720" />

</div>

## Why I made this

My friend, [Sharon](https://github.com/sharonoic), and I both love geography games, and we watch all the same YouTubers who run
country quizzes. When we tried to compete, though, two things kept getting in the way:

- **Typing speed decided too many rounds.** Most quizzes make you type every answer, and Sharon
  types faster than I do, so she'd often win a round even when I knew the country first.
- **There was no fair way to go head to head.** The challenges we liked were spread across
  different sites, and we'd each play on our own laptop with a different random set of
  countries, so our scores never really compared.

I'd also already built a 3D globe for my [travel blog](https://github.com/coolkidwrik/Travel_Blog).
When I showed it to friends, they started using it to play their own find-the-country and
name-the-country games, so a site built around the globe for exactly that felt like the obvious
next step. Wanting a fair way to compete with Sharon was what finally got me to build it.

That's where the main features come from:

- **Click modes** like Find, Flags and Spot the merge test what you know, not how fast you type.
- **Challenge links** give both players the exact same countries in the same order.
- **All the challenge types we like are in one place.**

## Modes

| Mode           | How it plays                                                              |
| -------------- | ------------------------------------------------------------------------- |
| Find           | We name a country; you click it on the globe. Faster answers score more.  |
| Name           | The globe flies to a highlighted country; type its name.                  |
| Outline        | Name the country from its shape alone.                                    |
| Flags          | Find the country for a flag on the globe, or type its name.               |
| Spot the merge | Two neighbours are fused into one grey shape. Name both.                  |
| Name them all  | Every country in a region, against the clock. Named countries turn green. |

Every mode can be limited to continents, subregions or groups (EU, NATO, landlocked, ...), and
each game has a challenge link so friends can play the same rounds. Accounts and saved scores come
next (see [Roadmap](#roadmap)).

## Getting started

```bash
nvm use          # Node 22
npm install
npm run dev      # http://localhost:3000
```

| Script                   | What it does                                                    |
| ------------------------ | --------------------------------------------------------------- |
| `npm run dev`            | Dev server                                                      |
| `npm run build`          | Production build                                                |
| `npm run lint`           | ESLint (Next.js + React Compiler rules)                         |
| `npm run format`         | Prettier (with Tailwind class sorting)                          |
| `npm run typecheck`      | `tsc --noEmit`                                                  |
| `npm test`               | Unit tests (Vitest)                                             |
| `npm run test:coverage`  | Unit tests with coverage (fails under 90% for `lib/`)           |
| `npm run test:e2e`       | Builds the app and runs the Playwright tests                    |
| `npm run build:world`    | Regenerates the globe's TopoJSON from the Natural Earth source  |
| `npm run build:flags`    | Copies flags from `flag-icons` into `public/flags`              |
| `npm run build:outlines` | Builds the country outlines for outline mode from `world-atlas` |

CI (`.github/workflows/ci.yml`) runs lint, format check, type check and unit tests on every push
and pull request, then builds the app and runs the end-to-end tests.

## Project layout

```
app/                    Routes: home page, one /play/<mode> page per mode, error and 404 pages,
                        robots.txt, sitemap.xml, and /og-image.png (the link-preview picture)
components/globe/       Standalone 3D globe (no game or Next.js code in here)
components/game/        Game UI: shared hooks and layout, one component per mode
components/home/        Sets the shared globe up as the home page's background
components/stage/       The one globe the whole site shares (see below)
components/layout/      Home page header and footer, the "All modes" button
lib/game/               Game engine: pure TypeScript, fully unit tested
docs/                   README demo GIF, and og-image.png: the picture shown when a link to
                        the site is shared (replace it to change the preview)
lib/metadata.ts         Page titles, descriptions, canonical URLs and link previews
lib/site.ts             Site name, URL and author links (metadata, header, footer)
data/                   Countries, aliases, groups (Commonwealth, EU, ...)
e2e/                    Playwright tests
scripts/                Build scripts for the map and flag data
public/flags/           Flag SVGs (generated, content-hashed file names)
```

## The globe (`components/globe`)

A rotatable, clickable globe that knows nothing about the quiz. Everything is controlled through
props, so the same component can be slotted back into the travel blog.

```tsx
import { InteractiveGlobe } from "@/components/globe";

<InteractiveGlobe
  countryColors={{ KEN: "#009e73", NGA: "#d55e00" }}
  onCountryClick={({ id, name }) => console.log(id, name)}
  focus={{ id: "KEN" }} // new object = fly there (shortest arc; jumps if reduced motion)
  // or focus={{ zoom: "default" }} to ease back to the starting zoom without turning
  interactive // false = no clicks or hover; the globe can still be rotated
  showBorders
  autoRotate={false}
  theme={{ oceanOpacity: 0.7 }} // e.g. the travel blog's see-through ocean
  fallback={<p>Your browser can't show the 3D globe.</p>} // no WebGL, or the 3D context fails
/>;
```

Other exports: `getCountryAnchor(id)` (a point inside a country), `getGlobeCountryName(id)` and
`GLOBE_COUNTRY_IDS`.

What changed compared with the travel blog version:

- **No coupling:** navigation, the legend and lived/visited colours moved out to whoever uses
  the component (`countryColors` and `onCountryClick`).
- **Drags aren't clicks:** a press that moves more than `dragThresholdPx` (5 px) is treated as
  rotating, not answering.
- **No clicking through the globe:** the ocean catches clicks, so clicking the sea can no longer
  select a country on the far side.
- **Camera fly-to** via `focus`, aimed at a point that is actually inside the country (the
  largest polygon's centre, nudged inside for crescent-shaped countries).
- **ISO ids everywhere:** Natural Earth's own codes are mapped to ISO (South Sudan `SSD`,
  Palestine `PSE`, Western Sahara `ESH`, Kosovo `XKX`).
- **TopoJSON:** the map data dropped from 709 KB to 104 KB (38 KB gzipped). The globe loads in its
  own chunk, client-side only.
- **Fits portrait screens:** the camera backs off on narrow viewports.
- Hover highlighting with memoised meshes, so hovering doesn't re-render all 177 countries.
- **Fails gracefully:** without WebGL (or if the 3D context can't be created) it renders
  `fallback` instead of a blank canvas. The game pages show a short "can't show the globe"
  message; the home page simply goes without its background globe.

To use it in the travel blog: copy the folder (or publish it as a package later) and pass
`countryColors` built from the lived/visited lists, plus an `onCountryClick` that calls
`router.push`.

## One shared globe (`components/stage`)

The site has a single globe. `<GlobeStage>` in the root layout keeps it behind every page, so it
survives navigation: going from the home page into a mode, starting rounds and going back all
reuse the same globe. Changing page keeps the globe turned the way it is and smoothly eases the
zoom back to the default (fitted to the screen), so a zoomed-in round doesn't carry over. Pages set what it shows with a hook that takes the same props as `<InteractiveGlobe>`:

```tsx
useStageGlobe({
  view: { lat: 20, lng: 10 }, // where the camera starts if this is the first page opened
  countryColors,
  onCountryClick,
  passive: false, // true = decorative: clicks and drags go to the page (home page)
  dimmed: false, // true = darkened behind text, fades in and out
});
```

Pages that don't call it (the 404 and error pages) hide the globe and pause its drawing. Page
content sits on top with `pointer-events: none` on the full-screen wrapper, so clicks reach the
globe except on panels and buttons.

## Game UI (`components/game`)

Every mode shares `useGame` (settings, starting a game and putting it in the URL, the clock, the
pause after each round) and `GameScreen` (globe, setup form, HUD, feedback, summary). A mode only
decides how a guess is made and calls `guess(countryId)`:

- **Find mode** (`FindGame`): clicks on the globe are guesses.
- **Name mode** (`NameGame`): the camera flies to the highlighted country each round, and typed
  answers go through `interpretTypedAnswer`. A real but wrong country costs a try; text that isn't
  a country ("Atlantis", or a typo too far off) doesn't, so the player can fix it. Repeating a
  wrong answer doesn't cost a second try.
- **Flag and outline modes** (`FlagGame`, `OutlineGame`) are both a `PictureGame`: a picture is
  the prompt, and the "Answer by" setting picks clicking
  the globe or typing the name (`GameConfig.answer`, `?answer=…` in the URL). Flag mode defaults
  to clicking, outline mode to typing. Flags with a
  near-identical twin (Chad/Romania, Indonesia/Monaco) accept either country. All of a game's
  flags are loaded at the start, so the clock never runs while a flag is loading.

- **Spot the merge** (`MergeGame`): the border between two neighbouring countries is hidden (the
  globe's `hiddenBorders` prop) and nothing is highlighted: the player has to spot the missing
  border, then name both countries. The camera shows the pair's whole continent (`mergeView.ts`),
  only moving towards the pair when it would otherwise be near the edge of the globe (Asia). Each
  country scores when it's named, so a round is worth up to 10. Pairs come from
  `neighbourPairRounds`, using the globe's `getNeighbours`, and a game never uses a country twice.
  The mode has fixed rules (`fixedRules` in `modes.ts`): borders always on, and a point lost
  every 10 seconds instead of 5.

- **Name them all** (`NameAllGame`): no rounds and no points, just a clock. The player types
  every country in the pool; exact names are accepted as they're typed (an exact name that's the
  start of another unnamed one, like Niger/Nigeria, waits for more typing or Enter), and Enter
  also forgives typos. It has its own small state machine (`lib/game/nameAll.ts`) and fixed
  settings: UN members, observers and partially recognised states count, and every country is
  asked. Territories count for nothing on their own and are coloured with their country
  (`data/territories.ts`: naming Denmark colours Greenland). Giving up asks for confirmation,
  then lists what was named and missed by continent.

Typed answers and globe clicks are turned into guesses by `useTypedAnswers` and `useGlobeClicks`
(`useGuesses.ts`), shared by every mode that uses them.

## The game engine (`lib/game`)

Pure TypeScript with no React or browser dependencies, so it is easy to test and can run on the
server later to re-score submitted games.

- **A game = pool × prompt × answer × rules.** `GameConfig` holds the pools, which places count,
  the rules and a seed. A mode (`modes.ts`) is a prompt type plus an answer type; find mode is
  `name` + `click-globe`.
- **Seeded randomness** (`rng.ts`): same config and seed, same countries in the same order.
  That is what makes challenge links, and later daily challenges and head-to-head, fair.
- **Scoring** (`scoring.ts`): up to 5 points, minus 1 for every 5 seconds and 1 per wrong
  guess. The third wrong guess scores 0. A round also ends once no points are left to win.
- **Rounds** (`rounds.ts`, `session.ts`): a round asks about one or more countries. A mode picks
  a round builder: one country per round (`singleCountryRounds`) or neighbouring pairs
  (`neighbourPairRounds`). Each country found scores at the moment it's found, and a round that
  ends early keeps the points already earned.
- **Round state machine** (`reducer.ts`): `ready → playing → feedback → … → finished`. Every
  action carries a timestamp instead of reading the clock, so timing is tested exactly.
- **Settings in the URL** (`config.ts`, validated with Zod): every game can be bookmarked or
  shared, and bad input falls back to defaults instead of crashing.
- **Typed-answer matching** (`matching.ts`, `answers.ts`), used by name mode: ignores case, accents,
  punctuation and "St"/"Saint", accepts aliases, and forgives small typos unless the answer is
  another country ("Niger" ≠ "Nigeria", "Austria" ≠ "Australia").

## Country data (`data/`)

- 206 places: the 193 UN members, 2 observers (Vatican City, Palestine), partially recognised
  states and some territories. The **"Which places count"** setting decides which are in play,
  so the app doesn't take sides on disputed places.
- Pools: the world, 6 continents, 22 UN subregions and 15 groups (Commonwealth, EU, NATO, G7, G20,
  ASEAN, OPEC, Arab League, Spanish- and Portuguese-speaking, landlocked, doubly landlocked,
  island nations, on the equator, the "-stans").
- Group memberships change over time. Each one notes when it was last checked, and
  `data/countries.test.ts` fails if a count drifts or an id doesn't exist. As of December 2026:
  OPEC has 11 members (the UAE left in May 2026) and ASEAN has 11 (Timor-Leste joined in October
  2025).
- **Flags** come from [flag-icons](https://github.com/lipis/flag-icons) (MIT). `data/iso2.json`
  maps our ids to the two-letter codes flag-icons uses, and `npm run build:flags` copies the
  SVGs to `public/flags` under content-hashed names: the file name doesn't give the answer away,
  and the files can be cached forever. Northern Cyprus and Somaliland have no flag there and are
  left out of flag mode.
- **Outlines** are built by `npm run build:outlines` from the 1:10m Natural Earth map in
  [world-atlas](https://github.com/topojson/world-atlas) (more detail than the globe's 1:110m
  map). The script drops far-off territories (Alaska and Hawaii, French Guiana, the Canaries…),
  projects each country with an equal-area projection centred on it, simplifies it to a 200×200
  SVG path, and writes `data/outlines.generated.json` (about 560 KB, loaded only by the outline
  page). Vatican City and eight atoll nations have no usable outline and are left out of outline
  mode. `data/iso-numeric.json` maps our ids to the source map's numeric codes.
- Editorial choices are documented at the top of `data/countries.ts` (for example, Cyprus is
  grouped with Europe).

## Testing

- **Unit (Vitest):** 110 tests covering the engine, data integrity (every country can be drawn,
  no two countries share a name or alias, group counts) and the globe's anchor maths. Coverage
  of `lib/` is about 99%.
- **End-to-end (Playwright):** plays a full game, checks that the same seed gives the same
  countries, and checks that dragging isn't counted as a guess. WebGL has no DOM, so when built
  with `NEXT_PUBLIC_E2E=1` the globe exposes `window.__globeTest` (`lookAt`, `project`). The tests
  use it to work out where a country is on screen, then click that pixel, so real raycasting and
  click handling are still tested.
- If Playwright can't download its browser, point it at an installed Chrome:
  `PLAYWRIGHT_CHROMIUM_EXECUTABLE=/path/to/chrome npm run test:e2e`.

## Accessibility

- Feedback is announced through an `aria-live` region.
- Right/wrong use the Okabe–Ito palette (safe for common colour blindness) plus ✓/✗ icons and
  text, never colour alone.
- Camera flights respect `prefers-reduced-motion`, and the setup form works with a keyboard.
- Enter continues after each answer.
- Find mode needs a pointer by nature. Name mode can be played entirely with the keyboard.

## Roadmap

1. Capital prompts; multiple-choice answers; 60-second blitz; survival;
   speedrun; Worldle-style distance and direction arcs; neighbours; higher or lower.
2. **Accounts and scores:** Neon Postgres + Drizzle + Better Auth (GitHub/Google sign-in). Guest
   scores are kept locally and moved to the account at sign-up. Server actions issue the seed and
   re-score submitted answers with this same engine. This is also where weak-spots, daily
   challenges and head-to-head come in.

## License

The code in this repository is released under the [MIT License](LICENSE).

### Third-party data

The map and flag data are not my work and keep their own licenses. The MIT license above does
not apply to them.

| Data                   | Where it's used                                                                     | Source                                                                          | License                                                                                                    |
| ---------------------- | ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Country shapes (globe) | `components/globe/data/world.topo.json`, built from `scripts/world.source.geo.json` | [Natural Earth](https://www.naturalearthdata.com/) 1:110m admin-0 countries     | Public domain                                                                                              |
| Country outlines       | `data/outlines.generated.json`                                                      | Natural Earth 1:10m, via [world-atlas](https://github.com/topojson/world-atlas) | Natural Earth: public domain. world-atlas: ISC, see [`licenses/world-atlas.txt`](licenses/world-atlas.txt) |
| Flags                  | `public/flags/`, `data/flags.generated.json`                                        | [flag-icons](https://github.com/lipis/flag-icons)                               | MIT, see [`licenses/flag-icons.txt`](licenses/flag-icons.txt)                                              |

The ISC and MIT licenses above ask that their copyright and permission notices travel with
copies, which is what the files in [`licenses/`](licenses/) are for. Natural Earth asks for no
attribution, but it's credited here and in the site's footer anyway.

npm packages the site depends on (React, Next.js, three.js and others) keep their own licenses,
listed in each package under `node_modules`.
