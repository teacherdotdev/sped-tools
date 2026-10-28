// Shared contracts between the board UI, the board state module and (later) the
// symbol picker and backup. Change these only with care: saved boards, settings and
// backup files all persist these shapes.
import type { BoardColor } from "#lib/boardColors.ts";

/** Board colors are listed (and their ids defined) in the palette, boardColors.ts. */
export type { BoardColor };

/** Skin colors for people in ARASAAC pictograms (same ids as first-then). */
export const SKIN_TONES = [
  "light",
  "lightGolden",
  "medium",
  "tan",
  "dark",
  "darker",
  "deep",
  "deepest",
] as const;
export type SkinTone = (typeof SKIN_TONES)[number];

/** ARASAAC's seven hair colors for people in pictograms. */
export const HAIR_COLORS = [
  "blonde",
  "red",
  "brown",
  "darkBrown",
  "black",
  "gray",
  "white",
] as const;
export type HairColor = (typeof HAIR_COLORS)[number];

/** A symbol used as the reinforcer, or kept in recents or favorites. */
export type SymbolRef =
  | {
      kind: "arasaac";
      /** ARASAAC pictogram id (`_id` from the API). */
      id: number;
      /** Word shown under the symbol. Starts as the ARASAAC keyword; teacher may edit. */
      label: string;
      /** Skin color of the people drawn; omitted for ARASAAC's default (or no people). */
      skin?: SkinTone;
      /** Hair color of the people drawn; omitted for ARASAAC's default (or no people). */
      hair?: HairColor;
    }
  | {
      kind: "upload";
      /** Id of the image record in the browser database. */
      id: string;
      /** Word shown under the symbol. Starts as the upload's name; teacher may edit. */
      label: string;
    };

/** The one token board: what the student is working for and which tokens are earned. */
export interface Board {
  /** The reinforcer, or `null` before the teacher has chosen one. */
  reinforcer: SymbolRef | null;
  /** One entry per token, left to right; `true` is an earned token. Always `tokenCount` long. */
  earned: boolean[];
}

export interface Settings {
  /** How many tokens the student works toward, 1–10. */
  tokenCount: number;
  boardColor: BoardColor;
  /** Play a soft chime each time a token is earned (except the one that completes the board). */
  tokenEarnedSound: boolean;
  /** Play a rising chime when the board is completed. */
  completedSound: boolean;
}

export const MIN_TOKENS = 1;
export const MAX_TOKENS = 10;

/** Keys for small JSON state in localStorage. Prefixed so first-then can share a device. */
export const STORAGE_KEYS = {
  board: "token-board:board",
  settings: "token-board:settings",
} as const;

export const DEFAULT_SETTINGS: Settings = {
  tokenCount: 5,
  boardColor: "blue",
  tokenEarnedSound: false,
  completedSound: true,
};
