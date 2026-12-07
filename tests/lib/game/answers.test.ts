import { describe, expect, it } from "vitest";
import { COUNTRIES } from "@/data/countries";
import { interpretTypedAnswer } from "@/lib/game/answers";

const country = (id: string) => COUNTRIES.find((c) => c.id === id)!;
const answer = (input: string, targetId: string) =>
  interpretTypedAnswer(input, country(targetId), COUNTRIES);

describe("interpretTypedAnswer", () => {
  it("recognises the right answer, including aliases and small typos", () => {
    expect(answer("Kenya", "KEN")).toEqual({ kind: "correct" });
    expect(answer("uk", "GBR")).toEqual({ kind: "correct" });
    expect(answer("Phillipines", "PHL")).toEqual({ kind: "correct" });
  });

  it("names the country when the answer is a different one", () => {
    expect(answer("Niger", "NGA")).toEqual({ kind: "wrong", country: country("NER") });
    expect(answer("Austria", "AUS")).toEqual({ kind: "wrong", country: country("AUT") });
    expect(answer("greenland", "ISL")).toEqual({ kind: "wrong", country: country("GRL") });
  });

  it("does not treat unrecognised text as a guess", () => {
    expect(answer("Atlantis", "KEN")).toEqual({ kind: "unknown" });
    // One edit from both Niger and Nigeria, so it's ambiguous rather than wrong.
    expect(answer("Nigeri", "KEN")).toEqual({ kind: "unknown" });
  });

  it("ignores empty input", () => {
    expect(answer("", "KEN")).toEqual({ kind: "empty" });
    expect(answer("  .  ", "KEN")).toEqual({ kind: "empty" });
  });
});
