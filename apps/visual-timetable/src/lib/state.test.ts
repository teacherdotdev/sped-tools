import { describe, expect, it } from "vitest";
import { createTimetables, UNTITLED } from "#lib/state.svelte.ts";
import {
  MAX_STEPS,
  STORAGE_KEYS,
  type SymbolRef,
  type Timetable,
} from "#lib/types.ts";

const MEETING: SymbolRef = { kind: "arasaac", id: 1, label: "meeting" };
const CALENDAR: SymbolRef = { kind: "arasaac", id: 2, label: "calendar" };
const READING: SymbolRef = { kind: "arasaac", id: 3, label: "reading" };
const OT: SymbolRef = { kind: "upload", id: "photo-ot", label: "OT" };

function setup(initial: Record<string, string> = {}) {
  const storage = memoryStorage(initial);
  let n = 0;
  const app = createTimetables({ storage, newId: () => `id${++n}` });
  return { app, storage };
}

/** A timetable with these pictures, top to bottom. */
function fill(app: ReturnType<typeof setup>["app"], symbols: SymbolRef[]) {
  while (app.current.steps.length < symbols.length) app.addStep();
  symbols.forEach((symbol, i) => app.setSymbol(i, symbol));
}

const labels = (t: Timetable) => t.steps.map((s) => s.symbol?.label ?? null);

describe("opening the app for the first time", () => {
  it("shows one empty timetable with four steps on white", () => {
    const { app, storage } = setup();

    expect(app.timetables).toHaveLength(1);
    expect(app.current.name).toBe(UNTITLED);
    expect(app.current.boardColor).toBe("white");
    expect(labels(app.current)).toEqual([null, null, null, null]);
    expect(storage.getItem(STORAGE_KEYS.timetables)).not.toBeNull();
  });
});

describe("checking steps off", () => {
  it("checks and unchecks a filled step", () => {
    const { app } = setup();
    fill(app, [MEETING, CALENDAR]);

    app.toggleDone(0);
    expect(app.current.steps.map((s) => s.done)).toEqual([
      true,
      false,
      false,
      false,
    ]);

    app.toggleDone(0);
    expect(app.current.steps[0].done).toBe(false);
  });

  it("does not check an empty step", () => {
    const { app } = setup();

    app.toggleDone(2);

    expect(app.anyDone).toBe(false);
  });

  it("clears every check, and can put them back", () => {
    const { app } = setup();
    fill(app, [MEETING, CALENDAR, READING]);
    app.toggleDone(0);
    app.toggleDone(1);

    const before = app.clearChecks();
    expect(app.anyDone).toBe(false);

    app.restoreChecks(before);
    expect(app.current.steps.map((s) => s.done)).toEqual([
      true,
      true,
      false,
      false,
    ]);
  });

  it("starts a new picture unchecked", () => {
    const { app } = setup();
    fill(app, [MEETING]);
    app.toggleDone(0);

    app.setSymbol(0, CALENDAR);

    expect(app.current.steps[0].done).toBe(false);
  });
});

