import { describe, expect, it } from "vitest";
import { BOARD_COLORS } from "@sped-tools/shared/colors/boardColors.ts";
import type { Sound } from "#lib/sounds.ts";
import { createTokenBoard, type TokenBoard } from "#lib/state.svelte.ts";
import type {
  Appearance,
  BoardColor,
  Language,
  SymbolRef,
} from "#lib/types.ts";

describe("a token board opened for the first time", () => {
  it("has no reinforcer, five empty tokens and a white board", () => {
    const board = createTokenBoard({ storage: memoryStorage() });

    expect(board.board.reinforcer).toBeNull();
    expect(board.board.earned).toEqual([false, false, false, false, false]);
    expect(board.settings.tokenCount).toBe(5);
    expect(board.settings.boardColor).toBe("white");
    expect(board.completed).toBe(false);
  });

  it("has the token-earned sound off and the completed sound on", () => {
    const board = createTokenBoard({ storage: memoryStorage() });

    expect(board.settings.tokenEarnedSound).toBe(false);
    expect(board.settings.completedSound).toBe(true);
  });
});

describe("tapping a token", () => {
  it("earns only the token that was tapped", () => {
    const board = createTokenBoard({ storage: memoryStorage() });

    board.toggleToken(2);

    expect(board.board.earned).toEqual([false, false, true, false, false]);
  });

  it("makes an earned token empty again, leaving the others earned", () => {
    const board = createTokenBoard({ storage: memoryStorage() });
    board.toggleToken(0);
    board.toggleToken(1);

    board.toggleToken(0);

    expect(board.board.earned).toEqual([false, true, false, false, false]);
  });

  it("ignores a token that is not on the board", () => {
    const board = createTokenBoard({ storage: memoryStorage() });

    board.toggleToken(5);
    board.toggleToken(-1);

    expect(board.board.earned).toEqual([false, false, false, false, false]);
  });
});

describe("completing the board", () => {
  it("is not completed while any token is empty", () => {
    const board = createTokenBoard({ storage: memoryStorage() });
    for (const i of [0, 1, 2, 3]) board.toggleToken(i);

    expect(board.completed).toBe(false);
  });

  it("is completed once every token is earned, whatever the order", () => {
    const board = createTokenBoard({ storage: memoryStorage() });
    for (const i of [3, 0, 4, 2, 1]) board.toggleToken(i);

    expect(board.completed).toBe(true);
  });

  it("stops being completed as soon as any token is made empty", () => {
    const board = createTokenBoard({ storage: memoryStorage() });
    for (const i of [0, 1, 2, 3, 4]) board.toggleToken(i);

    board.toggleToken(3);

    expect(board.completed).toBe(false);
    expect(board.board.earned).toEqual([true, true, true, false, true]);
  });

  it("is completed again when that token is earned again", () => {
    const board = createTokenBoard({ storage: memoryStorage() });
    for (const i of [0, 1, 2, 3, 4]) board.toggleToken(i);
    board.toggleToken(3);

    board.toggleToken(3);

    expect(board.completed).toBe(true);
  });
});

describe("Clear", () => {
  it("empties every token in one go", () => {
    const board = createTokenBoard({ storage: memoryStorage() });
    for (const i of [0, 2, 4]) board.toggleToken(i);

    board.clear();

    expect(board.board.earned).toEqual([false, false, false, false, false]);
    expect(board.completed).toBe(false);
  });

  it("ends a completed board", () => {
    const board = createTokenBoard({ storage: memoryStorage() });
    for (const i of [0, 1, 2, 3, 4]) board.toggleToken(i);

    board.clear();

    expect(board.completed).toBe(false);
  });
});

describe("changing the token count", () => {
  it("shows that many empty tokens", () => {
    const board = createTokenBoard({ storage: memoryStorage() });

    board.setTokenCount(8);

    expect(board.settings.tokenCount).toBe(8);
    expect(board.board.earned).toEqual(Array(8).fill(false));
  });

  it("empties every earned token", () => {
    const board = createTokenBoard({ storage: memoryStorage() });
    for (const i of [0, 2, 3]) board.toggleToken(i);

    board.setTokenCount(3);

    expect(board.board.earned).toEqual([false, false, false]);
    expect(board.completed).toBe(false);
  });

  it("ends a completed board", () => {
    const board = createTokenBoard({ storage: memoryStorage() });
    for (const i of [0, 1, 2, 3, 4]) board.toggleToken(i);

    board.setTokenCount(6);

    expect(board.completed).toBe(false);
    expect(board.board.earned).toEqual(Array(6).fill(false));
  });

  it("keeps the reinforcer", () => {
    const reinforcer = { kind: "arasaac", id: 2349, label: "bubbles" };
    const board = createTokenBoard({
      storage: memoryStorage({
        "token-board:board": JSON.stringify({
          reinforcer,
          earned: [true, true, false, false, false],
        }),
      }),
    });

    board.setTokenCount(4);

    expect(board.board.reinforcer).toEqual(reinforcer);
  });

  it("leaves the tokens alone when the count is the same", () => {
    const board = createTokenBoard({ storage: memoryStorage() });
    for (const i of [0, 1]) board.toggleToken(i);

    board.setTokenCount(5);

    expect(board.board.earned).toEqual([true, true, false, false, false]);
  });

  it.each([
    [0, 1],
    [-3, 1],
    [11, 10],
    [Infinity, 10],
    [1, 1],
    [10, 10],
  ])("keeps a count of %s within 1–10 (%s)", (count, expected) => {
    const board = createTokenBoard({ storage: memoryStorage() });

    board.setTokenCount(count);

    expect(board.settings.tokenCount).toBe(expected);
    expect(board.board.earned).toEqual(Array(expected).fill(false));
  });

  it.each([
    [2.7, 3],
    [2.2, 2],
    [9.6, 10],
    [0.4, 1],
  ])(
    "rounds a count of %s to the nearest whole token (%s)",
    (count, expected) => {
      const board = createTokenBoard({ storage: memoryStorage() });

      board.setTokenCount(count);

      expect(board.settings.tokenCount).toBe(expected);
      expect(board.board.earned).toHaveLength(expected);
    },
  );

  it("ignores a count that is not a number", () => {
    const board = createTokenBoard({ storage: memoryStorage() });
    board.toggleToken(0);

    board.setTokenCount(NaN);

    expect(board.settings.tokenCount).toBe(5);
    expect(board.board.earned).toEqual([true, false, false, false, false]);
  });

  it("is remembered with its emptied board after a reload", () => {
    const storage = memoryStorage();
    const before = createTokenBoard({ storage });
    for (const i of [0, 1, 2, 3, 4]) before.toggleToken(i);
    before.setTokenCount(7);

    const after = createTokenBoard({ storage });

    expect(after.settings.tokenCount).toBe(7);
    expect(after.board.earned).toEqual(Array(7).fill(false));
    expect(after.completed).toBe(false);
  });

  it("keeps tokens earned after the change across a reload", () => {
    const storage = memoryStorage();
    const before = createTokenBoard({ storage });
    before.setTokenCount(2);
    before.toggleToken(1);

    const after = createTokenBoard({ storage });

    expect(after.board.earned).toEqual([false, true]);
  });

  it("keeps working when saving fails", () => {
    const board = createTokenBoard({ storage: brokenStorage() });

    board.setTokenCount(10);

    expect(board.settings.tokenCount).toBe(10);
    expect(board.board.earned).toHaveLength(10);
  });
});

