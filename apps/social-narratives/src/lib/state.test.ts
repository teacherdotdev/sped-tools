import { describe, expect, it } from "vitest";
import { createStories, type KeyValueStorage } from "#lib/state.svelte.ts";
import { STORAGE_KEYS, type Story } from "#lib/types.ts";

function memoryStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  } satisfies KeyValueStorage;
}

function setup(initial: Record<string, string> = {}) {
  const storage = memoryStorage(initial);
  let n = 0;
  let time = 1000;
  const app = createStories({
    storage,
    newId: () => `id${++n}`,
    now: () => time,
  });
  /** Move the clock on, so the next change is "later". */
  const tick = () => (time += 1000);
  /** The app as it would load after a reload, from the same storage. */
  const reload = () => createStories({ storage, newId: () => `r${++n}` });
  return { app, storage, tick, reload };
}

const texts = (app: ReturnType<typeof setup>["app"], id: string) =>
  app.find(id)!.pages.map((p) => p.text);

describe("opening the app for the first time", () => {
  it("has no Stories and the usual settings", () => {
    const { app } = setup();
    expect(app.stories).toEqual([]);
    expect(app.settings).toMatchObject({
      highContrast: false,
      paper: "letter",
    });
  });
});

describe("the Story List", () => {
  it("makes a new Story with one empty Page and a large Text Size", () => {
    const { app } = setup();
    const id = app.create()!;
    const story = app.find(id)!;
    expect(story.title).toBe("");
    expect(story.pages).toHaveLength(1);
    expect(story.pages[0]).toMatchObject({ text: "", pictures: [] });
    expect(story.textSize).toBe("large");
    expect(story.background).toBe("white");
  });

  it("lists the Story changed most recently first", () => {
    const { app, tick } = setup();
    const first = app.create("Field trip")!;
    tick();
    const second = app.create("Surgery")!;
    expect(app.sorted.map((s) => s.id)).toEqual([second, first]);
    tick();
    app.setTitle(first, "Field trip to the zoo");
    expect(app.sorted.map((s) => s.id)).toEqual([first, second]);
  });

  it("tidies a Title's spaces", () => {
    const { app } = setup();
    const id = app.create()!;
    app.setTitle(id, "  My   surgery \n");
    expect(app.find(id)!.title).toBe("My surgery");
  });

  it("deletes a Story, and Undo puts it back where it was", () => {
    const { app } = setup();
    const a = app.create("A")!;
    const b = app.create("B")!;
    const c = app.create("C")!;
    const deleted = app.remove(b)!;
    expect(app.stories.map((s) => s.id)).toEqual([a, c]);
    app.restore(deleted);
    expect(app.stories.map((s) => s.id)).toEqual([a, b, c]);
    expect(app.find(b)!.title).toBe("B");
  });
});

describe("Pages", () => {
  it("adds Pages at the end or after a given Page", () => {
    const { app } = setup();
    const id = app.create()!;
    const [first] = app.find(id)!.pages;
    app.setText(id, first.id, "one");
    const third = app.addPage(id)!;
    app.setText(id, third, "three");
    const second = app.addPage(id, 0)!;
    app.setText(id, second, "two");
    expect(texts(app, id)).toEqual(["one", "two", "three"]);
  });

  it("keeps the Adult's line breaks but tidies extra space", () => {
    const { app } = setup();
    const id = app.create()!;
    const page = app.find(id)!.pages[0].id;
    app.setText(
      id,
      page,
      "I am going to the doctor.  \r\n\n\n\nIt is OK  to feel scared.",
    );
    expect(texts(app, id)).toEqual([
      "I am going to the doctor.\n\nIt is OK to feel scared.",
    ]);
  });

  it("deletes a Page, and Undo puts it back where it was", () => {
    const { app } = setup();
    const id = app.create()!;
    const first = app.find(id)!.pages[0].id;
    app.setText(id, first, "one");
    const second = app.addPage(id)!;
    app.setText(id, second, "two");
    const deleted = app.removePage(id, first)!;
    expect(texts(app, id)).toEqual(["two"]);
    app.restorePage(deleted);
    expect(texts(app, id)).toEqual(["one", "two"]);
  });

  it("leaves an empty Page when the only one is deleted, which Undo replaces", () => {
    const { app } = setup();
    const id = app.create()!;
    const only = app.find(id)!.pages[0].id;
    app.setText(id, only, "only");
    const deleted = app.removePage(id, only)!;
    expect(texts(app, id)).toEqual([""]);
    app.restorePage(deleted);
    expect(texts(app, id)).toEqual(["only"]);
  });

  it("marks the Story as changed when a Page changes", () => {
    const { app, tick } = setup();
    const id = app.create()!;
    tick();
    app.setText(id, app.find(id)!.pages[0].id, "Hello");
    expect(app.find(id)!.updatedAt).toBe(2000);
  });
});

