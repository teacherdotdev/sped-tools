import { afterEach, describe, expect, it, vi } from "vitest";
import { canSearchMore, normalizeQuery, searchPictograms } from "./api.ts";

describe("normalizing a symbol search", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("trims, lower-cases and collapses spaces", () => {
    expect(normalizeQuery("  Ice   Cream ")).toBe("ice cream");
  });

  it("turns characters that break the URL path into spaces", () => {
    expect(normalizeQuery("a/b\\c?d#e%f")).toBe("a b c d e f");
    expect(normalizeQuery("//?#%")).toBe("");
  });

  it("keeps dots inside a word", () => {
    expect(normalizeQuery("a.b")).toBe("a.b");
    expect(normalizeQuery("Mr. Bean")).toBe("mr. bean");
  });

  it("treats a search of only dots as empty, so it never becomes a path dot-segment", () => {
    expect(normalizeQuery(".")).toBe("");
    expect(normalizeQuery("..")).toBe("");
    expect(normalizeQuery(" .. ")).toBe("");
    expect(normalizeQuery("/../")).toBe("");
  });

  it("makes no request and offers no more results for a search of only dots", async () => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);

    expect(await searchPictograms("..", "en")).toEqual([]);
    expect(await searchPictograms(" . ", "es")).toEqual([]);
    expect(canSearchMore("..", "en")).toBe(false);
    expect(fetch).not.toHaveBeenCalled();
  });
});
