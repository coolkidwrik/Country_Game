import { describe, expect, it } from "vitest";
import {
  gameReducer,
  initGameState,
  lastResult,
  summarize,
  type GameState,
} from "@/lib/game/reducer";
import { COUNTRIES } from "@/data/countries";
import { createSession } from "@/lib/game/session";
import { makeConfig, makeSession, TEST_POOLS } from "./test-utils";

const session = makeSession({ pools: ["group:g7"], rules: { rounds: 3 } });
const [first, second, third] = session.rounds.map(([id]) => id) as [string, string, string];
const wrong = (target: string) => (target === "XXA" ? "XXB" : "XXA");

function play(state: GameState, ...actions: Parameters<typeof gameReducer>[1][]): GameState {
  return actions.reduce(gameReducer, state);
}

function started(at = 1_000): Extract<GameState, { status: "playing" }> {
  const state = play(initGameState(session), { type: "start", now: at });
  if (state.status !== "playing") throw new Error("expected playing");
  return state;
}

describe("gameReducer", () => {
  it("starts in ready and moves to the first round on start", () => {
    const state = started(1_000);
    expect(state.round).toEqual({
      index: 0,
      targetIds: [first],
      startedAt: 1_000,
      wrongGuesses: [],
      found: [],
    });
    expect(state.results).toEqual([]);
  });

  it("scores a fast correct guess with full points", () => {
    const state = play(started(0), { type: "guess", countryId: first, now: 3_000 });
    expect(state.status).toBe("feedback");
    expect(lastResult(state)).toEqual({
      targetIds: [first],
      found: [first],
      outcome: "correct",
      wrongGuesses: [],
      elapsedMs: 3_000,
      points: 5,
    });
  });

  it("takes off a point per wrong guess and per 5 seconds", () => {
    const state = play(
      started(0),
      { type: "guess", countryId: "XXA", now: 1_000 },
      { type: "guess", countryId: first, now: 6_000 },
    );
    expect(lastResult(state)).toMatchObject({
      outcome: "correct",
      points: 3,
      wrongGuesses: ["XXA"],
    });
  });

  it("ignores repeat clicks on the same wrong country", () => {
    const state = play(
      started(0),
      { type: "guess", countryId: "XXA", now: 100 },
      { type: "guess", countryId: "XXA", now: 200 },
    );
    expect(state.status === "playing" && state.round.wrongGuesses).toEqual(["XXA"]);
  });

  it("ends the round with 0 points on the third wrong guess", () => {
    const state = play(
      started(0),
      { type: "guess", countryId: "XXA", now: 100 },
      { type: "guess", countryId: "XXB", now: 200 },
      { type: "guess", countryId: "XXC", now: 300 },
    );
    expect(lastResult(state)).toMatchObject({ outcome: "out-of-guesses", points: 0 });
  });

  it("ends the round when time runs out", () => {
    const before = play(started(0), { type: "tick", now: 24_999 });
    expect(before.status).toBe("playing");
    const after = play(before, { type: "tick", now: 25_000 });
    expect(lastResult(after)).toMatchObject({
      outcome: "out-of-time",
      points: 0,
      elapsedMs: 25_000,
    });
  });

  it("runs out of time sooner after wrong guesses", () => {
    const state = play(
      started(0),
      { type: "guess", countryId: "XXA", now: 1_000 },
      { type: "guess", countryId: "XXB", now: 2_000 },
      { type: "tick", now: 15_000 },
    );
    expect(lastResult(state)).toMatchObject({ outcome: "out-of-time" });
  });

  it("does not credit a correct guess that arrives after time ran out", () => {
    const state = play(started(0), { type: "guess", countryId: first, now: 26_000 });
    expect(lastResult(state)).toMatchObject({ outcome: "out-of-time", points: 0 });
  });

  it("ends as out of time when a wrong guess uses up the last point", () => {
    const state = play(
      started(0),
      { type: "guess", countryId: "XXA", now: 1_000 },
      { type: "guess", countryId: "XXB", now: 16_000 },
    );
    expect(lastResult(state)).toMatchObject({
      outcome: "out-of-time",
      wrongGuesses: ["XXA", "XXB"],
    });
  });

  it("records a skip with 0 points", () => {
    const state = play(started(0), { type: "skip", now: 2_000 });
    expect(lastResult(state)).toMatchObject({ outcome: "skipped", points: 0, elapsedMs: 2_000 });
  });

  it("ignores actions that do not apply to the current state", () => {
    const ready = initGameState(session);
    expect(play(ready, { type: "guess", countryId: first, now: 0 })).toBe(ready);
    expect(play(ready, { type: "next", now: 0 })).toBe(ready);
    expect(play(ready, { type: "tick", now: 0 })).toBe(ready);
    expect(play(ready, { type: "skip", now: 0 })).toBe(ready);

    const playing = started();
    expect(play(playing, { type: "start", now: 5 })).toBe(playing);
    expect(play(playing, { type: "next", now: 5 })).toBe(playing);

    const feedback = play(playing, { type: "skip", now: 2_000 });
    expect(play(feedback, { type: "guess", countryId: second, now: 2_100 })).toBe(feedback);
    expect(play(feedback, { type: "tick", now: 99_000 })).toBe(feedback);
    expect(lastResult(playing)).toBeUndefined();
  });

  it("plays a whole game through to finished", () => {
    const end = play(
      started(0),
      { type: "guess", countryId: first, now: 2_000 }, // 5
      { type: "next", now: 3_000 },
      { type: "guess", countryId: wrong(second), now: 4_000 },
      { type: "guess", countryId: second, now: 9_000 }, // 6 s, 1 wrong → 3
      { type: "next", now: 10_000 },
      { type: "skip", now: 11_000 }, // 0
      { type: "next", now: 12_000 },
    );
    expect(end.status).toBe("finished");
    expect(end.status === "finished" && end.results.map((r) => r.targetIds[0])).toEqual([
      first,
      second,
      third,
    ]);
    expect(summarize(session, end.status === "finished" ? end.results : [])).toEqual({
      score: 8,
      maxScore: 15,
      correct: 2,
      rounds: 3,
      accuracy: 2 / 3,
      totalTimeMs: 2_000 + 6_000 + 1_000,
    });
  });

  it("starts each round's clock at the moment of next", () => {
    const state = play(started(0), { type: "skip", now: 1_000 }, { type: "next", now: 50_000 });
    expect(state.status === "playing" && state.round).toMatchObject({
      index: 1,
      startedAt: 50_000,
    });
  });
});

