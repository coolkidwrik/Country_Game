"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useReducer, useState } from "react";
import type { GlobeCountry, GlobeFocus } from "@/components/globe/types";
import { COUNTRIES, getCountry, POOLS } from "@/data";
import { serializeGameConfig } from "@/lib/game/config";
import {
  gameReducer,
  initGameState,
  summarize,
  type GameAction,
  type GameState,
} from "@/lib/game/reducer";
import { randomSeed } from "@/lib/game/rng";
import { createSession, EmptyPoolError, type GameSession } from "@/lib/game/session";
import type { GameConfig } from "@/lib/game/types";
import { GAME_COLORS, OUTCOME_LABELS } from "./format";
import { GameHud } from "./GameHud";
import { GameSetup } from "./GameSetup";
import { GameSummary } from "./GameSummary";
import { Globe } from "./GlobeLazy";

type Action = GameAction | { type: "load"; session: GameSession; now: number } | { type: "exit" };

/** Wraps the pure game reducer with "no game yet" (the setup screen). */
function reducer(state: GameState | null, action: Action): GameState | null {
  if (action.type === "exit") return null;
  if (action.type === "load")
    return gameReducer(initGameState(action.session), { type: "start", now: action.now });
  return state ? gameReducer(state, action) : state;
}

const FEEDBACK_MS = { correct: 1_200, missed: 2_600 } as const;

