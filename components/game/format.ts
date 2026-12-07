import type { RoundOutcome } from "@/lib/game/reducer";

export function formatSeconds(ms: number): string {
  return `${(ms / 1000).toFixed(1)} s`;
}

export const OUTCOME_LABELS: Record<RoundOutcome, string> = {
  correct: "Correct",
  "out-of-guesses": "Out of tries",
  "out-of-time": "Out of time",
  skipped: "Skipped",
};

/** Globe colours for game feedback (see the Okabe–Ito palette in globals.css). */
export const GAME_COLORS = {
  correct: "#009e73",
  wrong: "#d55e00",
  reveal: "#f0e442",
} as const;
