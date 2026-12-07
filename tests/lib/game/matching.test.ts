import { describe, expect, it } from "vitest";
import { COUNTRIES } from "@/data/countries";
import {
  findCountryByName,
  isCorrectAnswer,
  levenshtein,
  normalizeName,
  typoAllowance,
} from "@/lib/game/matching";

const country = (id: string) => {
  const found = COUNTRIES.find((c) => c.id === id);
  if (!found) throw new Error(`No country ${id}`);
  return found;
};
const check = (input: string, id: string) => isCorrectAnswer(input, country(id), COUNTRIES);

describe("normalizeName", () => {
  it.each([
    ["  Côte d'Ivoire ", "cote d ivoire"],
    ["São Tomé & Príncipe", "sao tome and principe"],
    ["St. Lucia", "saint lucia"],
    ["The Gambia", "gambia"],
    ["Guinea-Bissau", "guinea bissau"],
    ["THE", "the"],
    ["", ""],
  ])("normalises %j to %j", (input, expected) => {
    expect(normalizeName(input)).toBe(expected);
  });
});

describe("levenshtein", () => {
  it.each([
    ["", "", 0],
    ["abc", "", 3],
    ["", "abc", 3],
    ["kitten", "sitting", 3],
    ["peru", "peru", 0],
    ["austria", "australia", 2],
  ])("distance(%j, %j) = %i", (a, b, expected) => {
    expect(levenshtein(a, b)).toBe(expected);
    expect(levenshtein(b, a)).toBe(expected);
  });
});

describe("typoAllowance", () => {
  it("forgives nothing for short names and more for long ones", () => {
    expect(typoAllowance(4)).toBe(0);
    expect(typoAllowance(5)).toBe(1);
    expect(typoAllowance(8)).toBe(1);
    expect(typoAllowance(9)).toBe(2);
  });
});

describe("isCorrectAnswer", () => {
  it("accepts names and aliases in any case", () => {
    expect(check("kenya", "KEN")).toBe(true);
    expect(check("USA", "USA")).toBe(true);
    expect(check("united states of america", "USA")).toBe(true);
    expect(check("uk", "GBR")).toBe(true);
    expect(check("Czech Republic", "CZE")).toBe(true);
    expect(check("cote divoire", "CIV")).toBe(true);
    expect(check("St Lucia", "LCA")).toBe(true);
  });

  it("forgives small typos", () => {
    expect(check("Venezula", "VEN")).toBe(true);
    expect(check("Phillipines", "PHL")).toBe(true);
    expect(check("Kazakstan", "KAZ")).toBe(true);
  });

  it("does not accept another country's name", () => {
    expect(check("Niger", "NGA")).toBe(false);
    expect(check("Nigeria", "NER")).toBe(false);
    expect(check("Austria", "AUS")).toBe(false);
    expect(check("Australia", "AUT")).toBe(false);
    expect(check("Dominica", "DOM")).toBe(false);
    expect(check("Sudan", "SSD")).toBe(false);
    expect(check("Guinea", "GNB")).toBe(false);
    expect(check("Guinea", "GNQ")).toBe(false);
    expect(check("Iran", "IRQ")).toBe(false);
  });

  it("rejects typos that are as close to another country", () => {
    // "Nigerr" is one edit from Niger and two from Nigeria.
    expect(check("Nigerr", "NGA")).toBe(false);
    expect(check("Nigerr", "NER")).toBe(true);
  });

  it("rejects empty answers and short-name typos", () => {
    expect(check("", "PER")).toBe(false);
    expect(check("   ", "PER")).toBe(false);
    expect(check("Pero", "PER")).toBe(false);
  });
});

describe("findCountryByName", () => {
  it("finds exact names and aliases", () => {
    expect(findCountryByName("Holland", COUNTRIES)?.id).toBe("NLD");
    expect(findCountryByName("DRC", COUNTRIES)?.id).toBe("COD");
    expect(findCountryByName("Congo", COUNTRIES)?.id).toBe("COG");
  });

  it("finds a clear fuzzy match", () => {
    expect(findCountryByName("Argentna", COUNTRIES)?.id).toBe("ARG");
  });

  it("returns null when nothing is close enough or the match is ambiguous", () => {
    expect(findCountryByName("Atlantis", COUNTRIES)).toBeNull();
    expect(findCountryByName("", COUNTRIES)).toBeNull();
    // One edit from both Niger and Nigeria.
    expect(findCountryByName("Nigeri", COUNTRIES)).toBeNull();
  });
});
