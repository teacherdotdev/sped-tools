// The favorites file: the teacher's favorite symbols and photos, to carry from one
// SpEd Tools app to another. Each app is its own website, so its browser storage is
// separate; this file is how a reinforcer photo taken in Token Board gets into Choice
// Board. Any app can make one and any app (the same one too) can add one.
//
// An app that keeps several saved boards (Visual Timetable's timetables, Choice Board's
// boards) also puts them in, as `saved`: then the file is that app's backup too. Only
// the app that made the file adds them; any other app takes just the favorites and
// photos. An older `<id>-backup` .zip is read the same way (its favorites, photos, and
// the saved boards named by `legacySaved`), so old backups still come in.
//
// Pure: no IndexedDB, localStorage or DOM here, so it can be tested on its own.
//
// .zip layout (format "sped-tools-favorites", version 1):
//   manifest.json            FavoritesManifest (see below)
//   images/<id>.<ext>        one file per photo, as in a backup
//
// Every photo on the device goes in, not just starred ones: a teacher's reinforcer
// photos are the point, starred or not. Adding a file merges: photos with the same id
// are the same photo, and favorites already starred stay where they are.
import { unzipSync } from "fflate";
import { isAppId, type AppId } from "../app.ts";
import { toSymbolList } from "../symbolRefs.ts";
import type { SymbolRef } from "../types.ts";
import {
  BackupError,
  MANIFEST_NAME,
  appMadeBackup,
  MAX_ENTRY_BYTES,
  looksLikeZip,
  parseUploadEntries,
  readPhotos,
  uploadEntries,
  zipWithPhotos,
  type BackupUpload,
  type BackupUploadEntry,
} from "./manifest.ts";

export const FAVORITES_FORMAT = "sped-tools-favorites";
export const FAVORITES_VERSION = 1;
/** Most favorites one file can bring in. */
export const MAX_FILE_FAVORITES = 500;
/** Most saved boards one file can bring in (each app checks and caps them again). */
export const MAX_FILE_SAVED = 500;

export interface FavoritesManifest {
  format: typeof FAVORITES_FORMAT;
  version: number;
  /** ISO timestamp of when the file was made. */
  exportedAt: string;
  /** The app that made it, e.g. "token-board" (shown when adding it). */
  from: AppId | null;
  /** Newest first, as in the app that made it. */
  favorites: SymbolRef[];
  /**
   * The `from` app's saved boards (e.g. timetables), unchecked: only that app knows
   * their shape. Absent when the app keeps none.
   */
  saved?: unknown[];
  uploads: BackupUploadEntry[];
}

export interface ParsedFavoritesFile {
  manifest: FavoritesManifest;
  uploads: BackupUpload[];
  /** Photos listed whose image was missing from the .zip. */
  missing: number;
}

/**
 * `sped-tools-favorites-YYYY-MM-DD.zip`, using the device's local date. A file with
 * saved boards is a backup: `<id>-backup-YYYY-MM-DD.zip`.
 */
export function favoritesFilename(
  date: Date = new Date(),
  backupOf?: AppId,
): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  return `${backupOf ? `${backupOf}-backup` : FAVORITES_FORMAT}-${day}.zip`;
}

export function buildFavoritesZip(
  from: AppId,
  favorites: readonly SymbolRef[],
  uploads: BackupUpload[],
  { now = new Date(), saved }: { now?: Date; saved?: readonly unknown[] } = {},
): Uint8Array {
  const manifest: FavoritesManifest = {
    format: FAVORITES_FORMAT,
    version: FAVORITES_VERSION,
    exportedAt: now.toISOString(),
    from,
    favorites: toSymbolList(favorites),
    ...(saved ? { saved: [...saved] } : {}),
    uploads: uploadEntries(uploads),
  };
  return zipWithPhotos(manifest, uploads, now);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

const NOT_FAVORITES =
  "This file is not a favorites file or backup. Choose a file named like sped-tools-favorites-….zip or …-backup-….zip.";

/** Where an old `<id>-backup` .zip keeps an app's saved boards, e.g. "timetables". */
export interface LegacySaved {
  app: AppId;
  /** The backup's state entry holding them. */
  name: string;
}

function toSaved(value: unknown): unknown[] | undefined {
  return Array.isArray(value) ? value.slice(0, MAX_FILE_SAVED) : undefined;
}

/**
 * Validate an already-parsed manifest. An app's old backup is read as a favorites file
 * (its saved boards only when `legacySaved` names that app). Throws BackupError.
 */
export function parseFavoritesManifest(
  json: unknown,
  legacySaved?: LegacySaved,
): FavoritesManifest {
  const backupOf = isRecord(json) ? appMadeBackup(json.format) : undefined;
  if (isRecord(json) && backupOf) {
    const state = isRecord(json.state) ? json.state : {};
    const saved =
      legacySaved?.app === backupOf
        ? toSaved(state[legacySaved.name])
        : undefined;
    return {
      format: FAVORITES_FORMAT,
      version: FAVORITES_VERSION,
      exportedAt: typeof json.exportedAt === "string" ? json.exportedAt : "",
      from: backupOf,
      favorites: toSymbolList(state.favorites, MAX_FILE_FAVORITES),
      ...(saved ? { saved } : {}),
      uploads: parseUploadEntries(json.uploads),
    };
  }
  if (!isRecord(json) || json.format !== FAVORITES_FORMAT) {
    throw new BackupError(NOT_FAVORITES);
  }
  if (typeof json.version === "number" && json.version > FAVORITES_VERSION) {
    throw new BackupError(
      "This file was made by a newer version of the app. Reload the page to update the app, then try again.",
    );
  }
  const from = isAppId(json.from) ? json.from : null;
  const saved = from ? toSaved(json.saved) : undefined;
  return {
    format: FAVORITES_FORMAT,
    version: FAVORITES_VERSION,
    exportedAt: typeof json.exportedAt === "string" ? json.exportedAt : "",
    from,
    favorites: toSymbolList(json.favorites, MAX_FILE_FAVORITES),
    ...(saved ? { saved } : {}),
    uploads: parseUploadEntries(json.uploads),
  };
}

/** Read and validate a favorites .zip. Throws BackupError with a friendly message. */
export function readFavoritesZip(
  bytes: Uint8Array,
  legacySaved?: LegacySaved,
): ParsedFavoritesFile {
  if (!looksLikeZip(bytes)) throw new BackupError(NOT_FAVORITES);
  let manifestBytes: Uint8Array | undefined;
  try {
    manifestBytes = unzipSync(bytes, {
      filter: (f) =>
        f.name === MANIFEST_NAME && f.originalSize <= MAX_ENTRY_BYTES,
    })[MANIFEST_NAME];
  } catch {
    throw new BackupError("This file is damaged and can't be opened.");
  }
  if (!manifestBytes) throw new BackupError(NOT_FAVORITES);
  let json: unknown;
  try {
    json = JSON.parse(new TextDecoder().decode(manifestBytes));
  } catch {
    throw new BackupError(
      "This file is damaged (manifest.json can't be read).",
    );
  }
  const manifest = parseFavoritesManifest(json, legacySaved);
  const { uploads, missing } = readPhotos(bytes, manifest.uploads);
  return { manifest, uploads, missing };
}