describe("changing the steps", () => {
  it("moves a step up and down, keeping its check", () => {
    const { app } = setup();
    fill(app, [MEETING, CALENDAR, READING]);
    app.toggleDone(2);

    app.moveStep(2, -1);
    expect(labels(app.current).slice(0, 3)).toEqual([
      "meeting",
      "reading",
      "calendar",
    ]);
    expect(app.current.steps[1].done).toBe(true);

    app.moveStep(0, 1);
    expect(labels(app.current).slice(0, 3)).toEqual([
      "reading",
      "meeting",
      "calendar",
    ]);
  });

  it("does not move the top step up or the bottom step down", () => {
    const { app } = setup();
    fill(app, [MEETING, CALENDAR, READING, OT]);

    app.moveStep(0, -1);
    app.moveStep(3, 1);

    expect(labels(app.current)).toEqual([
      "meeting",
      "calendar",
      "reading",
      "OT",
    ]);
  });

  it("drags a step to another place, keeping its check", () => {
    const { app } = setup();
    fill(app, [MEETING, CALENDAR, READING, OT]);
    app.toggleDone(0);

    app.moveStepTo(0, 2);
    expect(labels(app.current)).toEqual([
      "calendar",
      "reading",
      "meeting",
      "OT",
    ]);
    expect(app.current.steps[2].done).toBe(true);

    app.moveStepTo(3, 0);
    expect(labels(app.current)).toEqual([
      "OT",
      "calendar",
      "reading",
      "meeting",
    ]);
  });

  it("ignores a drag to the same place or off the timetable", () => {
    const { app } = setup();
    fill(app, [MEETING, CALENDAR, READING, OT]);

    app.moveStepTo(1, 1);
    app.moveStepTo(1, 4);
    app.moveStepTo(-1, 2);

    expect(labels(app.current)).toEqual([
      "meeting",
      "calendar",
      "reading",
      "OT",
    ]);
  });

  it("adds steps up to ten and removes them down to one", () => {
    const { app } = setup();

    while (app.canAddStep) app.addStep();
    expect(app.current.steps).toHaveLength(MAX_STEPS);
    expect(app.addStep()).toBeNull();

    while (app.canRemoveStep) app.removeStep(0);
    expect(app.current.steps).toHaveLength(1);
    expect(app.removeStep(0)).toBeNull();
    expect(app.current.steps).toHaveLength(1);
  });

  it("puts a deleted step back where it was, checked or not", () => {
    const { app } = setup();
    fill(app, [MEETING, CALENDAR, READING]);
    app.toggleDone(1);

    const deleted = app.removeStep(1);
    expect(labels(app.current)).toEqual(["meeting", "reading", null]);

    app.restoreStep(deleted!);
    app.restoreStep(deleted!); // a second Undo does nothing
    expect(labels(app.current)).toEqual([
      "meeting",
      "calendar",
      "reading",
      null,
    ]);
    expect(app.current.steps[1].done).toBe(true);
  });

  it("changes the word under a picture, in recents too", () => {
    const { app } = setup();
    fill(app, [MEETING]);

    app.setLabel(0, "  circle time ");

    expect(app.current.steps[0].symbol?.label).toBe("circle time");
    expect(app.recents[0].label).toBe("circle time");
  });
});

describe("saved timetables (presets)", () => {
  it("creates a new timetable and shows it", () => {
    const { app } = setup();
    const first = app.current.id;

    app.create("Sam · Tuesday");

    expect(app.timetables).toHaveLength(2);
    expect(app.current.name).toBe("Sam · Tuesday");
    app.open(first);
    expect(app.current.id).toBe(first);
  });

  it("copies a timetable with its pictures and color, but no checks", () => {
    const { app } = setup();
    app.rename(app.current.id, "Sam · Monday");
    app.setBoardColor(app.current.id, "blue");
    fill(app, [MEETING, OT, READING]);
    app.toggleDone(0);
    const monday = app.current.id;

    app.duplicate(monday, "Sam · Tuesday");
    app.removeStep(1); // no OT on Tuesday

    expect(app.current.name).toBe("Sam · Tuesday");
    expect(app.current.boardColor).toBe("blue");
    expect(app.anyDone).toBe(false);
    expect(labels(app.current)).toEqual(["meeting", "reading", null]);
    app.open(monday);
    expect(labels(app.current)).toEqual(["meeting", "OT", "reading", null]);
    expect(app.current.steps[0].done).toBe(true);
  });

  it("lists timetables by name, so a student's sit together", () => {
    const { app } = setup();
    app.rename(app.current.id, "Sam · Monday");
    app.create("Ava · Monday");
    app.create("Sam · Friday");
    app.create("ava · Friday");

    expect(app.sorted.map((t) => t.name)).toEqual([
      "ava · Friday",
      "Ava · Monday",
      "Sam · Friday",
      "Sam · Monday",
    ]);
  });

  it("deletes a timetable and can undo it", () => {
    const { app } = setup();
    app.rename(app.current.id, "A");
    app.create("B");
    fill(app, [MEETING]);

    const deleted = app.remove(app.current.id);
    expect(app.timetables.map((t) => t.name)).toEqual(["A"]);
    expect(app.current.name).toBe("A");

    app.restore(deleted!);
    expect(app.timetables.map((t) => t.name)).toEqual(["A", "B"]);
    expect(app.current.name).toBe("B");
    expect(labels(app.current)[0]).toBe("meeting");
  });

  it("leaves a fresh empty timetable after deleting the last one", () => {
    const { app } = setup();
    app.rename(app.current.id, "Only");

    const deleted = app.remove(app.current.id);

    expect(app.timetables).toHaveLength(1);
    expect(app.current.name).toBe(UNTITLED);

    app.restore(deleted!);
    expect(app.timetables.map((t) => t.name)).toEqual(["Only"]);
  });

  it("names a timetable left blank", () => {
    const { app } = setup();

    app.rename(app.current.id, "   ");

    expect(app.current.name).toBe(UNTITLED);
  });
});