describe("reloading", () => {
  it("brings back the earned tokens", () => {
    const storage = memoryStorage();
    const before = createTokenBoard({ storage });
    for (const i of [1, 3]) before.toggleToken(i);

    const after = createTokenBoard({ storage });

    expect(after.board.earned).toEqual([false, true, false, true, false]);
  });

  it("brings back a completed board", () => {
    const storage = memoryStorage();
    const before = createTokenBoard({ storage });
    for (const i of [4, 3, 2, 1, 0]) before.toggleToken(i);

    const after = createTokenBoard({ storage });

    expect(after.completed).toBe(true);
  });

  it("brings back a cleared board", () => {
    const storage = memoryStorage();
    const before = createTokenBoard({ storage });
    for (const i of [0, 1]) before.toggleToken(i);
    before.clear();

    const after = createTokenBoard({ storage });

    expect(after.board.earned).toEqual([false, false, false, false, false]);
  });

  it("brings back the reinforcer and settings", () => {
    const storage = memoryStorage({
      "token-board:board": JSON.stringify({
        reinforcer: {
          kind: "arasaac",
          id: 2349,
          label: "bubbles",
          skin: "tan",
        },
        earned: [true, false, false, false, false],
      }),
      "token-board:settings": JSON.stringify({
        tokenCount: 5,
        boardColor: "blue",
      }),
    });

    const board = createTokenBoard({ storage });

    expect(board.board.reinforcer).toEqual({
      kind: "arasaac",
      id: 2349,
      label: "bubbles",
      skin: "tan",
    });
    expect(board.board.earned).toEqual([true, false, false, false, false]);
    expect(board.settings).toEqual({
      tokenCount: 5,
      boardColor: "blue",
      tokenEarnedSound: false,
      completedSound: true,
      language: "en",
      appearance: { skin: "light", hair: "brown" },
      highContrast: false,
    });
  });
});

describe("the same board open in another tab", () => {
  it("picks up the other tab's tokens, reinforcer, settings, recents and favorites", () => {
    const storage = memoryStorage();
    const tabA = createTokenBoard({ storage });
    const tabB = createTokenBoard({ storage });
    tabA.setTokenCount(4);
    tabA.toggleToken(1);
    tabA.setReinforcer(bubbles);
    tabA.toggleFavorite(ipad);
    tabA.setBoardColor("green");

    tabB.reloadFromStorage();

    expect(tabB.board).toEqual(tabA.board);
    expect(tabB.settings).toEqual(tabA.settings);
    expect(tabB.recents).toEqual([bubbles]);
    expect(tabB.favorites).toEqual([ipad]);
  });

  it("keeps the other tab's changes when this tab changes something next", () => {
    const storage = memoryStorage();
    const tabA = createTokenBoard({ storage });
    const tabB = createTokenBoard({ storage });
    tabA.toggleToken(0);
    tabA.setReinforcer(bubbles);
    tabB.reloadFromStorage();

    tabB.toggleToken(4);

    const reopened = createTokenBoard({ storage });
    expect(reopened.board.reinforcer).toEqual(bubbles);
    expect(reopened.board.earned).toEqual([true, false, false, false, true]);
    expect(reopened.recents).toEqual([bubbles]);
  });

  it("picks up a backup restored in the other tab", () => {
    const storage = memoryStorage();
    const tab = createTokenBoard({ storage });
    tab.toggleToken(0);
    tab.setReinforcer(ipad);

    storage.setItem(
      "token-board:board",
      JSON.stringify({ reinforcer: snack, earned: [true, true, true] }),
    );
    storage.setItem(
      "token-board:settings",
      JSON.stringify({ tokenCount: 3, boardColor: "green" }),
    );
    storage.setItem("token-board:recents", JSON.stringify([snack, bubbles]));
    storage.setItem("token-board:favorites", JSON.stringify([bubbles]));
    tab.reloadFromStorage();

    expect(tab.board).toEqual({
      reinforcer: snack,
      earned: [true, true, true],
    });
    expect(tab.completed).toBe(true);
    expect(tab.settings.tokenCount).toBe(3);
    expect(tab.settings.boardColor).toBe("green");
    expect(tab.recents).toEqual([snack, bubbles]);
    expect(tab.favorites).toEqual([bubbles]);
    expect(tab.isFavorite(bubbles)).toBe(true);
  });

  it("repairs broken saved data, and goes back to a fresh board if it was removed", () => {
    const storage = memoryStorage();
    const tab = createTokenBoard({ storage });
    tab.toggleToken(0);
    tab.setReinforcer(bubbles);

    storage.setItem("token-board:board", "{not json");
    storage.setItem("token-board:settings", JSON.stringify({ tokenCount: 99 }));
    storage.setItem("token-board:recents", JSON.stringify([{ kind: "x" }]));
    storage.setItem("token-board:favorites", "null");
    tab.reloadFromStorage();

    expect(tab.board).toEqual({
      reinforcer: null,
      earned: Array(10).fill(false),
    });
    expect(tab.settings.tokenCount).toBe(10);
    expect(tab.recents).toEqual([]);
    expect(tab.favorites).toEqual([]);
  });

  it("doesn't write anything back or ask for a sound", () => {
    const writes: string[] = [];
    const inner = memoryStorage();
    const storage = {
      getItem: inner.getItem,
      setItem: (key: string, value: string) => {
        writes.push(key);
        inner.setItem(key, value);
      },
    };
    const sounds = recordingSounds();
    const tabA = createTokenBoard({ storage });
    const tabB = createTokenBoard({ storage, sounds });
    for (const i of [0, 1, 2, 3, 4]) tabA.toggleToken(i);
    writes.length = 0;

    tabB.reloadFromStorage();

    expect(tabB.completed).toBe(true);
    expect(writes).toEqual([]);
    expect(sounds.played).toEqual([]);
  });

  it("keeps this session's board when nothing is saved on the device", () => {
    const board = createTokenBoard({ storage: null });
    board.toggleToken(0);
    board.setReinforcer(bubbles);

    board.reloadFromStorage();

    expect(board.board.earned).toEqual([true, false, false, false, false]);
    expect(board.board.reinforcer).toEqual(bubbles);
  });
});

