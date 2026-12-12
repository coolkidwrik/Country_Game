"use client";

import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import type { GlobeFocus } from "@/components/globe/types";
import { COUNTRIES, getCountry, POOLS } from "@/data";
import { COUNTED_WITH, partsOf } from "@/data/territories";
import { serializeGameConfig } from "@/lib/game/config";
import {
  elapsedMs,
  matchTypedName,
  missedIds,
  nameAllReducer,
  startNameAll,
  type NameAllAction,
  type NameAllState,
} from "@/lib/game/nameAll";
import { resolvePool } from "@/lib/game/pools";
import { CONTINENTS, type CountryId, type GameConfig } from "@/lib/game/types";
import { formatClock, GAME_COLORS } from "./format";
import { BackToModes } from "@/components/layout/BackToModes";
import { useStageGlobe } from "@/components/stage/GlobeStage";
import { GameSetup } from "./GameSetup";
import { WebGLUnavailable } from "./WebGLUnavailable";

type Action =
  NameAllAction | { type: "start"; targets: CountryId[]; now: number } | { type: "exit" };

function reducer(state: NameAllState | null, action: Action): NameAllState | null {
  if (action.type === "exit") return null;
  if (action.type === "start") return startNameAll(action.targets, action.now);
  return state ? nameAllReducer(state, action) : state;
}

const TERRITORIES: ReadonlySet<CountryId> = new Set(Object.keys(COUNTED_WITH));
const UNIT = ["country", "countries"] as const;
const nameOf = (id: CountryId) => getCountry(id)?.name ?? id;

function poolFor(config: GameConfig) {
  return resolvePool(config.pools, COUNTRIES, config.inclusion, POOLS, config.groupMatch);
}

/** Countries grouped by continent, alphabetical within each. */
function byContinent(ids: readonly CountryId[]) {
  const countries = ids.map(getCountry).filter((c) => c !== undefined);
  return CONTINENTS.map((continent) => ({
    continent,
    names: countries
      .filter((c) => c.continent === continent)
      .map((c) => c.name)
      .sort((a, b) => a.localeCompare(b)),
  })).filter((group) => group.names.length > 0);
}

