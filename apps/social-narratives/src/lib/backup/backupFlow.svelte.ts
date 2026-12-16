// Backing up and opening an Account Backup, shared by the Backup menu on the Story
// List and the Account Backup panel in Settings: what's happening, what to say
// afterwards, and the "replace or keep both" question when Stories are already here.
import { app } from "#lib/state.svelte.ts";
import { MAX_STORIES } from "#lib/types.ts";
import {
  addAccountBackup,
  downloadAccountBackup,
  openAccountBackup,
  type OpenedBackup,
} from "./backupFiles.ts";

const PROBLEMS = {
  "not-backup":
    "This file isn't a Social Narratives backup. Choose a file named like social-narratives-backup-….zip. To open one story, use “Open a story PDF” on your stories page.",
  "newer-version":
    "This backup was made by a newer version of Social Narratives. Reload the page to update, then try again.",
  damaged: "This backup is damaged and can't be opened.",
} as const;

const count = (n: number, one: string, many: string) =>
  `${n} ${n === 1 ? one : many}`;

export class BackupFlow {
  busy = $state<"saving" | "opening" | null>(null);
  /** What went right, e.g. "Done: added 3 stories." */
  message = $state("");
  /** What went wrong, or what didn't come back. */
  problem = $state("");
  /** A backup with Stories already here, waiting for "replace or keep both". */
  asking = $state<{ backup: OpenedBackup; here: number } | null>(null);

  /** Something to tell the Adult, once a backup was made or opened. */
  get done(): boolean {
    return Boolean(this.message || this.problem);
  }

  clear() {
    this.message = this.problem = "";
  }

  async save() {
    this.busy = "saving";
    this.clear();
    try {
      await downloadAccountBackup();
    } catch {
      this.problem =
        "The backup couldn't be made. Check the internet connection (symbols are fetched to draw them) and try again.";
    } finally {
      this.busy = null;
    }
  }

  async open(file: File) {
    this.busy = "opening";
    this.clear();
    try {
      const result = await openAccountBackup(file);
      if (!result.ok) {
        this.problem = PROBLEMS[result.problem];
        return;
      }
      const here = app.alreadyHere(result.backup.stories);
      if (here > 0) this.asking = { backup: result.backup, here };
      else await this.add(result.backup, "keep-both");
    } catch {
      this.problem = "The file couldn't be read. Try choosing it again.";
    } finally {
      this.busy = null;
    }
  }

  async add(backup: OpenedBackup, choice: "replace" | "keep-both") {
    this.asking = null;
    let result: Awaited<ReturnType<typeof addAccountBackup>>;
    try {
      result = await addAccountBackup(backup, choice);
    } catch {
      this.message = "";
      this.problem =
        "The backup couldn't be added. This browser may be out of space, or blocking storage for this site. Try again.";
      return;
    }
    const parts = [];
    if (result.added)
      parts.push(`added ${count(result.added, "story", "stories")}`);
    if (result.replaced)
      parts.push(`replaced ${count(result.replaced, "story", "stories")}`);
    if (result.favorites)
      parts.push(`added ${count(result.favorites, "favorite", "favorites")}`);
    const notes = [];
    if (result.skipped)
      notes.push(
        `${count(result.skipped, "story", "stories")} didn't fit: the list holds ${MAX_STORIES}. Delete some stories, then open the backup again.`,
      );
    if (backup.unreadable)
      notes.push(
        `${count(backup.unreadable, "story", "stories")} couldn't be read and ${backup.unreadable === 1 ? "was" : "were"} skipped.`,
      );
    if (parts.length) this.message = `Done: ${parts.join(", ")}.`;
    else if (!notes.length)
      this.message = "Done. Everything in the backup was already here.";
    else this.message = "";
    this.problem = notes.join(" ");
  }
}
