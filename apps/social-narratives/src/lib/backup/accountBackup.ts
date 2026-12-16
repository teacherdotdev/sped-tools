// The Account Backup (ADR 0003): one .zip with every Story as its own Story PDF
// (each opens and imports on its own) and the shared Favorites File, so favorites
// and photos come back too. `backup.json` marks the .zip as one of ours.
import { strFromU8, strToU8, unzipSync, zipSync, type Zippable } from "fflate";

const MARKER = "backup.json";
const FORMAT = "teacher.dev social narratives backup";
const VERSION = 1;
const STORIES = "stories/";
/** The largest file the backup may hold (photos are small, PDFs carry a few). */
const MAX_ENTRY_BYTES = 100 * 1024 * 1024;

export interface BackupFile {
  filename: string;
  bytes: Uint8Array;
}

export type ReadBackupResult =
  | { ok: true; stories: Uint8Array[]; favorites: Uint8Array | null }
  | { ok: false; problem: "not-backup" | "newer-version" | "damaged" };

/** `social-narratives-backup-YYYY-MM-DD.zip`, by the device's own date. */
export function backupFilename(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `social-narratives-backup-${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}.zip`;
}

export function buildAccountBackup({
  stories,
  favorites,
}: {
  stories: BackupFile[];
  favorites: BackupFile | null;
}): Uint8Array {
  const files: Zippable = {
    [MARKER]: strToU8(
      JSON.stringify({
        format: FORMAT,
        version: VERSION,
        stories: stories.length,
        favorites: favorites?.filename ?? null,
      }),
    ),
  };
  const taken = new Set<string>();
  for (const story of stories) {
    files[STORIES + unique(story.filename, taken)] = [
      story.bytes,
      { level: 0 }, // PDFs are already compressed.
    ];
  }
  if (favorites) files[favorites.filename] = [favorites.bytes, { level: 0 }];
  return zipSync(files);
}

/** "Trip.pdf", then "Trip (2).pdf", "Trip (3).pdf"… */
function unique(filename: string, taken: Set<string>): string {
  const dot = filename.lastIndexOf(".");
  const [stem, ext] =
    dot > 0 ? [filename.slice(0, dot), filename.slice(dot)] : [filename, ""];
  let name = filename;
  for (let n = 2; taken.has(name.toLowerCase()); n++)
    name = `${stem} (${n})${ext}`;
  taken.add(name.toLowerCase());
  return name;
}

export function readAccountBackup(bytes: Uint8Array): ReadBackupResult {
  let files: Record<string, Uint8Array>;
  try {
    files = unzipSync(bytes, {
      // Only what a backup holds, and nothing absurdly large.
      filter: (file) =>
        file.originalSize <= MAX_ENTRY_BYTES &&
        (file.name === MARKER ||
          (file.name.startsWith(STORIES) && file.name.endsWith(".pdf")) ||
          /^[^/]+\.zip$/.test(file.name)),
    });
  } catch {
    return { ok: false, problem: "not-backup" };
  }
  const marker = files[MARKER];
  if (!marker) return { ok: false, problem: "not-backup" };
  let info: { format?: unknown; version?: unknown; favorites?: unknown };
  try {
    info = JSON.parse(strFromU8(marker));
  } catch {
    return { ok: false, problem: "damaged" };
  }
  if (info.format !== FORMAT) return { ok: false, problem: "not-backup" };
  if (typeof info.version !== "number" || info.version > VERSION)
    return { ok: false, problem: "newer-version" };
  const stories = Object.keys(files)
    .filter((name) => name.startsWith(STORIES) && name.endsWith(".pdf"))
    .map((name) => files[name]);
  const favorites =
    typeof info.favorites === "string" ? (files[info.favorites] ?? null) : null;
  return { ok: true, stories, favorites };
}