function CountryList({
  title,
  ids,
  tone,
}: {
  title: string;
  ids: CountryId[];
  tone: "named" | "missed";
}) {
  return (
    <section aria-label={title}>
      <h3 className="text-sm font-semibold">
        <span aria-hidden className={tone === "named" ? "text-correct" : "text-wrong"}>
          {tone === "named" ? "✓ " : "✗ "}
        </span>
        {title} ({ids.length})
      </h3>
      <div className="mt-2 space-y-2">
        {byContinent(ids).map(({ continent, names }) => (
          <div key={continent}>
            <p className="text-xs tracking-wide text-neutral-500 uppercase">{continent}</p>
            <p className="text-sm text-neutral-200">{names.join(", ")}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

/**
 * Name them all: a clock runs while the player types every country in the pool, in any order.
 * Exact names are accepted as they're typed (no Enter needed); Enter also accepts small typos.
 * Named countries turn green and the camera flies to them. Territories count for nothing on
 * their own, and go green with their country (Greenland with Denmark).
 */
export function NameAllGame({ initialConfig }: { initialConfig: GameConfig }) {
  const router = useRouter();
  const pathname = usePathname();
  const [config, setConfig] = useState(initialConfig);
  const [game, dispatch] = useReducer(reducer, null);
  const [now, setNow] = useState(0);
  const [text, setText] = useState("");
  const [note, setNote] = useState<string | null>(null);
  const [focus, setFocus] = useState<GlobeFocus | null>(null);
  const [confirmingGiveUp, setConfirmingGiveUp] = useState(false);
  const [showResults, setShowResults] = useState(true);
  const inputRef = useRef<HTMLInputElement>(null);

  const status = game?.status ?? "setup";

  const countRounds = useCallback(
    (c: GameConfig) => ({ available: poolFor(c).length, approximate: false, unit: UNIT }),
    [],
  );

  const start = () => {
    const targets = poolFor(config).map((c) => c.id);
    if (targets.length === 0) return;
    router.replace(`${pathname}?${serializeGameConfig(config).toString()}`, { scroll: false });
    const t = performance.now();
    setNow(t);
    setText("");
    setNote(null);
    setFocus(null);
    setConfirmingGiveUp(false);
    setShowResults(true);
    dispatch({ type: "start", targets, now: t });
  };

  // The clock.
  useEffect(() => {
    if (status !== "playing") return;
    const id = window.setInterval(() => setNow(performance.now()), 100);
    return () => window.clearInterval(id);
  }, [status]);

  // Dragging the globe takes focus away from the text box; give it back so typing carries on.
  useEffect(() => {
    if (status !== "playing") return;
    const refocus = (e: PointerEvent) => {
      if ((e.target as Element | null)?.closest("button, a, input")) return;
      inputRef.current?.focus({ preventScroll: true });
    };
    window.addEventListener("pointerup", refocus);
    return () => window.removeEventListener("pointerup", refocus);
  }, [status]);

  const named = useMemo(() => new Set(game?.named.map((n) => n.id)), [game]);
  const context = useMemo(
    () => ({
      countries: COUNTRIES,
      targets: new Set(game?.targets),
      named,
      territories: TERRITORIES,
    }),
    [game?.targets, named],
  );

  const accept = (id: CountryId) => {
    dispatch({ type: "name", id, now: performance.now() });
    setFocus({ id });
    setText("");
    setNote(`✓ ${nameOf(id)}`);
  };

  const handleChange = (value: string) => {
    setText(value);
    if (game?.status !== "playing") return;
    const result = matchTypedName(value, context, "live");
    if (result.kind === "named") accept(result.country.id);
    else if (result.kind === "already-named") {
      setText("");
      setNote(`Already named ${result.country.name}.`);
    } else setNote(null);
  };

  const handleSubmit = () => {
    if (game?.status !== "playing") return;
    const result = matchTypedName(text, context, "submit");
    switch (result.kind) {
      case "named":
        return accept(result.country.id);
      case "already-named":
        setText("");
        return setNote(`Already named ${result.country.name}.`);
      case "territory":
        setText("");
        return setNote(`${result.country.name} doesn't count on its own.`);
      case "not-in-quiz":
        setText("");
        return setNote(`${result.country.name} isn't in this quiz.`);
      default:
        if (text.trim()) setNote(`“${text.trim()}” isn't a country we know. Check the spelling.`);
    }
  };

  const missed = useMemo(() => (game?.status === "finished" ? missedIds(game) : []), [game]);
  const countryColors = useMemo(() => {
    const colors: Record<CountryId, string> = {};
    for (const id of named) for (const part of partsOf(id)) colors[part] = GAME_COLORS.correct;
    for (const id of missed) for (const part of partsOf(id)) colors[part] = GAME_COLORS.wrong;
    return colors;
  }, [named, missed]);

  const backToSetup = () => dispatch({ type: "exit" });
  const total = game?.targets.length ?? 0;
  const time = game ? formatClock(elapsedMs(game, now)) : "";

  useStageGlobe({
    view: { lat: 20, lng: 10 },
    countryColors,
    interactive: false,
    focus,
    showBorders: config.rules.borders,
    autoRotate: status === "setup",
    ariaLabel: "Globe. Countries you name turn green. Drag to rotate, scroll or pinch to zoom.",
    fallback: <WebGLUnavailable />,
  });

  return (
    <main className="pointer-events-none relative h-dvh w-full overflow-hidden text-white">
      {status !== "playing" && <BackToModes />}

      {status === "setup" && (
        <div className="pointer-events-auto absolute inset-0 flex flex-col items-center overflow-y-auto bg-black/40 px-3 pt-20 pb-6 sm:p-4 sm:pt-20">
          <div className="w-full max-w-2xl">
            <GameSetup
              title="Name them all"
              description="Name every country in the region you pick, as fast as you can. Countries are accepted as soon as you've typed them, and the clock stops when you've named them all. Territories don't count on their own: naming Denmark also colours in Greenland."
              config={config}
              countRounds={countRounds}
              onChange={setConfig}
              onStart={start}
            />
          </div>
        </div>
      )}

      {game?.status === "playing" && (
        <>
          <div className="pointer-events-none absolute inset-x-0 top-0 flex flex-col items-center gap-2 p-4">
            <div className="rounded-2xl bg-black/60 px-6 py-3 text-center backdrop-blur">
              <p className="font-mono text-3xl font-bold tabular-nums" data-testid="clock">
                {time}
              </p>
              <p className="text-sm text-neutral-300" data-testid="progress">
                {named.size} / {total} named
              </p>
            </div>
            <div className="pointer-events-auto flex items-center gap-2 text-sm">
              {confirmingGiveUp ? (
                <>
                  <span className="rounded-lg bg-black/60 px-2 py-1">
                    Give up and see the answers?
                  </span>
                  <button
                    type="button"
                    onClick={() => dispatch({ type: "give-up", now: performance.now() })}
                    className="bg-wrong rounded-lg px-3 py-1 font-semibold text-black"
                  >
                    Yes, give up
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmingGiveUp(false)}
                    className="rounded-lg border border-neutral-600 bg-black/60 px-3 py-1"
                  >
                    Keep going
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmingGiveUp(true)}
                  className="rounded-lg border border-neutral-600 bg-black/60 px-3 py-1 hover:border-neutral-400"
                >
                  Give up
                </button>
              )}
            </div>
          </div>

          <div className="pointer-events-auto absolute inset-x-0 bottom-6 flex flex-col items-center gap-3 px-4">
            <div
              role="status"
              aria-live="polite"
              data-testid="feedback"
              className="pointer-events-none"
            >
              {note && (
                <p className="rounded-xl bg-black/70 px-4 py-2 text-center font-semibold backdrop-blur">
                  {note}
                </p>
              )}
            </div>
            <form
              className="w-full max-w-md"
              onSubmit={(e) => {
                e.preventDefault();
                handleSubmit();
              }}
            >
              <label htmlFor="name-all-input" className="sr-only">
                Country name
              </label>
              <input
                ref={inputRef}
                id="name-all-input"
                type="text"
                value={text}
                onChange={(e) => handleChange(e.target.value)}
                placeholder="Type a country"
                autoFocus
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck={false}
                enterKeyHint="done"
                className="w-full rounded-xl border border-neutral-600 bg-black/70 px-4 py-2.5 text-lg backdrop-blur placeholder:text-neutral-500 focus:border-sky-400 focus:outline-none"
              />
            </form>
          </div>
        </>
      )}

      {game?.status === "finished" &&
        (showResults ? (
          <div className="pointer-events-auto absolute inset-0 flex items-center justify-center bg-black/30 p-4">
            <section
              aria-labelledby="results-heading"
              className="flex max-h-[85dvh] w-full max-w-2xl flex-col gap-4 rounded-2xl border border-neutral-800 bg-neutral-950/90 p-6 shadow-2xl backdrop-blur"
            >
              <header className="text-center">
                <h2
                  id="results-heading"
                  className="text-sm tracking-widest text-neutral-400 uppercase"
                >
                  {game.gaveUp ? "Gave up" : "All named!"}
                </h2>
                <p
                  className="mt-1 font-mono text-5xl font-bold tabular-nums"
                  data-testid="final-time"
                >
                  {time}
                </p>
                <p className="mt-2 text-sm text-neutral-300" data-testid="final-count">
                  {named.size} of {total} {total === 1 ? "country" : "countries"} named
                </p>
              </header>
              <div className="grid min-h-0 gap-6 overflow-y-auto sm:grid-cols-2">
                <CountryList title="Named" ids={game.named.map((n) => n.id)} tone="named" />
                {missed.length > 0 && <CountryList title="Missed" ids={missed} tone="missed" />}
              </div>
              <div className="flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={start}
                  className="rounded-xl bg-sky-500 px-5 py-2 font-semibold text-black hover:bg-sky-400"
                >
                  Play again
                </button>
                <button
                  type="button"
                  onClick={() => setShowResults(false)}
                  className="rounded-xl border border-neutral-600 px-4 py-2 hover:border-neutral-400"
                >
                  Explore the globe
                </button>
                <button
                  type="button"
                  onClick={backToSetup}
                  className="rounded-xl px-4 py-2 text-neutral-300 underline-offset-2 hover:underline"
                >
                  Change settings
                </button>
              </div>
            </section>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setShowResults(true)}
            className="pointer-events-auto absolute bottom-6 left-1/2 -translate-x-1/2 rounded-xl bg-sky-500 px-5 py-2 font-semibold text-black hover:bg-sky-400"
          >
            Show results
          </button>
        ))}
    </main>
  );
}
