// The app state: every saved Story, settings, and recent and favorite symbols, as
// reactive state (Svelte 5 runes) saved to localStorage after every change.
//
// Everything it needs from the outside world is passed in (`StoriesDeps`), so tests
// run it in node with an in-memory storage stand-in. The app uses the single `app`
// instance at the bottom of this file.
import {
  isHairColor,
  isSkinTone,
} from "@sped-tools/shared/arasaac/appearance.ts";
import { isBoardColor } from "@sped-tools/shared/colors/boardColors.ts";
import {
  mergeFavorites,
  toSymbolList,
  toSymbolRef,
} from "@sped-tools/shared/symbolRefs.ts";
import {
  blankPage,
  blankStory,
  cleanText,
  cleanTitle,
  defaultId,
  isLayoutId,
  isPictureSize,
  isTextSize,
  toPage,
  toStory,
  UNTITLED,
} from "#lib/story.ts";
import {
  DEFAULT_APPEARANCE,
  LANGUAGES,
  MAX_PAGES,
  MAX_PICTURES,
  MAX_RECENTS,
  MAX_STORIES,
  PAPERS,
  STORAGE_KEYS,
  type Appearance,
  type BoardColor,
  type Language,
  type LayoutId,
  type Page,
  type PictureSize,
  type Paper,
  type Settings,
  type Story,
  type SymbolLibrary,
  type TextSize,
  type SymbolRef,
  symbolKey,
} from "#lib/types.ts";

/** The part of `window.localStorage` the app uses. */
export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface StoriesDeps {
  /** Where everything is saved; `null` keeps it for this session only. */
  storage: KeyValueStorage | null;
  /** Makes ids for new Stories and Pages (tests pass a counter). */
  newId?: () => string;
  /** The time now, in ms (tests pass a clock they move by hand). */
  now?: () => number;
}

/** A deleted Story, kept so "Undo" can put it back where it was. */
export interface DeletedStory {
  story: Story;
  index: number;
}

/** A deleted Page, kept so "Undo" can put it back where it was. */
export interface DeletedPage {
  storyId: string;
  page: Page;
  index: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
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

export class Stories implements SymbolLibrary {
  readonly #storage: KeyValueStorage | null;
  readonly #newId: () => string;
  readonly #now: () => number;

  stories = $state<Story[]>([]);
  settings = $state<Settings>({
    language: "en",
    appearance: { ...DEFAULT_APPEARANCE },
    highContrast: false,
    paper: "letter",
  });
  recents = $state<SymbolRef[]>([]);
  favorites = $state<SymbolRef[]>([]);

  // Rebuilt whenever favorites change, never mutated, so a plain Set is enough.
  // eslint-disable-next-line svelte/prefer-svelte-reactivity
  #favoriteKeys = $derived(new Set(this.favorites.map(symbolKey)));

  /** Every Story, the one changed most recently first. */
  sorted: Story[] = $derived(
    [...this.stories].sort((a, b) => b.updatedAt - a.updatedAt),
  );

  constructor({ storage, newId = defaultId, now = Date.now }: StoriesDeps) {
    this.#storage = storage;
    this.#newId = newId;
    this.#now = now;
    this.stories = load(storage, STORAGE_KEYS.stories, (v) =>
      this.#toStories(v),
    );
    this.settings = load(storage, STORAGE_KEYS.settings, (v) =>
      this.#toSettings(v),
    );
    this.recents = load(storage, STORAGE_KEYS.recents, (v) =>
      toSymbolList(v, MAX_RECENTS),
    );
    this.favorites = load(storage, STORAGE_KEYS.favorites, (v) =>
      toSymbolList(v),
    );
  }

  #toStories(value: unknown): Story[] {
    if (!Array.isArray(value)) return [];
    // Plain local Set used only while parsing; never reactive state.
    // eslint-disable-next-line svelte/prefer-svelte-reactivity
    const ids = new Set<string>();
    const list: Story[] = [];
    for (const item of value.slice(0, MAX_STORIES)) {
      const story = toStory(item, this.#newId, this.#now());
      if (!story) continue;
      if (ids.has(story.id)) story.id = this.#newId();
      ids.add(story.id);
      list.push(story);
    }
    return list;
  }

  #toSettings(value: unknown): Settings {
    const raw: Record<string, unknown> = isRecord(value) ? value : {};
    const appearance = isRecord(raw.appearance) ? raw.appearance : {};
    return {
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
      paper: PAPERS.includes(raw.paper as Paper)
        ? (raw.paper as Paper)
        : "letter",
    };
  }

  // --- the Story List ----------------------------------------------------------

  get canAddStory(): boolean {
    return this.stories.length < MAX_STORIES;
  }