describe("broken or missing saved data", () => {
  const fresh = {
    reinforcer: null,
    earned: [false, false, false, false, false],
  };

  it.each([
    ["garbage JSON", "{not json"],
    ["a non-object", JSON.stringify(42)],
    ["null", "null"],
    ["missing earned list", JSON.stringify({ reinforcer: null })],
    ["earned is not a list", JSON.stringify({ earned: "yes" })],
  ])("falls back to an empty board for %s", (_, saved) => {
    const board = createTokenBoard({
      storage: memoryStorage({ "token-board:board": saved }),
    });

    expect(board.board).toEqual(fresh);
    expect(board.completed).toBe(false);
  });

  it("empties the tokens when the saved list is the wrong length", () => {
    const board = createTokenBoard({
      storage: memoryStorage({
        "token-board:board": JSON.stringify({ earned: [true, true, true] }),
      }),
    });

    expect(board.board.earned).toEqual(fresh.earned);
    expect(board.completed).toBe(false);
  });

  it("treats anything but true as an empty token", () => {
    const board = createTokenBoard({
      storage: memoryStorage({
        "token-board:board": JSON.stringify({
          earned: [true, "true", 1, null, true],
        }),
      }),
    });

    expect(board.board.earned).toEqual([true, false, false, false, true]);
  });

  it.each([
    ["an unknown kind", { kind: "emoji", id: 1, label: "x" }],
    [
      "a pictogram without a number id",
      { kind: "arasaac", id: "7", label: "" },
    ],
    ["a photo without an id", { kind: "upload", id: "", label: "Mom" }],
    ["a string", "bubbles"],
  ])("drops a reinforcer that is %s", (_, reinforcer) => {
    const board = createTokenBoard({
      storage: memoryStorage({
        "token-board:board": JSON.stringify({
          reinforcer,
          earned: [true, false, false, false, false],
        }),
      }),
    });

    expect(board.board.reinforcer).toBeNull();
    expect(board.board.earned).toEqual([true, false, false, false, false]);
  });

  it("repairs a reinforcer's missing word and unknown appearance", () => {
    const board = createTokenBoard({
      storage: memoryStorage({
        "token-board:board": JSON.stringify({
          reinforcer: { kind: "arasaac", id: 7, skin: "green", hair: "red" },
          earned: [false, false, false, false, false],
        }),
      }),
    });

    expect(board.board.reinforcer).toEqual({
      kind: "arasaac",
      id: 7,
      label: "",
      hair: "red",
    });
  });

  it.each([
    ["garbage JSON", "]["],
    ["a list", JSON.stringify([5, "blue"])],
    [
      "unknown values",
      JSON.stringify({ tokenCount: "lots", boardColor: "plaid" }),
    ],
    ["a fractional token count", JSON.stringify({ tokenCount: 2.5 })],
  ])("falls back to default settings for %s", (_, saved) => {
    const board = createTokenBoard({
      storage: memoryStorage({ "token-board:settings": saved }),
    });

    expect(board.settings).toEqual({
      tokenCount: 5,
      boardColor: "white",
      tokenEarnedSound: false,
      completedSound: true,
      language: "en",
      appearance: { skin: "light", hair: "brown" },
      highContrast: false,
    });
    expect(board.board.earned).toHaveLength(5);
  });

  it.each([
    [0, 1],
    [-3, 1],
    [11, 10],
    [99, 10],
  ])("keeps a saved token count of %d within 1–10", (saved, expected) => {
    const board = createTokenBoard({
      storage: memoryStorage({
        "token-board:settings": JSON.stringify({ tokenCount: saved }),
      }),
    });

    expect(board.settings.tokenCount).toBe(expected);
    expect(board.board.earned).toHaveLength(expected);
  });

  it("keeps saved tokens that match a saved token count", () => {
    const board = createTokenBoard({
      storage: memoryStorage({
        "token-board:settings": JSON.stringify({ tokenCount: 3 }),
        "token-board:board": JSON.stringify({ earned: [true, true, true] }),
      }),
    });

    expect(board.board.earned).toEqual([true, true, true]);
    expect(board.completed).toBe(true);
  });
});

