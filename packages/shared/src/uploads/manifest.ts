// Pure backup-file format logic: building and reading the backup .zip.
// No IndexedDB, localStorage or DOM here, so it can be tested on its own.
// Each app has its own format name (`<id>-backup`, see `../app.ts`), so one app's
// backup can't be restored into another.
//
// Backup .zip layout (format "<id>-backup", version 1):
//   manifest.json            BackupManifest (see below)
//   images/<id>.<ext>        one file per uploaded photo (JPEG or PNG)
//
// `state` holds every `<id>:*` localStorage entry (one per name in the app's
// `stateNames`, so a new entry is backed up automatically). ARASAAC symbols are stored as ids only
// inside the board/recents/favorites JSON; they re-load from ARASAAC after a restore.
import { unzipSync, zipSync, type Zippable } from "fflate";
import { APP_NAMES, appId, appName, stateNames, storageKey } from "../app.ts";

/** This app's backup format name, e.g. `token-board-backup`. */
export function backupFormat(): string {
  return `${appId()}-backup`;
}
export const BACKUP_VERSION = 1;
export const MANIFEST_NAME = "manifest.json";

/** Short, stable names for the localStorage entries saved in a backup, e.g. "board". */
export type StateName = string;

export interface BackupUploadEntry {
  id: string;
  name: string;
  createdAt: number;
  /** Path of the image inside the zip, e.g. `images/<id>.jpg`. */
  filename: string;
  /** MIME type of the image, e.g. `image/jpeg`. */
  type: string;
}

export interface BackupManifest {
  format: string;
  version: number;
  /** ISO timestamp of when the backup was made. */
  exportedAt: string;
  /** Parsed JSON of each localStorage entry; a missing name means "was empty". */
  state: Partial<Record<StateName, unknown>>;
  uploads: BackupUploadEntry[];
}

/** An upload as it goes into / comes out of a backup (bytes instead of a Blob). */
export interface BackupUpload {
  id: string;
  name: string;
  createdAt: number;
  type: string;
  data: Uint8Array;
}

export interface ParsedBackup {
  manifest: BackupManifest;
  uploads: BackupUpload[];
}

/** Error whose message is safe and friendly to show to the teacher. */
export class BackupError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "BackupError";
  }
}

const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/gif": "gif",
  "image/webp": "webp",
};

/** Largest single file we are willing to unpack from a backup (guards against bad zips). */
export const MAX_ENTRY_BYTES = 25 * 1024 * 1024;
const MAX_UPLOADS = 5000;

/** Upload ids are UUIDs; anything else that could act as a path is refused. */
const SAFE_ID = /^[A-Za-z0-9_-]{1,200}$/;
/** `images/<name>.<ext>`: one plain file name, no folders, dots only before the extension. */
const SAFE_IMAGE_PATH = /^images\/[A-Za-z0-9_-]{1,100}\.(jpg|png|gif|webp)$/;

export function extensionForType(type: string): string {
  return ALLOWED_TYPES[type] ?? "jpg";
}

/** `<id>-backup-YYYY-MM-DD.zip`, using the device's local date. */
export function backupFilename(date: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  return `${backupFormat()}-${day}.zip`;
}

/**
 * Turn raw localStorage strings into the manifest's `state` object.
 * Entries that are missing or not valid JSON are left out.
 */
export function stateFromStorage(
  raw: Partial<Record<StateName, string | null>>,
): BackupManifest["state"] {
  const state: BackupManifest["state"] = {};
  for (const name of stateNames()) {
    const value = raw[name];
    if (value == null) continue;
    try {
      state[name] = JSON.parse(value);
    } catch {
      // Corrupt entry: nothing worth backing up.
    }
  }
  return state;
}

