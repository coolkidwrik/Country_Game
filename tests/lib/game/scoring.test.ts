import { describe, expect, it } from "vitest";
import {
  DEFAULT_SCORING,
  currentPointProgress,
  maxScore,
  pointsAvailable,
  timeUntilNoPointsMs,
} from "@/lib/game/scoring";

describe("pointsAvailable", () => {
  it.each([
    [0, 5],
    [4_999, 5],
    [5_000, 4],
    [9_999, 4],
    [12_000, 3],
    [19_999, 2],
    [24_999, 1],
    [25_000, 0],
    [60_000, 0],
  ])("after %i ms with no wrong guesses gives %i points", (elapsed, expected) => {
    expect(pointsAvailable(elapsed, 0)).toBe(expected);
  });

  it("takes one point off per wrong guess", () => {
    expect(pointsAvailable(0, 1)).toBe(4);
    expect(pointsAvailable(0, 2)).toBe(3);
    expect(pointsAvailable(6_000, 2)).toBe(2);
  });

  it("gives nothing once the wrong-guess limit is reached", () => {
    expect(pointsAvailable(0, 3)).toBe(0);
    expect(pointsAvailable(0, 4)).toBe(0);
  });

  it("never goes below zero and treats negative time as zero", () => {
    expect(pointsAvailable(22_000, 2)).toBe(0);
    expect(pointsAvailable(-500, 0)).toBe(5);
  });

  it("respects custom rules", () => {
    const rules = { maxPoints: 10, decayIntervalMs: 1_000, maxWrongGuesses: 5 };
    expect(pointsAvailable(3_500, 1, rules)).toBe(6);
    expect(pointsAvailable(0, 5, rules)).toBe(0);
  });
});

describe("timeUntilNoPointsMs", () => {
  it("is 25 s with no wrong guesses and shrinks by 5 s per wrong guess", () => {
    expect(timeUntilNoPointsMs(0)).toBe(25_000);
    expect(timeUntilNoPointsMs(2)).toBe(15_000);
    expect(timeUntilNoPointsMs(9)).toBe(0);
  });
});

describe("currentPointProgress", () => {
  it("counts down from 1 to 0 within each 5 s interval", () => {
    expect(currentPointProgress(0)).toBe(1);
    expect(currentPointProgress(2_500)).toBeCloseTo(0.5);
    expect(currentPointProgress(5_000)).toBe(1);
    expect(currentPointProgress(-10)).toBe(1);
  });
});

describe("maxScore", () => {
  it("is rounds × max points", () => {
    expect(maxScore(10)).toBe(50);
    expect(maxScore(0, DEFAULT_SCORING)).toBe(0);
  });
});