describe("sounds", () => {
  it("by default plays nothing when a token is earned", () => {
    const sounds = recordingSounds();
    const board = createTokenBoard({ storage: memoryStorage(), sounds });

    board.toggleToken(0);

    expect(sounds.played).toEqual([]);
  });

  it("by default plays the completed sound when the board is completed", () => {
    const sounds = recordingSounds();
    const board = createTokenBoard({ storage: memoryStorage(), sounds });

    for (const i of [0, 1, 2, 3, 4]) board.toggleToken(i);

    expect(sounds.played).toEqual(["completed"]);
  });

  it("plays the token-earned sound for each token earned when it is on", () => {
    const sounds = recordingSounds();
    const board = createTokenBoard({ storage: memoryStorage(), sounds });
    board.setTokenEarnedSound(true);

    for (const i of [2, 0, 1]) board.toggleToken(i);

    expect(sounds.played).toEqual([
      "tokenEarned",
      "tokenEarned",
      "tokenEarned",
    ]);
  });

  it("plays only the completed sound on the tap that completes the board", () => {
    const sounds = recordingSounds();
    const board = createTokenBoard({ storage: memoryStorage(), sounds });
    board.setTokenEarnedSound(true);
    for (const i of [0, 1, 2, 3]) board.toggleToken(i);
    sounds.played.length = 0;

    board.toggleToken(4);

    expect(sounds.played).toEqual(["completed"]);
  });

  it("plays nothing on the completing tap when the completed sound is off", () => {
    const sounds = recordingSounds();
    const board = createTokenBoard({ storage: memoryStorage(), sounds });
    board.setTokenEarnedSound(true);
    board.setCompletedSound(false);

    for (const i of [0, 1, 2, 3, 4]) board.toggleToken(i);

    expect(sounds.played).toEqual([
      "tokenEarned",
      "tokenEarned",
      "tokenEarned",
      "tokenEarned",
    ]);
  });

  it("plays nothing at all with both sounds off", () => {
    const sounds = recordingSounds();
    const board = createTokenBoard({ storage: memoryStorage(), sounds });
    board.setCompletedSound(false);

    for (const i of [0, 1, 2, 3, 4]) board.toggleToken(i);

    expect(sounds.played).toEqual([]);
  });

  it("stops the token-earned sound when it is turned off again", () => {
    const sounds = recordingSounds();
    const board = createTokenBoard({ storage: memoryStorage(), sounds });
    board.setTokenEarnedSound(true);
    board.toggleToken(0);

    board.setTokenEarnedSound(false);
    board.toggleToken(1);

    expect(sounds.played).toEqual(["tokenEarned"]);
  });

  it("plays the completed sound again when it is turned back on", () => {
    const sounds = recordingSounds();
    const board = createTokenBoard({ storage: memoryStorage(), sounds });
    board.setCompletedSound(false);
    for (const i of [0, 1, 2, 3, 4]) board.toggleToken(i);
    board.toggleToken(4);

    board.setCompletedSound(true);
    board.toggleToken(4);

    expect(sounds.played).toEqual(["completed"]);
  });

  it("plays nothing when a token is made empty", () => {
    const sounds = recordingSounds();
    const board = createTokenBoard({ storage: memoryStorage(), sounds });
    board.setTokenEarnedSound(true);
    for (const i of [0, 1, 2, 3, 4]) board.toggleToken(i);
    sounds.played.length = 0;

    board.toggleToken(4);
    board.toggleToken(0);

    expect(sounds.played).toEqual([]);
  });

  it("plays nothing on Clear", () => {
    const sounds = recordingSounds();
    const board = createTokenBoard({ storage: memoryStorage(), sounds });
    board.setTokenEarnedSound(true);
    for (const i of [0, 1, 2, 3, 4]) board.toggleToken(i);
    sounds.played.length = 0;

    board.clear();

    expect(sounds.played).toEqual([]);
  });

  it("plays nothing when the token count changes", () => {
    const sounds = recordingSounds();
    const board = createTokenBoard({ storage: memoryStorage(), sounds });
    board.setTokenEarnedSound(true);
    for (const i of [0, 1, 2, 3, 4]) board.toggleToken(i);
    sounds.played.length = 0;

    board.setTokenCount(1);
    board.setTokenCount(8);

    expect(sounds.played).toEqual([]);
  });

  it("plays nothing when a token not on the board is tapped", () => {
    const sounds = recordingSounds();
    const board = createTokenBoard({ storage: memoryStorage(), sounds });
    board.setTokenEarnedSound(true);

    board.toggleToken(7);

    expect(sounds.played).toEqual([]);
  });

  it("plays the completed sound again after a token is emptied and earned again", () => {
    const sounds = recordingSounds();
    const board = createTokenBoard({ storage: memoryStorage(), sounds });
    board.setTokenEarnedSound(true);
    for (const i of [0, 1, 2, 3, 4]) board.toggleToken(i);

    board.toggleToken(2);
    board.toggleToken(2);

    expect(sounds.played).toEqual([
      "tokenEarned",
      "tokenEarned",
      "tokenEarned",
      "tokenEarned",
      "completed",
      "completed",
    ]);
  });

  it("plays the completed sound on a one-token board", () => {
    const sounds = recordingSounds();
    const board = createTokenBoard({ storage: memoryStorage(), sounds });
    board.setTokenEarnedSound(true);
    board.setTokenCount(1);

    board.toggleToken(0);

    expect(sounds.played).toEqual(["completed"]);
  });

  it("remembers both sound toggles after a reload", () => {
    const storage = memoryStorage();
    const before = createTokenBoard({ storage });
    before.setTokenEarnedSound(true);
    before.setCompletedSound(false);

    const sounds = recordingSounds();
    const after = createTokenBoard({ storage, sounds });
    for (const i of [0, 1, 2, 3, 4]) after.toggleToken(i);

    expect(after.settings.tokenEarnedSound).toBe(true);
    expect(after.settings.completedSound).toBe(false);
    expect(sounds.played).toEqual([
      "tokenEarned",
      "tokenEarned",
      "tokenEarned",
      "tokenEarned",
    ]);
  });

  it("keeps the other settings when a sound is toggled", () => {
    const storage = memoryStorage();
    const before = createTokenBoard({ storage });
    before.setTokenCount(3);
    before.setTokenEarnedSound(true);

    const after = createTokenBoard({ storage });

    expect(after.settings).toEqual({
      tokenCount: 3,
      boardColor: "white",
      tokenEarnedSound: true,
      completedSound: true,
      language: "en",
      appearance: { skin: "light", hair: "brown" },
      highContrast: false,
    });
  });

  it("does not change the tokens when a sound is toggled", () => {
    const board = createTokenBoard({ storage: memoryStorage() });
    for (const i of [0, 1, 2, 3, 4]) board.toggleToken(i);

    board.setCompletedSound(false);
    board.setTokenEarnedSound(true);

    expect(board.completed).toBe(true);
  });

  it.each([
    ["strings", { tokenEarnedSound: "true", completedSound: "false" }],
    ["numbers", { tokenEarnedSound: 1, completedSound: 0 }],
    ["null", { tokenEarnedSound: null, completedSound: null }],
    ["missing", {}],
  ])("falls back to the default sounds for saved %s", (_, saved) => {
    const sounds = recordingSounds();
    const board = createTokenBoard({
      storage: memoryStorage({
        "token-board:settings": JSON.stringify({ tokenCount: 2, ...saved }),
      }),
      sounds,
    });

    board.toggleToken(0);
    board.toggleToken(1);

    expect(board.settings.tokenCount).toBe(2);
    expect(board.settings.tokenEarnedSound).toBe(false);
    expect(board.settings.completedSound).toBe(true);
    expect(sounds.played).toEqual(["completed"]);
  });

  it("keeps working when the sound player fails", () => {
    const board = createTokenBoard({
      storage: memoryStorage(),
      sounds: {
        play() {
          throw new Error("NotAllowedError");
        },
      },
    });

    for (const i of [0, 1, 2, 3, 4]) board.toggleToken(i);

    expect(board.completed).toBe(true);
  });

  it("keeps working with no sound player", () => {
    const board = createTokenBoard({ storage: memoryStorage(), sounds: null });

    for (const i of [0, 1, 2, 3, 4]) board.toggleToken(i);

    expect(board.completed).toBe(true);
  });
});