export function FindGame({ initialConfig }: { initialConfig: GameConfig }) {
  const router = useRouter();
  const pathname = usePathname();
  const [config, setConfig] = useState(initialConfig);
  const [error, setError] = useState<string | null>(null);
  const [game, dispatch] = useReducer(reducer, null);
  const [now, setNow] = useState(0);
  // Names of clicked places that aren't quiz countries (e.g. Antarctica), for feedback messages.
  const [mapNames, setMapNames] = useState<Readonly<Record<string, string>>>({});

  const start = useCallback(
    (seed: string) => {
      const withSeed = { ...config, seed };
      try {
        const session = createSession(withSeed, COUNTRIES, POOLS);
        setConfig(withSeed);
        setError(null);
        // Put the full config (with seed) in the URL so the game can be shared or replayed.
        router.replace(`${pathname}?${serializeGameConfig(withSeed).toString()}`, {
          scroll: false,
        });
        const t = performance.now();
        setNow(t);
        dispatch({ type: "load", session, now: t });
      } catch (e) {
        setError(
          e instanceof EmptyPoolError ? e.message : "Something went wrong starting the game.",
        );
      }
    },
    [config, pathname, router],
  );

  const status = game?.status ?? "setup";

  const backToSetup = () => {
    // The seed belonged to the finished game; a new game from the setup screen gets a fresh one.
    setConfig((c) => ({ ...c, seed: "" }));
    dispatch({ type: "exit" });
  };

  // Clock: re-render the HUD and let the reducer end rounds that run out of time.
  useEffect(() => {
    if (status !== "playing") return;
    const id = window.setInterval(() => {
      const t = performance.now();
      setNow(t);
      dispatch({ type: "tick", now: t });
    }, 100);
    return () => window.clearInterval(id);
  }, [status]);

  // After each round, show the answer briefly, then move on.
  const lastResult = game?.status === "feedback" ? game.results.at(-1) : undefined;
  useEffect(() => {
    if (!lastResult) return;
    const delay = lastResult.outcome === "correct" ? FEEDBACK_MS.correct : FEEDBACK_MS.missed;
    const id = window.setTimeout(() => dispatch({ type: "next", now: performance.now() }), delay);
    return () => window.clearTimeout(id);
  }, [lastResult]);

  // Keyboard: Enter/Space skips the feedback pause.
  useEffect(() => {
    if (status !== "feedback") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        dispatch({ type: "next", now: performance.now() });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [status]);

  const handleCountryClick = useCallback((country: GlobeCountry) => {
    setMapNames((names) =>
      country.id in names ? names : { ...names, [country.id]: country.name },
    );
    dispatch({ type: "guess", countryId: country.id, now: performance.now() });
  }, []);

  const nameOf = (id: string) => getCountry(id)?.name ?? mapNames[id] ?? id;

  const countryColors = useMemo(() => {
    const colors: Record<string, string> = {};
    if (!game) return colors;
    if (game.status === "finished") {
      for (const r of game.results) {
        colors[r.targetId] = r.outcome === "correct" ? GAME_COLORS.correct : GAME_COLORS.wrong;
      }
      return colors;
    }
    if (game.status === "ready") return colors;
    for (const id of game.round.wrongGuesses) colors[id] = GAME_COLORS.wrong;
    if (game.status === "feedback") {
      const result = game.results.at(-1);
      colors[game.round.targetId] =
        result?.outcome === "correct" ? GAME_COLORS.correct : GAME_COLORS.reveal;
    }
    return colors;
  }, [game]);

  // When a round is missed, fly to the answer so the player learns where it is.
  const focus = useMemo<GlobeFocus | null>(() => {
    if (lastResult && lastResult.outcome !== "correct") return { id: lastResult.targetId };
    return null;
  }, [lastResult]);

  const feedbackMessage = (() => {
    if (!game || game.status === "ready" || game.status === "finished") return "";
    const target = nameOf(game.round.targetId);
    if (game.status === "feedback" && lastResult) {
      if (lastResult.outcome === "correct") return `✓ Correct! +${lastResult.points}`;
      return `✗ ${OUTCOME_LABELS[lastResult.outcome]}. That was ${target}.`;
    }
    const lastWrong = game.round.wrongGuesses.at(-1);
    if (!lastWrong) return "";
    const left = game.session.config.rules.maxWrongGuesses - game.round.wrongGuesses.length;
    return `✗ That's ${nameOf(lastWrong)}. ${left} ${left === 1 ? "try" : "tries"} left.`;
  })();

  const score =
    game && game.status !== "ready" ? game.results.reduce((s, r) => s + r.points, 0) : 0;

  return (
    <main className="relative h-dvh w-full overflow-hidden bg-black text-white">
      <Globe
        countryColors={countryColors}
        onCountryClick={handleCountryClick}
        interactive={status === "playing"}
        focus={focus}
        showBorders={config.rules.borders}
        autoRotate={status === "setup"}
        initialView={{ lat: 20, lng: 10 }}
        ariaLabel="Globe. Drag to rotate, scroll or pinch to zoom, click a country to answer."
      />

      {(status === "setup" || status === "finished") && (
        <Link
          href="/"
          className="absolute top-4 left-4 z-10 rounded-lg bg-black/60 px-3 py-1 text-sm text-neutral-300 hover:text-white"
        >
          ← Modes
        </Link>
      )}

      {status === "setup" && (
        <div className="absolute inset-0 flex items-center justify-center overflow-y-auto bg-black/40 p-4 pt-16">
          <div className="w-full max-w-2xl space-y-3">
            <GameSetup
              title="Find mode"
              description="We name a country, you click it. Up to 5 points each: you lose one every 5 seconds and one per wrong click, and three wrong clicks end the round."
              config={config}
              onChange={setConfig}
              onStart={() => start(config.seed || randomSeed())}
            />
            {error && (
              <p role="alert" className="rounded-lg bg-red-950 px-3 py-2 text-sm text-red-200">
                {error}
              </p>
            )}
          </div>
        </div>
      )}

      {(game?.status === "playing" || game?.status === "feedback") && (
        <GameHud
          verb="Find"
          countryId={game.round.targetId}
          countryName={nameOf(game.round.targetId)}
          roundNumber={game.round.index + 1}
          totalRounds={game.session.targets.length}
          score={score}
          elapsedMs={now - game.round.startedAt}
          wrongGuesses={game.round.wrongGuesses.length}
          rules={game.session.config.rules}
          canAct={game.status === "playing"}
          onSkip={() => dispatch({ type: "skip", now: performance.now() })}
          onQuit={backToSetup}
        />
      )}

      <div
        role="status"
        aria-live="polite"
        data-testid="feedback"
        className="pointer-events-none absolute inset-x-0 bottom-8 flex justify-center px-4"
      >
        {feedbackMessage && (
          <p className="rounded-xl bg-black/70 px-4 py-2 text-lg font-semibold backdrop-blur">
            {feedbackMessage}
            {game?.status === "feedback" && (
              <span className="ml-3 text-xs font-normal text-neutral-400">Enter to continue</span>
            )}
          </p>
        )}
      </div>

      {game?.status === "finished" && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/30 p-4">
          <GameSummary
            summary={summarize(game.session, game.results)}
            results={game.results}
            onPlayAgain={() => start(randomSeed())}
            onReplay={() => start(game.session.config.seed)}
            onChangeSettings={backToSetup}
          />
        </div>
      )}
    </main>
  );
}
