"use client";

import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useReducer, useState } from "react";
import { COUNTRIES, POOLS } from "@/data";
import { serializeGameConfig } from "@/lib/game/config";
import {
  gameReducer,
  initGameState,
  type GameAction,
  type GameState,
  type RoundResult,
} from "@/lib/game/reducer";
import { randomSeed } from "@/lib/game/rng";
import { createSession, EmptyPoolError, type GameSession } from "@/lib/game/session";
import type { Country, CountryId, GameConfig } from "@/lib/game/types";

type Action = GameAction | { type: "load"; session: GameSession; now: number } | { type: "exit" };

/** Wraps the pure game reducer with "no game yet" (the setup screen). */
function reducer(state: GameState | null, action: Action): GameState | null {
  if (action.type === "exit") return null;
  if (action.type === "load")
    return gameReducer(initGameState(action.session), { type: "start", now: action.now });
  return state ? gameReducer(state, action) : state;
}

const FEEDBACK_MS = { correct: 1_200, missed: 2_600 } as const;

export type GameStatus = GameState["status"] | "setup";

/**
 * Everything every mode shares: settings, starting a game (and putting it in the URL), the clock,
 * the pause after each round and the keyboard shortcut to skip it. Modes only decide how a guess
 * is made (clicking the globe, typing a name, ...) and call `guess` with a country id.
 */
export function useGame(
  initialConfig: GameConfig,
  /** The countries this mode can ask about. Flag mode leaves out places without a flag. */
  countries: readonly Country[] = COUNTRIES,
) {
  const router = useRouter();
  const pathname = usePathname();
  const [config, setConfig] = useState(initialConfig);
  const [error, setError] = useState<string | null>(null);
  const [game, dispatch] = useReducer(reducer, null);
  const [now, setNow] = useState(0);

  const start = useCallback(
    (seed: string) => {
      const withSeed = { ...config, seed };
      try {
        const session = createSession(withSeed, countries, POOLS);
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
    [config, countries, pathname, router],
  );

  const status: GameStatus = game?.status ?? "setup";
  const lastResult: RoundResult | undefined =
    game?.status === "feedback" ? game.results.at(-1) : undefined;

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
  useEffect(() => {
    if (!lastResult) return;
    const delay = lastResult.outcome === "correct" ? FEEDBACK_MS.correct : FEEDBACK_MS.missed;
    const id = window.setTimeout(() => dispatch({ type: "next", now: performance.now() }), delay);
    return () => window.clearTimeout(id);
  }, [lastResult]);

  // Keyboard: Enter/Space skips the pause after a round.
  useEffect(() => {
    if (status !== "feedback") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || (e.key !== "Enter" && e.key !== " ")) return;
      e.preventDefault();
      dispatch({ type: "next", now: performance.now() });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [status]);

  const guess = useCallback(
    (countryId: CountryId) => dispatch({ type: "guess", countryId, now: performance.now() }),
    [],
  );
  const skip = useCallback(() => dispatch({ type: "skip", now: performance.now() }), []);

  const backToSetup = useCallback(() => {
    // The seed belonged to the finished game; a new game from the setup screen gets a fresh one.
    setConfig((c) => ({ ...c, seed: "" }));
    dispatch({ type: "exit" });
  }, []);

  const score =
    game && game.status !== "ready" ? game.results.reduce((sum, r) => sum + r.points, 0) : 0;

  return {
    countries,
    config,
    setConfig,
    error,
    game,
    status,
    lastResult,
    now,
    score,
    start,
    startNew: () => start(config.seed || randomSeed()),
    guess,
    skip,
    backToSetup,
  };
}

export type UseGame = ReturnType<typeof useGame>;
