// Token Board's own contracts: the board and its settings. Change these only with
// care: saved boards, settings and backup files all persist these shapes.
import type { BoardColor } from "@sped-tools/shared/colors/boardColors.ts";

/** Board colors are listed (and their ids defined) in the palette, boardColors.ts. */
export type { BoardColor };

// Symbols, photos, appearance and language are shared by every app.
export * from "@sped-tools/shared/types.ts";

import {
  DEFAULT_APPEARANCE,
  type Appearance,
  type Language,
  type SymbolRef,
} from "@sped-tools/shared/types.ts";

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
  /** Language used for ARASAAC symbol search and keywords. */
  language: Language;
  /** Skin and hair color a symbol search starts with (changeable per search). */
  appearance: Appearance;
  /**
   * For students with low vision: pictograms are drawn as bright line art on a black
   * reinforcer card (and in the symbol picker), whatever the board color.
   */
  highContrast: boolean;
}

export const MIN_TOKENS = 1;
export const MAX_TOKENS = 10;

/** Most symbols kept in recents (newest first). Favorites have no limit. */
export const MAX_RECENTS = 24;

/**
 * Keys for small JSON state in localStorage. Each is `<app id>:<name>`, matching
 * `APP_CONFIG` in app.ts, so a backup saves every one of them.
 */
export const STORAGE_KEYS = {
  board: "token-board:board",
  settings: "token-board:settings",
  recents: "token-board:recents",
  favorites: "token-board:favorites",
} as const;

export const DEFAULT_SETTINGS: Settings = {
  tokenCount: 5,
  boardColor: "white",
  tokenEarnedSound: false,
  completedSound: true,
  language: "en",
  appearance: { ...DEFAULT_APPEARANCE },
  highContrast: false,
};
