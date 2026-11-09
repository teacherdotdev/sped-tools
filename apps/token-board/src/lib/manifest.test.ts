import { strFromU8, strToU8, unzipSync, zipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { createTokenBoard } from "#lib/state.svelte.ts";
import { STORAGE_KEYS } from "#lib/types.ts";
import { APP_CONFIG } from "#lib/app.ts";
import { configureApp } from "@sped-tools/shared/app.ts";
import {
  BackupError,
  BACKUP_VERSION,
  backupFilename,
  buildBackupZip,
  MANIFEST_NAME,
  readBackupZip,
  stateFromStorage,
  writeStateToStorage,
  type BackupUpload,
} from "@sped-tools/shared/uploads/manifest.ts";

// The shared backup code, as Token Board uses it.
configureApp(APP_CONFIG);
const BACKUP_FORMAT = "token-board-backup";
const STATE_NAMES = APP_CONFIG.stateNames as (keyof typeof STORAGE_KEYS)[];

const NOW = new Date(2026, 9, 28, 9, 30);

describe("the backup file", () => {
  it("is named token-board-backup-<date>.zip", () => {
    expect(backupFilename(NOW)).toBe("token-board-backup-2026-10-28.zip");
  });

  it("covers every token-board storage entry", () => {
    expect(STATE_NAMES.map((name) => STORAGE_KEYS[name]).sort()).toEqual(
      Object.values(STORAGE_KEYS).sort(),
    );
  });

  it("is marked as a token-board backup", () => {
    const manifest = manifestOf(buildBackupZip({}, [], NOW));

    expect(manifest.format).toBe("token-board-backup");
    expect(manifest.version).toBe(1);
    expect(manifest.exportedAt).toBe(NOW.toISOString());
  });

  it("keeps each photo as images/<id>.<ext> and ARASAAC symbols as ids only", () => {
    const storage = memoryStorage();
    const board = createTokenBoard({ storage });
    board.setReinforcer({ kind: "arasaac", id: 2462, label: "swing" });
    const bytes = buildBackupZip(
      stateFromStorage(readRaw(storage)),
      [photo("abc-123", "image/jpeg"), photo("def_456", "image/png")],
      NOW,
    );

    const manifest = manifestOf(bytes);
    expect(
      manifest.uploads.map((u: { filename: string }) => u.filename),
    ).toEqual(["images/abc-123.jpg", "images/def_456.png"]);
    expect(manifest.state.board.reinforcer).toEqual({
      kind: "arasaac",
      id: 2462,
      label: "swing",
    });
    expect(fileNames(bytes).sort()).toEqual([
      "images/abc-123.jpg",
      "images/def_456.png",
      MANIFEST_NAME,
    ]);
  });
});

describe("restoring a backup into empty storage", () => {
  it("brings back the same board, settings, recents and favorites", () => {
    const original = memoryStorage();
    const board = createTokenBoard({ storage: original });
    board.setTokenCount(7);
    board.setBoardColor("purple");
    board.setReinforcer({ kind: "upload", id: "photo-1", label: "trampoline" });
    board.toggleToken(0);
    board.toggleToken(3);
    board.toggleFavorite({ kind: "arasaac", id: 2462, label: "swing" });
    board.setTokenEarnedSound(true);

    const bytes = buildBackupZip(
      stateFromStorage(readRaw(original)),
      [photo("photo-1", "image/jpeg")],
      NOW,
    );
    const empty = memoryStorage();
    const backup = readBackupZip(bytes);
    writeStateToStorage(backup.manifest.state, empty);
    const restored = createTokenBoard({ storage: empty });

    expect(restored.board).toEqual(board.board);
    expect(restored.board.earned).toEqual([
      true,
      false,
      false,
      true,
      false,
      false,
      false,
    ]);
    expect(restored.settings).toEqual(board.settings);
    expect(restored.recents).toEqual(board.recents);
    expect(restored.favorites).toEqual(board.favorites);
  });

  it("brings back every photo with its name, date, type and bytes", () => {
    const uploads = [photo("photo-1", "image/jpeg"), photo("p2", "image/png")];

    const backup = readBackupZip(buildBackupZip({}, uploads, NOW));

    expect(backup.uploads).toEqual(uploads);
    expect(backup.missing).toBe(0);
  });

  it("clears entries the backup doesn't have, so nothing old is left behind", () => {
    const storage = memoryStorage({
      [STORAGE_KEYS.recents]: JSON.stringify([
        { kind: "arasaac", id: 1, label: "old" },
      ]),
    });

    writeStateToStorage({ board: { reinforcer: null, earned: [] } }, storage);

    expect(storage.getItem(STORAGE_KEYS.recents)).toBeNull();
    expect(storage.getItem(STORAGE_KEYS.board)).toBe(
      JSON.stringify({ reinforcer: null, earned: [] }),
    );
  });

  it("leaves out storage entries that are empty or not valid JSON", () => {
    expect(
      stateFromStorage({ board: "{not json", settings: null, recents: "[]" }),
    ).toEqual({ recents: [] });
  });
});

describe("reading a file that isn't a token-board backup", () => {
  it("rejects a First / Then backup with a friendly message", () => {
    const bytes = zipWithManifest({
      format: "first-then-backup",
      version: 1,
      exportedAt: NOW.toISOString(),
      state: {},
      uploads: [],
    });

    expect(() => readBackupZip(bytes)).toThrow(BackupError);
    expect(() => readBackupZip(bytes)).toThrow(/First \/ Then backup/);
  });

  it("rejects a zip without a manifest", () => {
    const bytes = zipSync({ "notes.txt": strToU8("hello") });

    expect(() => readBackupZip(bytes)).toThrow(BackupError);
  });

  it("rejects a manifest that is not JSON", () => {
    const bytes = zipSync({ [MANIFEST_NAME]: strToU8("{oops") });

    expect(() => readBackupZip(bytes)).toThrow(BackupError);
  });

  it("rejects a manifest from some other app", () => {
    const bytes = zipWithManifest({ name: "something else" });

    expect(() => readBackupZip(bytes)).toThrow(/not a Token Board backup/);
  });

  it("rejects a file that isn't a zip at all", () => {
    expect(() => readBackupZip(strToU8("just some text"))).toThrow(
      /not a \.zip backup/,
    );
    expect(() => readBackupZip(new Uint8Array())).toThrow(BackupError);
  });

  it("rejects a damaged zip", () => {
    const bytes = buildBackupZip({}, [photo("p1", "image/jpeg")], NOW);

    expect(() => readBackupZip(bytes.slice(0, 40))).toThrow(BackupError);
  });

  it("rejects a backup from a newer version of the app", () => {
    const bytes = zipWithManifest({
      format: BACKUP_FORMAT,
      version: BACKUP_VERSION + 1,
      uploads: [],
    });

    expect(() => readBackupZip(bytes)).toThrow(/newer version/);
  });

  it("rejects a backup with no usable version", () => {
    for (const version of [undefined, "1", 0, 1.5]) {
      const bytes = zipWithManifest({
        format: BACKUP_FORMAT,
        version,
        uploads: [],
      });
      expect(() => readBackupZip(bytes)).toThrow(BackupError);
    }
  });
});

describe("reading a backup with parts missing", () => {
  it("restores what is there when state entries or the photo list are left out", () => {
    const bytes = zipWithManifest({
      format: BACKUP_FORMAT,
      version: BACKUP_VERSION,
      state: { favorites: [] },
    });

    const backup = readBackupZip(bytes);

    expect(backup.manifest.state).toEqual({ favorites: [] });
    expect(backup.uploads).toEqual([]);
    expect(backup.manifest.exportedAt).toBe("");
  });

  it("ignores state entries it doesn't know", () => {
    const bytes = zipWithManifest({
      format: BACKUP_FORMAT,
      version: BACKUP_VERSION,
      state: { board: { reinforcer: null, earned: [] }, unknown: 1 },
      uploads: [],
    });

    expect(readBackupZip(bytes).manifest.state).toEqual({
      board: { reinforcer: null, earned: [] },
    });
  });

  it("skips (and counts) photos whose image is missing from the zip", () => {
    const bytes = zipWithManifest(
      {
        format: BACKUP_FORMAT,
        version: BACKUP_VERSION,
        uploads: [upload("p1", "images/p1.jpg"), upload("p2", "images/p2.jpg")],
      },
      { "images/p1.jpg": new Uint8Array([1, 2, 3]) },
    );

    const backup = readBackupZip(bytes);

    expect(backup.uploads.map((u) => u.id)).toEqual(["p1"]);
    expect(backup.missing).toBe(1);
  });

  it("names a photo with no name 'Photo'", () => {
    const bytes = zipWithManifest(
      {
        format: BACKUP_FORMAT,
        version: BACKUP_VERSION,
        uploads: [{ ...upload("p1", "images/p1.jpg"), name: "  " }],
      },
      { "images/p1.jpg": new Uint8Array([1]) },
    );

    expect(readBackupZip(bytes).uploads[0].name).toBe("Photo");
  });
});

describe("photo entries that could escape the images folder", () => {
  it.each([
    ["../evil.jpg"],
    ["images/../manifest.json"],
    ["images/.."],
    ["images/sub/p1.jpg"],
    ["/images/p1.jpg"],
    ["images\\p1.jpg"],
    ["p1.jpg"],
  ])("skips a photo stored at %s", (filename) => {
    const bytes = zipWithManifest(
      {
        format: BACKUP_FORMAT,
        version: BACKUP_VERSION,
        uploads: [upload("p1", filename)],
      },
      { [filename]: new Uint8Array([1]) },
    );

    expect(readBackupZip(bytes).uploads).toEqual([]);
  });

  it.each([["../p1"], ["a/b"], [""], ["x".repeat(201)], [42]])(
    "skips a photo with the id %s",
    (id) => {
      const bytes = zipWithManifest(
        {
          format: BACKUP_FORMAT,
          version: BACKUP_VERSION,
          uploads: [{ ...upload("p1", "images/p1.jpg"), id }],
        },
        { "images/p1.jpg": new Uint8Array([1]) },
      );

      expect(readBackupZip(bytes).uploads).toEqual([]);
    },
  );

  it("skips a photo that isn't an image type", () => {
    const bytes = zipWithManifest(
      {
        format: BACKUP_FORMAT,
        version: BACKUP_VERSION,
        uploads: [{ ...upload("p1", "images/p1.jpg"), type: "text/html" }],
      },
      { "images/p1.jpg": new Uint8Array([1]) },
    );

    expect(readBackupZip(bytes).uploads).toEqual([]);
  });

  it("keeps only the first of two photos with the same id", () => {
    const bytes = zipWithManifest(
      {
        format: BACKUP_FORMAT,
        version: BACKUP_VERSION,
        uploads: [
          upload("p1", "images/p1.jpg"),
          { ...upload("p1", "images/p1-2.jpg"), name: "copy" },
        ],
      },
      {
        "images/p1.jpg": new Uint8Array([1]),
        "images/p1-2.jpg": new Uint8Array([2]),
      },
    );

    const backup = readBackupZip(bytes);
    expect(backup.uploads).toHaveLength(1);
    expect(backup.uploads[0].data).toEqual(new Uint8Array([1]));
  });
});

// ---------------------------------------------------------------------------

function memoryStorage(initial: Record<string, string> = {}) {
  const items = new Map(Object.entries(initial));
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
    removeItem: (key: string) => void items.delete(key),
  };
}

function readRaw(storage: { getItem(key: string): string | null }) {
  return Object.fromEntries(
    STATE_NAMES.map((name) => [name, storage.getItem(STORAGE_KEYS[name])]),
  );
}

function photo(id: string, type: string): BackupUpload {
  return {
    id,
    name: `Photo ${id}`,
    createdAt: 1_700_000_000_000,
    type,
    data: new Uint8Array([0xff, 0xd8, id.length, 7, 9]),
  };
}

function upload(id: string, filename: string) {
  return { id, name: id, createdAt: 1, filename, type: "image/jpeg" };
}

function zipWithManifest(
  manifest: unknown,
  files: Record<string, Uint8Array> = {},
): Uint8Array {
  return zipSync({
    [MANIFEST_NAME]: strToU8(JSON.stringify(manifest)),
    ...files,
  });
}

function manifestOf(bytes: Uint8Array) {
  // Read straight from the zip, as another tool would.
  return JSON.parse(strFromU8(unzipSync(bytes)[MANIFEST_NAME]));
}

function fileNames(bytes: Uint8Array): string[] {
  return Object.keys(unzipSync(bytes));
}
