import { describe, expect, it } from "vitest";
import { contrastRatio } from "#lib/contrast.ts";

describe("contrastRatio", () => {
  it("is 21 for black on white, either way round", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 5);
    expect(contrastRatio("#ffffff", "#000000")).toBeCloseTo(21, 5);
  });

  it("is 1 for a color against itself", () => {
    expect(contrastRatio("#1d6fd8", "#1d6fd8")).toBe(1);
  });

  it("matches published WCAG values", () => {
    // Tailwind blue-700 on white is a well-known 6.70:1.
    expect(contrastRatio("#1d4ed8", "#ffffff")).toBeCloseTo(6.7, 1);
    // Mid gray #777777 on white is the classic just-failing 4.48:1.
    expect(contrastRatio("#777777", "#ffffff")).toBeCloseTo(4.48, 2);
  });

  it("accepts upper-case hex", () => {
    expect(contrastRatio("#FFFFFF", "#000000")).toBeCloseTo(21, 5);
  });
});
