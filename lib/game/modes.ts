import type { AnswerType, GameMode, GameModeId } from "./types";

/**
 * A mode is a prompt type combined with the ways it can be answered. New modes are mostly a new
 * entry here plus a UI for that prompt; pools, scoring, seeding and sessions are shared.
 */
export const GAME_MODES: Record<GameModeId, GameMode> = {
  find: { id: "find", label: "Find mode", prompt: "name", answers: ["click-globe"] },
  name: { id: "name", label: "Name mode", prompt: "highlight", answers: ["type"] },
  flag: { id: "flag", label: "Flag mode", prompt: "flag", answers: ["click-globe", "type"] },
  merge: {
    id: "merge",
    label: "Spot the merge",
    prompt: "merged",
    answers: ["type"],
    fixedRules: { borders: true, decayIntervalMs: 10_000 },
  },
  all: {
    id: "all",
    label: "Name them all",
    prompt: "none",
    answers: ["type"],
    fixedRules: { rounds: "all" },
    fixedInclusion: "partially-recognised",
  },
  outline: {
    id: "outline",
    label: "Outline mode",
    prompt: "outline",
    answers: ["type", "click-globe"],
  },
};

export const ANSWER_LABELS: Record<AnswerType, string> = {
  "click-globe": "Click it on the globe",
  type: "Type its name",
  "multiple-choice": "Pick from four options",
};

export function defaultAnswer(mode: GameModeId): AnswerType {
  return GAME_MODES[mode].answers[0];
}

export function supportsAnswer(mode: GameModeId, answer: string): answer is AnswerType {
  return (GAME_MODES[mode].answers as readonly string[]).includes(answer);
}