describe("summarize", () => {
  it("handles a game with no results yet", () => {
    expect(summarize(session, [])).toMatchObject({ score: 0, correct: 0, accuracy: 0 });
  });
});

describe("rounds with several countries", () => {
  const pairs = createSession(
    makeConfig({ pools: ["group:g7"], rules: { rounds: "all" } }),
    COUNTRIES,
    TEST_POOLS,
    () => [
      ["FRA", "DEU"],
      ["ITA", "GBR"],
    ],
  );
  const startPairs = () => play(initGameState(pairs), { type: "start", now: 0 });

  it("keeps the round going until every country is found", () => {
    const state = play(startPairs(), { type: "guess", countryId: "FRA", now: 1_000 });
    expect(state.status).toBe("playing");
    expect(state.status === "playing" && state.round).toMatchObject({
      found: [{ id: "FRA", points: 5 }],
      lastGuess: { id: "FRA", correct: true },
    });
  });

  it("scores each country at the moment it's found", () => {
    const state = play(
      startPairs(),
      { type: "guess", countryId: "FRA", now: 1_000 }, // 5
      { type: "guess", countryId: "ESP", now: 2_000 }, // wrong
      { type: "guess", countryId: "DEU", now: 6_000 }, // 6 s, 1 wrong → 3
    );
    expect(lastResult(state)).toMatchObject({
      targetIds: ["FRA", "DEU"],
      found: ["FRA", "DEU"],
      outcome: "correct",
      points: 8,
    });
  });

  it("ignores naming a found country again", () => {
    const once = play(startPairs(), { type: "guess", countryId: "FRA", now: 1_000 });
    expect(play(once, { type: "guess", countryId: "FRA", now: 1_500 })).toBe(once);
  });

  it("keeps the points for countries found before the round ends early", () => {
    const skipped = play(
      startPairs(),
      { type: "guess", countryId: "FRA", now: 1_000 },
      { type: "skip", now: 2_000 },
    );
    expect(lastResult(skipped)).toMatchObject({ outcome: "skipped", found: ["FRA"], points: 5 });

    const timedOut = play(
      startPairs(),
      { type: "guess", countryId: "FRA", now: 1_000 },
      { type: "tick", now: 25_000 },
    );
    expect(lastResult(timedOut)).toMatchObject({
      outcome: "out-of-time",
      found: ["FRA"],
      points: 5,
    });
  });

  it("counts every country towards the best possible score", () => {
    expect(summarize(pairs, [])).toMatchObject({ maxScore: 20, rounds: 2 });
  });
});
