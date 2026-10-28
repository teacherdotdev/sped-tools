// The board state module: the one token board and its settings, as reactive state
// (Svelte 5 runes) saved to localStorage.
//
// Everything it needs from the outside world is passed in (`TokenBoardDeps`), so tests
// can run it in node with an in-memory storage stand-in and a sound recorder. The app
// uses the single `app` instance at the bottom of this file.
import { isBoardColor } from "#lib/boardColors.ts";
import {
  createWebAudioPlayer,
  type Sound,
  type SoundPlayer,
} from "#lib/sounds.ts";
import {
  DEFAULT_SETTINGS,
  HAIR_COLORS,
  MAX_TOKENS,
  MIN_TOKENS,
  SKIN_TONES,
  STORAGE_KEYS,
  type Board,
  type BoardColor,
  type Settings,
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
    return {
      kind: "arasaac",
      id: value.id,
      label,
      ...(isOneOf(SKIN_TONES, value.skin) && { skin: value.skin }),
      ...(isOneOf(HAIR_COLORS, value.hair) && { hair: value.hair }),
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
  };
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

export class TokenBoard {
  readonly #storage: KeyValueStorage | null;
  readonly #sounds: SoundPlayer | null;

  /** Read-only from outside: change it through the actions below. */
  settings = $state.raw<Settings>(DEFAULT_SETTINGS);
  /** Read-only from outside: change it through the actions below. */
  board = $state.raw<Board>({ reinforcer: null, earned: [] });

  #completed = $derived(this.board.earned.every(Boolean));

  constructor({ storage, sounds = null }: TokenBoardDeps) {
    this.#storage = storage;
    this.#sounds = sounds;
    this.settings = load(storage, STORAGE_KEYS.settings, toSettings);
    this.board = load(storage, STORAGE_KEYS.board, (value) =>
      toBoard(value, this.settings.tokenCount),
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
