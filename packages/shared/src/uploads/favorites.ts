// Making and adding a favorites file (see favoritesFile.ts for the format) in the
// browser: photos come from and go to this device's IndexedDB; favorites come from and
// go to the app's state, which the caller passes in.
import { appId, savedConfig } from "../app.ts";
import type { SymbolRef, UploadRecord } from "../types.ts";
import { listUploads, putUploads } from "./db.ts";
import {
  buildFavoritesZip,
  readFavoritesZip,
  type ParsedFavoritesFile,
} from "./favoritesFile.ts";
import { BackupError, type BackupUpload } from "./manifest.ts";

export { favoritesFilename } from "./favoritesFile.ts";

/**
 * A favorites .zip of `favorites` and every photo on this device, plus the app's
 * `saved` boards when it keeps them (which makes it the app's backup).
 */
export async function exportFavorites(
  favorites: readonly SymbolRef[],
  saved?: readonly unknown[],
): Promise<Blob> {
  const uploads: BackupUpload[] = [];
  for (const r of await listUploads()) {
    uploads.push({
      id: r.id,
      name: r.name,
      createdAt: r.createdAt,
      type: r.blob.type || "image/jpeg",
      data: new Uint8Array(await r.blob.arrayBuffer()),
    });
  }
  const bytes = buildFavoritesZip(appId(), favorites, uploads, { saved });
  return new Blob([bytes as Uint8Array<ArrayBuffer>], {
    type: "application/zip",
  });
}

/**
 * Read and check a picked favorites file (or an old backup) without changing anything.
 * `manifest.saved` is only worth adding when `manifest.from` is this app.
 */
export async function readFavoritesFile(
  file: Blob,
): Promise<ParsedFavoritesFile> {
  let bytes: Uint8Array;
  try {
    bytes = new Uint8Array(await file.arrayBuffer());
  } catch {
    throw new BackupError("The file couldn't be read. Try choosing it again.");
  }
  const config = savedConfig();
  return readFavoritesZip(
    bytes,
    config ? { app: appId(), name: config.name } : undefined,
  );
}

/**
 * Add a favorites file's photos to this device. Returns the photo count and the
 * favorites for the app to add: a photo favorite whose photo is neither in the file nor
 * already here is left out, as it could only show "Picture not loaded".
 */
export async function addFavoritesFilePhotos(
  parsed: ParsedFavoritesFile,
): Promise<{ photos: number; favorites: SymbolRef[] }> {
  const records: UploadRecord[] = parsed.uploads.map((u) => ({
    id: u.id,
    name: u.name,
    createdAt: u.createdAt,
    blob: new Blob([u.data as Uint8Array<ArrayBuffer>], { type: u.type }),
  }));
  if (records.length > 0) await putUploads(records);
  const here = new Set((await listUploads()).map((r) => r.id));
  const favorites = parsed.manifest.favorites.filter(
    (ref) => ref.kind !== "upload" || here.has(ref.id),
  );
  return { photos: records.length, favorites };
}
