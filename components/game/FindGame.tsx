"use client";

import { useMemo } from "react";
import type { GlobeFocus } from "@/components/globe/types";
import type { GameConfig } from "@/lib/game/types";
import { feedbackMessage, gameColors } from "./feedback";
import { GameScreen } from "./GameScreen";
import { useGame } from "./useGame";
import { useGlobeClicks } from "./useGuesses";

/** Find mode: we name a country, you click it on the globe. */
export function FindGame({ initialConfig }: { initialConfig: GameConfig }) {
  const game = useGame(initialConfig);
  const { game: state, lastResult, guess } = game;
  const { onCountryClick, nameOf } = useGlobeClicks(state, guess);

  // When a round is missed, fly to the answer so the player learns where it is.
  const focus = useMemo<GlobeFocus | null>(() => {
    if (lastResult && lastResult.outcome !== "correct") return { id: lastResult.targetIds[0]! };
    return null;
  }, [lastResult]);

  const countryColors = useMemo(() => gameColors(state), [state]);
  const target =
    state?.status === "playing" || state?.status === "feedback" ? state.round.targetIds[0]! : "";

  return (
    <GameScreen
      game={game}
      title="Find mode"
      description="We name a country, you click it. Up to 5 points each: you lose one every 5 seconds and one per wrong click, and three wrong clicks end the round."
      hud={{ verb: "Find", prompt: nameOf(target), testTargetId: target }}
      globe={{
        countryColors,
        onCountryClick,
        focus,
        ariaLabel: "Globe. Drag to rotate, scroll or pinch to zoom, click a country to answer.",
      }}
      feedback={feedbackMessage(state, nameOf, (name) => `That's ${name}`)}
    />
  );
}
