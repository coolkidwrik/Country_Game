"use client";

import { useMemo } from "react";
import type { GlobeFocus } from "@/components/globe/types";
import { getCountry } from "@/data";
import type { GameConfig } from "@/lib/game/types";
import { AnswerInput } from "./AnswerInput";
import { feedbackMessage, gameColors } from "./feedback";
import { GameScreen } from "./GameScreen";
import { useGame } from "./useGame";
import { useTypedAnswers } from "./useGuesses";

const E2E = process.env.NEXT_PUBLIC_E2E === "1";
/** Closer than the default camera distance, so small countries are visible when we fly there. */
const FOCUS_DISTANCE = 2.2;

const nameOf = (id: string) => getCountry(id)?.name ?? id;

/** Name mode: the globe flies to a highlighted country and you type its name. */
export function NameGame({ initialConfig }: { initialConfig: GameConfig }) {
  const game = useGame(initialConfig);
  const { game: state, guess } = game;
  const typed = useTypedAnswers(state, guess);

  const round = state?.status === "playing" || state?.status === "feedback" ? state.round : null;
  const targetId = round?.targetIds[0];
  const roundIndex = round?.index;

  // Fly to each new round's country. Keyed on the round, so it doesn't refly on every render.
  const focus = useMemo<GlobeFocus | null>(
    () =>
      targetId !== undefined && roundIndex !== undefined
        ? { id: targetId, distance: FOCUS_DISTANCE }
        : null,
    [targetId, roundIndex],
  );
  const countryColors = useMemo(() => gameColors(state, { highlightTargets: true }), [state]);

  return (
    <GameScreen
      game={game}
      title="Name mode"
      description="The globe flies to a highlighted country and you type its name. Up to 5 points each: you lose one every 5 seconds and one per wrong answer, and three wrong answers end the round. Small typos are fine."
      hud={{ verb: "Name the highlighted country", testTargetId: E2E ? targetId : undefined }}
      globe={{
        countryColors,
        interactive: false,
        focus,
        ariaLabel:
          "Globe showing the highlighted country to name. Drag to rotate, scroll or pinch to zoom.",
      }}
      feedback={typed.note ?? feedbackMessage(state, nameOf, (name) => `Not ${name}`)}
      controls={
        <AnswerInput
          roundKey={roundIndex ?? -1}
          disabled={state?.status !== "playing"}
          onSubmit={typed.submit}
          onType={typed.clearNote}
        />
      }
    />
  );
}