describe("board color", () => {
  it("changes the board color", () => {
    const board = createTokenBoard({ storage: memoryStorage() });

    board.setBoardColor("purple");

    expect(board.settings.boardColor).toBe("purple");
  });

  it("is remembered after a reload", () => {
    const storage = memoryStorage();
    createTokenBoard({ storage }).setBoardColor("neonYellow");

    const after = createTokenBoard({ storage });

    expect(after.settings.boardColor).toBe("neonYellow");
  });

  it.each(BOARD_COLORS.map((color) => color.id))(
    "remembers %s after a reload",
    (color) => {
      const storage = memoryStorage();
      createTokenBoard({ storage }).setBoardColor(color);

      expect(createTokenBoard({ storage }).settings.boardColor).toBe(color);
    },
  );

  it("ignores a color that is not in the palette", () => {
    const storage = memoryStorage();
    const board = createTokenBoard({ storage });
    board.setBoardColor("green");

    board.setBoardColor("chartreuse" as BoardColor);
    board.setBoardColor(undefined as unknown as BoardColor);

    expect(board.settings.boardColor).toBe("green");
    expect(createTokenBoard({ storage }).settings.boardColor).toBe("green");
  });

  it.each([
    ["an unknown color", "chartreuse"],
    ["a differently cased color", "Purple"],
    ["a number", 3],
    ["null", null],
    ["a list", ["red"]],
  ])("falls back to white for a saved %s", (_, saved) => {
    const board = createTokenBoard({
      storage: memoryStorage({
        "token-board:settings": JSON.stringify({
          tokenCount: 4,
          boardColor: saved,
          completedSound: false,
        }),
      }),
    });

    expect(board.settings).toEqual({
      tokenCount: 4,
      boardColor: "white",
      tokenEarnedSound: false,
      completedSound: false,
      language: "en",
      appearance: { skin: "light", hair: "brown" },
      highContrast: false,
    });
  });

  it("leaves the tokens, reinforcer and other settings alone", () => {
    const reinforcer = { kind: "arasaac", id: 2349, label: "bubbles" };
    const storage = memoryStorage({
      "token-board:board": JSON.stringify({
        reinforcer,
        earned: [true, true, true],
      }),
      "token-board:settings": JSON.stringify({
        tokenCount: 3,
        tokenEarnedSound: true,
        completedSound: false,
      }),
    });
    const sounds = recordingSounds();
    const board = createTokenBoard({ storage, sounds });

    board.setBoardColor("black");
    const after = createTokenBoard({ storage });

    for (const each of [board, after]) {
      expect(each.board).toEqual({ reinforcer, earned: [true, true, true] });
      expect(each.completed).toBe(true);
      expect(each.settings).toEqual({
        tokenCount: 3,
        boardColor: "black",
        tokenEarnedSound: true,
        completedSound: false,
        language: "en",
        appearance: { skin: "light", hair: "brown" },
        highContrast: false,
      });
    }
    expect(sounds.played).toEqual([]);
  });

  it("keeps the board color when the token count or a sound changes", () => {
    const board = createTokenBoard({ storage: memoryStorage() });
    board.setBoardColor("orange");

    board.setTokenCount(7);
    board.setCompletedSound(false);
    board.clear();

    expect(board.settings.boardColor).toBe("orange");
  });

  it("keeps working when saving fails", () => {
    const board = createTokenBoard({ storage: brokenStorage() });

    board.setBoardColor("pink");

    expect(board.settings.boardColor).toBe("pink");
  });
});

describe("storage that fails (e.g. private browsing)", () => {
  it("still opens with a working default board", () => {
    const board = createTokenBoard({ storage: brokenStorage() });

    expect(board.board.earned).toEqual([false, false, false, false, false]);

    for (const i of [0, 1, 2, 3, 4]) board.toggleToken(i);
    expect(board.completed).toBe(true);

    board.clear();
    expect(board.board.earned).toEqual([false, false, false, false, false]);
  });

  it("keeps working when only saving fails", () => {
    const storage = memoryStorage();
    storage.setItem = () => {
      throw new Error("QuotaExceededError");
    };
    const board = createTokenBoard({ storage });

    board.toggleToken(1);

    expect(board.board.earned).toEqual([false, true, false, false, false]);
  });

  it("works with no storage at all", () => {
    const board = createTokenBoard({ storage: null });

    board.toggleToken(0);

    expect(board.board.earned).toEqual([true, false, false, false, false]);
  });
});

describe("choosing a reinforcer", () => {
  it("shows the chosen symbol and its word", () => {
    const board = createTokenBoard({ storage: memoryStorage() });

    board.setReinforcer(bubbles);

    expect(board.board.reinforcer).toEqual(bubbles);
  });

  it("keeps the earned tokens", () => {
    const board = createTokenBoard({ storage: memoryStorage() });
    board.setReinforcer(bubbles);
    for (const i of [0, 2]) board.toggleToken(i);

    board.setReinforcer(ipad);

    expect(board.board.reinforcer).toEqual(ipad);
    expect(board.board.earned).toEqual([true, false, true, false, false]);
  });

  it("keeps a completed board completed", () => {
    const board = createTokenBoard({ storage: memoryStorage() });
    for (const i of [0, 1, 2, 3, 4]) board.toggleToken(i);

    board.setReinforcer(ipad);

    expect(board.completed).toBe(true);
  });

  it("requests no sound", () => {
    const sounds = recordingSounds();
    const board = createTokenBoard({ storage: memoryStorage(), sounds });
    for (const i of [0, 1, 2, 3, 4]) board.toggleToken(i);
    sounds.played.length = 0;

    board.setReinforcer(ipad);
    board.setLabel("tablet");
    board.toggleFavorite(ipad);

    expect(sounds.played).toEqual([]);
  });

  it("brings back the reinforcer and its word after a reload", () => {
    const storage = memoryStorage();
    const before = createTokenBoard({ storage });
    before.setReinforcer(bubbles);
    before.setLabel("Bluey");
    before.toggleToken(1);

    const after = createTokenBoard({ storage });

    expect(after.board.reinforcer).toEqual({ ...bubbles, label: "Bluey" });
    expect(after.board.earned).toEqual([false, true, false, false, false]);
  });
});

describe("recents", () => {
  it("are empty at first", () => {
    const board = createTokenBoard({ storage: memoryStorage() });

    expect(board.recents).toEqual([]);
    expect(board.favorites).toEqual([]);
  });

  it("list chosen reinforcers newest first", () => {
    const board = createTokenBoard({ storage: memoryStorage() });

    board.setReinforcer(bubbles);
    board.setReinforcer(ipad);
    board.setReinforcer(snack);

    expect(board.recents).toEqual([snack, ipad, bubbles]);
  });

  it("move a symbol chosen again to the front instead of listing it twice", () => {
    const board = createTokenBoard({ storage: memoryStorage() });
    board.setReinforcer(bubbles);
    board.setReinforcer(ipad);

    board.setReinforcer({ ...bubbles, label: "blow bubbles" });

    expect(board.recents).toEqual([
      { ...bubbles, label: "blow bubbles" },
      ipad,
    ]);
  });

  it("list the same pictogram with a different skin or hair separately", () => {
    const board = createTokenBoard({ storage: memoryStorage() });
    const swing = { kind: "arasaac", id: 3001, label: "swing" } as const;

    board.setReinforcer(swing);
    board.setReinforcer({ ...swing, skin: "dark" });
    board.setReinforcer({ ...swing, skin: "dark", hair: "black" });

    expect(board.recents).toEqual([
      { ...swing, skin: "dark", hair: "black" },
      { ...swing, skin: "dark" },
      swing,
    ]);
  });

  it("keep at most 24, dropping the oldest", () => {
    const board = createTokenBoard({ storage: memoryStorage() });

    for (let id = 1; id <= 30; id++) {
      board.setReinforcer({ kind: "arasaac", id, label: `symbol ${id}` });
    }

    expect(board.recents).toHaveLength(24);
    expect(board.recents[0]).toEqual({
      kind: "arasaac",
      id: 30,
      label: "symbol 30",
    });
    expect(board.recents.at(-1)).toEqual({
      kind: "arasaac",
      id: 7,
      label: "symbol 7",
    });
  });

  it("survive a reload", () => {
    const storage = memoryStorage();
    const before = createTokenBoard({ storage });
    before.setReinforcer(bubbles);
    before.setReinforcer(ipad);

    const after = createTokenBoard({ storage });

    expect(after.recents).toEqual([ipad, bubbles]);
  });
});

