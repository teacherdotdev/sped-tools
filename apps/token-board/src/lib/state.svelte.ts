// The board state module: the one token board and its settings, as reactive state
// (Svelte 5 runes) saved to localStorage.
//
// It also keeps the teacher's recent and favorite symbols, which the symbol picker
// reads through the small `SymbolLibrary` interface (see types.ts).
//
// Everything it needs from the outside world is passed in (`TokenBoardDeps`), so tests
// can run it in node with an in-memory storage stand-in and a sound recorder. The app
// uses the single `app` instance at the bottom of this file.
import { pictogramLook } from "@sped-tools/shared/arasaac/appearance.ts";
import { isBoardColor } from "@sped-tools/shared/colors/boardColors.ts";
import { mergeFavorites } from "@sped-tools/shared/symbolRefs.ts";
import {
  createWebAudioPlayer,
  type Sound,
  type SoundPlayer,
} from "#lib/sounds.ts";
import {
  DEFAULT_SETTINGS,
  HAIR_COLORS,
  LANGUAGES,
  MAX_LABEL_LENGTH,
  MAX_RECENTS,
  MAX_TOKENS,
  MIN_TOKENS,
  SKIN_TONES,
  STORAGE_KEYS,
  symbolKey,
  type Appearance,
  type Board,
  type BoardColor,
  type Language,
  type Settings,
  type SymbolLibrary,
  type SymbolRef,
} from "#lib/types.ts";

/** The part of `window.localStorage` the board uses. */
export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

/** What the board state module is given from outside. */
export interface TokenBoardDeps {
  /** Where the board and settings are saved; `null` keeps them for this session only. */
  storage: KeyValueStorage | null;
  /**
   * Plays the sounds the board asks for. The board decides which sound fits each tap
   * and whether the teacher has it turned on; leave it out for a silent board.
   */
  sounds?: SoundPlayer | null;
}

// ---------------------------------------------------------------------------
// Validation: anything read from storage is untrusted (old versions, manual edits,
// corrupt backups), so each shape is checked and repaired.

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isOneOf<T extends string>(
  list: readonly T[],
  value: unknown,
): value is T {
  return list.includes(value as T);
}

function toSymbolRef(value: unknown): SymbolRef | null {
  if (!isRecord(value)) return null;
  const label = typeof value.label === "string" ? value.label : "";
  if (
    value.kind === "arasaac" &&
    typeof value.id === "number" &&
    Number.isFinite(value.id)
  ) {
    // Unknown colors are dropped, and so are ARASAAC's defaults, so the same
    // picture always has the same `symbolKey`.
    return {
      kind: "arasaac",
      id: value.id,
      label,
      ...pictogramLook(value.skin, value.hair),
    };
  }
  if (value.kind === "upload" && typeof value.id === "string" && value.id) {
    return { kind: "upload", id: value.id, label };
  }
  return null;
}

function toTokenCount(value: unknown): number {
  if (typeof value !== "number" || !Number.isInteger(value)) {
    return DEFAULT_SETTINGS.tokenCount;
  }
  return Math.min(MAX_TOKENS, Math.max(MIN_TOKENS, value));
}

/** Each color checked on its own, so one bad color keeps the other. */
function toAppearance(value: unknown): Appearance {
  const raw = isRecord(value) ? value : {};
  return {
    skin: isOneOf(SKIN_TONES, raw.skin)
      ? raw.skin
      : DEFAULT_SETTINGS.appearance.skin,
    hair: isOneOf(HAIR_COLORS, raw.hair)
      ? raw.hair
      : DEFAULT_SETTINGS.appearance.hair,
  };
}

function toSettings(value: unknown): Settings {
  const raw = isRecord(value) ? value : {};
  return {
    tokenCount: toTokenCount(raw.tokenCount),
    boardColor: isBoardColor(raw.boardColor)
      ? raw.boardColor
      : DEFAULT_SETTINGS.boardColor,
    tokenEarnedSound:
      typeof raw.tokenEarnedSound === "boolean"
        ? raw.tokenEarnedSound
        : DEFAULT_SETTINGS.tokenEarnedSound,
    completedSound:
      typeof raw.completedSound === "boolean"
        ? raw.completedSound
        : DEFAULT_SETTINGS.completedSound,
    language: isOneOf(LANGUAGES, raw.language)
      ? raw.language
      : DEFAULT_SETTINGS.language,
    appearance: toAppearance(raw.appearance),
    highContrast:
      typeof raw.highContrast === "boolean"
        ? raw.highContrast
        : DEFAULT_SETTINGS.highContrast,
  };
}

