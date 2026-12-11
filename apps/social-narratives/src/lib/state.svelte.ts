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
import {
  blankPage,
  blankStory,
  cleanText,
  cleanTitle,
  defaultId,
  toPage,
  toStory,
  UNTITLED,
} from "#lib/story.ts";
import {
  DEFAULT_APPEARANCE,
  LANGUAGES,
  MAX_PAGES,
  MAX_STORIES,
  PAPERS,
  STORAGE_KEYS,
  type Appearance,
  type Language,
  type Page,
  type Paper,
  type Settings,
  type Story,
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

export class Stories {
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
    const page = blankPage(this.#newId());
    const at =
      afterIndex === undefined
        ? story.pages.length
        : Math.max(0, Math.min(afterIndex + 1, story.pages.length));
    const pages = [...story.pages];
    pages.splice(at, 0, page);
    this.#patch(storyId, { pages });
    return page.id;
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
    save(this.#storage, STORAGE_KEYS.stories, $state.snapshot(this.stories));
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
