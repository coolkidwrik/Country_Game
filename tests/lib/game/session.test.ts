import { describe, expect, it } from "vitest";
import { COUNTRIES } from "@/data/countries";
import { createSession, EmptyPoolError } from "@/lib/game/session";
import { neighbourPairRounds } from "@/lib/game/rounds";
import { makeConfig, makeSession, TEST_POOLS } from "./test-utils";

describe("createSession", () => {
  it("picks the requested number of distinct countries from the pool", () => {
    const session = makeSession({ pools: ["continent:africa"] });
    expect(session.rounds.flat()).toHaveLength(10);
    expect(new Set(session.rounds.flat()).size).toBe(10);
    const africa = new Set(COUNTRIES.filter((c) => c.continent === "Africa").map((c) => c.id));
    for (const id of session.rounds.flat()) expect(africa.has(id)).toBe(true);
  });

  it("is deterministic for a seed and differs between seeds", () => {
    expect(makeSession({ seed: "a" }).rounds.flat()).toEqual(
      makeSession({ seed: "a" }).rounds.flat(),
    );
    expect(makeSession({ seed: "a" }).rounds.flat()).not.toEqual(
      makeSession({ seed: "b" }).rounds.flat(),
    );
  });

  it("does not depend on the order pools were picked in", () => {
    const a = makeSession({ pools: ["group:g7", "group:eu"] }).rounds.flat();
    const b = makeSession({ pools: ["group:eu", "group:g7"] }).rounds.flat();
    expect(a).toEqual(b);
  });

  it("caps rounds at the pool size and supports 'all'", () => {
    const g7 = makeSession({ pools: ["group:g7"], rules: { rounds: 50 } });
    expect(g7.rounds.flat()).toHaveLength(7);
    expect(g7.poolSize).toBe(7);
    const all = makeSession({ pools: ["continent:europe"], rules: { rounds: "all" } });
    expect(all.rounds.flat()).toHaveLength(all.poolSize);
  });

  it("refuses an empty pool or a missing seed", () => {
    expect(() => createSession(makeConfig(), [], TEST_POOLS)).toThrow(EmptyPoolError);
    expect(() => createSession(makeConfig({ seed: "" }), COUNTRIES, TEST_POOLS)).toThrow(/seed/);
  });

  it("puts one country in each round by default", () => {
    for (const round of makeSession().rounds) expect(round).toHaveLength(1);
  });

  it("can build rounds with a different round builder", () => {
    // A made-up border map: France–Spain, France–Germany, Germany–Poland.
    const borders: Record<string, string[]> = {
      FRA: ["ESP", "DEU"],
      ESP: ["FRA"],
      DEU: ["FRA", "POL"],
      POL: ["DEU"],
    };
    const session = createSession(
      makeConfig({ pools: ["group:eu"], rules: { rounds: "all" } }),
      COUNTRIES,
      TEST_POOLS,
      neighbourPairRounds((id) => borders[id] ?? []),
    );
    for (const round of session.rounds) expect(round).toHaveLength(2);
    // Pairs never share a country, so FRA–ESP and DEU–POL, or FRA–DEU on its own.
    const used = session.rounds.flat();
    expect(new Set(used).size).toBe(used.length);
    expect(session.rounds.length).toBeGreaterThanOrEqual(1);
  });

  it("says so when the pool gives no rounds for the mode", () => {
    expect(() =>
      createSession(
        makeConfig({ pools: ["group:eu"] }),
        COUNTRIES,
        TEST_POOLS,
        neighbourPairRounds(() => []),
      ),
    ).toThrow(/don't give any rounds/);
  });
});
