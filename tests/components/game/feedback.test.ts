import { describe, expect, it } from "vitest";
import { feedbackMessage, gameColors, listNames } from "@/components/game/feedback";
import { COUNTRIES } from "@/data/countries";
import { createSession } from "@/lib/game/session";
import { formatClock, GAME_COLORS } from "@/components/game/format";
import { gameReducer, initGameState, type GameAction, type GameState } from "@/lib/game/reducer";
import { makeConfig, makeSession, TEST_POOLS } from "../../lib/game/test-utils";

const session = makeSession({ pools: ["group:g7"], rules: { rounds: 2 } });
const [first, second] = session.rounds.map(([id]) => id) as [string, string];
const play = (...actions: GameAction[]): GameState =>
  actions.reduce(gameReducer, gameReducer(initGameState(session), { type: "start", now: 0 }));
const nameOf = (id: string) => `<${id}>`;
const wrong = (name: string) => `Not ${name}`;

describe("feedbackMessage", () => {
  it("is empty before any guess and outside a round", () => {
    expect(feedbackMessage(null, nameOf, wrong)).toBe("");
    expect(feedbackMessage(play(), nameOf, wrong)).toBe("");
    expect(feedbackMessage(initGameState(session), nameOf, wrong)).toBe("");
  });

  it("describes a wrong guess in the mode's words, with tries left", () => {
    const state = play({ type: "guess", countryId: "XXA", now: 100 });
    expect(feedbackMessage(state, nameOf, wrong)).toBe("✗ Not <XXA>. 2 tries left.");
    const twice = play(
      { type: "guess", countryId: "XXA", now: 100 },
      { type: "guess", countryId: "XXB", now: 200 },
    );
    expect(feedbackMessage(twice, nameOf, wrong)).toBe("✗ Not <XXB>. 1 try left.");
  });

  it("reports a correct answer or reveals a missed one", () => {
    expect(
      feedbackMessage(play({ type: "guess", countryId: first, now: 1_000 }), nameOf, wrong),
    ).toBe("✓ Correct! +5");
    expect(feedbackMessage(play({ type: "skip", now: 1_000 }), nameOf, wrong)).toBe(
      `✗ Skipped. That was <${first}>.`,
    );
  });
});

describe("gameColors", () => {
  it("colours nothing before the game starts", () => {
    expect(gameColors(null)).toEqual({});
    expect(gameColors(initGameState(session))).toEqual({});
  });

  it("marks wrong guesses and only highlights the target when asked", () => {
    const state = play({ type: "guess", countryId: "XXA", now: 100 });
    expect(gameColors(state)).toEqual({ XXA: GAME_COLORS.wrong });
    expect(gameColors(state, { highlightTargets: true })).toEqual({
      XXA: GAME_COLORS.wrong,
      [first]: GAME_COLORS.reveal,
    });
  });

  it("shows the answer green when found and yellow when missed", () => {
    expect(gameColors(play({ type: "guess", countryId: first, now: 100 }))[first]).toBe(
      GAME_COLORS.correct,
    );
    expect(gameColors(play({ type: "skip", now: 100 }))[first]).toBe(GAME_COLORS.reveal);
  });

  it("shows every round's result at the end", () => {
    const finished = play(
      { type: "guess", countryId: first, now: 100 },
      { type: "next", now: 200 },
      { type: "skip", now: 300 },
      { type: "next", now: 400 },
    );
    expect(gameColors(finished)).toEqual({
      [first]: GAME_COLORS.correct,
      [second]: GAME_COLORS.wrong,
    });
  });
});

describe("with several countries per round", () => {
  const pairs = createSession(makeConfig({ pools: ["group:g7"] }), COUNTRIES, TEST_POOLS, () => [
    ["FRA", "DEU"],
  ]);
  const playPairs = (...actions: GameAction[]): GameState =>
    actions.reduce(gameReducer, gameReducer(initGameState(pairs), { type: "start", now: 0 }));

  it("says how many are left after each find", () => {
    const state = playPairs({ type: "guess", countryId: "FRA", now: 100 });
    expect(feedbackMessage(state, nameOf, wrong)).toBe("✓ <FRA>! One more to go.");
  });

  it("names every country when the round is missed, and mentions points kept", () => {
    const state = playPairs(
      { type: "guess", countryId: "FRA", now: 100 },
      { type: "skip", now: 200 },
    );
    expect(feedbackMessage(state, nameOf, wrong)).toBe("✗ Skipped. That was <FRA> and <DEU>. (+5)");
  });

  it("keeps the merged shape one colour while playing, then shows what was found", () => {
    const playing = playPairs({ type: "guess", countryId: "FRA", now: 100 });
    expect(gameColors(playing, { highlightTargets: true })).toEqual({
      FRA: GAME_COLORS.reveal,
      DEU: GAME_COLORS.reveal,
    });
    const over = playPairs(
      { type: "guess", countryId: "FRA", now: 100 },
      { type: "skip", now: 200 },
    );
    expect(gameColors(over)).toEqual({ FRA: GAME_COLORS.correct, DEU: GAME_COLORS.reveal });
  });
});

describe("listNames", () => {
  it("joins names naturally", () => {
    expect(listNames([], nameOf)).toBe("");
    expect(listNames(["A"], nameOf)).toBe("<A>");
    expect(listNames(["A", "B"], nameOf)).toBe("<A> and <B>");
    expect(listNames(["A", "B", "C"], nameOf)).toBe("<A>, <B> and <C>");
  });
});

describe("formatClock", () => {
  it("shows minutes, seconds and tenths, adding hours when needed", () => {
    expect(formatClock(0)).toBe("0:00.0");
    expect(formatClock(7_340)).toBe("0:07.3");
    expect(formatClock(724_000)).toBe("12:04.0");
    expect(formatClock(3_729_500)).toBe("1:02:09.5");
    expect(formatClock(-5)).toBe("0:00.0");
  });
});
