import type { GameMode, GameModeId } from "./types";

/**
 * A mode is a prompt type combined with an answer type. New modes are mostly a new entry here
 * plus a UI for that prompt/answer pair; pools, scoring, seeding and sessions are shared.
 */
export const GAME_MODES: Record<GameModeId, GameMode> = {
  find: { id: "find", label: "Find mode", prompt: "name", answer: "click-globe" },
  name: { id: "name", label: "Name mode", prompt: "highlight", answer: "type" },
};
