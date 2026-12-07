import { describe, expect, it } from "vitest";
import { GAME_MODES } from "@/lib/game/modes";

describe("GAME_MODES", () => {
  it("defines find and name mode as prompt + answer pairs", () => {
    expect(GAME_MODES.find).toMatchObject({ prompt: "name", answer: "click-globe" });
    expect(GAME_MODES.name).toMatchObject({ prompt: "highlight", answer: "type" });
    for (const [id, mode] of Object.entries(GAME_MODES)) expect(mode.id).toBe(id);
  });
});
