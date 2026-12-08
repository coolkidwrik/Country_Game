import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { COUNTRIES } from "@/data/countries";
import { getFlagUrl, hasFlag, haveSameFlag, LOOK_ALIKE_FLAGS } from "@/data/flags";
import iso2 from "@/data/iso2.json";

const publicDir = path.resolve(__dirname, "../../public");

describe("flags", () => {
  it("has a flag file for every country except the two flag-icons doesn't cover", () => {
    const missing = COUNTRIES.filter((c) => !hasFlag(c.id)).map((c) => c.id);
    expect(missing.sort()).toEqual(["CYN", "SOL"]);
    for (const c of COUNTRIES) {
      const url = getFlagUrl(c.id);
      if (!url) continue;
      expect(url).toMatch(/^\/flags\/[0-9a-f]{12}\.svg$/);
      expect(existsSync(path.join(publicDir, url)), `${c.id} → ${url}`).toBe(true);
    }
  });

  it("gives every country a different flag file", () => {
    const urls = COUNTRIES.map((c) => getFlagUrl(c.id)).filter(Boolean);
    expect(new Set(urls).size).toBe(urls.length);
  });

  it("has a valid two-letter code for every flag", () => {
    for (const [id, code] of Object.entries(iso2)) {
      expect(code, id).toMatch(/^[a-z]{2}$/);
    }
    expect(Object.keys(iso2)).toHaveLength(COUNTRIES.length - 2);
  });

  it("doesn't put the country code in the file name", () => {
    const file = readFileSync(path.join(publicDir, getFlagUrl("KEN")!), "utf8");
    expect(file).toContain("<svg");
    expect(getFlagUrl("KEN")).not.toMatch(/ke|ken/i);
  });
});

describe("haveSameFlag", () => {
  it("treats look-alike flags as the same, both ways round", () => {
    expect(haveSameFlag("TCD", "ROU")).toBe(true);
    expect(haveSameFlag("ROU", "TCD")).toBe(true);
    expect(haveSameFlag("MCO", "IDN")).toBe(true);
    expect(haveSameFlag("KEN", "KEN")).toBe(true);
    expect(haveSameFlag("TCD", "IDN")).toBe(false);
    for (const [a, b] of LOOK_ALIKE_FLAGS) expect(a).not.toBe(b);
  });
});
