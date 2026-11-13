// Visual Timetable's own contracts: timetables, their steps, and settings. Change these
// only with care: saved timetables, recents/favorites and backup files all persist them.

// Symbols, photos, appearance and language are shared by every app.
export * from "@sped-tools/shared/types.ts";

import type { BoardColor } from "@sped-tools/shared/colors/boardColors.ts";
import type {
  Appearance,
  Language,
  SymbolRef,
} from "@sped-tools/shared/types.ts";

export type { BoardColor };

/** Fewest and most steps a timetable can have (students use about 4 to 10). */
export const MIN_STEPS = 1;
export const MAX_STEPS = 10;
/** Steps a new timetable starts with: most students use 4 or 5. */
export const NEW_TIMETABLE_STEPS = 4;
export const MAX_NAME_LENGTH = 40;
export const MAX_TIMETABLES = 100;
export const MAX_RECENTS = 24;

/** One activity on a timetable, e.g. "Morning meeting". */
export interface Step {
  /** Stable id, so moving a step up or down keeps it the same step on screen. */
  id: string;
  /** The picture and word; `null` until the teacher chooses one. */
  symbol: SymbolRef | null;
  /** Checked off: the picture is grayed and half covered by a green check. */
  done: boolean;
}

/**
 * A saved timetable, e.g. "Sam · Monday morning". Teachers keep several (one per
 * student and part of the day) and switch between them.
 */
export interface Timetable {
  id: string;
  name: string;
  /** Background behind the steps, so a student recognizes the timetable as theirs. */
  boardColor: BoardColor;
  /** Top to bottom. Always between `MIN_STEPS` and `MAX_STEPS` long. */
  steps: Step[];
}

export interface Settings {
  /** The timetable on screen. */
  currentId: string;
  /** Language used for ARASAAC search and keywords. */
  language: Language;
  /** Skin and hair color a symbol search starts with (changeable per search). */
  appearance: Appearance;
  /**
   * Bright yellow line-art symbols on black, for students with low vision. App-wide:
   * it replaces every timetable's background color while it's on.
   */
  highContrast: boolean;
}

/**
 * Keys for small JSON state in localStorage. Each is `<app id>:<name>`, matching
 * `APP_CONFIG` in app.ts, so a backup saves every one of them.
 */
export const STORAGE_KEYS = {
  timetables: "visual-timetable:timetables",
  settings: "visual-timetable:settings",
  recents: "visual-timetable:recents",
  favorites: "visual-timetable:favorites",
} as const;