describe("saving and loading", () => {
  it("keeps timetables and which one is open after a reload", () => {
    const { app, storage } = setup();
    fill(app, [MEETING, CALENDAR]);
    app.toggleDone(0);
    app.create("Second");
    app.setBoardColor(app.current.id, "neonYellow");

    const reloaded = createTimetables({ storage });

    expect(reloaded.timetables).toHaveLength(2);
    expect(reloaded.current.name).toBe("Second");
    expect(reloaded.current.boardColor).toBe("neonYellow");
    reloaded.open(reloaded.sorted[0].id);
    expect(labels(reloaded.current).slice(0, 2)).toEqual([
      "meeting",
      "calendar",
    ]);
    expect(reloaded.current.steps[0].done).toBe(true);
  });

  it("repairs corrupt or hand-edited saved data", () => {
    const { app } = setup({
      [STORAGE_KEYS.timetables]: JSON.stringify([
        {
          id: "a",
          name: "",
          boardColor: "chartreuse",
          steps: [
            {
              id: "s",
              symbol: { kind: "arasaac", id: 5, label: "x" },
              done: 1,
            },
            { id: "s", symbol: { kind: "bogus" }, done: true },
            "nonsense",
            ...Array.from({ length: 20 }, () => ({ symbol: null })),
          ],
        },
        { id: "a", steps: [] },
        42,
      ]),
      [STORAGE_KEYS.settings]: JSON.stringify({ currentId: "missing" }),
    });

    expect(app.timetables).toHaveLength(2);
    const [first, second] = app.timetables;
    expect(first.name).toBe(UNTITLED);
    expect(first.boardColor).toBe("white");
    expect(first.steps).toHaveLength(MAX_STEPS);
    expect(first.steps[0].done).toBe(false);
    expect(first.steps[1]).toMatchObject({ symbol: null, done: false });
    expect(new Set(first.steps.map((s) => s.id)).size).toBe(MAX_STEPS);
    expect(second.id).not.toBe("a");
    expect(second.steps).toHaveLength(1);
    expect(app.current.id).toBe("a");
  });

  it("starts fresh on unreadable data", () => {
    const { app } = setup({ [STORAGE_KEYS.timetables]: "{not json" });

    expect(app.timetables).toHaveLength(1);
  });

  it("keeps working when storage is blocked", () => {
    const app = createTimetables({ storage: brokenStorage() });

    app.create("x");
    app.addStep();

    expect(app.timetables).toHaveLength(2);
  });
});

