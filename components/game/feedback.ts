import type { GameState } from "@/lib/game/reducer";
import type { CountryId } from "@/lib/game/types";
import { GAME_COLORS, OUTCOME_LABELS } from "./format";

type NameOf = (id: CountryId) => string;

/** "Kenya", "Kenya and Tanzania", "Kenya, Uganda and Tanzania". */
export function listNames(ids: readonly CountryId[], nameOf: NameOf): string {
  const names = ids.map(nameOf);
  return names.length <= 1
    ? (names[0] ?? "")
    : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
}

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
  const { round } = game;

  if (game.status === "feedback") {
    const result = game.results.at(-1);
    if (!result) return "";
    if (result.outcome === "correct") return `✓ Correct! +${result.points}`;
    const kept = result.points > 0 ? ` (+${result.points})` : "";
    return `✗ ${OUTCOME_LABELS[result.outcome]}. That was ${listNames(result.targetIds, nameOf)}.${kept}`;
  }

  const last = round.lastGuess;
  if (!last) return "";
  if (last.correct) {
    const left = round.targetIds.length - round.found.length;
    return `✓ ${nameOf(last.id)}! ${left === 1 ? "One more" : `${left} more`} to go.`;
  }
  const left = game.session.config.rules.maxWrongGuesses - round.wrongGuesses.length;
  return `✗ ${describeWrong(nameOf(last.id))}. ${left} ${left === 1 ? "try" : "tries"} left.`;
}

/**
 * Globe colours for the current state: wrong guesses in orange, and once a round is over its
 * countries in green (found) or yellow (revealed). At the end of the game every round's
 * countries are shown green (found) or orange (missed).
 *
 * `highlightTargets` shows the round's countries in yellow while playing, for modes that point
 * at what to name (name mode, spot the merge). They stay yellow even once found, so a merged
 * shape doesn't split apart before the round is over.
 */
export function gameColors(
  game: GameState | null,
  { highlightTargets = false }: { highlightTargets?: boolean } = {},
): Record<CountryId, string> {
  const colors: Record<CountryId, string> = {};
  if (!game || game.status === "ready") return colors;

  if (game.status === "finished") {
    for (const r of game.results) {
      for (const id of r.targetIds) {
        colors[id] = r.found.includes(id) ? GAME_COLORS.correct : GAME_COLORS.wrong;
      }
    }
    return colors;
  }

  const { round } = game;
  for (const id of round.wrongGuesses) colors[id] = GAME_COLORS.wrong;
  if (game.status === "feedback") {
    const found = game.results.at(-1)?.found ?? [];
    for (const id of round.targetIds) {
      colors[id] = found.includes(id) ? GAME_COLORS.correct : GAME_COLORS.reveal;
    }
  } else if (highlightTargets) {
    for (const id of round.targetIds) colors[id] = GAME_COLORS.reveal;
  }
  return colors;
}
