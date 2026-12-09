import { describe, expect, it } from "vitest";
import { COUNTRIES } from "@/data/countries";
import iso from "@/data/iso-numeric.json";
import { getOutlinePath, hasOutline, OUTLINE_SIZE } from "@/data/outlines";

describe("outlines", () => {
  it("has an outline for every country except those with no usable shape", () => {
    const missing = COUNTRIES.filter((c) => !hasOutline(c.id)).map((c) => c.id);
    // Vatican City, plus atoll nations that are only specks when the whole country fits the box.
    expect(missing.sort()).toEqual(["FSM", "KIR", "MDV", "MHL", "PLW", "SYC", "TON", "TUV", "VAT"]);
  });

  it("stores each outline as an SVG path inside the 200×200 box", () => {
    for (const c of COUNTRIES) {
      const path = getOutlinePath(c.id);
      if (!path) continue;
      expect(path, c.id).toMatch(/^(M[\d. ]+Z)+$/);
      const numbers = path.match(/[\d.]+/g)!.map(Number);
      expect(Math.min(...numbers), c.id).toBeGreaterThanOrEqual(0);
      expect(Math.max(...numbers), c.id).toBeLessThanOrEqual(OUTLINE_SIZE);
    }
  });

  it("maps countries to the source map's three-digit codes", () => {
    for (const [id, code] of Object.entries(iso)) expect(code, id).toMatch(/^\d{3}$/);
    // Kosovo, Northern Cyprus and Somaliland have no code and are matched by name instead.
    expect(Object.keys(iso)).toHaveLength(COUNTRIES.length - 3);
  });
});
