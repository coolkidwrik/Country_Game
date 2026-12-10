"use client";

import { useMemo } from "react";
import { getNeighbours } from "@/components/globe/world";
import { getCountry } from "@/data";
import { neighbourPairRounds } from "@/lib/game/rounds";
import type { CountryId, GameConfig } from "@/lib/game/types";
import { AnswerInput } from "./AnswerInput";
import { feedbackMessage, gameColors } from "./feedback";
import { GameScreen } from "./GameScreen";
import { mergeView } from "./mergeView";
import { useGame } from "./useGame";
import { useTypedAnswers } from "./useGuesses";

const E2E = process.env.NEXT_PUBLIC_E2E === "1";
/** Module-level so useGame gets the same function on every render. */
const buildRounds = neighbourPairRounds(getNeighbours);
const ROUND_UNIT = ["merge", "merges"] as const;

const nameOf = (id: CountryId) => getCountry(id)?.name ?? id;

/** Shows which of the merged countries have been named so far, without giving away the rest. */
function FoundSlots({ targetIds, found }: { targetIds: CountryId[]; found: CountryId[] }) {
  const slots = [...found, ...Array<null>(targetIds.length - found.length).fill(null)];
  return (
    <ul className="flex flex-wrap justify-center gap-2" aria-label="Countries named so far">
      {slots.map((id, i) =>
        id ? (
          <li
            key={id}
            className="border-correct bg-correct/20 rounded-full border px-3 py-1 text-sm font-semibold"
          >
            ✓ {nameOf(id)}
          </li>
        ) : (
          <li
            key={`empty-${i}`}
            className="rounded-full border border-dashed border-neutral-500 px-3 py-1 text-sm text-neutral-400"
          >
            ?
          </li>
        ),
      )}
    </ul>
  );
}

/**
 * Spot the merge: the border between two neighbouring countries is hidden, and you have to spot
 * where and name both countries. Nothing is highlighted, and the camera shows the continent
 * rather than the pair. Each country scores when it's named, so a round is worth up to 10, on a
 * slower clock than other modes (see `fixedRules` in modes.ts). When the round ends, the border
 * comes back and the pair is coloured.
 */
export function MergeGame({ initialConfig }: { initialConfig: GameConfig }) {
  const game = useGame(initialConfig, { buildRounds, roundUnit: ROUND_UNIT });
  const { game: state, guess } = game;
  const typed = useTypedAnswers(state, guess);

  const round = state?.status === "playing" || state?.status === "feedback" ? state.round : null;
  const [a, b] = round?.targetIds ?? [];
  const roundIndex = round?.index;

  const focus = useMemo(
    () => (a && b && roundIndex !== undefined ? mergeView(a, b) : null),
    [a, b, roundIndex],
  );
  const hiddenBorders = useMemo(
    () => (state?.status === "playing" && a && b ? [[a, b] as const] : undefined),
    [state?.status, a, b],
  );
  // Everything stays grey while playing: finding the missing border is the challenge. Only wrong
  // guesses are coloured, and the pair is shown once the round is over.
  const countryColors = useMemo(() => gameColors(state), [state]);

  return (
    <GameScreen
      game={game}
      title="Spot the merge"
      description="Somewhere on the continent, the border between two neighbouring countries has been removed. Find the merged shape and name both countries, in any order. Each country scores up to 5 points when you name it (minus 1 every 10 seconds and per wrong answer), and three wrong answers end the round."
      hud={{
        verb: "Find the missing border and name both countries",
        prompt: round ? (
          <FoundSlots targetIds={round.targetIds} found={round.found.map((f) => f.id)} />
        ) : undefined,
        testTargetId: E2E ? round?.targetIds.join(",") : undefined,
      }}
      globe={{
        countryColors,
        interactive: false,
        focus,
        hiddenBorders,
        ariaLabel:
          "Globe of a continent where one border between two countries is missing. Drag to rotate, scroll or pinch to zoom.",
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
