import { describe, expect, it } from "vitest";
import {
  BOARD_COLORS,
  BOARD_TEXT_COLORS,
  boardColorSwatch,
  isBoardColor,
  whiteNeedsOutline,
} from "#lib/boardColors.ts";
import { contrastRatio } from "#lib/contrast.ts";
import { DEFAULT_SETTINGS } from "#lib/types.ts";

describe("the board color palette", () => {
  it("has about 9 classroom colors and about 4 high-contrast colors", () => {
    const classroom = BOARD_COLORS.filter((c) => c.group === "classroom");
    const highContrast = BOARD_COLORS.filter((c) => c.group === "highContrast");

    expect(classroom.length).toBe(9);
    expect(highContrast.length).toBe(4);
  });

  it("includes white, the default board color", () => {
    expect(DEFAULT_SETTINGS.boardColor).toBe("white");
    expect(isBoardColor("white")).toBe(true);
  });

  it("gives every color a unique id, name and hex", () => {
    for (const key of ["id", "name", "hex"] as const) {
      const values = BOARD_COLORS.map((color) => color[key]);
      expect(new Set(values).size).toBe(values.length);
    }
  });

  it.each(BOARD_COLORS.map((color) => [color.name, color] as const))(
    "keeps %s text readable (at least 4.5:1)",
    (_, color) => {
      const text = BOARD_TEXT_COLORS[color.text];

      expect(contrastRatio(text, color.hex)).toBeGreaterThanOrEqual(4.5);
    },
  );

  it.each(BOARD_COLORS.map((color) => [color.name, color] as const))(
    "picks the more readable text color for %s",
    (_, color) => {
      const other = color.text === "light" ? "dark" : "light";

      expect(
        contrastRatio(BOARD_TEXT_COLORS[color.text], color.hex),
      ).toBeGreaterThan(contrastRatio(BOARD_TEXT_COLORS[other], color.hex));
    },
  );

  it("outlines white tokens on boards where white would fade away (under 3:1)", () => {
    for (const color of BOARD_COLORS) {
      expect(whiteNeedsOutline(color)).toBe(
        contrastRatio("#ffffff", color.hex) < 3,
      );
    }
    expect(whiteNeedsOutline(boardColorSwatch("neonYellow"))).toBe(true);
    expect(whiteNeedsOutline(boardColorSwatch("yellow"))).toBe(true);
    expect(whiteNeedsOutline(boardColorSwatch("white"))).toBe(true);
    expect(whiteNeedsOutline(boardColorSwatch("blue"))).toBe(false);
    expect(whiteNeedsOutline(boardColorSwatch("black"))).toBe(false);
  });

  it("looks up each color's swatch by id", () => {
    for (const color of BOARD_COLORS) {
      expect(boardColorSwatch(color.id)).toBe(color);
    }
  });

  it("only knows its own colors", () => {
    expect(isBoardColor("purple")).toBe(true);
    expect(isBoardColor("chartreuse")).toBe(false);
    expect(isBoardColor("Blue")).toBe(false);
    expect(isBoardColor(null)).toBe(false);
    expect(isBoardColor(3)).toBe(false);
  });
});
