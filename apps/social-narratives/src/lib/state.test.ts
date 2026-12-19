import { MAX_STORIES } from "#lib/types.ts";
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
  it("makes a new Story with one empty Page at a large Text Size", () => {
    const { app } = setup();
    const id = app.create()!;
    const story = app.find(id)!;
    expect(story.title).toBe("");
    expect(story.pages).toHaveLength(1);
    expect(story.pages[0]).toMatchObject({
      text: "",
      pictures: [],
      textSize: "large",
    });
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

describe("Pictures on a Page", () => {
  const HOSPITAL = { kind: "arasaac" as const, id: 101, label: "hospital" };
  const NURSE = { kind: "arasaac" as const, id: 102, label: "nurse" };
  const MOM = { kind: "upload" as const, id: "photo-mom", label: "Mom" };

  function withPage() {
    const ctx = setup();
    const id = ctx.app.create()!;
    const page = ctx.app.find(id)!.pages[0].id;
    const pictures = () =>
      ctx.app.find(id)!.pages[0].pictures.map((p) => p.label);
    return { ...ctx, id, page, pictures };
  }

  it("puts a Picture in a slot and remembers it in recents", () => {
    const { app, id, page, pictures } = withPage();
    app.setPicture(id, page, 0, HOSPITAL);
    expect(pictures()).toEqual(["hospital"]);
    expect(app.recents.map((r) => r.label)).toEqual(["hospital"]);
  });

  it("changes a Picture, and adds one past the end", () => {
    const { app, id, page, pictures } = withPage();
    app.setPicture(id, page, 0, HOSPITAL);
    app.setPicture(id, page, 5, NURSE);
    expect(pictures()).toEqual(["hospital", "nurse"]);
    app.setPicture(id, page, 0, MOM);
    expect(pictures()).toEqual(["Mom", "nurse"]);
  });

  it("holds at most four Pictures", () => {
    const { app, id, page, pictures } = withPage();
    for (let i = 0; i < 6; i++)
      app.setPicture(id, page, i, { kind: "arasaac", id: i, label: `p${i}` });
    expect(pictures()).toEqual(["p0", "p1", "p2", "p3"]);
  });

  it("removes a Picture, closing the gap", () => {
    const { app, id, page, pictures } = withPage();
    app.setPicture(id, page, 0, HOSPITAL);
    app.setPicture(id, page, 1, NURSE);
    app.removePicture(id, page, 0);
    expect(pictures()).toEqual(["nurse"]);
  });

  it("stars and unstars favorites", () => {
    const { app } = withPage();
    app.toggleFavorite(HOSPITAL);
    expect(app.isFavorite(HOSPITAL)).toBe(true);
    app.toggleFavorite(HOSPITAL);
    expect(app.favorites).toEqual([]);
  });

  it("takes a deleted photo off every Page and out of recents and favorites", () => {
    const { app, id, page, pictures } = withPage();
    app.setPicture(id, page, 0, MOM);
    app.setPicture(id, page, 1, NURSE);
    app.toggleFavorite(MOM);
    app.forgetUpload("photo-mom");
    expect(pictures()).toEqual(["nurse"]);
    expect(app.favorites).toEqual([]);
    expect(app.recents.map((r) => r.label)).toEqual(["nurse"]);
  });

  it("keeps Pictures, recents and favorites after a reload", () => {
    const { app, id, page, reload } = withPage();
    app.setPicture(id, page, 0, MOM);
    app.toggleFavorite(NURSE);
    const again = reload();
    expect(again.find(id)!.pages[0].pictures).toEqual([MOM]);
    expect(again.favorites).toEqual([NURSE]);
    expect(again.recents).toEqual([MOM]);
  });
});

describe("Layout, Picture Size and Picture order", () => {
  const pic = (n: number) => ({
    kind: "arasaac" as const,
    id: n,
    label: `p${n}`,
  });

  function withPictures(count: number) {
    const ctx = setup();
    const id = ctx.app.create()!;
    const page = ctx.app.find(id)!.pages[0].id;
    for (let i = 0; i < count; i++) ctx.app.setPicture(id, page, i, pic(i));
    const current = () => ctx.app.find(id)!.pages[0];
    return { ...ctx, id, page, current };
  }

  it("starts a Page with pictures above the text, large", () => {
    const { current } = withPictures(0);
    expect(current().layout).toBe("above");
    expect(current().pictureSize).toBe("large");
  });

  it("keeps the Pictures when switching to text only and back", () => {
    const { app, id, page, current } = withPictures(2);
    app.setLayout(id, page, "text");
    expect(current().layout).toBe("text");
    app.setLayout(id, page, "beside");
    expect(current().pictures.map((p) => p.label)).toEqual(["p0", "p1"]);
  });

  it("ignores a Layout or Picture Size it doesn't know", () => {
    const { app, id, page, current } = withPictures(0);
    app.setLayout(id, page, "sideways" as never);
    app.setPictureSize(id, page, "huge" as never);
    expect(current().layout).toBe("above");
    expect(current().pictureSize).toBe("large");
  });

  it("sets the Picture Size", () => {
    const { app, id, page, current } = withPictures(1);
    app.setPictureSize(id, page, "small");
    expect(current().pictureSize).toBe("small");
  });

  it("moves a Picture earlier or later, and not past either end", () => {
    const { app, id, page, current } = withPictures(3);
    app.movePicture(id, page, 2, -1);
    expect(current().pictures.map((p) => p.label)).toEqual(["p0", "p2", "p1"]);
    app.movePicture(id, page, 0, -1);
    app.movePicture(id, page, 2, 1);
    expect(current().pictures.map((p) => p.label)).toEqual(["p0", "p2", "p1"]);
  });

  it("keeps Layout and Picture Size after a reload", () => {
    const { app, id, page, reload } = withPictures(1);
    app.setLayout(id, page, "beside");
    app.setPictureSize(id, page, "medium");
    const again = reload().find(id)!.pages[0];
    expect(again.layout).toBe("beside");
    expect(again.pictureSize).toBe("medium");
  });
});

describe("Text Size", () => {
  it("starts a Page at Large and changes it for that Page only", () => {
    const { app, reload } = setup();
    const id = app.create()!;
    const first = app.find(id)!.pages[0].id;
    app.addPage(id);
    expect(app.find(id)!.pages[0].textSize).toBe("large");
    app.setTextSize(id, first, "small");
    app.setTextSize(id, first, "enormous" as never);
    const pages = reload().find(id)!.pages;
    expect(pages.map((p) => p.textSize)).toEqual(["small", "large"]);
  });

  it("gives a new Page the Text Size of the Page before it", () => {
    const { app } = setup();
    const id = app.create()!;
    app.setTextSize(id, app.find(id)!.pages[0].id, "xlarge");
    app.addPage(id);
    app.addPage(id, -1);
    const pages = app.find(id)!.pages;
    expect(pages.map((p) => p.textSize)).toEqual(["large", "xlarge", "xlarge"]);
  });

  it("gives every Page of an older saved Story the Story's Text Size", () => {
    const { app } = setup({
      [STORAGE_KEYS.stories]: JSON.stringify([
        {
          id: "s1",
          textSize: "medium",
          pages: [{ text: "one" }, { text: "two", textSize: "xlarge" }],
        },
      ]),
    });
    const pages = app.find("s1")!.pages;
    expect(pages.map((p) => p.textSize)).toEqual(["medium", "xlarge"]);
  });
});

describe("Background Color", () => {
  it("starts white, and a Page follows the Story until it picks its own", () => {
    const { app, reload } = setup();
    const id = app.create()!;
    const page = app.find(id)!.pages[0].id;
    expect(app.find(id)!.background).toBe("white");
    app.setBackground(id, "blue");
    app.setPageBackground(id, page, "yellow");
    app.setBackground(id, "nope" as never);
    let again = reload().find(id)!;
    expect(again.background).toBe("blue");
    expect(again.pages[0].background).toBe("yellow");
    app.setPageBackground(id, page, null);
    again = reload().find(id)!;
    expect(again.pages[0].background).toBeNull();
  });

  it("never changes a Story when High Contrast is turned on", () => {
    const { app } = setup();
    const id = app.create()!;
    app.setBackground(id, "green");
    const before = JSON.stringify(app.find(id));
    app.setHighContrast(true);
    expect(JSON.stringify(app.find(id))).toBe(before);
  });
});

describe("Reorder and duplicate", () => {
  function withPages(...words: string[]) {
    const ctx = setup();
    const id = ctx.app.create()!;
    const first = ctx.app.find(id)!.pages[0].id;
    ctx.app.setText(id, first, words[0]);
    for (const text of words.slice(1)) {
      const page = ctx.app.addPage(id)!;
      ctx.app.setText(id, page, text);
    }
    const texts = () => ctx.app.find(id)!.pages.map((p) => p.text);
    return { ...ctx, id, texts };
  }

  it("moves a Page to a new place", () => {
    const { app, id, texts, reload } = withPages("a", "b", "c");
    app.movePage(id, 0, 2);
    expect(texts()).toEqual(["b", "c", "a"]);
    app.movePage(id, 2, 1);
    expect(texts()).toEqual(["b", "a", "c"]);
    app.movePage(id, 0, 7);
    app.movePage(id, -1, 0);
    expect(
      reload()
        .find(id)!
        .pages.map((p) => p.text),
    ).toEqual(["b", "a", "c"]);
  });

  it("duplicates a Page right after it, as a separate Page", () => {
    const { app, id, texts } = withPages("a", "b");
    const original = app.find(id)!.pages[0];
    app.setPicture(id, original.id, 0, { kind: "arasaac", id: 1, label: "x" });
    const copy = app.duplicatePage(id, original.id)!;
    expect(texts()).toEqual(["a", "a", "b"]);
    const pages = app.find(id)!.pages;
    expect(pages[1].id).toBe(copy);
    expect(copy).not.toBe(original.id);
    expect(pages[1].pictures).toEqual(pages[0].pictures);
    app.setText(id, copy, "changed");
    expect(texts()).toEqual(["a", "changed", "b"]);
  });

  it("duplicates a Story as a copy that changes on its own", () => {
    const { app, id, texts } = withPages("a", "b");
    app.setTitle(id, "Field trip");
    const copy = app.duplicateStory(id)!;
    expect(copy).not.toBe(id);
    expect(app.find(copy)!.title).toBe("Field trip (copy)");
    app.setText(copy, app.find(copy)!.pages[0].id, "z");
    expect(texts()).toEqual(["a", "b"]);
    expect(app.stories).toHaveLength(2);
  });
});

describe("adding a backup's Stories", () => {
  function withTwo() {
    const ctx = setup();
    const a = ctx.app.create("Hospital")!;
    const b = ctx.app.create("Field trip")!;
    const backup = [
      {
        ...JSON.parse(JSON.stringify(ctx.app.find(a)!)),
        title: "Hospital (new)",
      },
      { ...JSON.parse(JSON.stringify(ctx.app.find(b)!)) },
      {
        ...JSON.parse(JSON.stringify(ctx.app.find(b)!)),
        id: "elsewhere",
        title: "Dentist",
      },
    ];
    return { ...ctx, a, b, backup };
  }

  it("counts the Stories that are already here", () => {
    const { app, backup } = withTwo();
    expect(app.alreadyHere(backup)).toBe(2);
  });

  it("replaces the ones already here and adds the rest", () => {
    const { app, a, backup } = withTwo();
    expect(app.addStories(backup, "replace")).toEqual({
      added: 1,
      replaced: 2,
      skipped: 0,
    });
    expect(app.stories).toHaveLength(3);
    expect(app.find(a)!.title).toBe("Hospital (new)");
  });

  it("keeps both, adding copies of the ones already here", () => {
    const { app, backup } = withTwo();
    expect(app.addStories(backup, "keep-both")).toEqual({
      added: 3,
      replaced: 0,
      skipped: 0,
    });
    expect(app.sorted.map((s) => s.title).sort()).toEqual([
      "Dentist",
      "Field trip",
      "Field trip (copy)",
      "Hospital",
      "Hospital (new) (copy)",
    ]);
  });
});

describe("a backup bigger than the list has room for", () => {
  it("counts the Stories that didn't fit", () => {
    const { app } = setup();
    for (let i = 0; i < MAX_STORIES - 1; i++) app.create(`s${i}`);
    const extra = [1, 2, 3].map((n) => ({
      ...JSON.parse(JSON.stringify(app.sorted[0])),
      id: `new${n}`,
    }));
    expect(app.addStories(extra, "keep-both")).toEqual({
      added: 1,
      replaced: 0,
      skipped: 2,
    });
  });
});
