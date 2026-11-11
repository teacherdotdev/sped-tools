// Choice Board's own contracts: boards, their layouts, and settings. Change these only
// with care: saved boards, recents/favorites and backup files all persist them.

// Symbols, photos, appearance and language are shared by every app.
export * from "@sped-tools/shared/types.ts";

import type { BoardColor } from "@sped-tools/shared/colors/boardColors.ts";
import type {
  Appearance,
  Language,
  SymbolRef,
} from "@sped-tools/shared/types.ts";

export type { BoardColor };

/**
 * Grid layouts, as teachers name them: columns × rows on a landscape screen. On a
 * portrait screen a wide layout turns sideways (4 × 2 shows as 2 across, 4 down), so
 * the pictures stay big. From 2 choices to 10.
 */
export const LAYOUTS = [
  { id: "2x1", columns: 2, rows: 1 },
  { id: "3x1", columns: 3, rows: 1 },
  { id: "2x2", columns: 2, rows: 2 },
  { id: "3x2", columns: 3, rows: 2 },
  { id: "4x2", columns: 4, rows: 2 },
  { id: "3x3", columns: 3, rows: 3 },
  { id: "5x2", columns: 5, rows: 2 },
] as const;

export type Layout = (typeof LAYOUTS)[number];
export type LayoutId = Layout["id"];

/** The most choices a board can show (5 × 2). */
export const MAX_CHOICES = 10;
/** New boards start as 2 × 2. */
export const NEW_BOARD_LAYOUT: LayoutId = "2x2";
export const MAX_NAME_LENGTH = 40;
export const MAX_BOARDS = 100;
export const MAX_RECENTS = 24;

/**
 * A saved choice board, e.g. "Lucas · reinforcers" or "Choice time". Teachers keep
 * several (one per student or activity) and switch between them.
 */
export interface Board {
  id: string;
  name: string;
  /** Background behind the choices, so a student recognizes the board as theirs. */
  boardColor: BoardColor;
  layout: LayoutId;
  /**
   * Always `MAX_CHOICES` long, in reading order; `null` is an empty spot. A layout
   * shows the first so many, so a smaller layout hides the rest without losing them.
   */
  choices: (SymbolRef | null)[];
}

export interface Settings {
  /** The board on screen. */
  currentId: string;
  /** Language used for ARASAAC search and keywords. */
  language: Language;
  /** Skin and hair color a symbol search starts with (changeable per search). */
  appearance: Appearance;
  /**
   * Bright yellow line-art symbols on black, for students with low vision. App-wide:
   * it replaces every board's background color while it's on.
   */
  highContrast: boolean;
  /** A chime when a student chooses. */
  chime: boolean;
}

/**
 * Keys for small JSON state in localStorage. Each is `<app id>:<name>`, matching
 * `APP_CONFIG` in app.ts, so a backup saves every one of them.
 */
export const STORAGE_KEYS = {
  boards: "choice-board:boards",
  settings: "choice-board:settings",
  recents: "choice-board:recents",
  favorites: "choice-board:favorites",
} as const;