/** The parts of `window.localStorage` a restore writes to. */
export interface WritableStorage {
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/**
 * Replace every one of the app's entries in `storage` with the backup's state. Entries the
 * backup doesn't have are removed, so nothing from the old board is left mixed in.
 * The board state module checks and repairs each entry when it next loads.
 */
export function writeStateToStorage(
  state: BackupManifest["state"],
  storage: WritableStorage,
): void {
  for (const name of stateNames()) {
    const key = storageKey(name);
    if (name in state) storage.setItem(key, JSON.stringify(state[name]));
    else storage.removeItem(key);
  }
}

function safeIdForPath(id: string): string {
  const cleaned = id.replace(/[^A-Za-z0-9_-]/g, "_").slice(0, 80);
  return cleaned || "photo";
}

/**
 * Where each photo goes inside a .zip (`images/<id>.<ext>`, never two the same).
 * Shared with the favorites file (`favoritesFile.ts`).
 */
export function uploadEntries(
  uploads: Omit<BackupUpload, "data">[],
): BackupUploadEntry[] {
  const used = new Set<string>();
  return uploads.map((u) => {
    const base = `images/${safeIdForPath(u.id)}`;
    const ext = extensionForType(u.type);
    let filename = `${base}.${ext}`;
    for (let n = 2; used.has(filename); n++) filename = `${base}-${n}.${ext}`;
    used.add(filename);
    return {
      id: u.id,
      name: u.name,
      createdAt: u.createdAt,
      filename,
      type: u.type,
    };
  });
}

export function buildManifest(
  state: BackupManifest["state"],
  uploads: Omit<BackupUpload, "data">[],
  now: Date = new Date(),
): BackupManifest {
  const entries = uploadEntries(uploads);
  return {
    format: backupFormat(),
    version: BACKUP_VERSION,
    exportedAt: now.toISOString(),
    state,
    uploads: entries,
  };
}

/** Build the complete backup .zip bytes. */
export function buildBackupZip(
  state: BackupManifest["state"],
  uploads: BackupUpload[],
  now: Date = new Date(),
): Uint8Array {
  return zipWithPhotos(buildManifest(state, uploads, now), uploads, now);
}

/**
 * A .zip of `manifest` (as manifest.json) and, in the order of `manifest.uploads`,
 * each photo's bytes.
 */
export function zipWithPhotos(
  manifest: { uploads: BackupUploadEntry[] },
  uploads: BackupUpload[],
  now: Date = new Date(),
): Uint8Array {
  const files: Zippable = {
    [MANIFEST_NAME]: [
      new TextEncoder().encode(JSON.stringify(manifest, null, 2)),
      { level: 6 },
    ],
  };
  manifest.uploads.forEach((entry, i) => {
    // Photos are already compressed; storing them avoids wasted work.
    files[entry.filename] = [uploads[i].data, { level: 0 }];
  });
  return zipSync(files, { mtime: now });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Validate an already-parsed manifest object. Throws BackupError. */
export function parseManifest(json: unknown): BackupManifest {
  const otherApp = isRecord(json) ? appMadeBackup(json.format) : undefined;
  if (otherApp && otherApp !== appId()) {
    const other = APP_NAMES[otherApp];
    throw new BackupError(
      `This is a ${other} backup, not a ${appName()} backup. Restore it in ${other}, or choose a file named like ${backupFormat()}-….zip.`,
    );
  }
  if (isRecord(json) && json.format === "sped-tools-favorites") {
    throw new BackupError(
      "This is a favorites file, not a backup. Add it with Add favorites file instead.",
    );
  }
  if (!isRecord(json) || json.format !== backupFormat()) {
    throw new BackupError(
      `This file is not a ${appName()} backup. Choose a file named like ${backupFormat()}-….zip.`,
    );
  }
  if (typeof json.version === "number" && json.version > BACKUP_VERSION) {
    throw new BackupError(
      "This backup was made by a newer version of the app. Reload the page to update the app, then try again.",
    );
  }
  if (!Number.isInteger(json.version) || (json.version as number) < 1) {
    throw new BackupError(
      "This backup file is damaged (its version is missing).",
    );
  }

  const state: BackupManifest["state"] = {};
  if (isRecord(json.state)) {
    for (const name of stateNames()) {
      if (name in json.state && json.state[name] !== undefined) {
        state[name] = json.state[name];
      }
    }
  }

  const uploads = parseUploadEntries(json.uploads);

  return {
    format: backupFormat(),
    version: json.version as number,
    exportedAt: typeof json.exportedAt === "string" ? json.exportedAt : "",
    state,
    uploads,
  };
}

/**
 * The photo list of a manifest from an untrusted file: only safe ids and paths inside
 * `images/`, and allowed image types. Throws BackupError when there are far too many.
 */
export function parseUploadEntries(value: unknown): BackupUploadEntry[] {
  // A file with no photo list just has no photos.
  const rawUploads = Array.isArray(value) ? value : [];
  if (rawUploads.length > MAX_UPLOADS) {
    throw new BackupError("This file has too many photos to add.");
  }

  const uploads: BackupUploadEntry[] = [];
  const seenIds = new Set<string>();
  for (const raw of rawUploads) {
    if (!isRecord(raw)) continue;
    const { id, name, createdAt, filename, type } = raw;
    // Ids and paths come from an untrusted file: only plain names inside images/.
    if (typeof id !== "string" || !SAFE_ID.test(id)) continue;
    if (seenIds.has(id)) continue;
    if (typeof filename !== "string" || !SAFE_IMAGE_PATH.test(filename)) {
      continue;
    }
    if (typeof type !== "string" || !(type in ALLOWED_TYPES)) continue;
    seenIds.add(id);
    uploads.push({
      id,
      name:
        typeof name === "string" && name.trim()
          ? name.trim().slice(0, 200)
          : "Photo",
      createdAt:
        typeof createdAt === "number" && Number.isFinite(createdAt)
          ? createdAt
          : Date.now(),
      filename,
      type,
    });
  }
  return uploads;
}

/** Which app's backup format this is, if it's any app's. */
export function appMadeBackup(
  format: unknown,
): keyof typeof APP_NAMES | undefined {
  return (Object.keys(APP_NAMES) as (keyof typeof APP_NAMES)[]).find(
    (id) => format === `${id}-backup`,
  );
}

export function looksLikeZip(bytes: Uint8Array): boolean {
  return bytes.length >= 4 && bytes[0] === 0x50 && bytes[1] === 0x4b;
}

/**
 * Read and validate backup .zip bytes. Photos listed in the manifest but missing
 * from the zip are skipped (reported via `missing`).
 */
export function readBackupZip(
  bytes: Uint8Array,
): ParsedBackup & { missing: number } {
  if (!looksLikeZip(bytes)) {
    throw new BackupError(
      `This file is not a .zip backup. Choose the ${backupFormat()}-….zip file you saved.`,
    );
  }

  let manifestBytes: Uint8Array | undefined;
  try {
    manifestBytes = unzipSync(bytes, {
      filter: (f) =>
        f.name === MANIFEST_NAME && f.originalSize <= MAX_ENTRY_BYTES,
    })[MANIFEST_NAME];
  } catch {
    throw new BackupError("This backup file is damaged and can't be opened.");
  }
  if (!manifestBytes) {
    throw new BackupError(
      `This .zip is not a ${appName()} backup (manifest.json is missing).`,
    );
  }

  let json: unknown;
  try {
    json = JSON.parse(new TextDecoder().decode(manifestBytes));
  } catch {
    throw new BackupError(
      "This backup file is damaged (manifest.json can't be read).",
    );
  }
  const manifest = parseManifest(json);

  const { uploads, missing } = readPhotos(bytes, manifest.uploads);
  return { manifest, uploads, missing };
}

/**
 * The photos `entries` lists, read from the .zip. Photos missing from it are skipped
 * (counted in `missing`). Throws BackupError when the .zip is damaged.
 */
export function readPhotos(
  bytes: Uint8Array,
  entries: BackupUploadEntry[],
): { uploads: BackupUpload[]; missing: number } {
  const wanted = new Set(entries.map((u) => u.filename));
  let files: Record<string, Uint8Array>;
  try {
    files = unzipSync(bytes, {
      filter: (f) => wanted.has(f.name) && f.originalSize <= MAX_ENTRY_BYTES,
    });
  } catch {
    throw new BackupError(
      "Some photos in this file are damaged and can't be opened.",
    );
  }

  const uploads: BackupUpload[] = [];
  let missing = 0;
  for (const entry of entries) {
    const data = files[entry.filename];
    if (!data || data.length === 0) {
      missing++;
      continue;
    }
    uploads.push({
      id: entry.id,
      name: entry.name,
      createdAt: entry.createdAt,
      type: entry.type,
      data,
    });
  }
  return { uploads, missing };
}
