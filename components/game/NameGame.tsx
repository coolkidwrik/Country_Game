"use client";

import { useCallback, useMemo, useState } from "react";
import type { GlobeFocus } from "@/components/globe/types";
import { COUNTRIES, getCountry } from "@/data";
import { interpretTypedAnswer } from "@/lib/game/answers";
import type { GameConfig } from "@/lib/game/types";
import { AnswerInput } from "./AnswerInput";
import { feedbackMessage, gameColors } from "./feedback";
import { GameScreen } from "./GameScreen";
import { useGame } from "./useGame";

const E2E = process.env.NEXT_PUBLIC_E2E === "1";
/** Closer than the default camera distance, so small countries are visible when we fly there. */
const FOCUS_DISTANCE = 2.2;

const nameOf = (id: string) => getCountry(id)?.name ?? id;

/** Name mode: the globe flies to a highlighted country and you type its name. */
export function NameGame({ initialConfig }: { initialConfig: GameConfig }) {
  const game = useGame(initialConfig);
  const { game: state, guess } = game;
  // A note about the last answer that didn't count as a guess (unknown name, repeat guess).
  // Tagged with its round so it disappears when the round changes.
  const [note, setNoteState] = useState<{ round: number; text: string } | null>(null);

  const round = state?.status === "playing" || state?.status === "feedback" ? state.round : null;
  const targetId = round?.targetId;
  const roundIndex = round?.index;
  const setNote = useCallback(
    (text: string | null) =>
      setNoteState(text === null || roundIndex === undefined ? null : { round: roundIndex, text }),
    [roundIndex],
  );

  // Fly to each new round's country. Keyed on the round, so it doesn't refly on every render.
  const focus = useMemo<GlobeFocus | null>(
    () =>
      targetId !== undefined && roundIndex !== undefined
        ? { id: targetId, distance: FOCUS_DISTANCE }
        : null,
    [targetId, roundIndex],
  );
  const countryColors = useMemo(() => gameColors(state, { highlightTarget: true }), [state]);

  const handleSubmit = useCallback(
    (input: string): boolean => {
      if (state?.status !== "playing") return false;
      const target = getCountry(state.round.targetId);
      if (!target) return false;

      const result = interpretTypedAnswer(input, target, COUNTRIES);
      switch (result.kind) {
        case "empty":
          return false;
        case "unknown":
          setNote(`“${input.trim()}” isn't a country we know. Check the spelling.`);
          return false; // keep the text so it can be fixed
        case "correct":
          setNote(null);
          guess(target.id);
          return true;
        case "wrong":
          if (state.round.wrongGuesses.includes(result.country.id)) {
            setNote(`You already guessed ${result.country.name}.`);
            return true;
          }
          setNote(null);
          guess(result.country.id);
          return true;
      }
    },
    [state, guess, setNote],
  );

  const engineFeedback = feedbackMessage(state, nameOf, (name) => `Not ${name}`);
  const feedback =
    state?.status === "playing" && note && note.round === roundIndex ? note.text : engineFeedback;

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
      feedback={feedback}
      controls={
        <AnswerInput
          roundKey={roundIndex ?? -1}
          disabled={state?.status !== "playing"}
          onSubmit={handleSubmit}
          onType={() => setNote(null)}
        />
      }
    />
  );
}
