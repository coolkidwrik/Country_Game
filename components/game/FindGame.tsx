"use client";

import { useCallback, useMemo, useState } from "react";
import type { GlobeCountry, GlobeFocus } from "@/components/globe/types";
import { getCountry } from "@/data";
import type { GameConfig } from "@/lib/game/types";
import { feedbackMessage, gameColors } from "./feedback";
import { GameScreen } from "./GameScreen";
import { useGame } from "./useGame";

/** Find mode: we name a country, you click it on the globe. */
export function FindGame({ initialConfig }: { initialConfig: GameConfig }) {
  const game = useGame(initialConfig);
  const { game: state, lastResult, guess } = game;

  // Names of clicked places that aren't quiz countries (e.g. Antarctica), for feedback messages.
  const [mapNames, setMapNames] = useState<Readonly<Record<string, string>>>({});
  const nameOf = (id: string) => getCountry(id)?.name ?? mapNames[id] ?? id;

  const handleCountryClick = useCallback(
    (country: GlobeCountry) => {
      setMapNames((names) =>
        country.id in names ? names : { ...names, [country.id]: country.name },
      );
      guess(country.id);
    },
    [guess],
  );

  // When a round is missed, fly to the answer so the player learns where it is.
  const focus = useMemo<GlobeFocus | null>(() => {
    if (lastResult && lastResult.outcome !== "correct") return { id: lastResult.targetId };
    return null;
  }, [lastResult]);

  const countryColors = useMemo(() => gameColors(state), [state]);
  const target =
    state?.status === "playing" || state?.status === "feedback" ? state.round.targetId : "";

  return (
    <GameScreen
      game={game}
      title="Find mode"
      description="We name a country, you click it. Up to 5 points each: you lose one every 5 seconds and one per wrong click, and three wrong clicks end the round."
      hud={{ verb: "Find", prompt: nameOf(target), testTargetId: target }}
      globe={{
        countryColors,
        onCountryClick: handleCountryClick,
        focus,
        ariaLabel: "Globe. Drag to rotate, scroll or pinch to zoom, click a country to answer.",
      }}
      feedback={feedbackMessage(state, nameOf, (name) => `That's ${name}`)}
    />
  );
}
