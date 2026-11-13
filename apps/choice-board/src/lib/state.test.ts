import { describe, expect, it } from "vitest";
import { createChoiceBoards, UNTITLED } from "#lib/state.svelte.ts";
import {
  MAX_CHOICES,
  STORAGE_KEYS,
  type Board,
  type SymbolRef,
} from "#lib/types.ts";

const IPAD: SymbolRef = { kind: "arasaac", id: 1, label: "iPad" };
const BUBBLES: SymbolRef = { kind: "arasaac", id: 2, label: "bubbles" };
const SWING: SymbolRef = { kind: "arasaac", id: 3, label: "swing" };
const TRAMPOLINE: SymbolRef = {
  kind: "upload",
  id: "photo-trampoline",
  label: "trampoline",
};

function setup(initial: Record<string, string> = {}) {
  const storage = memoryStorage(initial);
  let n = 0;
  const app = createChoiceBoards({ storage, newId: () => `id${++n}` });
  return { app, storage };
}

const labels = (choices: (SymbolRef | null)[]) =>
  choices.map((c) => c?.label ?? null);

describe("opening the app for the first time", () => {
  it("shows one empty 2 × 2 board on white, with the chime on", () => {
    const { app, storage } = setup();

    expect(app.boards).toHaveLength(1);
    expect(app.current.name).toBe(UNTITLED);
    expect(app.current.layout).toBe("2x2");
    expect(app.current.boardColor).toBe("white");
    expect(app.current.choices).toHaveLength(MAX_CHOICES);
    expect(labels(app.shown)).toEqual([null, null, null, null]);
    expect(app.isEmpty).toBe(true);
    expect(app.settings.chime).toBe(true);
    expect(storage.getItem(STORAGE_KEYS.boards)).not.toBeNull();
  });
});

describe("filling a board", () => {
  it("puts pictures in spots and remembers them in recents", () => {
    const { app } = setup();
    app.setChoice(0, IPAD);
    app.setChoice(3, BUBBLES);

    expect(labels(app.shown)).toEqual(["iPad", null, null, "bubbles"]);
    expect(app.recents.map((r) => r.label)).toEqual(["bubbles", "iPad"]);
    expect(app.isEmpty).toBe(false);
  });

  it("moves a choice to another spot, shifting the ones between", () => {
    const { app } = setup();
    app.setChoice(0, IPAD);
    app.setChoice(1, BUBBLES);

    app.moveChoiceTo(0, 1);
    expect(labels(app.shown)).toEqual(["bubbles", "iPad", null, null]);
    app.moveChoiceTo(0, 3);
    expect(labels(app.shown)).toEqual(["iPad", null, null, "bubbles"]);
    app.moveChoiceTo(0, 4); // past the last spot of the 2 × 2
    app.moveChoiceTo(-1, 0);
    expect(labels(app.shown)).toEqual(["iPad", null, null, "bubbles"]);
  });

  it("changes a word everywhere the symbol is saved", () => {
    const { app } = setup();
    app.setChoice(0, IPAD);
    app.toggleFavorite(IPAD);

    app.setLabel(0, "  tablet ");

    expect(app.shown[0]?.label).toBe("tablet");
    expect(app.recents[0].label).toBe("tablet");
    expect(app.favorites[0].label).toBe("tablet");
  });

  it("clears a spot", () => {
    const { app } = setup();
    app.setChoice(0, IPAD);
    app.clearChoice(0);
    expect(app.isEmpty).toBe(true);
  });
});

describe("layouts", () => {
  it("shows as many spots as the layout has", () => {
    const { app } = setup();
    app.setLayout(app.current.id, "3x3");
    expect(app.shown).toHaveLength(9);
    app.setLayout(app.current.id, "2x1");
    expect(app.shown).toHaveLength(2);
    app.setLayout(app.current.id, "5x2");
    expect(app.shown).toHaveLength(10);
  });

  it("moves pictures up into a smaller layout's empty spots", () => {
    const { app } = setup();
    app.setLayout(app.current.id, "4x2");
    app.setChoice(4, IPAD); // bottom left

    expect(app.hiddenBy("2x2")).toBe(0);
    app.setLayout(app.current.id, "2x2");
    expect(labels(app.shown)).toEqual(["iPad", null, null, null]);
  });

  it("hides only the pictures a smaller layout has no room for", () => {
    const { app } = setup();
    app.setLayout(app.current.id, "3x3");
    app.setChoice(0, IPAD);
    app.setChoice(4, BUBBLES);
    app.setChoice(8, SWING);

    expect(app.hiddenBy("2x1")).toBe(1);
    app.setLayout(app.current.id, "2x1");
    expect(labels(app.shown)).toEqual(["iPad", "bubbles"]);

    app.setLayout(app.current.id, "3x3");
    expect(labels(app.shown)).toEqual([
      "iPad",
      "bubbles",
      "swing",
      null,
      null,
      null,
      null,
      null,
      null,
    ]);
  });

  it("ignores a layout it doesn't know", () => {
    const { app } = setup();
    app.setLayout(app.current.id, "9x9" as "2x2");
    expect(app.current.layout).toBe("2x2");
  });
});

