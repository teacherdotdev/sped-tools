// First / Then's own contracts: the board and its settings. Change these only with
// care: board state, recents/favorites and backup files all persist these shapes.

// Symbols, photos, appearance and language are shared by every app.
export * from "@sped-tools/shared/types.ts";

/** Board colors are listed (and their ids defined) in the palette, boardColors.ts. */
export type { BoardColor };

import type { BoardColor } from "@sped-tools/shared/colors/boardColors.ts";
import {
  DEFAULT_APPEARANCE,
  type Appearance,
  type Language,
  type SymbolRef,
} from "@sped-tools/shared/types.ts";

/** How many steps the board shows, left to right. */
export type SlotCount = 2 | 3 | 4;

export const SLOT_COUNTS: readonly SlotCount[] = [2, 3, 4];
export const MAX_SLOTS = 4;

export interface BoardState {
  /**
   * Symbols in board order, always `MAX_SLOTS` long. Only the first `slotCount` are
   * shown; the rest are kept so switching layouts back and forth loses nothing.
   */
  slots: (SymbolRef | null)[];
  /** Steps tapped as done (shows a big checkmark). The last shown step never is. */
  done: boolean[];
}

/** Background color of a step's card on the board (the symbol box stays white). */
export type CardColor =
  "white" | "red" | "orange" | "yellow" | "green" | "blue" | "purple" | "pink";

export interface Settings {
  slotCount: SlotCount;
  /** Header words over each step, kept separately for each layout. */
  headings: Record<SlotCount, string[]>;
  /** Background behind the cards, e.g. the color of the student it's for. */
  boardColor: BoardColor;
  /** Card color for each step, kept separately for each layout. */
  cardColors: Record<SlotCount, CardColor[]>;
  /** Language used for ARASAAC search and keywords. */
  language: Language;
  /** Board shown on black, with ARASAAC symbols as bright line drawings. */
  highContrast: boolean;
  /** Skin and hair color a symbol search starts with (changeable per search). */
  appearance: Appearance;
}

/**
 * Keys for small JSON state in localStorage. Each is `<app id>:<name>`, matching
 * `APP_CONFIG` in app.ts, so a backup saves every one of them.
 */
export const STORAGE_KEYS = {
  board: "first-then:board",
  settings: "first-then:settings",
  recents: "first-then:recents",
  favorites: "first-then:favorites",
} as const;

export const DEFAULT_SETTINGS: Settings = {
  slotCount: 2,
  headings: {
    2: ["FIRST", "THEN"],
    3: ["FIRST", "NEXT", "THEN"],
    4: ["FIRST", "NEXT", "THEN", "LAST"],
  },
  boardColor: "white",
  cardColors: {
    2: ["white", "white"],
    3: ["white", "white", "white"],
    4: ["white", "white", "white", "white"],
  },
  language: "en",
  highContrast: false,
  appearance: { ...DEFAULT_APPEARANCE },
};

export function emptyBoard(): BoardState {
  return {
    slots: Array.from({ length: MAX_SLOTS }, () => null),
    done: Array.from({ length: MAX_SLOTS }, () => false),
  };
}
