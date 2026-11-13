// The app state: the teacher's saved choice boards, which one is on screen, settings,
// and recent and favorite symbols, as reactive state (Svelte 5 runes) saved to
// localStorage.
//
// Everything it needs from the outside world is passed in (`ChoiceBoardsDeps`), so
// tests run it in node with an in-memory storage stand-in. The app uses the single
// `app` instance at the bottom of this file.
import {
  isHairColor,
  isSkinTone,
} from "@sped-tools/shared/arasaac/appearance.ts";
import { isBoardColor } from "@sped-tools/shared/colors/boardColors.ts";
import { mergeByName } from "@sped-tools/shared/mergeByName.ts";
import {
  mergeFavorites,
  toSymbolList,
  toSymbolRef,
} from "@sped-tools/shared/symbolRefs.ts";
import {
  DEFAULT_APPEARANCE,
  LANGUAGES,
  LAYOUTS,
  MAX_BOARDS,
  MAX_CHOICES,
  MAX_LABEL_LENGTH,
  MAX_NAME_LENGTH,
  MAX_RECENTS,
  NEW_BOARD_LAYOUT,
  STORAGE_KEYS,
  symbolKey,
  type Appearance,
  type Board,
  type BoardColor,
  type Language,
  type Layout,
  type LayoutId,
  type Settings,
  type SymbolLibrary,
  type SymbolRef,
} from "#lib/types.ts";

/** The part of `window.localStorage` the app uses. */
export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface ChoiceBoardsDeps {
  /** Where everything is saved; `null` keeps it for this session only. */
  storage: KeyValueStorage | null;
  /** Makes ids for new boards (tests pass a counter). */
  newId?: () => string;
}

/** The name a board gets when the teacher leaves it blank. */
export const UNTITLED = "My choice board";

export function isLayoutId(value: unknown): value is LayoutId {
  return LAYOUTS.some((layout) => layout.id === value);
}

export function layoutFor(id: LayoutId): Layout {
  return LAYOUTS.find((layout) => layout.id === id) ?? LAYOUTS[2];
}

/** How many choices a layout shows. */
export function layoutSize(id: LayoutId): number {
  const { columns, rows } = layoutFor(id);
  return columns * rows;
}

// ---------------------------------------------------------------------------
// Validation: anything read from storage is untrusted (old versions, manual edits,
// corrupt backups), so each shape is checked and repaired.

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function cleanName(value: unknown): string {
  const name =
    typeof value === "string" ? value.trim().slice(0, MAX_NAME_LENGTH) : "";
  return name || UNTITLED;
}

/** Exactly `MAX_CHOICES` spots, each a valid symbol or `null`. */
function toChoices(value: unknown): (SymbolRef | null)[] {
  const raw = Array.isArray(value) ? value : [];
  return Array.from({ length: MAX_CHOICES }, (_, i) => toSymbolRef(raw[i]));
}

function defaultId(): string {
  try {
    if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
      return crypto.randomUUID();
    }
  } catch {
    // randomUUID needs a secure context; fall through.
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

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
    // Storage full or unavailable: the app keeps working for this session.
  }
}

/** Fill a layout's empty spots with the pictures past it, keeping the rest in order. */
function fitChoices(
  choices: readonly (SymbolRef | null)[],
  layout: LayoutId,
): (SymbolRef | null)[] {
  const size = layoutSize(layout);
  const overflow = choices.slice(size).filter((c) => c !== null);
  const shown = choices
    .slice(0, size)
    .map((choice) => choice ?? overflow.shift() ?? null);
  const fitted = [...shown, ...overflow];
  return Array.from({ length: MAX_CHOICES }, (_, i) => fitted[i] ?? null);
}

/** Copy of `list` with one item swapped (`Array#with` is too new for older iPads). */
function replaceAt<T>(list: readonly T[], index: number, item: T): T[] {
  const copy = [...list];
  copy[index] = item;
  return copy;
}

// ---------------------------------------------------------------------------

export class ChoiceBoards implements SymbolLibrary {
  readonly #storage: KeyValueStorage | null;
  readonly #newId: () => string;

  boards = $state<Board[]>([]);
  settings = $state<Settings>({
    currentId: "",
    language: "en",
    appearance: { ...DEFAULT_APPEARANCE },
    highContrast: false,
    chime: true,
  });
  recents = $state<SymbolRef[]>([]);
  favorites = $state<SymbolRef[]>([]);

  // Rebuilt whenever favorites change, never mutated, so a plain Set is enough.
  // eslint-disable-next-line svelte/prefer-svelte-reactivity
  #favoriteKeys = $derived(new Set(this.favorites.map(symbolKey)));

