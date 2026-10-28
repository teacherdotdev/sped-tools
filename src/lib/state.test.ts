import { describe, expect, it } from "vitest";
import { BOARD_COLORS } from "#lib/boardColors.ts";
import type { Sound } from "#lib/sounds.ts";
import { createTokenBoard } from "#lib/state.svelte.ts";
import type { BoardColor } from "#lib/types.ts";

describe("a token board opened for the first time", () => {
  it("has no reinforcer, five empty tokens and a blue board", () => {
    const board = createTokenBoard({ storage: memoryStorage() });

    expect(board.board.reinforcer).toBeNull();
    expect(board.board.earned).toEqual([false, false, false, false, false]);
    expect(board.settings.tokenCount).toBe(5);
    expect(board.settings.boardColor).toBe("blue");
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
    });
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
      boardColor: "blue",
      tokenEarnedSound: false,
      completedSound: true,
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
      boardColor: "blue",
      tokenEarnedSound: true,
      completedSound: true,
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
  ])("falls back to blue for a saved %s", (_, saved) => {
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
      boardColor: "blue",
      tokenEarnedSound: false,
      completedSound: false,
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
