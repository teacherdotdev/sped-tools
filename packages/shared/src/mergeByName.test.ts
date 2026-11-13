import { describe, expect, it } from "vitest";
import { mergeByName } from "./mergeByName.ts";

let n = 0;
const newId = () => `new-${++n}`;

describe("mergeByName", () => {
  it("replaces a board with the same name, keeping its id and place", () => {
    const result = mergeByName(
      [
        { id: "a", name: "Sam · Monday", v: 1 },
        { id: "b", name: "Lucas", v: 1 },
      ],
      [{ id: "x", name: " sam · monday ", v: 2 }],
      100,
      newId,
    );
    expect(result.list).toEqual([
      { id: "a", name: " sam · monday ", v: 2 },
      { id: "b", name: "Lucas", v: 1 },
    ]);
    expect(result).toMatchObject({ added: 0, replaced: 1, skipped: 0 });
  });

  it("adds boards with new names at the end, with a new id if theirs is taken", () => {
    const result = mergeByName(
      [{ id: "a", name: "Sam" }],
      [
        { id: "a", name: "Kevin" },
        { id: "z", name: "Ana" },
      ],
      100,
      newId,
    );
    expect(result.list.map((b) => b.name)).toEqual(["Sam", "Kevin", "Ana"]);
    expect(new Set(result.list.map((b) => b.id)).size).toBe(3);
    expect(result.list[2].id).toBe("z");
    expect(result).toMatchObject({ added: 2, replaced: 0 });
  });

  it("adds a second board of the same name rather than overwriting the first", () => {
    const result = mergeByName(
      [{ id: "a", name: "Sam", v: 0 }],
      [
        { id: "x", name: "Sam", v: 1 },
        { id: "y", name: "Sam", v: 2 },
      ],
      100,
      newId,
    );
    expect(result.list).toEqual([
      { id: "a", name: "Sam", v: 1 },
      { id: "y", name: "Sam", v: 2 },
    ]);
  });

  it("skips new boards past the limit but still replaces", () => {
    const result = mergeByName(
      [{ id: "a", name: "Sam", v: 0 }],
      [
        { id: "x", name: "New", v: 1 },
        { id: "y", name: "Sam", v: 2 },
      ],
      1,
      newId,
    );
    expect(result.list).toEqual([{ id: "a", name: "Sam", v: 2 }]);
    expect(result).toMatchObject({ added: 0, replaced: 1, skipped: 1 });
  });
});
