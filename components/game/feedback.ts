import type { GameState } from "@/lib/game/reducer";
import type { CountryId } from "@/lib/game/types";
import { GAME_COLORS, OUTCOME_LABELS } from "./format";

type NameOf = (id: CountryId) => string;

/**
 * The message under the globe. `describeWrong` lets each mode phrase a wrong guess its own way
 * ("That's Niger" when you clicked it, "Not Niger" when you typed it).
 */
export function feedbackMessage(
  game: GameState | null,
  nameOf: NameOf,
  describeWrong: (wrongName: string) => string,
): string {
  if (!game || game.status === "ready" || game.status === "finished") return "";
  const target = nameOf(game.round.targetId);

  if (game.status === "feedback") {
    const result = game.results.at(-1);
    if (!result) return "";
    if (result.outcome === "correct") return `✓ Correct! +${result.points}`;
    return `✗ ${OUTCOME_LABELS[result.outcome]}. That was ${target}.`;
  }

  const lastWrong = game.round.wrongGuesses.at(-1);
  if (!lastWrong) return "";
  const left = game.session.config.rules.maxWrongGuesses - game.round.wrongGuesses.length;
  return `✗ ${describeWrong(nameOf(lastWrong))}. ${left} ${left === 1 ? "try" : "tries"} left.`;
}

/**
 * Globe colours for the current state: wrong guesses in orange, the answer in green when found or
 * yellow when revealed, and every round's result once the game is over. `highlightTarget` shows
 * the answer in yellow while playing (name mode points at the country you have to name).
 */
export function gameColors(
  game: GameState | null,
  { highlightTarget = false }: { highlightTarget?: boolean } = {},
): Record<CountryId, string> {
  const colors: Record<CountryId, string> = {};
  if (!game || game.status === "ready") return colors;

  if (game.status === "finished") {
    for (const r of game.results) {
      colors[r.targetId] = r.outcome === "correct" ? GAME_COLORS.correct : GAME_COLORS.wrong;
    }
    return colors;
  }

  for (const id of game.round.wrongGuesses) colors[id] = GAME_COLORS.wrong;
  if (game.status === "feedback") {
    const correct = game.results.at(-1)?.outcome === "correct";
    colors[game.round.targetId] = correct ? GAME_COLORS.correct : GAME_COLORS.reveal;
  } else if (highlightTarget) {
    colors[game.round.targetId] = GAME_COLORS.reveal;
  }
  return colors;
}
