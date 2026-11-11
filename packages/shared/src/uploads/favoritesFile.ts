// The favorites file: the teacher's favorite symbols and photos, to carry from one
// SpEd Tools app to another. Each app is its own website, so its browser storage is
// separate; this file is how a reinforcer photo taken in Token Board gets into Choice
// Board. Any app can make one and any app (the same one too) can add one.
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
import { APP_NAMES, type AppId } from "../app.ts";
import { toSymbolList } from "../symbolRefs.ts";
import type { SymbolRef } from "../types.ts";
import {
  BackupError,
  MANIFEST_NAME,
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

export interface FavoritesManifest {
  format: typeof FAVORITES_FORMAT;
  version: number;
  /** ISO timestamp of when the file was made. */
  exportedAt: string;
  /** The app that made it, e.g. "token-board" (shown when adding it). */
  from: AppId | null;
  /** Newest first, as in the app that made it. */
  favorites: SymbolRef[];
  uploads: BackupUploadEntry[];
}

export interface ParsedFavoritesFile {
  manifest: FavoritesManifest;
  uploads: BackupUpload[];
  /** Photos listed whose image was missing from the .zip. */
  missing: number;
}

/** `sped-tools-favorites-YYYY-MM-DD.zip`, using the device's local date. */
export function favoritesFilename(date: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  return `${FAVORITES_FORMAT}-${day}.zip`;
}

export function buildFavoritesZip(
  from: AppId,
  favorites: readonly SymbolRef[],
  uploads: BackupUpload[],
  now: Date = new Date(),
): Uint8Array {
  const manifest: FavoritesManifest = {
    format: FAVORITES_FORMAT,
    version: FAVORITES_VERSION,
    exportedAt: now.toISOString(),
    from,
    favorites: toSymbolList(favorites),
    uploads: uploadEntries(uploads),
  };
  return zipWithPhotos(manifest, uploads, now);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

const NOT_FAVORITES =
  "This file is not a favorites file. Choose a file named like sped-tools-favorites-….zip.";

/** Validate an already-parsed manifest. Throws BackupError. */
export function parseFavoritesManifest(json: unknown): FavoritesManifest {
  if (!isRecord(json) || json.format !== FAVORITES_FORMAT) {
    const backup =
      isRecord(json) &&
      typeof json.format === "string" &&
      json.format.endsWith("-backup");
    throw new BackupError(
      backup
        ? "This is a backup, not a favorites file. Use Restore for backups, or choose a file named like sped-tools-favorites-….zip."
        : NOT_FAVORITES,
    );
  }
  if (typeof json.version === "number" && json.version > FAVORITES_VERSION) {
    throw new BackupError(
      "This file was made by a newer version of the app. Reload the page to update the app, then try again.",
    );
  }
  const from =
    typeof json.from === "string" && json.from in APP_NAMES
      ? (json.from as AppId)
      : null;
  return {
    format: FAVORITES_FORMAT,
    version: FAVORITES_VERSION,
    exportedAt: typeof json.exportedAt === "string" ? json.exportedAt : "",
    from,
    favorites: toSymbolList(json.favorites, MAX_FILE_FAVORITES),
    uploads: parseUploadEntries(json.uploads),
  };
}

/** Read and validate a favorites .zip. Throws BackupError with a friendly message. */
export function readFavoritesZip(bytes: Uint8Array): ParsedFavoritesFile {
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
  const manifest = parseFavoritesManifest(json);
  const { uploads, missing } = readPhotos(bytes, manifest.uploads);
  return { manifest, uploads, missing };
}
