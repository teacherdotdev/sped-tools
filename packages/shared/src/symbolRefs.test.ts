import { describe, expect, it } from "vitest";
import { mergeFavorites, toSymbolList, toSymbolRef } from "./symbolRefs.ts";

describe("toSymbolRef", () => {
  it("keeps pictograms and photos, dropping default colors", () => {
    expect(
      toSymbolRef({ kind: "arasaac", id: 5, label: "ball", skin: "light" }),
    ).toEqual({ kind: "arasaac", id: 5, label: "ball" });
    expect(
      toSymbolRef({ kind: "arasaac", id: 5, label: "ball", skin: "dark" }),
    ).toEqual({ kind: "arasaac", id: 5, label: "ball", skin: "dark" });
    expect(toSymbolRef({ kind: "upload", id: "a", label: 3 })).toEqual({
      kind: "upload",
      id: "a",
      label: "",
    });
  });

  it("refuses anything else", () => {
    expect(toSymbolRef(null)).toBeNull();
    expect(toSymbolRef({ kind: "arasaac", id: "5" })).toBeNull();
    expect(toSymbolRef({ kind: "upload", id: "" })).toBeNull();
    expect(toSymbolRef({ kind: "video", id: "a" })).toBeNull();
  });
});

describe("toSymbolList", () => {
  it("drops invalid items and repeats, and stops at max", () => {
    const list = toSymbolList(
      [
        { kind: "arasaac", id: 1, label: "a" },
        { kind: "arasaac", id: 1, label: "again" },
        "junk",
        { kind: "upload", id: "p", label: "photo" },
        { kind: "arasaac", id: 2, label: "b" },
      ],
      2,
    );
    expect(list.map((s) => s.label)).toEqual(["a", "photo"]);
    expect(toSymbolList("nope")).toEqual([]);
  });
});

describe("mergeFavorites", () => {
  it("adds only new symbols, after the existing ones", () => {
    const mine = [{ kind: "arasaac" as const, id: 1, label: "mine" }];
    const result = mergeFavorites(mine, [
      { kind: "arasaac", id: 1, label: "theirs" },
      { kind: "upload", id: "p", label: "photo" },
    ]);
    expect(result.added).toBe(1);
    expect(result.favorites.map((s) => s.label)).toEqual(["mine", "photo"]);
  });
});
