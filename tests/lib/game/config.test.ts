import { describe, expect, it } from "vitest";
import { defaultConfig, parseGameConfig, serializeGameConfig } from "@/lib/game/config";

const VALID = new Set(["world", "continent:africa", "group:eu"]);

describe("parseGameConfig", () => {
  it("returns defaults for an empty query", () => {
    expect(parseGameConfig("find", {}, VALID)).toEqual(defaultConfig("find"));
  });

  it("reads every setting", () => {
    const config = parseGameConfig(
      "find",
      new URLSearchParams(
        "pools=continent:africa,group:eu&match=all&include=un&rounds=25&borders=0&seed=abc123",
      ),
      VALID,
    );
    expect(config.pools).toEqual(["continent:africa", "group:eu"]);
    expect(config.groupMatch).toBe("all");
    expect(config.inclusion).toBe("un");
    expect(config.rules.rounds).toBe(25);
    expect(config.rules.borders).toBe(false);
    expect(config.seed).toBe("abc123");
  });

  it("accepts rounds=all and Next.js-style array params", () => {
    const config = parseGameConfig("find", { rounds: ["all", "5"], pools: undefined }, VALID);
    expect(config.rules.rounds).toBe("all");
  });

  it("falls back to defaults for invalid values instead of throwing", () => {
    const config = parseGameConfig(
      "find",
      { include: "everything", rounds: "-4", borders: "maybe", seed: "<script>", match: "some" },
      VALID,
    );
    const defaults = defaultConfig("find");
    expect(config.inclusion).toBe(defaults.inclusion);
    expect(config.rules.rounds).toBe(defaults.rules.rounds);
    expect(config.rules.borders).toBe(defaults.rules.borders);
    expect(config.seed).toBe("");
    expect(config.groupMatch).toBe("any");
  });

  it("drops unknown and duplicate pools, falling back to the world", () => {
    expect(parseGameConfig("find", { pools: "group:eu,mars,group:eu" }, VALID).pools).toEqual([
      "group:eu",
    ]);
    expect(parseGameConfig("find", { pools: "mars" }, VALID).pools).toEqual(["world"]);
  });
});

describe("answer setting", () => {
  it("accepts an answer type the mode supports and ignores others", () => {
    expect(parseGameConfig("flag", { answer: "type" }, VALID).answer).toBe("type");
    expect(parseGameConfig("flag", {}, VALID).answer).toBe("click-globe");
    expect(parseGameConfig("find", { answer: "type" }, VALID).answer).toBe("click-globe");
    expect(parseGameConfig("flag", { answer: "telepathy" }, VALID).answer).toBe("click-globe");
  });

  it("only puts a non-default answer type in the URL", () => {
    expect(serializeGameConfig(defaultConfig("flag")).has("answer")).toBe(false);
    const typed = { ...defaultConfig("flag"), answer: "type" as const };
    expect(serializeGameConfig(typed).get("answer")).toBe("type");
    expect(parseGameConfig("flag", serializeGameConfig(typed), VALID)).toEqual(typed);
  });
});

describe("fixed rules", () => {
  it("always applies a mode's fixed rules, whatever the URL says", () => {
    const merge = parseGameConfig("merge", { borders: "0" }, VALID);
    expect(merge.rules.borders).toBe(true);
    expect(merge.rules.decayIntervalMs).toBe(10_000);
    expect(defaultConfig("merge").rules).toMatchObject({ borders: true, decayIntervalMs: 10_000 });
  });

  it("fixes which places count for name them all", () => {
    expect(parseGameConfig("all", { include: "un" }, VALID)).toMatchObject({
      inclusion: "partially-recognised",
      rules: { rounds: "all" },
    });
  });

  it("leaves other modes' rules alone", () => {
    expect(parseGameConfig("find", { borders: "0" }, VALID).rules).toMatchObject({
      borders: false,
      decayIntervalMs: 5_000,
    });
  });
});

describe("serializeGameConfig", () => {
  it("round-trips through parseGameConfig", () => {
    const config = {
      ...defaultConfig("find"),
      pools: ["continent:africa", "group:eu"],
      inclusion: "all" as const,
      groupMatch: "all" as const,
      seed: "k7mq2xpa",
      rules: { ...defaultConfig("find").rules, rounds: "all" as const, borders: false },
    };
    const params = serializeGameConfig(config);
    expect(parseGameConfig("find", params, VALID)).toEqual(config);
  });

  it("leaves out an empty seed and the default group match", () => {
    expect(serializeGameConfig(defaultConfig("find")).has("seed")).toBe(false);
    expect(serializeGameConfig(defaultConfig("find")).has("match")).toBe(false);
  });
});
