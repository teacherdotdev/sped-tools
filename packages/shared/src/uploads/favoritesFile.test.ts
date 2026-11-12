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

  it("names a file with saved boards as the app's backup", () => {
    expect(favoritesFilename(new Date(2026, 0, 5), "choice-board")).toBe(
      "choice-board-backup-2026-01-05.zip",
    );
  });

  it("carries the app's saved boards", () => {
    const boards = [{ id: "b1", name: "Lucas" }];
    const zip = buildFavoritesZip("choice-board", [], [], { saved: boards });
    const read = readFavoritesZip(zip);
    expect(read.manifest.from).toBe("choice-board");
    expect(read.manifest.saved).toEqual(boards);
  });

  it("has no saved boards when the app keeps none", () => {
    const read = readFavoritesZip(buildFavoritesZip("token-board", [], []));
    expect(read.manifest.saved).toBeUndefined();
  });

  it("drops saved boards from a file with no known app", () => {
    const manifest = {
      format: "sped-tools-favorites",
      version: 1,
      from: "somewhere-else",
      saved: [{ id: "b1", name: "Lucas" }],
    };
    const zip = zipSync({
      "manifest.json": new TextEncoder().encode(JSON.stringify(manifest)),
    });
    expect(readFavoritesZip(zip).manifest.saved).toBeUndefined();
  });

  it("reads an old app backup's favorites and photos", () => {
    const manifest = {
      format: "visual-timetable-backup",
      version: 1,
      state: {
        timetables: [{ id: "t1", name: "Sam" }],
        favorites: [{ kind: "arasaac", id: 7, label: "iPad" }],
      },
      uploads: [{ id: "p1", filename: "images/p1.jpg", type: "image/jpeg" }],
    };
    const zip = zipSync({
      "manifest.json": new TextEncoder().encode(JSON.stringify(manifest)),
      "images/p1.jpg": new Uint8Array([9]),
    });

    const elsewhere = readFavoritesZip(zip, {
      app: "choice-board",
      name: "boards",
    });
    expect(elsewhere.manifest.from).toBe("visual-timetable");
    expect(elsewhere.manifest.favorites).toEqual([
      { kind: "arasaac", id: 7, label: "iPad" },
    ]);
    expect(elsewhere.uploads.map((u) => u.id)).toEqual(["p1"]);
    expect(elsewhere.manifest.saved).toBeUndefined();

    const home = readFavoritesZip(zip, {
      app: "visual-timetable",
      name: "timetables",
    });
    expect(home.manifest.saved).toEqual([{ id: "t1", name: "Sam" }]);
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
