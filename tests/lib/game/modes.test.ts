import { describe, expect, it } from "vitest";
import { ANSWER_LABELS, defaultAnswer, GAME_MODES, supportsAnswer } from "@/lib/game/modes";

describe("GAME_MODES", () => {
  it("pairs each mode's prompt with the ways it can be answered", () => {
    expect(GAME_MODES.find).toMatchObject({ prompt: "name", answers: ["click-globe"] });
    expect(GAME_MODES.name).toMatchObject({ prompt: "highlight", answers: ["type"] });
    expect(GAME_MODES.flag).toMatchObject({ prompt: "flag", answers: ["click-globe", "type"] });
    expect(GAME_MODES.outline).toMatchObject({
      prompt: "outline",
      answers: ["type", "click-globe"],
    });
    expect(GAME_MODES.merge).toMatchObject({
      prompt: "merged",
      answers: ["type"],
      fixedRules: { borders: true, decayIntervalMs: 10_000 },
    });
    expect(GAME_MODES.all).toMatchObject({
      prompt: "none",
      answers: ["type"],
      fixedRules: { rounds: "all" },
      fixedInclusion: "partially-recognised",
    });
    for (const [id, mode] of Object.entries(GAME_MODES)) {
      expect(mode.id).toBe(id);
      for (const answer of mode.answers) expect(ANSWER_LABELS[answer]).toBeTruthy();
    }
  });

  it("uses the first answer type as the default", () => {
    expect(defaultAnswer("flag")).toBe("click-globe");
    expect(defaultAnswer("name")).toBe("type");
    expect(defaultAnswer("outline")).toBe("type");
  });

  it("knows which answer types a mode supports", () => {
    expect(supportsAnswer("flag", "type")).toBe(true);
    expect(supportsAnswer("find", "type")).toBe(false);
    expect(supportsAnswer("flag", "telepathy")).toBe(false);
  });
});
