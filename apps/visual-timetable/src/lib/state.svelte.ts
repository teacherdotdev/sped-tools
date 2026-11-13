// The app state: the teacher's saved timetables, which one is on screen, settings, and
// recent and favorite symbols, as reactive state (Svelte 5 runes) saved to localStorage.
//
// Everything it needs from the outside world is passed in (`TimetablesDeps`), so tests
// run it in node with an in-memory storage stand-in. The app uses the single `app`
// instance at the bottom of this file.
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
  MAX_LABEL_LENGTH,
  MAX_NAME_LENGTH,
  MAX_RECENTS,
  MAX_STEPS,
  MAX_TIMETABLES,
  MIN_STEPS,
  NEW_TIMETABLE_STEPS,
  STORAGE_KEYS,
  symbolKey,
  type Appearance,
  type BoardColor,
  type Language,
  type Settings,
  type Step,
  type SymbolLibrary,
  type SymbolRef,
  type Timetable,
} from "#lib/types.ts";

/** The part of `window.localStorage` the app uses. */
export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface TimetablesDeps {
  /** Where everything is saved; `null` keeps it for this session only. */
  storage: KeyValueStorage | null;
  /** Makes ids for new timetables and steps (tests pass a counter). */
  newId?: () => string;
}

/** The name a timetable gets when the teacher leaves it blank. */
export const UNTITLED = "My timetable";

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

/** Copy of `list` with one item swapped (`Array#with` is too new for older iPads). */
function replaceAt<T>(list: readonly T[], index: number, item: T): T[] {
  const copy = [...list];
  copy[index] = item;
  return copy;
}

// ---------------------------------------------------------------------------

export class Timetables implements SymbolLibrary {
  readonly #storage: KeyValueStorage | null;
  readonly #newId: () => string;

  timetables = $state<Timetable[]>([]);
  settings = $state<Settings>({
    currentId: "",
    language: "en",
    appearance: { ...DEFAULT_APPEARANCE },
    highContrast: false,
  });
  recents = $state<SymbolRef[]>([]);
  favorites = $state<SymbolRef[]>([]);

  // Rebuilt whenever favorites change, never mutated, so a plain Set is enough.
  // eslint-disable-next-line svelte/prefer-svelte-reactivity
  #favoriteKeys = $derived(new Set(this.favorites.map(symbolKey)));

  /** The timetable on screen (there is always one). */
  current: Timetable = $derived(
    this.timetables.find((t) => t.id === this.settings.currentId) ??
      this.timetables[0],
  );

  /** Every timetable, by name, so one student's timetables sit together. */
  sorted: Timetable[] = $derived(
    [...this.timetables].sort((a, b) =>
      a.name.localeCompare(b.name, undefined, {
        numeric: true,
        sensitivity: "base",
      }),
    ),
  );

  constructor({ storage, newId = defaultId }: TimetablesDeps) {
    this.#storage = storage;
    this.#newId = newId;
    this.#load();
  }

  #load(): void {
    const storage = this.#storage;
    let timetables = load(storage, STORAGE_KEYS.timetables, (v) =>
      this.#toTimetables(v),
    );
    const needsFirst = timetables.length === 0;
    if (needsFirst) timetables = [this.#blankTimetable(UNTITLED)];
    this.timetables = timetables;
    this.settings = load(storage, STORAGE_KEYS.settings, (v) =>
      this.#toSettings(v),
    );
    this.recents = load(storage, STORAGE_KEYS.recents, (v) =>
      toSymbolList(v, MAX_RECENTS),
    );
    this.favorites = load(storage, STORAGE_KEYS.favorites, (v) =>
      toSymbolList(v),
    );
    if (needsFirst) this.#saveTimetables();
  }