  /** The board on screen (there is always one). */
  current: Board = $derived(
    this.boards.find((b) => b.id === this.settings.currentId) ?? this.boards[0],
  );

  /** The choices the current layout shows, in reading order. */
  shown: (SymbolRef | null)[] = $derived(
    this.current.choices.slice(0, layoutSize(this.current.layout)),
  );

  /** Every board, by name, so one student's boards sit together. */
  sorted: Board[] = $derived(
    [...this.boards].sort((a, b) =>
      a.name.localeCompare(b.name, undefined, {
        numeric: true,
        sensitivity: "base",
      }),
    ),
  );

  constructor({ storage, newId = defaultId }: ChoiceBoardsDeps) {
    this.#storage = storage;
    this.#newId = newId;
    this.#load();
  }

  #load(): void {
    const storage = this.#storage;
    let boards = load(storage, STORAGE_KEYS.boards, (v) => this.#toBoards(v));
    const needsFirst = boards.length === 0;
    if (needsFirst) boards = [this.#blankBoard(UNTITLED)];
    this.boards = boards;
    this.settings = load(storage, STORAGE_KEYS.settings, (v) =>
      this.#toSettings(v),
    );
    this.recents = load(storage, STORAGE_KEYS.recents, (v) =>
      toSymbolList(v, MAX_RECENTS),
    );
    this.favorites = load(storage, STORAGE_KEYS.favorites, (v) =>
      toSymbolList(v),
    );
    if (needsFirst) this.#saveBoards();
  }

  #toBoards(value: unknown): Board[] {
    if (!Array.isArray(value)) return [];
    // Plain local Set used only while parsing; never reactive state.
    // eslint-disable-next-line svelte/prefer-svelte-reactivity
    const ids = new Set<string>();
    const list: Board[] = [];
    for (const item of value.slice(0, MAX_BOARDS)) {
      if (!isRecord(item)) continue;
      let id = typeof item.id === "string" && item.id ? item.id : "";
      if (!id || ids.has(id)) id = this.#newId();
      ids.add(id);
      list.push({
        id,
        name: cleanName(item.name),
        boardColor: isBoardColor(item.boardColor) ? item.boardColor : "white",
        layout: isLayoutId(item.layout) ? item.layout : NEW_BOARD_LAYOUT,
        choices: toChoices(item.choices),
      });
    }
    return list;
  }

