// The Account Backup in the browser: made from this browser's Stories, photos and
// favorites, and opened back in two steps (read everything, then add it once the
// Adult has answered "replace or keep both"), so Cancel changes nothing.
import { downloadBlob } from "@sped-tools/shared/uploads/backup.ts";
import {
  addFavoritesFilePhotos,
  exportFavorites,
  favoritesFilename,
} from "@sped-tools/shared/uploads/favorites.ts";
import { readFavoritesZip } from "@sped-tools/shared/uploads/favoritesFile.ts";
import { loadFont } from "#lib/page/font.ts";
import { keepPhotos, photosOf, pictureFile } from "#lib/pdf/pictureFiles.ts";
import {
  readStoryPdf,
  storyFilename,
  writeStoryPdf,
  type CarriedPhoto,
} from "#lib/pdf/storyPdf.ts";
import { app } from "#lib/state.svelte.ts";
import type { Story } from "#lib/types.ts";
import {
  backupFilename,
  buildAccountBackup,
  readAccountBackup,
  type ReadBackupResult,
} from "./accountBackup.ts";

/** Download one .zip of every Story as a Story PDF, plus the Favorites File. */
export async function downloadAccountBackup(): Promise<void> {
  const font = await loadFont();
  const { paper, highContrast } = app.settings;
  const stories = [];
  for (const story of app.sorted) {
    const bytes = await writeStoryPdf(story, {
      paper,
      highContrast,
      font,
      picture: (ref) => pictureFile(ref, highContrast),
      photos: await photosOf(story),
    });
    stories.push({ filename: storyFilename(story), bytes });
  }
  const favorites = new Uint8Array(
    await (await exportFavorites(app.favorites)).arrayBuffer(),
  );
  const zip = buildAccountBackup({
    stories,
    favorites: { filename: favoritesFilename(), bytes: favorites },
  });
  downloadBlob(
    new Blob([zip as Uint8Array<ArrayBuffer>], { type: "application/zip" }),
    backupFilename(),
  );
}

/** A backup read and checked, but not added yet. */
export interface OpenedBackup {
  stories: Story[];
  photos: CarriedPhoto[];
  favoritesFile: Uint8Array | null;
  /** Story PDFs in the backup that couldn't be read. */
  unreadable: number;
}

export type OpenResult =
  | { ok: true; backup: OpenedBackup }
  | { ok: false; problem: Extract<ReadBackupResult, { ok: false }>["problem"] };

export async function openAccountBackup(file: Blob): Promise<OpenResult> {
  const read = readAccountBackup(new Uint8Array(await file.arrayBuffer()));
  if (!read.ok) return read;
  const backup: OpenedBackup = {
    stories: [],
    photos: [],
    favoritesFile: read.favorites,
    unreadable: 0,
  };
  for (const pdf of read.stories) {
    const result = await readStoryPdf(pdf);
    if (!result.ok) {
      backup.unreadable++;
      continue;
    }
    backup.stories.push(result.story);
    backup.photos.push(...result.photos);
  }
  return { ok: true, backup };
}

/** Add an opened backup: photos and favorites first, then its Stories. */
export async function addAccountBackup(
  backup: OpenedBackup,
  choice: "replace" | "keep-both",
): Promise<{
  added: number;
  replaced: number;
  skipped: number;
  favorites: number;
}> {
  await keepPhotos(backup.photos);
  let favorites = 0;
  if (backup.favoritesFile) {
    try {
      const parsed = readFavoritesZip(backup.favoritesFile);
      const result = await addFavoritesFilePhotos(parsed);
      favorites = app.addFavorites(result.favorites);
    } catch {
      // A damaged favorites file never stops the Stories coming back.
    }
  }
  return { ...app.addStories(backup.stories, choice), favorites };
}