describe("saving", () => {
  it("keeps every Story and setting after a reload", () => {
    const { app, reload } = setup();
    const id = app.create("Surgery")!;
    app.setText(id, app.find(id)!.pages[0].id, "I am going to the hospital.");
    app.addPage(id);
    app.setPaper("a4");
    app.setHighContrast(true);

    const again = reload();
    expect(again.find(id)!.title).toBe("Surgery");
    expect(again.find(id)!.pages.map((p) => p.text)).toEqual([
      "I am going to the hospital.",
      "",
    ]);
    expect(again.settings).toMatchObject({ paper: "a4", highContrast: true });
  });

  it("repairs damaged saved Stories instead of failing", () => {
    const { app } = setup({
      [STORAGE_KEYS.stories]: JSON.stringify([
        { id: "s1", title: 5, pages: [{ text: "hi", layout: "sideways" }, 7] },
        "not a story",
        { id: "s2", pages: [] },
      ]),
      [STORAGE_KEYS.settings]: "{not json",
    });
    expect(app.stories.map((s) => s.id)).toEqual(["s1", "s2"]);
    expect(app.find("s1")!.title).toBe("");
    expect(app.find("s1")!.pages).toHaveLength(1);
    expect(app.find("s1")!.pages[0]).toMatchObject({
      text: "hi",
      layout: "above",
    });
    expect(app.find("s2")!.pages).toHaveLength(1);
    expect(app.settings.paper).toBe("letter");
  });
});

describe("adding a Story from a Story PDF", () => {
  function storyFrom(app: ReturnType<typeof setup>["app"], title: string) {
    const id = app.create(title)!;
    app.setText(id, app.find(id)!.pages[0].id, "From the PDF");
    return JSON.parse(JSON.stringify(app.find(id)!)) as Story;
  }

  it("adds a Story that isn't here yet, at the top of the list", () => {
    const { app, tick } = setup();
    let m = 0;
    const other = createStories({ storage: null, newId: () => `pdf${++m}` });
    const imported = storyFrom(other, "Zoo trip");
    app.create("Already here");
    tick();
    const id = app.addStory(imported, "keep-both");
    expect(id).toBe(imported.id);
    expect(app.sorted[0].title).toBe("Zoo trip");
    expect(texts(app, id!)).toEqual(["From the PDF"]);
  });

  it("replaces the Story that's here when asked to", () => {
    const { app } = setup();
    const imported = storyFrom(app, "Zoo trip");
    app.setText(imported.id, imported.pages[0].id, "Changed here since");
    const id = app.addStory(imported, "replace");
    expect(id).toBe(imported.id);
    expect(app.stories).toHaveLength(1);
    expect(texts(app, imported.id)).toEqual(["From the PDF"]);
  });

  it("keeps both when asked to, as a copy with its own id", () => {
    const { app } = setup();
    const imported = storyFrom(app, "Zoo trip");
    const id = app.addStory(imported, "keep-both")!;
    expect(id).not.toBe(imported.id);
    expect(app.stories).toHaveLength(2);
    expect(app.find(id)!.title).toBe("Zoo trip (copy)");
    expect(app.find(imported.id)!.title).toBe("Zoo trip");
  });

  it("knows when a Story is already here", () => {
    const { app } = setup();
    const imported = storyFrom(app, "Zoo trip");
    expect(app.has(imported.id)).toBe(true);
    expect(app.has("somewhere-else")).toBe(false);
  });
});