  #toStep(value: unknown, ids: Set<string>): Step | null {
    if (!isRecord(value)) return null;
    let id = typeof value.id === "string" && value.id ? value.id : "";
    if (!id || ids.has(id)) id = this.#newId();
    ids.add(id);
    const symbol = toSymbolRef(value.symbol);
    return { id, symbol, done: symbol !== null && value.done === true };
  }

  #toTimetables(value: unknown): Timetable[] {
    if (!Array.isArray(value)) return [];
    // Plain local Sets used only while parsing; never reactive state.
    // eslint-disable-next-line svelte/prefer-svelte-reactivity
    const ids = new Set<string>();
    // eslint-disable-next-line svelte/prefer-svelte-reactivity
    const stepIds = new Set<string>();
    const list: Timetable[] = [];
    for (const item of value.slice(0, MAX_TIMETABLES)) {
      if (!isRecord(item)) continue;
      let id = typeof item.id === "string" && item.id ? item.id : "";
      if (!id || ids.has(id)) id = this.#newId();
      ids.add(id);
      const raw = Array.isArray(item.steps) ? item.steps : [];
      const steps = raw
        .map((step) => this.#toStep(step, stepIds))
        .filter((step): step is Step => step !== null)
        .slice(0, MAX_STEPS);
      while (steps.length < MIN_STEPS) steps.push(this.#blankStep());
      list.push({
        id,
        name: cleanName(item.name),
        boardColor: isBoardColor(item.boardColor) ? item.boardColor : "white",
        steps,
      });
    }
    return list;
  }

  #toSettings(value: unknown): Settings {
    const raw: Record<string, unknown> = isRecord(value) ? value : {};
    const appearance = isRecord(raw.appearance) ? raw.appearance : {};
    const known = this.timetables.some((t) => t.id === raw.currentId);
    return {
      currentId: known ? (raw.currentId as string) : this.timetables[0].id,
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
    };
  }

  #blankStep(): Step {
    return { id: this.#newId(), symbol: null, done: false };
  }

  #blankTimetable(name: string): Timetable {
    return {
      id: this.#newId(),
      name: cleanName(name),
      boardColor: "white",
      steps: Array.from({ length: NEW_TIMETABLE_STEPS }, () =>
        this.#blankStep(),
      ),
    };
  }

  // --- the timetable list ----------------------------------------------------

  get canAddTimetable(): boolean {
    return this.timetables.length < MAX_TIMETABLES;
  }

  /** Show another saved timetable. */
  open(id: string): void {
    if (!this.timetables.some((t) => t.id === id)) return;
    this.#updateSettings({ currentId: id });
  }

  /** Make a new, empty timetable and show it. Returns its id. */
  create(name: string): string | null {
    if (!this.canAddTimetable) return null;
    const timetable = this.#blankTimetable(name);
    this.timetables = [...this.timetables, timetable];
    this.#saveTimetables();
    this.open(timetable.id);
    return timetable.id;
  }

  /**
   * Copy a timetable (e.g. Monday's, to make Tuesday's without OT) with every check
   * cleared, and show the copy. Returns its id.
   */
  duplicate(id: string, name?: string): string | null {
    const source = this.#find(id);
    if (!source || !this.canAddTimetable) return null;
    const copy: Timetable = {
      id: this.#newId(),
      name: cleanName(name ?? `${source.name} (copy)`),
      boardColor: source.boardColor,
      steps: source.steps.map((step) => ({
        id: this.#newId(),
        symbol: step.symbol ? { ...step.symbol } : null,
        done: false,
      })),
    };
    this.timetables = [...this.timetables, copy];
    this.#saveTimetables();
    this.open(copy.id);
    return copy.id;
  }

  rename(id: string, name: string): void {
    this.#patch(id, { name: cleanName(name) });
  }

  /**
   * Delete a timetable. Deleting the last one leaves a fresh empty one, so there is
   * always something on screen. Returns what was deleted, for "Undo".
   */
  remove(id: string): { timetable: Timetable; index: number } | null {
    const index = this.timetables.findIndex((t) => t.id === id);
    if (index < 0) return null;
    const timetable = $state.snapshot(this.timetables[index]) as Timetable;
    let rest = this.timetables.filter((t) => t.id !== id);
    if (rest.length === 0) rest = [this.#blankTimetable(UNTITLED)];
    this.timetables = rest;
    this.#saveTimetables();
    if (this.settings.currentId === id) {
      const next = rest[Math.min(index, rest.length - 1)];
      this.#updateSettings({ currentId: next.id });
    }
    return { timetable, index };
  }

  /** Put back a deleted timetable where it was, and show it. */
  restore(deleted: { timetable: Timetable; index: number }): void {
    if (this.#find(deleted.timetable.id)) return;
    const [timetable] = this.#toTimetables([deleted.timetable]);
    if (!timetable) return;
    // A blank timetable made only because the list was empty goes away again.
    const list = this.#onlyPlaceholder() ? [] : this.timetables;
    const copy = [...list];
    copy.splice(Math.min(deleted.index, copy.length), 0, timetable);
    this.timetables = copy.slice(0, MAX_TIMETABLES);
    this.#saveTimetables();
    this.open(timetable.id);
  }

  /**
   * Add timetables from a backup file: one with the same name as a timetable here
   * replaces it, the rest are added at the end (as many as fit).
   */
  addTimetables(value: unknown): {
    added: number;
    replaced: number;
    skipped: number;
  } {
    // Fresh step ids, so no step shares one with a step already here.
    const incoming = this.#toTimetables(value).map((t) => ({
      ...t,
      steps: t.steps.map((step) => ({ ...step, id: this.#newId() })),
    }));
    // The blank timetable made only because the list was empty makes way.
    const here = this.#onlyPlaceholder()
      ? []
      : ($state.snapshot(this.timetables) as Timetable[]);
    const merged = mergeByName(here, incoming, MAX_TIMETABLES, this.#newId);
    if (merged.list.length > 0 && merged.added + merged.replaced > 0) {
      this.timetables = merged.list;
      this.#saveTimetables();
      // Shows the first timetable if the one on screen made way.
      this.#updateSettings({});
    }
    const { added, replaced, skipped } = merged;
    return { added, replaced, skipped };
  }

  setBoardColor(id: string, boardColor: BoardColor): void {
    if (!isBoardColor(boardColor)) return;
    this.#patch(id, { boardColor });
  }

  // --- steps of the timetable on screen ---------------------------------------

  get canAddStep(): boolean {
    return this.current.steps.length < MAX_STEPS;
  }

  get canRemoveStep(): boolean {
    return this.current.steps.length > MIN_STEPS;
  }

  /** Whether any step on screen is checked off. */
  get anyDone(): boolean {
    return this.current.steps.some((step) => step.done);
  }

  /** Add an empty step at the bottom. Returns its index. */
  addStep(): number | null {
    if (!this.canAddStep) return null;
    this.#setSteps([...this.current.steps, this.#blankStep()]);
    return this.current.steps.length - 1;
  }

  /** Delete a step. Returns what was deleted, for "Undo". */
  removeStep(index: number): { step: Step; index: number } | null {
    const step = this.current.steps[index];
    if (!this.canRemoveStep || !step) return null;
    this.#setSteps(this.current.steps.filter((_, i) => i !== index));
    return { step, index };
  }

  /** Put back a deleted step where it was (on the timetable on screen). */
  restoreStep(deleted: { step: Step; index: number }): void {
    const steps = this.current.steps;
    if (!this.canAddStep || steps.some((s) => s.id === deleted.step.id)) return;
    const copy = [...steps];
    copy.splice(Math.min(deleted.index, copy.length), 0, deleted.step);
    this.#setSteps(copy);
  }

  /** Move a step one place up (-1) or down (+1), e.g. when the day changes. */
  moveStep(index: number, by: -1 | 1): void {
    const steps = this.current.steps;
    const to = index + by;
    if (!steps[index] || to < 0 || to >= steps.length) return;
    const copy = [...steps];
    [copy[index], copy[to]] = [copy[to], copy[index]];
    this.#setSteps(copy);
  }

  /** Move a step to another place (dragged in edit mode); the rest close up around it. */
  moveStepTo(from: number, to: number): void {
    const steps = this.current.steps;
    if (from === to || !steps[from] || to < 0 || to >= steps.length) return;
    const copy = [...steps];
    const [step] = copy.splice(from, 1);
    copy.splice(to, 0, step);
    this.#setSteps(copy);
  }

  /** Put a symbol on a step (it starts not done) and remember it in recents. */
  setSymbol(index: number, ref: SymbolRef): void {
    const step = this.current.steps[index];
    if (!step) return;
    const symbol = toSymbolRef($state.snapshot(ref));
    if (!symbol) return;
    this.#setSteps(
      replaceAt(this.current.steps, index, { ...step, symbol, done: false }),
    );
    this.addRecent(symbol);
  }

  clearSymbol(index: number): void {
    const step = this.current.steps[index];
    if (!step) return;
    this.#setSteps(
      replaceAt(this.current.steps, index, {
        ...step,
        symbol: null,
        done: false,
      }),
    );
  }

  /** Change the word under a step's picture (also in recents and favorites). */
  setLabel(index: number, label: string): void {
    const step = this.current.steps[index];
    if (!step?.symbol) return;
    const clean = label.trim().slice(0, MAX_LABEL_LENGTH);
    const key = symbolKey(step.symbol);
    this.#setSteps(
      replaceAt(this.current.steps, index, {
        ...step,
        symbol: { ...step.symbol, label: clean },
      }),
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

  /** Check a step off, or uncheck it. Empty steps can't be checked. */
  toggleDone(index: number): void {
    const step = this.current.steps[index];
    if (!step?.symbol) return;
    this.#setSteps(
      replaceAt(this.current.steps, index, { ...step, done: !step.done }),
    );
  }

  /** Uncheck every step, ready to use the timetable again. Returns the old checks. */
  clearChecks(): boolean[] {
    const before = this.current.steps.map((step) => step.done);
    this.#setSteps(
      this.current.steps.map((step) => ({ ...step, done: false })),
    );
    return before;
  }

  /** Put back the checks `clearChecks` removed (for "Undo"). */
  restoreChecks(done: readonly boolean[]): void {
    this.#setSteps(
      this.current.steps.map((step, i) => ({
        ...step,
        done: step.symbol !== null && done[i] === true,
      })),
    );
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

  /** A photo was deleted: take it off every timetable and out of recents/favorites. */
  forgetUpload(id: string): void {
    const key = symbolKey({ kind: "upload", id, label: "" });
    const matches = (item: SymbolRef | null) =>
      item !== null && symbolKey(item) === key;
    if (this.timetables.some((t) => t.steps.some((s) => matches(s.symbol)))) {
      this.timetables = this.timetables.map((t) => ({
        ...t,
        steps: t.steps.map((s) =>
          matches(s.symbol) ? { ...s, symbol: null, done: false } : s,
        ),
      }));
      this.#saveTimetables();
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

  /** Every symbol in use anywhere (timetables, recents, favorites). */
  get symbolsInUse(): SymbolRef[] {
    return [
      ...this.timetables.flatMap((t) =>
        t.steps.flatMap((s) => (s.symbol ? [s.symbol] : [])),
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

  /** Bright line-art symbols on black, on every timetable. */
  setHighContrast(on: boolean): void {
    this.#updateSettings({ highContrast: on === true });
  }

  // --- persistence ---------------------------------------------------------------

  /** Whether the only timetable is the blank one made because there were none. */
  #onlyPlaceholder(): boolean {
    const list = this.timetables;
    return (
      list.length === 1 &&
      list[0].name === UNTITLED &&
      list[0].steps.every((s) => !s.symbol)
    );
  }

  #find(id: string): Timetable | undefined {
    return this.timetables.find((t) => t.id === id);
  }

  #patch(id: string, patch: Partial<Omit<Timetable, "id">>): void {
    if (!this.#find(id)) return;
    this.timetables = this.timetables.map((t) =>
      t.id === id ? { ...t, ...patch } : t,
    );
    this.#saveTimetables();
  }

  #setSteps(steps: Step[]): void {
    this.#patch(this.current.id, { steps });
  }

  #updateSettings(patch: Partial<Settings>): void {
    this.settings = this.#toSettings({
      ...$state.snapshot(this.settings),
      ...patch,
    });
    save(this.#storage, STORAGE_KEYS.settings, $state.snapshot(this.settings));
  }

  #saveTimetables(): void {
    save(
      this.#storage,
      STORAGE_KEYS.timetables,
      $state.snapshot(this.timetables),
    );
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

export function createTimetables(deps: TimetablesDeps): Timetables {
  return new Timetables(deps);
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
export const app = createTimetables({ storage: browserStorage() });
