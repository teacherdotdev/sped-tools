// The board color palette: the one list of colors a teacher can give the board, in the
// order they're offered. The `BoardColor` type, the saved-settings check and every
// swatch come from this list, so a new color only needs adding here.
//
// Each color's text tone is checked in boardColors.test.ts: "I am working for" and the
// controls on every board stay at least 4.5:1. The controls only darken (light text)
// or lighten (dark text) the board behind their label, which can only raise that.
import { contrastRatio } from "#lib/contrast.ts";

export type BoardColorGroup = "classroom" | "highContrast";

interface Swatch<Id extends string = string> {
  id: Id;
  /** What a teacher would call it; also the swatch's spoken label. */
  name: string;
  /** Background of the whole board. */
  hex: string;
  /** Whether "I am working for" and the controls are light or dark on this color. */
  text: "light" | "dark";
  group: BoardColorGroup;
}

const PALETTE = [
  // Classroom colors: a plain white board, then the crayon colors teachers already
  // color-code students with.
  {
    id: "white",
    name: "White",
    hex: "#ffffff",
    text: "dark",
    group: "classroom",
  },
  {
    id: "red",
    name: "Red",
    hex: "#dc2626",
    text: "light",
    group: "classroom",
  },
  {
    id: "orange",
    name: "Orange",
    hex: "#f97316",
    text: "dark",
    group: "classroom",
  },
  {
    id: "yellow",
    name: "Yellow",
    hex: "#facc15",
    text: "dark",
    group: "classroom",
  },
  {
    id: "green",
    name: "Green",
    hex: "#16a34a",
    text: "dark",
    group: "classroom",
  },
  {
    id: "blue",
    name: "Blue",
    hex: "#1d6fd8",
    text: "light",
    group: "classroom",
  },
  {
    id: "purple",
    name: "Purple",
    hex: "#7c3aed",
    text: "light",
    group: "classroom",
  },
  {
    id: "pink",
    name: "Pink",
    hex: "#ec4899",
    text: "dark",
    group: "classroom",
  },
  {
    id: "brown",
    name: "Brown",
    hex: "#92400e",
    text: "light",
    group: "classroom",
  },
  // High contrast: neon colors and a black board for students with low vision.
  {
    id: "neonYellow",
    name: "Neon yellow",
    hex: "#ffff00",
    text: "dark",
    group: "highContrast",
  },
  {
    id: "neonGreen",
    name: "Neon green",
    hex: "#39ff14",
    text: "dark",
    group: "highContrast",
  },
  {
    id: "neonPink",
    name: "Neon pink",
    hex: "#ff10f0",
    text: "dark",
    group: "highContrast",
  },
  {
    id: "black",
    name: "Black",
    hex: "#000000",
    text: "light",
    group: "highContrast",
  },
] as const satisfies readonly Swatch[];

/** Background color of the token board. Saved in settings by its id. */
export type BoardColor = (typeof PALETTE)[number]["id"];
export type BoardColorSwatch = Swatch<BoardColor>;

/** Every board color, in the order the palette shows them. */
export const BOARD_COLORS: readonly BoardColorSwatch[] = PALETTE;

/** The palette's sections, in order. */
export const BOARD_COLOR_GROUPS: readonly {
  id: BoardColorGroup;
  title: string;
}[] = [
  { id: "classroom", title: "Classroom colors" },
  { id: "highContrast", title: "High contrast" },
];

/** The text colors used on the board (white, and Tailwind's slate-900). */
export const BOARD_TEXT_COLORS = {
  light: "#ffffff",
  dark: "#0f172a",
} as const;

export function isBoardColor(value: unknown): value is BoardColor {
  return BOARD_COLORS.some((color) => color.id === value);
}

/** A board color's swatch; anything unknown gets the default white. */
export function boardColorSwatch(color: BoardColor): BoardColorSwatch {
  return (
    BOARD_COLORS.find((swatch) => swatch.id === color) ??
    (BOARD_COLORS.find((swatch) => swatch.id === "white") as BoardColorSwatch)
  );
}

/**
 * Whether plain white circles (tokens, the reinforcer card) fade into this board, so
 * they need a thin outline to keep their shape: under 3:1, the minimum for shapes.
 */
export function whiteNeedsOutline(color: BoardColorSwatch): boolean {
  return contrastRatio("#ffffff", color.hex) < 3;
}
