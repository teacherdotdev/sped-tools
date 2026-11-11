import { zipSync } from "fflate";
import { describe, expect, it } from "vitest";
import {
  buildFavoritesZip,
  favoritesFilename,
  readFavoritesZip,
} from "./favoritesFile.ts";
import { BackupError } from "./manifest.ts";

const photo = {
  id: "p1",
  name: "Trampoline",
  createdAt: 1,
  type: "image/jpeg",
  data: new Uint8Array([1, 2, 3]),
};

describe("favorites file", () => {
  it("round-trips favorites and photos", () => {
    const zip = buildFavoritesZip(
      "token-board",
      [
        { kind: "upload", id: "p1", label: "Trampoline" },
        { kind: "arasaac", id: 7, label: "iPad", skin: "dark" },
      ],
      [photo],
    );
    const read = readFavoritesZip(zip);
    expect(read.manifest.from).toBe("token-board");
    expect(read.manifest.favorites).toEqual([
      { kind: "upload", id: "p1", label: "Trampoline" },
      { kind: "arasaac", id: 7, label: "iPad", skin: "dark" },
    ]);
    expect(read.uploads).toHaveLength(1);
    expect(read.uploads[0].name).toBe("Trampoline");
    expect([...read.uploads[0].data]).toEqual([1, 2, 3]);
    expect(read.missing).toBe(0);
  });

  it("names the file by date", () => {
    expect(favoritesFilename(new Date(2026, 0, 5))).toBe(
      "sped-tools-favorites-2026-01-05.zip",
    );
  });

  it("refuses an app backup, with a hint", () => {
    const manifest = { format: "token-board-backup", version: 1, state: {} };
    const zip = zipSync({
      "manifest.json": new TextEncoder().encode(JSON.stringify(manifest)),
    });
    expect(() => readFavoritesZip(zip)).toThrow(/backup, not a favorites/);
  });

  it("refuses files that aren't zips", () => {
    expect(() => readFavoritesZip(new Uint8Array([1, 2, 3, 4]))).toThrow(
      BackupError,
    );
  });

  it("skips bad entries and unknown apps", () => {
    const manifest = {
      format: "sped-tools-favorites",
      version: 1,
      from: "somewhere-else",
      favorites: [
        { kind: "arasaac", id: "x" },
        { kind: "arasaac", id: 3 },
      ],
      uploads: [
        { id: "../evil", filename: "images/evil.jpg", type: "image/jpeg" },
        { id: "ok", filename: "images/ok.jpg", type: "image/jpeg" },
      ],
    };
    const zip = zipSync({
      "manifest.json": new TextEncoder().encode(JSON.stringify(manifest)),
    });
    const read = readFavoritesZip(zip);
    expect(read.manifest.from).toBeNull();
    expect(read.manifest.favorites).toEqual([
      { kind: "arasaac", id: 3, label: "" },
    ]);
    expect(read.uploads).toEqual([]);
    expect(read.missing).toBe(1);
  });
});
