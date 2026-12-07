import { describe, expect, it } from "vitest";
import { createRng, hashSeed, randomSeed, shuffle } from "@/lib/game/rng";

describe("hashSeed", () => {
  it("is stable and gives different values for different seeds", () => {
    expect(hashSeed("abc")).toBe(hashSeed("abc"));
    expect(hashSeed("abc")).not.toBe(hashSeed("abd"));
    expect(hashSeed("")).toBeGreaterThanOrEqual(0);
  });
});

describe("createRng", () => {
  it("repeats the same sequence for the same seed", () => {
    const a = createRng("seed-1");
    const b = createRng("seed-1");
    const seqA = Array.from({ length: 20 }, () => a());
    const seqB = Array.from({ length: 20 }, () => b());
    expect(seqA).toEqual(seqB);
  });

  it("gives a different sequence for a different seed", () => {
    const a = createRng("seed-1");
    const b = createRng("seed-2");
    expect(Array.from({ length: 5 }, () => a())).not.toEqual(Array.from({ length: 5 }, () => b()));
  });

  it("only returns values in [0, 1) and spreads them out", () => {
    const rng = createRng("spread");
    const buckets = new Array(10).fill(0);
    for (let i = 0; i < 10_000; i++) {
      const value = rng();
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
      buckets[Math.floor(value * 10)]++;
    }
    for (const count of buckets) expect(count).toBeGreaterThan(850);
  });
});

describe("shuffle", () => {
  const items = Array.from({ length: 50 }, (_, i) => i);

  it("returns a permutation without changing the input", () => {
    const copy = [...items];
    const result = shuffle(items, createRng("x"));
    expect(items).toEqual(copy);
    expect([...result].sort((a, b) => a - b)).toEqual(items);
    expect(result).not.toEqual(items);
  });

  it("is deterministic for a seed", () => {
    expect(shuffle(items, createRng("x"))).toEqual(shuffle(items, createRng("x")));
    expect(shuffle(items, createRng("x"))).not.toEqual(shuffle(items, createRng("y")));
  });

  it("handles empty and single-item arrays", () => {
    expect(shuffle([], createRng("x"))).toEqual([]);
    expect(shuffle(["a"], createRng("x"))).toEqual(["a"]);
  });
});

describe("randomSeed", () => {
  it("makes URL-safe seeds of the requested length", () => {
    const seed = randomSeed(12);
    expect(seed).toMatch(/^[a-z0-9]{12}$/);
    expect(randomSeed()).toHaveLength(8);
    expect(randomSeed()).not.toBe(randomSeed());
  });
});