describe("favorites", () => {
  it("can come in from another app's favorites file, after the teacher's own", () => {
    const storage = memoryStorage();
    const board = createTokenBoard({ storage });
    board.toggleFavorite(bubbles);

    expect(board.addFavorites([ipad, bubbles])).toBe(1);

    expect(board.favorites).toEqual([bubbles, ipad]);
    expect(JSON.parse(storage.getItem("token-board:favorites")!)).toEqual([
      bubbles,
      ipad,
    ]);
  });

  it("can be starred, newest first", () => {
    const board = createTokenBoard({ storage: memoryStorage() });

    board.toggleFavorite(bubbles);
    board.toggleFavorite(ipad);

    expect(board.favorites).toEqual([ipad, bubbles]);
    expect(board.isFavorite(bubbles)).toBe(true);
    expect(board.isFavorite(snack)).toBe(false);
  });

  it("can be unstarred", () => {
    const board = createTokenBoard({ storage: memoryStorage() });
    board.toggleFavorite(bubbles);
    board.toggleFavorite(ipad);

    board.toggleFavorite(bubbles);

    expect(board.favorites).toEqual([ipad]);
    expect(board.isFavorite(bubbles)).toBe(false);
  });

  it("match a symbol whatever its word", () => {
    const board = createTokenBoard({ storage: memoryStorage() });
    board.toggleFavorite(bubbles);

    expect(board.isFavorite({ ...bubbles, label: "blow" })).toBe(true);
    expect(board.isFavorite({ ...bubbles, skin: "tan" })).toBe(false);
  });

  it("have no limit", () => {
    const board = createTokenBoard({ storage: memoryStorage() });

    for (let id = 1; id <= 40; id++) {
      board.toggleFavorite({ kind: "arasaac", id, label: "" });
    }

    expect(board.favorites).toHaveLength(40);
  });

  it("are not changed by choosing a reinforcer", () => {
    const board = createTokenBoard({ storage: memoryStorage() });

    board.setReinforcer(bubbles);

    expect(board.favorites).toEqual([]);
  });

  it("survive a reload", () => {
    const storage = memoryStorage();
    const before = createTokenBoard({ storage });
    before.toggleFavorite(bubbles);
    before.toggleFavorite(ipad);
    before.toggleFavorite(snack);
    before.toggleFavorite(ipad);

    const after = createTokenBoard({ storage });

    expect(after.favorites).toEqual([snack, bubbles]);
    expect(after.isFavorite(snack)).toBe(true);
  });
});

describe("editing the reinforcer's word", () => {
  it("changes the word under the symbol, trimmed", () => {
    const board = createTokenBoard({ storage: memoryStorage() });
    board.setReinforcer(ipad);

    board.setLabel("  Bluey  ");

    expect(board.board.reinforcer).toEqual({ ...ipad, label: "Bluey" });
  });

  it("can clear the word so none is shown", () => {
    const board = createTokenBoard({ storage: memoryStorage() });
    board.setReinforcer(ipad);

    board.setLabel("   ");

    expect(board.board.reinforcer).toEqual({ ...ipad, label: "" });
  });

  it("keeps at most 40 characters", () => {
    const board = createTokenBoard({ storage: memoryStorage() });
    board.setReinforcer(ipad);

    board.setLabel("a".repeat(50));

    expect(board.board.reinforcer?.label).toBe("a".repeat(40));
  });

  it("keeps the earned tokens", () => {
    const board = createTokenBoard({ storage: memoryStorage() });
    board.setReinforcer(ipad);
    for (const i of [0, 1, 2, 3, 4]) board.toggleToken(i);

    board.setLabel("tablet");

    expect(board.completed).toBe(true);
  });

  it("updates the same symbol in recents and favorites", () => {
    const board = createTokenBoard({ storage: memoryStorage() });
    board.setReinforcer(bubbles);
    board.setReinforcer(ipad);
    board.toggleFavorite(ipad);
    board.toggleFavorite(bubbles);

    board.setLabel("Bluey");

    expect(board.recents).toEqual([{ ...ipad, label: "Bluey" }, bubbles]);
    expect(board.favorites).toEqual([bubbles, { ...ipad, label: "Bluey" }]);
  });

  it("leaves the same pictogram with a different skin alone", () => {
    const board = createTokenBoard({ storage: memoryStorage() });
    const tan = { ...bubbles, skin: "tan" } as const;
    board.toggleFavorite(tan);
    board.setReinforcer(bubbles);

    board.setLabel("pop");

    expect(board.favorites).toEqual([tan]);
  });

  it("keeps the new word in recents and favorites after a reload", () => {
    const storage = memoryStorage();
    const before = createTokenBoard({ storage });
    before.setReinforcer(ipad);
    before.toggleFavorite(ipad);
    before.setLabel("tablet");

    const after = createTokenBoard({ storage });

    expect(after.recents).toEqual([{ ...ipad, label: "tablet" }]);
    expect(after.favorites).toEqual([{ ...ipad, label: "tablet" }]);
  });

  it("does nothing before a reinforcer is chosen", () => {
    const board = createTokenBoard({ storage: memoryStorage() });

    board.setLabel("Bluey");

    expect(board.board.reinforcer).toBeNull();
  });
});

describe("broken saved recents and favorites", () => {
  it.each([
    ["garbage JSON", "{nope"],
    ["a non-list", JSON.stringify({ kind: "arasaac", id: 1 })],
    ["null", "null"],
  ])("start empty for %s", (_, saved) => {
    const board = createTokenBoard({
      storage: memoryStorage({
        "token-board:recents": saved,
        "token-board:favorites": saved,
      }),
    });

    expect(board.recents).toEqual([]);
    expect(board.favorites).toEqual([]);
  });

  it("drop invalid and repeated entries and keep the rest", () => {
    const saved = JSON.stringify([
      bubbles,
      { kind: "emoji", id: 1, label: "x" },
      "ipad",
      { kind: "arasaac", id: "7", label: "" },
      { ...bubbles, label: "again" },
      { kind: "arasaac", id: 9, skin: "green" },
      ipad,
    ]);
    const board = createTokenBoard({
      storage: memoryStorage({
        "token-board:recents": saved,
        "token-board:favorites": saved,
      }),
    });

    const repaired = [bubbles, { kind: "arasaac", id: 9, label: "" }, ipad];
    expect(board.recents).toEqual(repaired);
    expect(board.favorites).toEqual(repaired);
  });

  it("keep at most 24 saved recents", () => {
    const saved = JSON.stringify(
      Array.from({ length: 30 }, (_, i) => ({
        kind: "arasaac",
        id: i + 1,
        label: "",
      })),
    );
    const board = createTokenBoard({
      storage: memoryStorage({ "token-board:recents": saved }),
    });

    expect(board.recents).toHaveLength(24);
    expect(board.recents[0].id).toBe(1);
  });
});

