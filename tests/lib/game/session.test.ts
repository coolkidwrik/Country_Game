import { describe, expect, it } from "vitest";
import { COUNTRIES } from "@/data/countries";
import { createSession, EmptyPoolError } from "@/lib/game/session";
import { makeConfig, makeSession, TEST_POOLS } from "./test-utils";

describe("createSession", () => {
  it("picks the requested number of distinct countries from the pool", () => {
    const session = makeSession({ pools: ["continent:africa"] });
    expect(session.targets).toHaveLength(10);
    expect(new Set(session.targets).size).toBe(10);
    const africa = new Set(COUNTRIES.filter((c) => c.continent === "Africa").map((c) => c.id));
    for (const id of session.targets) expect(africa.has(id)).toBe(true);
  });

  it("is deterministic for a seed and differs between seeds", () => {
    expect(makeSession({ seed: "a" }).targets).toEqual(makeSession({ seed: "a" }).targets);
    expect(makeSession({ seed: "a" }).targets).not.toEqual(makeSession({ seed: "b" }).targets);
  });

  it("does not depend on the order pools were picked in", () => {
    const a = makeSession({ pools: ["group:g7", "group:eu"] }).targets;
    const b = makeSession({ pools: ["group:eu", "group:g7"] }).targets;
    expect(a).toEqual(b);
  });

  it("caps rounds at the pool size and supports 'all'", () => {
    const g7 = makeSession({ pools: ["group:g7"], rules: { rounds: 50 } });
    expect(g7.targets).toHaveLength(7);
    expect(g7.poolSize).toBe(7);
    const all = makeSession({ pools: ["continent:europe"], rules: { rounds: "all" } });
    expect(all.targets).toHaveLength(all.poolSize);
  });

  it("refuses an empty pool or a missing seed", () => {
    expect(() => createSession(makeConfig(), [], TEST_POOLS)).toThrow(EmptyPoolError);
    expect(() => createSession(makeConfig({ seed: "" }), COUNTRIES, TEST_POOLS)).toThrow(/seed/);
  });
});