describe("high contrast", () => {
  it("is off at first, and stays on after a reload once turned on", () => {
    const { app, storage } = setup();
    expect(app.settings.highContrast).toBe(false);

    app.setHighContrast(true);

    expect(createTimetables({ storage }).settings.highContrast).toBe(true);
  });

  it("is one setting for every timetable, keeping their own colors", () => {
    const { app } = setup();
    const first = app.current.id;
    app.setBoardColor(first, "blue");
    app.setHighContrast(true);

    app.create("Another");

    expect(app.settings.highContrast).toBe(true);
    app.open(first);
    expect(app.current.boardColor).toBe("blue");
  });
});

describe("deleting a photo", () => {
  it("takes it off every timetable and out of recents and favorites", () => {
    const { app } = setup();
    fill(app, [OT, MEETING]);
    app.toggleDone(0);
    app.toggleFavorite(OT);
    app.duplicate(app.current.id);

    app.forgetUpload("photo-ot");

    for (const t of app.timetables) {
      expect(labels(t).slice(0, 2)).toEqual([null, "meeting"]);
      expect(t.steps[0].done).toBe(false);
    }
    expect(app.recents.map((r) => r.label)).toEqual(["meeting"]);
    expect(app.favorites).toEqual([]);
  });
});

describe("adding a favorites file from another app", () => {
  it("adds only new favorites, after the teacher's own, and saves them", () => {
    const { app, storage } = setup();
    app.toggleFavorite(MEETING);

    const added = app.addFavorites([
      { ...MEETING, label: "theirs" },
      OT,
      CALENDAR,
    ]);

    expect(added).toBe(2);
    expect(app.favorites.map((f) => f.label)).toEqual([
      "meeting",
      "OT",
      "calendar",
    ]);
    expect(JSON.parse(storage.getItem(STORAGE_KEYS.favorites)!)).toHaveLength(
      3,
    );
  });
});

describe("timetables from a backup file", () => {
  it("replaces one with the same name and adds the rest", () => {
    const { app } = setup();
    app.rename(app.current.id, "Sam · Monday");
    fill(app, [MEETING]);
    const samId = app.current.id;
    app.create("Lucas");

    const result = app.addTimetables([
      {
        id: "other-1",
        name: "sam · monday",
        boardColor: "blue",
        steps: [{ id: "s", symbol: READING, done: false }],
      },
      {
        id: samId,
        name: "Ana",
        boardColor: "white",
        steps: [{ id: "s", symbol: CALENDAR, done: false }],
      },
    ]);

    expect(result).toEqual({ added: 1, replaced: 1, skipped: 0 });
    expect(app.timetables.map((t) => t.name)).toEqual([
      "sam · monday",
      "Lucas",
      "Ana",
    ]);
    expect(app.timetables[0].id).toBe(samId);
    expect(labels(app.timetables[0])).toEqual(["reading"]);
    expect(new Set(app.timetables.map((t) => t.id)).size).toBe(3);
    const stepIds = app.timetables.flatMap((t) => t.steps.map((s) => s.id));
    expect(new Set(stepIds).size).toBe(stepIds.length);
  });

  it("drops the blank first timetable when adding to a fresh app", () => {
    const { app } = setup();
    app.addTimetables([
      { id: "t", name: "Sam", boardColor: "white", steps: [] },
    ]);
    expect(app.timetables.map((t) => t.name)).toEqual(["Sam"]);
    expect(app.current.name).toBe("Sam");
  });

  it("ignores what isn't a list of timetables", () => {
    const { app } = setup();
    expect(app.addTimetables("nope")).toEqual({
      added: 0,
      replaced: 0,
      skipped: 0,
    });
    expect(app.timetables).toHaveLength(1);
  });
});

function memoryStorage(initial: Record<string, string> = {}) {
  const items = new Map(Object.entries(initial));
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
  };
}

/** Storage that throws on every read and write, like a blocked localStorage. */
function brokenStorage() {
  return {
    getItem(): string | null {
      throw new Error("SecurityError");
    },
    setItem(): void {
      throw new Error("SecurityError");
    },
  };
}