describe("symbol search settings", () => {
  it("search in English with ARASAAC's own skin and hair by default", () => {
    const board = createTokenBoard({ storage: memoryStorage() });

    expect(board.settings.language).toBe("en");
    expect(board.settings.appearance).toEqual({ skin: "light", hair: "brown" });
  });

  it("bring back a saved language and appearance", () => {
    const board = createTokenBoard({
      storage: memoryStorage({
        "token-board:settings": JSON.stringify({
          language: "es",
          appearance: { skin: "deep", hair: "black" },
        }),
      }),
    });

    expect(board.settings.language).toBe("es");
    expect(board.settings.appearance).toEqual({ skin: "deep", hair: "black" });
  });

  it("repair an unknown language and appearance", () => {
    const board = createTokenBoard({
      storage: memoryStorage({
        "token-board:settings": JSON.stringify({
          language: "fr",
          appearance: { skin: "green", hair: "black" },
        }),
      }),
    });

    expect(board.settings.language).toBe("en");
    expect(board.settings.appearance).toEqual({ skin: "light", hair: "black" });
  });

  it("change the search language and remember it after a reload", () => {
    const storage = memoryStorage();
    const before = createTokenBoard({ storage });

    before.setLanguage("es");

    expect(before.settings.language).toBe("es");
    expect(createTokenBoard({ storage }).settings.language).toBe("es");
  });

  it("ignore a language the search doesn't offer", () => {
    const board = createTokenBoard({ storage: memoryStorage() });
    board.setLanguage("es");

    board.setLanguage("fr" as Language);

    expect(board.settings.language).toBe("es");
  });

  it("change the default skin and hair and remember them after a reload", () => {
    const storage = memoryStorage();
    const before = createTokenBoard({ storage });

    before.setAppearance({ skin: "dark", hair: "black" });

    expect(before.settings.appearance).toEqual({ skin: "dark", hair: "black" });
    expect(createTokenBoard({ storage }).settings.appearance).toEqual({
      skin: "dark",
      hair: "black",
    });
  });

  it("ignore an unknown skin or hair color", () => {
    const board = createTokenBoard({ storage: memoryStorage() });
    board.setAppearance({ skin: "tan", hair: "red" });

    board.setAppearance({
      skin: "green",
      hair: "black",
    } as unknown as Appearance);
    board.setAppearance({
      skin: "dark",
      hair: "blue",
    } as unknown as Appearance);
    board.setAppearance(null as unknown as Appearance);

    expect(board.settings.appearance).toEqual({ skin: "tan", hair: "red" });
  });

  it("keep their own copy of the appearance they were given", () => {
    const board = createTokenBoard({ storage: memoryStorage() });
    const appearance: Appearance = { skin: "tan", hair: "red" };
    board.setAppearance(appearance);

    appearance.skin = "deep";

    expect(board.settings.appearance).toEqual({ skin: "tan", hair: "red" });
  });
});

describe("settings that don't touch the board", () => {
  it.each<[string, (board: TokenBoard) => void]>([
    ["the search language", (board) => board.setLanguage("es")],
    [
      "the default appearance",
      (board) => board.setAppearance({ skin: "deep", hair: "white" }),
    ],
    ["high contrast", (board) => board.setHighContrast(true)],
    ["clearing recents", (board) => board.clearRecents()],
  ])(
    "changing %s keeps the tokens, reinforcer and sounds as they were",
    (_, change) => {
      const sounds = recordingSounds();
      const storage = memoryStorage();
      const board = createTokenBoard({ storage, sounds });
      board.setTokenCount(3);
      board.setBoardColor("purple");
      board.setReinforcer(bubbles);
      for (const i of [0, 1, 2]) board.toggleToken(i);
      sounds.played.length = 0;
      const settings = board.settings;

      change(board);

      const after = createTokenBoard({ storage });
      for (const each of [board, after]) {
        expect(each.board).toEqual({
          reinforcer: bubbles,
          earned: [true, true, true],
        });
        expect(each.completed).toBe(true);
        expect(each.settings.tokenCount).toBe(3);
        expect(each.settings.boardColor).toBe("purple");
        expect(each.settings.tokenEarnedSound).toBe(settings.tokenEarnedSound);
        expect(each.settings.completedSound).toBe(settings.completedSound);
      }
      expect(sounds.played).toEqual([]);
    },
  );

  it("each setting leaves the others as they were", () => {
    const storage = memoryStorage();
    const board = createTokenBoard({ storage });

    board.setLanguage("es");
    board.setAppearance({ skin: "deep", hair: "white" });
    board.setHighContrast(true);

    expect(createTokenBoard({ storage }).settings).toEqual({
      tokenCount: 5,
      boardColor: "white",
      tokenEarnedSound: false,
      completedSound: true,
      language: "es",
      appearance: { skin: "deep", hair: "white" },
      highContrast: true,
    });
  });
});

describe("high contrast", () => {
  it("is off by default", () => {
    const board = createTokenBoard({ storage: memoryStorage() });

    expect(board.settings.highContrast).toBe(false);
  });

  it("turns on and off and is remembered after a reload", () => {
    const storage = memoryStorage();
    const board = createTokenBoard({ storage });

    board.setHighContrast(true);
    expect(board.settings.highContrast).toBe(true);
    expect(createTokenBoard({ storage }).settings.highContrast).toBe(true);

    board.setHighContrast(false);
    expect(board.settings.highContrast).toBe(false);
    expect(createTokenBoard({ storage }).settings.highContrast).toBe(false);
  });

  it.each([["yes"], [1], [null], [{}]])(
    "falls back to off when the saved value is %j",
    (saved) => {
      const board = createTokenBoard({
        storage: memoryStorage({
          "token-board:settings": JSON.stringify({
            boardColor: "green",
            highContrast: saved,
          }),
        }),
      });

      expect(board.settings.highContrast).toBe(false);
      expect(board.settings.boardColor).toBe("green");
    },
  );

  it("keeps working when saving fails", () => {
    const board = createTokenBoard({ storage: brokenStorage() });

    board.setHighContrast(true);

    expect(board.settings.highContrast).toBe(true);
  });
});