  #toSettings(value: unknown): Settings {
    const raw: Record<string, unknown> = isRecord(value) ? value : {};
    const appearance = isRecord(raw.appearance) ? raw.appearance : {};
    const known = this.boards.some((b) => b.id === raw.currentId);
    return {
      currentId: known ? (raw.currentId as string) : this.boards[0].id,
      language: LANGUAGES.includes(raw.language as Language)
        ? (raw.language as Language)
        : "en",
      appearance: {
        skin: isSkinTone(appearance.skin)
          ? appearance.skin
          : DEFAULT_APPEARANCE.skin,
        hair: isHairColor(appearance.hair)
          ? appearance.hair
          : DEFAULT_APPEARANCE.hair,
      },
      highContrast: raw.highContrast === true,
      chime: raw.chime !== false,
    };
  }

  #blankBoard(name: string): Board {
    return {
      id: this.#newId(),
      name: cleanName(name),
      boardColor: "white",
      layout: NEW_BOARD_LAYOUT,
      choices: toChoices([]),
    };
  }

  // --- the board list --------------------------------------------------------

  get canAddBoard(): boolean {
    return this.boards.length < MAX_BOARDS;
  }

  /** Show another saved board. */
  open(id: string): void {
    if (!this.boards.some((b) => b.id === id)) return;
    this.#updateSettings({ currentId: id });
  }

  /** Make a new, empty board and show it. Returns its id. */
  create(name: string): string | null {
    if (!this.canAddBoard) return null;
    const board = this.#blankBoard(name);
    this.boards = [...this.boards, board];
    this.#saveBoards();
    this.open(board.id);
    return board.id;
  }

  /** Copy a board (e.g. Lucas's, to make Kevin's) and show the copy. Returns its id. */
  duplicate(id: string, name?: string): string | null {
    const source = this.#find(id);
    if (!source || !this.canAddBoard) return null;
    const copy: Board = {
      ...($state.snapshot(source) as Board),
      id: this.#newId(),
      name: cleanName(name ?? `${source.name} (copy)`),
    };
    this.boards = [...this.boards, copy];
    this.#saveBoards();
    this.open(copy.id);
    return copy.id;
  }

  rename(id: string, name: string): void {
    this.#patch(id, { name: cleanName(name) });
  }

  /**
   * Delete a board. Deleting the last one leaves a fresh empty one, so there is
   * always something on screen. Returns what was deleted, for "Undo".
   */
  remove(id: string): { board: Board; index: number } | null {
    const index = this.boards.findIndex((b) => b.id === id);
    if (index < 0) return null;
    const board = $state.snapshot(this.boards[index]) as Board;
    let rest = this.boards.filter((b) => b.id !== id);
    if (rest.length === 0) rest = [this.#blankBoard(UNTITLED)];
    this.boards = rest;
    this.#saveBoards();
    if (this.settings.currentId === id) {
      const next = rest[Math.min(index, rest.length - 1)];
      this.#updateSettings({ currentId: next.id });
    }
    return { board, index };
  }

  /** Put back a deleted board where it was, and show it. */
  restore(deleted: { board: Board; index: number }): void {
    if (this.#find(deleted.board.id)) return;
    const [board] = this.#toBoards([deleted.board]);
    if (!board) return;
    // A blank board made only because the list was empty goes away again.
    const list = this.#onlyPlaceholder() ? [] : this.boards;
    const copy = [...list];
    copy.splice(Math.min(deleted.index, copy.length), 0, board);
    this.boards = copy.slice(0, MAX_BOARDS);
    this.#saveBoards();
    this.open(board.id);
  }

  /**
   * Add boards from a backup file: one with the same name as a board here replaces
   * it, the rest are added at the end (as many as fit).
   */
  addBoards(value: unknown): {
    added: number;
    replaced: number;
    skipped: number;
  } {
    // The blank board made only because the list was empty makes way.
    const here = this.#onlyPlaceholder()
      ? []
      : ($state.snapshot(this.boards) as Board[]);
    const merged = mergeByName(
      here,
      this.#toBoards(value),
      MAX_BOARDS,
      this.#newId,
    );
    if (merged.list.length > 0 && merged.added + merged.replaced > 0) {
      this.boards = merged.list;
      this.#saveBoards();
      // Shows the first board if the one on screen made way.
      this.#updateSettings({});
    }
    const { added, replaced, skipped } = merged;
    return { added, replaced, skipped };
  }

  setBoardColor(id: string, boardColor: BoardColor): void {
    if (!isBoardColor(boardColor)) return;
    this.#patch(id, { boardColor });
  }

  /**
   * Change the grid. Pictures past the new size move up into its empty spots, in
   * reading order; any that still don't fit are kept, hidden, for a bigger one.
   */
  setLayout(id: string, layout: LayoutId): void {
    const board = this.#find(id);
    if (!board || !isLayoutId(layout)) return;
    this.#patch(id, { layout, choices: fitChoices(board.choices, layout) });
  }

  /** How many pictures a layout would hide on the board on screen. */
  hiddenBy(layout: LayoutId): number {
    const filled = this.current.choices.filter((c) => c !== null).length;
    return Math.max(0, filled - layoutSize(layout));
  }

  // --- choices on the board on screen ------------------------------------------

  /** Whether the board on screen has no pictures yet. */
  get isEmpty(): boolean {
    return this.shown.every((c) => c === null);
  }

  /** Put a symbol in a spot and remember it in recents. */
  setChoice(index: number, ref: SymbolRef): void {
    if (index < 0 || index >= MAX_CHOICES) return;
    const symbol = toSymbolRef($state.snapshot(ref));
    if (!symbol) return;
    this.#setChoices(replaceAt(this.current.choices, index, symbol));
    this.addRecent(symbol);
  }

  clearChoice(index: number): void {
    if (index < 0 || index >= MAX_CHOICES) return;
    this.#setChoices(replaceAt(this.current.choices, index, null));
  }

  /** Change the word under a choice's picture (also in recents and favorites). */
  setLabel(index: number, label: string): void {
    const symbol = this.current.choices[index];
    if (!symbol) return;
    const clean = label.trim().slice(0, MAX_LABEL_LENGTH);
    const key = symbolKey(symbol);
    this.#setChoices(
      replaceAt(this.current.choices, index, { ...symbol, label: clean }),
    );
    const relabel = (list: SymbolRef[]) =>
      list.map((item) =>
        symbolKey(item) === key ? { ...item, label: clean } : item,
      );
    this.recents = relabel(this.recents);
    this.favorites = relabel(this.favorites);
    this.#saveRecents();
    this.#saveFavorites();
  }

  /** Move a choice to another spot (dragged there); the ones between shift over. */
  moveChoiceTo(from: number, to: number): void {
    const size = layoutSize(this.current.layout);
    if (from === to || from < 0 || from >= size || to < 0 || to >= size) {
      return;
    }
    const copy = Array.from(
      { length: size },
      (_, i) => this.current.choices[i] ?? null,
    );
    const [moved] = copy.splice(from, 1);
    copy.splice(to, 0, moved ?? null);
    this.#setChoices([...copy, ...this.current.choices.slice(size)]);
  }

  // --- recents & favorites ----------------------------------------------------

  addRecent(ref: SymbolRef): void {
    const key = symbolKey(ref);
    this.recents = [
      { ...ref },
      ...this.recents.filter((item) => symbolKey(item) !== key),
    ].slice(0, MAX_RECENTS);
    this.#saveRecents();
  }

  clearRecents(): void {
    this.recents = [];
    this.#saveRecents();
  }

  isFavorite(ref: SymbolRef): boolean {
    return this.#favoriteKeys.has(symbolKey(ref));
  }

  toggleFavorite(ref: SymbolRef): void {
    const key = symbolKey(ref);
    this.favorites = this.isFavorite(ref)
      ? this.favorites.filter((item) => symbolKey(item) !== key)
      : [{ ...ref }, ...this.favorites];
    this.#saveFavorites();
  }

  /** Add favorites from another app's file; returns how many were new. */
  addFavorites(refs: readonly SymbolRef[]): number {
    const merged = mergeFavorites(this.favorites, toSymbolList(refs));
    if (merged.added > 0) {
      this.favorites = merged.favorites;
      this.#saveFavorites();
    }
    return merged.added;
  }

  /** A photo was deleted: take it off every board and out of recents/favorites. */
  forgetUpload(id: string): void {
    const key = symbolKey({ kind: "upload", id, label: "" });
    const matches = (item: SymbolRef | null) =>
      item !== null && symbolKey(item) === key;
    if (this.boards.some((b) => b.choices.some(matches))) {
      this.boards = this.boards.map((b) => ({
        ...b,
        choices: b.choices.map((c) => (matches(c) ? null : c)),
      }));
      this.#saveBoards();
    }
    if (this.recents.some(matches)) {
      this.recents = this.recents.filter((item) => !matches(item));
      this.#saveRecents();
    }
    if (this.favorites.some(matches)) {
      this.favorites = this.favorites.filter((item) => !matches(item));
      this.#saveFavorites();
    }
  }

  /** Every symbol in use anywhere (boards, recents, favorites). */
  get symbolsInUse(): SymbolRef[] {
    return [
      ...this.boards.flatMap((b) =>
        b.choices.filter((c): c is SymbolRef => c !== null),
      ),
      ...this.recents,
      ...this.favorites,
    ];
  }

  // --- settings ----------------------------------------------------------------

  setLanguage(language: Language): void {
    this.#updateSettings({ language });
  }

  setAppearance(appearance: Appearance): void {
    this.#updateSettings({ appearance });
  }

  /** Bright line-art symbols on black, on every board. */
  setHighContrast(on: boolean): void {
    this.#updateSettings({ highContrast: on === true });
  }

  setChime(on: boolean): void {
    this.#updateSettings({ chime: on === true });
  }

  // --- persistence ---------------------------------------------------------------

  /** Whether the only board is the blank one made because there were none. */
  #onlyPlaceholder(): boolean {
    const list = this.boards;
    return (
      list.length === 1 &&
      list[0].name === UNTITLED &&
      list[0].choices.every((c) => !c)
    );
  }

  #find(id: string): Board | undefined {
    return this.boards.find((b) => b.id === id);
  }

  #patch(id: string, patch: Partial<Omit<Board, "id">>): void {
    if (!this.#find(id)) return;
    this.boards = this.boards.map((b) =>
      b.id === id ? { ...b, ...patch } : b,
    );
    this.#saveBoards();
  }

  #setChoices(choices: (SymbolRef | null)[]): void {
    this.#patch(this.current.id, { choices });
  }

  #updateSettings(patch: Partial<Settings>): void {
    this.settings = this.#toSettings({
      ...$state.snapshot(this.settings),
      ...patch,
    });
    save(this.#storage, STORAGE_KEYS.settings, $state.snapshot(this.settings));
  }

  #saveBoards(): void {
    save(this.#storage, STORAGE_KEYS.boards, $state.snapshot(this.boards));
  }

  #saveRecents(): void {
    save(this.#storage, STORAGE_KEYS.recents, $state.snapshot(this.recents));
  }

  #saveFavorites(): void {
    save(
      this.#storage,
      STORAGE_KEYS.favorites,
      $state.snapshot(this.favorites),
    );
  }
}

export function createChoiceBoards(deps: ChoiceBoardsDeps): ChoiceBoards {
  return new ChoiceBoards(deps);
}

/** `window.localStorage`, or `null` where the browser blocks even looking at it. */
function browserStorage(): KeyValueStorage | null {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
}

/** The single app-wide state. */
export const app = createChoiceBoards({ storage: browserStorage() });