describe("saved boards", () => {
  it("keeps one board per student, sorted by name", () => {
    const { app } = setup();
    app.rename(app.current.id, "Lucas");
    app.create("Kevin");
    app.create("choice time");

    expect(app.sorted.map((b) => b.name)).toEqual([
      "choice time",
      "Kevin",
      "Lucas",
    ]);
    expect(app.current.name).toBe("choice time");
  });

  it("copies a board with its pictures, color and layout", () => {
    const { app } = setup();
    app.setChoice(0, IPAD);
    app.setBoardColor(app.current.id, "blue");
    app.setLayout(app.current.id, "4x2");
    const lucas = app.current.id;

    app.duplicate(lucas, "Kevin");

    expect(app.current.id).not.toBe(lucas);
    expect(app.current.name).toBe("Kevin");
    expect(app.current.boardColor).toBe("blue");
    expect(app.current.layout).toBe("4x2");
    expect(app.shown[0]?.label).toBe("iPad");

    app.setChoice(0, SWING);
    app.open(lucas);
    expect(app.shown[0]?.label).toBe("iPad");
  });

  it("deletes a board and puts it back with undo", () => {
    const { app } = setup();
    app.rename(app.current.id, "Lucas");
    app.setChoice(0, IPAD);

    const deleted = app.remove(app.current.id)!;
    expect(app.boards).toHaveLength(1);
    expect(app.current.name).toBe(UNTITLED);

    app.restore(deleted);
    expect(app.boards.map((b) => b.name)).toEqual(["Lucas"]);
    expect(app.shown[0]?.label).toBe("iPad");
  });

  it("comes back the same after reloading", () => {
    const { app, storage } = setup();
    app.setLayout(app.current.id, "3x2");
    app.setChoice(5, TRAMPOLINE);
    app.create("Kevin");
    app.setChime(false);

    const reloaded = createChoiceBoards({ storage });
    expect(reloaded.current.name).toBe("Kevin");
    expect(reloaded.settings.chime).toBe(false);
    reloaded.open(reloaded.sorted[1].id);
    expect(reloaded.current.layout).toBe("3x2");
    expect(reloaded.shown[5]).toEqual(TRAMPOLINE);
  });
});

describe("broken saved data", () => {
  it("repairs boards it can and drops what it can't", () => {
    const broken: unknown[] = [
      "junk",
      {
        id: "a",
        name: "  ",
        layout: "7x7",
        boardColor: "plaid",
        choices: [IPAD, { kind: "nope" }, BUBBLES],
      },
      { id: "a", name: "Same id", choices: "nope" },
    ];
    const { app } = setup({
      [STORAGE_KEYS.boards]: JSON.stringify(broken),
      [STORAGE_KEYS.settings]: "{not json",
    });

    expect(app.boards).toHaveLength(2);
    const [first, second] = app.boards as Board[];
    expect(first.name).toBe(UNTITLED);
    expect(first.layout).toBe("2x2");
    expect(first.boardColor).toBe("white");
    expect(labels(first.choices.slice(0, 3))).toEqual([
      "iPad",
      null,
      "bubbles",
    ]);
    expect(second.id).not.toBe("a");
    expect(second.choices).toHaveLength(MAX_CHOICES);
    expect(app.settings.currentId).toBe("a");
  });
});

describe("favorites from another app's file", () => {
  it("adds only new ones, after the teacher's own", () => {
    const { app, storage } = setup();
    app.toggleFavorite(IPAD);

    expect(app.addFavorites([IPAD, TRAMPOLINE])).toBe(1);

    expect(app.favorites.map((f) => f.label)).toEqual(["iPad", "trampoline"]);
    expect(JSON.parse(storage.getItem(STORAGE_KEYS.favorites)!)).toHaveLength(
      2,
    );
  });
});

describe("deleting a photo", () => {
  it("takes it off every board and out of recents and favorites", () => {
    const { app } = setup();
    app.setChoice(0, TRAMPOLINE);
    app.setChoice(1, IPAD);
    app.toggleFavorite(TRAMPOLINE);
    app.duplicate(app.current.id);

    app.forgetUpload("photo-trampoline");

    for (const board of app.boards) {
      expect(labels(board.choices.slice(0, 2))).toEqual([null, "iPad"]);
    }
    expect(app.recents.map((r) => r.label)).toEqual(["iPad"]);
    expect(app.favorites).toEqual([]);
  });
});

describe("boards from a backup file", () => {
  it("replaces one with the same name and adds the rest", () => {
    const { app } = setup();
    app.rename(app.current.id, "Lucas");
    app.setChoice(0, IPAD);
    const lucasId = app.current.id;
    app.create("Choice time");

    const result = app.addBoards([
      { id: "x", name: "LUCAS", layout: "2x1", choices: [SWING] },
      { id: lucasId, name: "Kevin", choices: [BUBBLES] },
    ]);

    expect(result).toEqual({ added: 1, replaced: 1, skipped: 0 });
    expect(app.boards.map((b) => b.name)).toEqual([
      "LUCAS",
      "Choice time",
      "Kevin",
    ]);
    expect(app.boards[0].id).toBe(lucasId);
    expect(app.boards[0].layout).toBe("2x1");
    expect(labels(app.boards[0].choices.slice(0, 1))).toEqual(["swing"]);
    expect(new Set(app.boards.map((b) => b.id)).size).toBe(3);
  });

  it("drops the blank first board when adding to a fresh app", () => {
    const { app } = setup();
    app.addBoards([{ id: "b", name: "Lucas", choices: [IPAD] }]);
    expect(app.boards.map((b) => b.name)).toEqual(["Lucas"]);
    expect(app.current.name).toBe("Lucas");
  });
});

function memoryStorage(initial: Record<string, string> = {}) {
  const items = new Map(Object.entries(initial));
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
  };
}
