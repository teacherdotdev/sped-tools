// Types shared by every app: symbols (ARASAAC pictograms and the teacher's photos),
// how people in pictograms are colored, and the search language. Change these only
// with care: saved boards, recents, favorites and backup files all persist them.

/** Skin colors for people in ARASAAC pictograms (see `arasaac/appearance.ts`). */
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

/** ARASAAC's own default drawing colors. */
export const DEFAULT_APPEARANCE: Appearance = { skin: "light", hair: "brown" };

/** Language used for ARASAAC symbol search and keywords. */
export const LANGUAGES = ["en", "es"] as const;
export type Language = (typeof LANGUAGES)[number];

/** A symbol shown on a board, or kept in recents or favorites. */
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
      /** Id of the photo's `UploadRecord` in the browser database (`uploads/db.ts`). */
      id: string;
      /** Word shown under the symbol. Starts as the upload's name; teacher may edit. */
      label: string;
    };

/** Longest word shown under a symbol. */
export const MAX_LABEL_LENGTH = 40;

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
 * this rather than reaching into an app's state.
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
