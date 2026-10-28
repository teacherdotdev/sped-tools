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

/** How people in ARASAAC pictograms are colored. */
export interface Appearance {
  skin: SkinTone;
  hair: HairColor;
}

/** Language used for ARASAAC symbol search and keywords. */
export const LANGUAGES = ["en", "es"] as const;
export type Language = (typeof LANGUAGES)[number];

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
      /** Id of the photo's `UploadRecord` in the browser database (`#lib/uploads/db.ts`). */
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
/** Longest word shown under a symbol. */
export const MAX_LABEL_LENGTH = 40;

/** Keys for small JSON state in localStorage. Prefixed so first-then can share a device. */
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
  // ARASAAC's own default drawing colors.
  appearance: { skin: "light", hair: "brown" },
  highContrast: false,
};

/**
 * Key identifying a symbol regardless of its word (for de-duping recents/favorites).
 * A pictogram recolored with a different skin or hair is a different symbol.
 */
export function symbolKey(ref: SymbolRef): string {
  let key = `${ref.kind}:${ref.id}`;
  if (ref.kind === "arasaac") {
    if (ref.skin) key += `:skin-${ref.skin}`;
    if (ref.hair) key += `:hair-${ref.hair}`;
  }
  return key;
}

/**
 * The teacher's saved symbols, as the symbol picker sees them. The picker is given
 * this rather than reaching into the board state, so it can be copied between apps.
 */
export interface SymbolLibrary {
  /** Recently chosen symbols, newest first. */
  readonly recents: readonly SymbolRef[];
  /** Starred symbols, newest first. */
  readonly favorites: readonly SymbolRef[];
  isFavorite(ref: SymbolRef): boolean;
  /** Star a symbol, or unstar it if it is already a favorite. */
  toggleFavorite(ref: SymbolRef): void;
  /**
   * A photo was deleted from this device: take it off the board and out of recents
   * and favorites.
   */
  forgetUpload(id: string): void;
}

/** A photo or image the teacher added, as stored in the browser database. */
export interface UploadRecord {
  id: string;
  /** The photo's name, e.g. "Mom" or "trampoline": its word when it is chosen. */
  name: string;
  /** Resized image (JPEG or PNG), at most 512px on the long edge. */
  blob: Blob;
  createdAt: number;
}
