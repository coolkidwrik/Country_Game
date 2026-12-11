import { describe, expect, it } from "vitest";
import { COUNTRIES } from "@/data/countries";
import { COUNTED_WITH } from "@/data/territories";
import {
  elapsedMs,
  matchTypedName,
  missedIds,
  nameAllReducer,
  startNameAll,
  type MatchContext,
  type NameAllAction,
  type NameAllState,
} from "@/lib/game/nameAll";

const run = (state: NameAllState, ...actions: NameAllAction[]) =>
  actions.reduce(nameAllReducer, state);

describe("nameAllReducer", () => {
  const start = () => startNameAll(["FRA", "DEU", "ITA"], 1_000);

  it("records each country with the time since the start", () => {
    const state = run(start(), { type: "name", id: "DEU", now: 3_500 });
    expect(state.named).toEqual([{ id: "DEU", atMs: 2_500 }]);
    expect(state.status).toBe("playing");
  });

  it("ignores repeats and countries outside the pool", () => {
    const once = run(start(), { type: "name", id: "FRA", now: 2_000 });
    expect(run(once, { type: "name", id: "FRA", now: 2_500 })).toBe(once);
    expect(run(once, { type: "name", id: "JPN", now: 2_500 })).toBe(once);
  });

  it("stops the clock when every country is named", () => {
    const done = run(
      start(),
      { type: "name", id: "FRA", now: 2_000 },
      { type: "name", id: "ITA", now: 3_000 },
      { type: "name", id: "DEU", now: 4_000 },
    );
    expect(done).toMatchObject({ status: "finished", endedAt: 4_000, gaveUp: false });
    expect(elapsedMs(done, 99_000)).toBe(3_000);
    expect(missedIds(done)).toEqual([]);
  });

  it("stops the clock on giving up and lists what was missed, in pool order", () => {
    const gaveUp = run(
      start(),
      { type: "name", id: "ITA", now: 2_000 },
      { type: "give-up", now: 5_000 },
    );
    expect(gaveUp).toMatchObject({ status: "finished", endedAt: 5_000, gaveUp: true });
    expect(missedIds(gaveUp)).toEqual(["FRA", "DEU"]);
    expect(run(gaveUp, { type: "name", id: "FRA", now: 6_000 })).toBe(gaveUp);
  });

  it("keeps the clock running while playing", () => {
    expect(elapsedMs(start(), 7_000)).toBe(6_000);
    expect(elapsedMs(start(), 0)).toBe(0);
  });
});

describe("matchTypedName", () => {
  const context = (targets: string[], named: string[] = []): MatchContext => ({
    countries: COUNTRIES,
    targets: new Set(targets),
    named: new Set(named),
    territories: new Set(Object.keys(COUNTED_WITH)),
  });
  const africa = COUNTRIES.filter((c) => c.continent === "Africa").map((c) => c.id);
  const kind = (input: string, ctx: MatchContext, mode: "live" | "submit") =>
    matchTypedName(input, ctx, mode).kind;

  it("accepts an exact name or alias while typing", () => {
    expect(matchTypedName("kenya", context(africa), "live")).toMatchObject({
      kind: "named",
      country: { id: "KEN" },
    });
    expect(kind("Ivory Coast", context(africa), "live")).toBe("named");
    expect(kind("ken", context(africa), "live")).toBe("no-match");
  });

  it("waits when the name starts another unnamed country's name", () => {
    expect(kind("Niger", context(africa), "live")).toBe("wait");
    expect(kind("Guinea", context(africa), "live")).toBe("wait");
    // Once Nigeria is named, Niger no longer needs to wait.
    expect(kind("Niger", context(africa, ["NGA"]), "live")).toBe("named");
    // Enter accepts it straight away.
    expect(kind("Niger", context(africa), "submit")).toBe("named");
  });

  it("only forgives typos on Enter", () => {
    expect(kind("Mozambiqe", context(africa), "live")).toBe("no-match");
    expect(kind("Mozambiqe", context(africa), "submit")).toBe("named");
  });

  it("recognises countries already named", () => {
    expect(kind("Kenya", context(africa, ["KEN"]), "live")).toBe("already-named");
    expect(kind("Kenya", context(africa, ["KEN"]), "submit")).toBe("already-named");
  });

  it("gives territories nothing, and only says why on Enter", () => {
    const world = COUNTRIES.map((c) => c.id).filter((id) => !(id in COUNTED_WITH));
    expect(kind("Greenland", context(world), "live")).toBe("no-match");
    expect(kind("Greenland", context(world), "submit")).toBe("territory");
    expect(kind("Hong Kong", context(world), "submit")).toBe("territory");
  });

  it("recognises real countries outside the pool on Enter", () => {
    expect(kind("Japan", context(africa), "live")).toBe("no-match");
    expect(kind("Japan", context(africa), "submit")).toBe("not-in-quiz");
  });

  it("ignores empty input and gibberish", () => {
    expect(kind("", context(africa), "submit")).toBe("no-match");
    expect(kind("Atlantis", context(africa), "submit")).toBe("no-match");
  });
});