describe("clearing recents", () => {
  it("empties the recent list but leaves favorites alone", () => {
    const board = createTokenBoard({ storage: memoryStorage() });
    board.setReinforcer(bubbles);
    board.setReinforcer(ipad);
    board.setReinforcer(snack);
    board.toggleFavorite(ipad);

    board.clearRecents();

    expect(board.recents).toEqual([]);
    expect(board.favorites).toEqual([ipad]);
    expect(board.isFavorite(ipad)).toBe(true);
  });

  it("is remembered after a reload", () => {
    const storage = memoryStorage();
    const board = createTokenBoard({ storage });
    board.setReinforcer(bubbles);
    board.setReinforcer(ipad);
    board.toggleFavorite(bubbles);

    board.clearRecents();

    const after = createTokenBoard({ storage });
    expect(after.recents).toEqual([]);
    expect(after.favorites).toEqual([bubbles]);
  });

  it("starts the list again with the next reinforcer", () => {
    const board = createTokenBoard({ storage: memoryStorage() });
    board.setReinforcer(bubbles);
    board.setReinforcer(ipad);
    board.clearRecents();

    board.setReinforcer(snack);

    expect(board.recents).toEqual([snack]);
  });

  it("does nothing when there are no recents", () => {
    const board = createTokenBoard({ storage: memoryStorage() });

    board.clearRecents();

    expect(board.recents).toEqual([]);
    expect(board.favorites).toEqual([]);
  });
});

describe("a photo on this device", () => {
  it("can be the reinforcer and is still there after a reload", () => {
    const storage = memoryStorage();
    const before = createTokenBoard({ storage });

    before.setReinforcer(trampoline);

    const after = createTokenBoard({ storage });
    expect(after.board.reinforcer).toEqual(trampoline);
    expect(after.recents).toEqual([trampoline]);
  });
});

describe("forgetting a deleted photo", () => {
  it("takes it off the board, leaving the tap-to-choose card", () => {
    const board = createTokenBoard({ storage: memoryStorage() });
    board.setReinforcer(trampoline);

    board.forgetUpload(trampoline.id);

    expect(board.board.reinforcer).toBeNull();
  });

  it("keeps the earned tokens", () => {
    const board = createTokenBoard({ storage: memoryStorage() });
    board.setReinforcer(trampoline);
    board.toggleToken(0);
    board.toggleToken(3);

    board.forgetUpload(trampoline.id);

    expect(board.board.earned).toEqual([true, false, false, true, false]);
  });

  it("keeps a completed board completed, without a sound", () => {
    const sounds = recordingSounds();
    const board = createTokenBoard({ storage: memoryStorage(), sounds });
    board.setReinforcer(trampoline);
    for (const i of [0, 1, 2, 3, 4]) board.toggleToken(i);
    sounds.played.length = 0;

    board.forgetUpload(trampoline.id);

    expect(board.completed).toBe(true);
    expect(sounds.played).toEqual([]);
  });

  it("removes it from recents and favorites, whatever its word", () => {
    const board = createTokenBoard({ storage: memoryStorage() });
    board.setReinforcer(trampoline);
    board.setLabel("jump");
    board.toggleFavorite(trampoline);

    board.forgetUpload(trampoline.id);

    expect(board.recents).toEqual([]);
    expect(board.favorites).toEqual([]);
  });

  it("leaves other photos and pictograms alone", () => {
    const board = createTokenBoard({ storage: memoryStorage() });
    board.setReinforcer(bubbles);
    board.setReinforcer(mom);
    board.setReinforcer(trampoline);
    board.toggleFavorite(mom);
    board.toggleFavorite(ipad);
    board.toggleFavorite(trampoline);
    board.setReinforcer(mom);

    board.forgetUpload(trampoline.id);

    expect(board.board.reinforcer).toEqual(mom);
    expect(board.recents).toEqual([mom, bubbles]);
    expect(board.favorites).toEqual([ipad, mom]);
  });

  it("leaves a pictogram whose number matches the photo's id alone", () => {
    const board = createTokenBoard({ storage: memoryStorage() });
    const photo = { kind: "upload", id: "2349", label: "my bubbles" } as const;
    board.toggleFavorite(photo);
    board.setReinforcer(bubbles);

    board.forgetUpload("2349");

    expect(board.board.reinforcer).toEqual(bubbles);
    expect(board.recents).toEqual([bubbles]);
    expect(board.favorites).toEqual([]);
  });

  it("is remembered after a reload", () => {
    const storage = memoryStorage();
    const before = createTokenBoard({ storage });
    before.setReinforcer(mom);
    before.setReinforcer(trampoline);
    before.toggleFavorite(trampoline);
    before.toggleToken(1);

    before.forgetUpload(trampoline.id);

    const after = createTokenBoard({ storage });
    expect(after.board.reinforcer).toBeNull();
    expect(after.board.earned).toEqual([false, true, false, false, false]);
    expect(after.recents).toEqual([mom]);
    expect(after.favorites).toEqual([]);
  });

  it("can also be given the photo as a symbol", () => {
    const board = createTokenBoard({ storage: memoryStorage() });
    board.setReinforcer(trampoline);
    board.toggleFavorite(trampoline);

    board.forgetSymbol({ ...trampoline, label: "old name" });

    expect(board.board.reinforcer).toBeNull();
    expect(board.recents).toEqual([]);
    expect(board.favorites).toEqual([]);
  });

  it("changes nothing for a photo that isn't used", () => {
    const storage = memoryStorage();
    const board = createTokenBoard({ storage });
    board.setReinforcer(mom);
    board.toggleFavorite(mom);
    board.toggleToken(0);

    board.forgetUpload("not-used");

    expect(board.board.reinforcer).toEqual(mom);
    expect(board.board.earned).toEqual([true, false, false, false, false]);
    expect(board.recents).toEqual([mom]);
    expect(board.favorites).toEqual([mom]);
  });

  it("keeps working when saving fails", () => {
    const board = createTokenBoard({ storage: brokenStorage() });
    board.setReinforcer(trampoline);

    board.forgetUpload(trampoline.id);

    expect(board.board.reinforcer).toBeNull();
    expect(board.recents).toEqual([]);
  });
});

const bubbles = {
  kind: "arasaac",
  id: 2349,
  label: "bubbles",
} satisfies SymbolRef;
const ipad = {
  kind: "arasaac",
  id: 31417,
  label: "iPad",
} satisfies SymbolRef;
const snack = {
  kind: "arasaac",
  id: 4610,
  label: "snack",
} satisfies SymbolRef;

const trampoline = {
  kind: "upload",
  id: "4f7c1a52-0d3e-4b8a-9c61-2e5f8a7b9d10",
  label: "trampoline",
} satisfies SymbolRef;
const mom = {
  kind: "upload",
  id: "a1b2c3d4-0000-4000-8000-000000000001",
  label: "Mom",
} satisfies SymbolRef;

/** A sound player stand-in that records which sounds were requested, in order. */
function recordingSounds() {
  const played: Sound[] = [];
  return {
    played,
    play: (sound: Sound) => void played.push(sound),
  };
}

/** An in-memory stand-in for `window.localStorage`. */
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
