// Social Narratives' own contracts: Stories, their Pages, and settings. Change these
// only with care: saved Stories, Story PDFs and backups all persist them. The words
// match GLOSSARY.md.

// Symbols, photos, appearance and language are shared by every app.
export * from "@sped-tools/shared/types.ts";

import type { BoardColor } from "@sped-tools/shared/colors/boardColors.ts";
import type {
  Appearance,
  Language,
  SymbolRef,
} from "@sped-tools/shared/types.ts";

export type { BoardColor };

/** How a Page arranges its Pictures and Text. */
export const LAYOUTS = ["above", "beside", "text"] as const;
export type LayoutId = (typeof LAYOUTS)[number];

/** How much of a Page its Pictures take up. */
export const PICTURE_SIZES = ["small", "medium", "large"] as const;
export type PictureSize = (typeof PICTURE_SIZES)[number];

/** The largest size a Story's Text is shown at; a full Page shrinks below it. */
export const TEXT_SIZES = ["small", "medium", "large", "xlarge"] as const;
export type TextSize = (typeof TEXT_SIZES)[number];

/** Paper the Story PDF is made for; the Page's shape follows it. */
export const PAPERS = ["letter", "a4"] as const;
export type Paper = (typeof PAPERS)[number];

/** The most Pictures one Page holds. */
export const MAX_PICTURES = 4;
export const MAX_TITLE_LENGTH = 80;
/** Generous: about two full pages of a paragraph each. Text shrinks to fit. */
export const MAX_TEXT_LENGTH = 600;
export const MAX_PAGES = 100;
export const MAX_STORIES = 200;
export const MAX_RECENTS = 24;

/** One landscape sheet of a Story: one block of Text and zero to four Pictures. */
export interface Page {
  id: string;
  /** Plain text; line breaks the Adult typed are kept. */
  text: string;
  layout: LayoutId;
  /** In the order they're shown, at most `MAX_PICTURES`. */
  pictures: SymbolRef[];
  pictureSize: PictureSize;
  /** This Page's own color, or `null` to follow the Story's. */
  background: BoardColor | null;
}

/** One social narrative, written for one Reader. */
export interface Story {
  id: string;
  /** Shown in the Story List and used to name the Story PDF; may be empty. */
  title: string;
  textSize: TextSize;
  background: BoardColor;
  /** Never empty. */
  pages: Page[];
  /** When the Story last changed (ms since 1970), to list the latest first. */
  updatedAt: number;
}

export interface Settings {
  /** Language used for ARASAAC search and keywords. */
  language: Language;
  /** Skin and hair color a symbol search starts with (changeable per search). */
  appearance: Appearance;
  /**
   * Every Page in black and white, on screen and in the Story PDF. Stories keep
   * their colors, which come back when this is turned off.
   */
  highContrast: boolean;
  paper: Paper;
}

/**
 * Keys for state in localStorage. Each is `<app id>:<name>`, matching `APP_CONFIG`
 * in app.ts. Never rename one once the app is live: saved Stories would vanish.
 */
export const STORAGE_KEYS = {
  stories: "social-narratives:stories",
  settings: "social-narratives:settings",
  recents: "social-narratives:recents",
  favorites: "social-narratives:favorites",
} as const;