  find(id: string): Story | undefined {
    return this.stories.find((s) => s.id === id);
  }

  /** Start a new Story with one empty Page. Returns its id. */
  create(title = ""): string | null {
    if (!this.canAddStory) return null;
    const story = blankStory(this.#newId, this.#now(), title);
    this.stories = [...this.stories, story];
    this.#saveStories();
    return story.id;
  }

  /** Delete a Story. Returns what was deleted, for "Undo". */
  remove(id: string): DeletedStory | null {
    const index = this.stories.findIndex((s) => s.id === id);
    if (index < 0) return null;
    const story = $state.snapshot(this.stories[index]) as Story;
    this.stories = this.stories.filter((s) => s.id !== id);
    this.#saveStories();
    return { story, index };
  }

  /** Put back a deleted Story where it was. */
  restore(deleted: DeletedStory): void {
    if (this.find(deleted.story.id) || !this.canAddStory) return;
    const story = toStory(deleted.story, this.#newId, this.#now());
    if (!story) return;
    const copy = [...this.stories];
    copy.splice(Math.min(deleted.index, copy.length), 0, story);
    this.stories = copy;
    this.#saveStories();
  }

  /** Whether a Story (by id, e.g. one in a Story PDF) is already in the list. */
  has(id: string): boolean {
    return this.stories.some((s) => s.id === id);
  }

  /**
   * Add a Story from a Story PDF or a backup. If it's already here, "replace" puts
   * it in place of the one here and "keep-both" adds it as a copy with its own id.
   * It goes to the top of the list. Returns its id, or `null` if the list is full.
   */
  addStory(value: Story, choice: "replace" | "keep-both"): string | null {
    const story = toStory($state.snapshot(value), this.#newId, this.#now());
    if (!story) return null;
    story.updatedAt = this.#now();
    if (this.has(story.id)) {
      if (choice === "replace") {
        this.stories = this.stories.map((s) => (s.id === story.id ? story : s));
        this.#saveStories();
        return story.id;
      }
      story.id = this.#newId();
      story.title = cleanTitle(`${story.title || UNTITLED} (copy)`);
    }
    if (!this.canAddStory) return null;
    this.stories = [...this.stories, story];
    this.#saveStories();
    return story.id;
  }

  /** The color behind every Page that hasn't chosen its own. */
  setBackground(id: string, color: BoardColor): void {
    if (isBoardColor(color)) this.#patch(id, { background: color });
  }

  /** A Page's own color, or `null` to follow the Story's again. */
  setPageBackground(
    storyId: string,
    pageId: string,
    color: BoardColor | null,
  ): void {
    if (color === null || isBoardColor(color))
      this.#patchPage(storyId, pageId, { background: color });
  }

  /** How many of `stories` are already in the Story List (by id). */
  alreadyHere(stories: readonly Story[]): number {
    return stories.filter((story) => this.has(story.id)).length;
  }

  /**
   * Add every Story from an Account Backup, with one choice for those already here.
   * Stories that don't fit (the list is full) are counted as skipped.
   */
  addStories(
    stories: readonly Story[],
    choice: "replace" | "keep-both",
  ): { added: number; replaced: number; skipped: number } {
    let added = 0;
    let replaced = 0;
    let skipped = 0;
    for (const story of stories) {
      const here = this.has(story.id);
      if (!this.addStory(story, choice)) {
        skipped++;
        continue;
      }
      if (here && choice === "replace") replaced++;
      else added++;
    }
    return { added, replaced, skipped };
  }

  /** Add a separate copy of a Story, titled as a copy. Returns its id. */
  duplicateStory(id: string): string | null {
    const story = this.find(id);
    return story ? this.addStory(story, "keep-both") : null;
  }

  setTitle(id: string, title: string): void {
    this.#patch(id, { title: cleanTitle(title) });
  }

  // --- Pages -------------------------------------------------------------------

  canAddPage(storyId: string): boolean {
    const story = this.find(storyId);
    return !!story && story.pages.length < MAX_PAGES;
  }

  /** Add an empty Page after `afterIndex` (at the end if left out). Returns its id. */
  addPage(storyId: string, afterIndex?: number): string | null {
    const story = this.find(storyId);
    if (!story || !this.canAddPage(storyId)) return null;
    const at =
      afterIndex === undefined
        ? story.pages.length
        : Math.max(0, Math.min(afterIndex + 1, story.pages.length));
    // A new Page keeps the Text Size of the Page before it, so an Adult who
    // chose Extra large doesn't have to choose it again on every Page.
    const page = blankPage(this.#newId(), story.pages[at - 1]?.textSize);
    const pages = [...story.pages];
    pages.splice(at, 0, page);
    this.#patch(storyId, { pages });
    return page.id;
  }

  /** Move the Page at `from` to `to` (both counted from 0). */
  movePage(storyId: string, from: number, to: number): void {
    const story = this.find(storyId);
    if (!story) return;
    const count = story.pages.length;
    if (from < 0 || from >= count || to < 0 || to >= count || from === to)
      return;
    const pages = [...story.pages];
    const [page] = pages.splice(from, 1);
    pages.splice(to, 0, page);
    this.#patch(storyId, { pages });
  }

  /** Add a copy of a Page right after it. Returns the copy's id. */
  duplicatePage(storyId: string, pageId: string): string | null {
    const story = this.find(storyId);
    const index = story?.pages.findIndex((p) => p.id === pageId) ?? -1;
    if (!story || index < 0 || !this.canAddPage(storyId)) return null;
    const copy = {
      ...$state.snapshot(story.pages[index]),
      id: this.#newId(),
    };
    const pages = [...story.pages];
    pages.splice(index + 1, 0, copy);
    this.#patch(storyId, { pages });
    return copy.id;
  }

  /**
   * Delete a Page. Deleting the only Page leaves an empty one, so a Story always has
   * a Page. Returns what was deleted, for "Undo".
   */
  removePage(storyId: string, pageId: string): DeletedPage | null {
    const story = this.find(storyId);
    const index = story?.pages.findIndex((p) => p.id === pageId) ?? -1;
    if (!story || index < 0) return null;
    const page = $state.snapshot(story.pages[index]) as Page;
    let pages = story.pages.filter((p) => p.id !== pageId);
    if (pages.length === 0) pages = [blankPage(this.#newId())];
    this.#patch(storyId, { pages });
    return { storyId, page, index };
  }

  /** Put back a deleted Page where it was. */
  restorePage(deleted: DeletedPage): void {
    const story = this.find(deleted.storyId);
    if (!story || story.pages.some((p) => p.id === deleted.page.id)) return;
    const page = toPage(deleted.page, this.#newId);
    if (!page) return;
    // An empty Page made only because the last one was deleted makes way.
    const onlyBlank = story.pages.length === 1 && isEmptyPage(story.pages[0]);
    const pages = onlyBlank ? [] : [...story.pages];
    if (pages.length >= MAX_PAGES) return;
    pages.splice(Math.min(deleted.index, pages.length), 0, page);
    this.#patch(deleted.storyId, { pages });
  }

  setText(storyId: string, pageId: string, text: string): void {
    this.#patchPage(storyId, pageId, { text: cleanText(text) });
  }

  /** Switching to text only keeps the Pictures, so switching back shows them. */
  setLayout(storyId: string, pageId: string, layout: LayoutId): void {
    if (isLayoutId(layout)) this.#patchPage(storyId, pageId, { layout });
  }

  setPictureSize(storyId: string, pageId: string, size: PictureSize): void {
    if (isPictureSize(size))
      this.#patchPage(storyId, pageId, { pictureSize: size });
  }

  /** The largest this Page's Text is shown; more Text shrinks below it. */
  setTextSize(storyId: string, pageId: string, size: TextSize): void {
    if (isTextSize(size)) this.#patchPage(storyId, pageId, { textSize: size });
  }

  /** Move a Picture one place earlier (-1) or later (1). */
  movePicture(
    storyId: string,
    pageId: string,
    index: number,
    by: -1 | 1,
  ): void {
    const page = this.#findPage(storyId, pageId);
    const to = index + by;
    if (!page || index < 0 || to < 0 || to >= page.pictures.length) return;
    const pictures = [...page.pictures];
    [pictures[index], pictures[to]] = [pictures[to], pictures[index]];
    this.#patchPage(storyId, pageId, { pictures });
  }

  /**
   * Put a Picture in slot `index` of a Page (past the last one adds it at the end)
   * and remember it in recents. A Page holds at most `MAX_PICTURES`.
   */
  setPicture(
    storyId: string,
    pageId: string,
    index: number,
    ref: SymbolRef,
  ): void {
    const page = this.#findPage(storyId, pageId);
    const symbol = toSymbolRef($state.snapshot(ref));
    if (!page || !symbol || index < 0) return;
    const pictures = [...page.pictures];
    if (index < pictures.length) pictures[index] = symbol;
    else if (pictures.length < MAX_PICTURES) pictures.push(symbol);
    else return;
    this.#patchPage(storyId, pageId, { pictures });
    this.addRecent(symbol);
  }

  removePicture(storyId: string, pageId: string, index: number): void {
    const page = this.#findPage(storyId, pageId);
    if (!page || index < 0 || index >= page.pictures.length) return;
    this.#patchPage(storyId, pageId, {
      pictures: page.pictures.filter((_, i) => i !== index),
    });
  }

  // --- recents & favorites ----------------------------------------------------

  addRecent(ref: SymbolRef): void {
    const key = symbolKey(ref);
    this.recents = [
      { ...ref },
      ...this.recents.filter((item) => symbolKey(item) !== key),
    ].slice(0, MAX_RECENTS);
    this.#save(STORAGE_KEYS.recents, this.recents);
  }

  clearRecents(): void {
    this.recents = [];
    this.#save(STORAGE_KEYS.recents, this.recents);
  }

  isFavorite(ref: SymbolRef): boolean {
    return this.#favoriteKeys.has(symbolKey(ref));
  }

  toggleFavorite(ref: SymbolRef): void {
    const key = symbolKey(ref);
    this.favorites = this.isFavorite(ref)
      ? this.favorites.filter((item) => symbolKey(item) !== key)
      : [{ ...ref }, ...this.favorites];
    this.#save(STORAGE_KEYS.favorites, this.favorites);
  }

  /** Add favorites from another app's file; returns how many were new. */
  addFavorites(refs: readonly SymbolRef[]): number {
    const merged = mergeFavorites(this.favorites, toSymbolList(refs));
    if (merged.added > 0) {
      this.favorites = merged.favorites;
      this.#save(STORAGE_KEYS.favorites, this.favorites);
    }
    return merged.added;
  }

  /** A photo was deleted: take it off every Page and out of recents/favorites. */
  forgetUpload(id: string): void {
    const key = symbolKey({ kind: "upload", id, label: "" });
    const keep = (item: SymbolRef) => symbolKey(item) !== key;
    const uses = (story: Story) =>
      story.pages.some((p) => !p.pictures.every(keep));
    if (this.stories.some(uses)) {
      this.stories = this.stories.map((story) =>
        uses(story)
          ? {
              ...story,
              pages: story.pages.map((p) => ({
                ...p,
                pictures: p.pictures.filter(keep),
              })),
            }
          : story,
      );
      this.#saveStories();
    }
    if (!this.recents.every(keep)) {
      this.recents = this.recents.filter(keep);
      this.#save(STORAGE_KEYS.recents, this.recents);
    }
    if (!this.favorites.every(keep)) {
      this.favorites = this.favorites.filter(keep);
      this.#save(STORAGE_KEYS.favorites, this.favorites);
    }
  }

  /** Every symbol in use anywhere (Pages, recents, favorites). */
  get symbolsInUse(): SymbolRef[] {
    return [
      ...this.stories.flatMap((s) => s.pages.flatMap((p) => p.pictures)),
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

  /** Every Page in high contrast, on screen and in the Story PDF. */
  setHighContrast(on: boolean): void {
    this.#updateSettings({ highContrast: on === true });
  }

  setPaper(paper: Paper): void {
    this.#updateSettings({ paper });
  }

  // --- persistence ---------------------------------------------------------------

  #patch(id: string, patch: Partial<Omit<Story, "id" | "updatedAt">>): void {
    if (!this.find(id)) return;
    const updatedAt = this.#now();
    this.stories = this.stories.map((s) =>
      s.id === id ? { ...s, ...patch, updatedAt } : s,
    );
    this.#saveStories();
  }

  #findPage(storyId: string, pageId: string): Page | undefined {
    return this.find(storyId)?.pages.find((p) => p.id === pageId);
  }

  #patchPage(
    storyId: string,
    pageId: string,
    patch: Partial<Omit<Page, "id">>,
  ): void {
    const story = this.find(storyId);
    if (!story?.pages.some((p) => p.id === pageId)) return;
    this.#patch(storyId, {
      pages: story.pages.map((p) => (p.id === pageId ? { ...p, ...patch } : p)),
    });
  }

  #updateSettings(patch: Partial<Settings>): void {
    this.settings = this.#toSettings({
      ...$state.snapshot(this.settings),
      ...patch,
    });
    save(this.#storage, STORAGE_KEYS.settings, $state.snapshot(this.settings));
  }

  #saveStories(): void {
    this.#save(STORAGE_KEYS.stories, this.stories);
  }

  #save(key: string, value: unknown): void {
    save(this.#storage, key, $state.snapshot(value));
  }
}

/** Whether a Page has nothing on it yet. */
export function isEmptyPage(page: Page): boolean {
  return page.text.trim() === "" && page.pictures.length === 0;
}

export function createStories(deps: StoriesDeps): Stories {
  return new Stories(deps);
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
export const app = createStories({ storage: browserStorage() });