/** Valid symbols only, each once (by `symbolKey`), keeping the first of each. */
function toSymbolList(value: unknown, max = Infinity): SymbolRef[] {
  if (!Array.isArray(value)) return [];
  // A plain Set used only while parsing; never reactive state.
  // eslint-disable-next-line svelte/prefer-svelte-reactivity
  const seen = new Set<string>();
  const list: SymbolRef[] = [];
  for (const item of value) {
    const ref = toSymbolRef(item);
    if (!ref) continue;
    const key = symbolKey(ref);
    if (seen.has(key)) continue;
    seen.add(key);
    list.push(ref);
    if (list.length >= max) break;
  }
  return list;
}

/** A word as shown under a symbol: trimmed, at most `MAX_LABEL_LENGTH` characters. */
function toLabel(word: string): string {
  return word.trim().slice(0, MAX_LABEL_LENGTH);
}

function emptyTokens(tokenCount: number): boolean[] {
  return Array.from({ length: tokenCount }, () => false);
}

/** A saved list of a different length can't be trusted, so it starts empty. */
function toBoard(value: unknown, tokenCount: number): Board {
  const raw = isRecord(value) ? value : {};
  const earned =
    Array.isArray(raw.earned) && raw.earned.length === tokenCount
      ? raw.earned.map((token) => token === true)
      : emptyTokens(tokenCount);
  return { reinforcer: toSymbolRef(raw.reinforcer), earned };
}

// ---------------------------------------------------------------------------
// Storage helpers. Storage can throw (private mode, full, blocked) and its contents
// can be corrupt; neither may break the board.

function load<T>(
  storage: KeyValueStorage | null,
  key: string,
  parse: (value: unknown) => T,
): T {
  let raw: string | null = null;
  try {
    raw = storage?.getItem(key) ?? null;
  } catch {
    // Storage unavailable: fall through to defaults.
  }
  if (raw === null) return parse(undefined);
  try {
    return parse(JSON.parse(raw));
  } catch {
    return parse(undefined);
  }
}

function save(storage: KeyValueStorage | null, key: string, value: unknown) {
  try {
    storage?.setItem(key, JSON.stringify(value));
  } catch {
    // Storage full or unavailable: the board keeps working for this session.
  }
}

// ---------------------------------------------------------------------------

export class TokenBoard implements SymbolLibrary {
  readonly #storage: KeyValueStorage | null;
  readonly #sounds: SoundPlayer | null;

  /** Read-only from outside: change it through the actions below. */
  settings = $state.raw<Settings>(DEFAULT_SETTINGS);
  /** Read-only from outside: change it through the actions below. */
  board = $state.raw<Board>({ reinforcer: null, earned: [] });
  /** Recently chosen reinforcers, newest first, at most `MAX_RECENTS`. Read-only from outside. */
  recents = $state.raw<readonly SymbolRef[]>([]);
  /** Starred symbols, newest first. Read-only from outside. */
  favorites = $state.raw<readonly SymbolRef[]>([]);

  #completed = $derived(this.board.earned.every(Boolean));
  // Rebuilt whenever favorites change and never mutated, so a plain Set is enough.
  // eslint-disable-next-line svelte/prefer-svelte-reactivity
  #favoriteKeys = $derived(new Set(this.favorites.map(symbolKey)));

  constructor({ storage, sounds = null }: TokenBoardDeps) {
    this.#storage = storage;
    this.#sounds = sounds;
    this.#load();
  }

  /**
   * Read the board, settings, recents and favorites again from storage, e.g. after
   * another tab changed them or restored a backup, so this tab's next change doesn't
   * write its older copy over them. Saved data is checked and repaired as on opening;
   * nothing is written back and no sound is asked for. Without storage, the board
   * kept for this session stays as it is.
   */
  reloadFromStorage(): void {
    if (this.#storage) this.#load();
  }

  #load(): void {
    const storage = this.#storage;
    this.settings = load(storage, STORAGE_KEYS.settings, toSettings);
    this.board = load(storage, STORAGE_KEYS.board, (value) =>
      toBoard(value, this.settings.tokenCount),
    );
    this.recents = load(storage, STORAGE_KEYS.recents, (value) =>
      toSymbolList(value, MAX_RECENTS),
    );
    this.favorites = load(storage, STORAGE_KEYS.favorites, (value) =>
      toSymbolList(value),
    );
  }

