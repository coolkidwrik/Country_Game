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

/** A running clock: "0:07.3", "12:04.0", "1:02:09.5". */
export function formatClock(ms: number): string {
  const tenths = Math.floor(Math.max(0, ms) / 100);
  const seconds = Math.floor(tenths / 10) % 60;
  const minutes = Math.floor(tenths / 600) % 60;
  const hours = Math.floor(tenths / 36_000);
  const ss = `${String(seconds).padStart(2, "0")}.${tenths % 10}`;
  return hours > 0 ? `${hours}:${String(minutes).padStart(2, "0")}:${ss}` : `${minutes}:${ss}`;
}