  /** Every token is earned. Derived from the tokens; never saved on its own. */
  get completed(): boolean {
    return this.#completed;
  }

  /**
   * Flip one token between empty and earned, leaving every other token as it is.
   * Earning the token that completes the board asks only for the completed sound;
   * earning any other token asks for the token-earned sound; each only if it's on.
   * Making a token empty is silent, so corrections aren't rewarded with noise.
   */
  toggleToken(index: number): void {
    const { earned } = this.board;
    if (!Number.isInteger(index) || index < 0 || index >= earned.length) return;
    const next = [...earned];
    next[index] = !next[index];
    this.#setBoard({ ...this.board, earned: next });
    if (!next[index]) return;
    if (next.every(Boolean)) {
      if (this.settings.completedSound) this.#play("completed");
    } else if (this.settings.tokenEarnedSound) {
      this.#play("tokenEarned");
    }
  }

  /** Make every token empty, ready to start again. */
  clear(): void {
    this.#setBoard({
      ...this.board,
      earned: emptyTokens(this.settings.tokenCount),
    });
  }

  /**
   * Set how many tokens the student works toward. The count is rounded to a whole
   * number and kept within 1–10; a count that isn't a number is ignored. A new count
   * empties every token (even on a completed board); the same count changes nothing.
   */
  setTokenCount(count: number): void {
    if (Number.isNaN(count)) return;
    const tokenCount = Math.min(
      MAX_TOKENS,
      Math.max(MIN_TOKENS, Math.round(count)),
    );
    if (tokenCount === this.settings.tokenCount) return;
    this.#setSettings({ ...this.settings, tokenCount });
    this.#setBoard({ ...this.board, earned: emptyTokens(tokenCount) });
  }

  /**
   * Set the board's background color, e.g. to the color of the student it's for. A
   * color not in the palette is ignored. Tokens and the reinforcer are left as they are.
   */
  setBoardColor(color: BoardColor): void {
    if (!isBoardColor(color) || color === this.settings.boardColor) return;
    this.#setSettings({ ...this.settings, boardColor: color });
  }

  /** Turn the soft chime for each earned token on or off. */
  setTokenEarnedSound(on: boolean): void {
    if (on === this.settings.tokenEarnedSound) return;
    this.#setSettings({ ...this.settings, tokenEarnedSound: on });
  }

  /** Turn the rising chime for a completed board on or off. */
  setCompletedSound(on: boolean): void {
    if (on === this.settings.completedSound) return;
    this.#setSettings({ ...this.settings, completedSound: on });
  }

  /** Search ARASAAC in English or Spanish. A language the search doesn't offer is ignored. */
  setLanguage(language: Language): void {
    if (!isOneOf(LANGUAGES, language) || language === this.settings.language) {
      return;
    }
    this.#setSettings({ ...this.settings, language });
  }

  /**
   * Set the skin and hair color each symbol search starts with. An appearance with an
   * unknown skin or hair color is ignored.
   */
  setAppearance(appearance: Appearance): void {
    if (
      !isRecord(appearance) ||
      !isOneOf(SKIN_TONES, appearance.skin) ||
      !isOneOf(HAIR_COLORS, appearance.hair)
    ) {
      return;
    }
    const { skin, hair } = appearance;
    const current = this.settings.appearance;
    if (skin === current.skin && hair === current.hair) return;
    this.#setSettings({ ...this.settings, appearance: { skin, hair } });
  }

  /** Turn high contrast (bright line-art symbols on black) on or off. */
  setHighContrast(on: boolean): void {
    if (typeof on !== "boolean" || on === this.settings.highContrast) return;
    this.#setSettings({ ...this.settings, highContrast: on });
  }

  /** Empty the Recent list, leaving favorites as they are. */
  clearRecents(): void {
    if (this.recents.length === 0) return;
    this.#setRecents([]);
  }

  /**
   * Show a symbol as the reinforcer and put it first in recents. Earned tokens (and a
   * completed board) are kept, so a student who changes their mind loses nothing.
   */
  setReinforcer(ref: SymbolRef): void {
    const clean = toSymbolRef(ref);
    if (!clean) return;
    const reinforcer = { ...clean, label: toLabel(clean.label) };
    this.#setBoard({ ...this.board, reinforcer });
    const key = symbolKey(reinforcer);
    this.#setRecents(
      [
        reinforcer,
        ...this.recents.filter((item) => symbolKey(item) !== key),
      ].slice(0, MAX_RECENTS),
    );
  }

  /**
   * Change the word under the reinforcer (trimmed, at most 40 characters; empty shows
   * no word). The same symbol in recents and favorites gets the new word too.
   */
  setLabel(word: string): void {
    const { reinforcer } = this.board;
    if (!reinforcer) return;
    const label = toLabel(word);
    this.#setBoard({ ...this.board, reinforcer: { ...reinforcer, label } });
    const key = symbolKey(reinforcer);
    const relabel = (list: readonly SymbolRef[]) =>
      list.map((item) => (symbolKey(item) === key ? { ...item, label } : item));
    if (this.recents.some((item) => symbolKey(item) === key)) {
      this.#setRecents(relabel(this.recents));
    }
    if (this.isFavorite(reinforcer)) {
      this.#setFavorites(relabel(this.favorites));
    }
  }

  /** Whether this symbol (whatever its word) is starred. */
  isFavorite(ref: SymbolRef): boolean {
    return this.#favoriteKeys.has(symbolKey(ref));
  }

  /** Star a symbol (it goes first in favorites), or unstar it if it is starred. */
  toggleFavorite(ref: SymbolRef): void {
    const clean = toSymbolRef(ref);
    if (!clean) return;
    const key = symbolKey(clean);
    this.#setFavorites(
      this.isFavorite(clean)
        ? this.favorites.filter((item) => symbolKey(item) !== key)
        : [clean, ...this.favorites],
    );
  }

  /** Add favorites from another app's file; returns how many were new. */
  addFavorites(refs: readonly SymbolRef[]): number {
    const merged = mergeFavorites(this.favorites, toSymbolList(refs));
    if (merged.added > 0) this.#setFavorites(merged.favorites);
    return merged.added;
  }

  /**
   * Take a symbol off the board and out of recents and favorites, whatever its word,
   * e.g. a photo deleted from this device. Earned tokens are kept, no sound is asked
   * for, and other symbols are left as they are. The reinforcer card goes back to
   * "Tap to choose".
   */
  forgetSymbol(ref: SymbolRef): void {
    const clean = toSymbolRef(ref);
    if (!clean) return;
    const key = symbolKey(clean);
    const matches = (item: SymbolRef) => symbolKey(item) === key;
    const { reinforcer } = this.board;
    if (reinforcer && matches(reinforcer)) {
      this.#setBoard({ ...this.board, reinforcer: null });
    }
    if (this.recents.some(matches)) {
      this.#setRecents(this.recents.filter((item) => !matches(item)));
    }
    if (this.favorites.some(matches)) {
      this.#setFavorites(this.favorites.filter((item) => !matches(item)));
    }
  }

  /** Forget a photo deleted from this device, by its id (see `forgetSymbol`). */
  forgetUpload(id: string): void {
    this.forgetSymbol({ kind: "upload", id, label: "" });
  }

  #play(sound: Sound): void {
    try {
      this.#sounds?.play(sound);
    } catch {
      // A sound that fails to play must never break the board.
    }
  }

  #setSettings(settings: Settings): void {
    this.settings = settings;
    save(this.#storage, STORAGE_KEYS.settings, settings);
  }

  #setBoard(board: Board): void {
    this.board = board;
    save(this.#storage, STORAGE_KEYS.board, board);
  }

  #setRecents(recents: readonly SymbolRef[]): void {
    this.recents = recents;
    save(this.#storage, STORAGE_KEYS.recents, recents);
  }

  #setFavorites(favorites: readonly SymbolRef[]): void {
    this.favorites = favorites;
    save(this.#storage, STORAGE_KEYS.favorites, favorites);
  }
}

export function createTokenBoard(deps: TokenBoardDeps): TokenBoard {
  return new TokenBoard(deps);
}

/** `window.localStorage`, or `null` where the browser blocks even looking at it. */
function browserStorage(): KeyValueStorage | null {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
}

/** The single app-wide token board. */
export const app = createTokenBoard({
  storage: browserStorage(),
  sounds: createWebAudioPlayer(),
});
