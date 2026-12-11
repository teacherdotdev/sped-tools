<!--
  Settings: the Account Backup. "Back up everything" downloads one .zip with every
  Story as a Story PDF plus the Favorites File. "Open a backup" adds it back, asking
  once, for the whole backup, what to do with Stories that are already here.
-->
<script lang="ts">
  import Icon from "@sped-tools/shared/components/Icon.svelte";
  import Modal from "@sped-tools/shared/components/Modal.svelte";
  import {
    addAccountBackup,
    downloadAccountBackup,
    openAccountBackup,
    type OpenedBackup,
  } from "#lib/backup/backupFiles.ts";
  import { app } from "#lib/state.svelte.ts";
  import { MAX_STORIES } from "#lib/types.ts";

  const PROBLEMS = {
    "not-backup":
      "This file isn't a Social Narratives backup. Choose a file named like social-narratives-backup-….zip. To open one story, use “Open a story PDF” on your stories page.",
    "newer-version":
      "This backup was made by a newer version of Social Narratives. Reload the page to update, then try again.",
    damaged: "This backup is damaged and can't be opened.",
  } as const;

  let input = $state<HTMLInputElement>();
  let busy = $state<"saving" | "opening" | null>(null);
  let message = $state("");
  let problem = $state("");
  /** A backup with Stories already here, waiting for "replace or keep both". */
  let asking = $state<{ backup: OpenedBackup; here: number } | null>(null);

  const count = (n: number, one: string, many: string) =>
    `${n} ${n === 1 ? one : many}`;

  async function save() {
    busy = "saving";
    message = problem = "";
    try {
      await downloadAccountBackup();
    } catch {
      problem =
        "The backup couldn't be made. Check the internet connection (symbols are fetched to draw them) and try again.";
    } finally {
      busy = null;
    }
  }

  async function open(file: File) {
    busy = "opening";
    message = problem = "";
    try {
      const result = await openAccountBackup(file);
      if (!result.ok) {
        problem = PROBLEMS[result.problem];
        return;
      }
      const here = app.alreadyHere(result.backup.stories);
      if (here > 0) asking = { backup: result.backup, here };
      else await add(result.backup, "keep-both");
    } catch {
      problem = "The file couldn't be read. Try choosing it again.";
    } finally {
      busy = null;
    }
  }

  async function add(backup: OpenedBackup, choice: "replace" | "keep-both") {
    asking = null;
    const result = await addAccountBackup(backup, choice);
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
    if (parts.length) message = `Done: ${parts.join(", ")}.`;
    else if (!notes.length)
      message = "Done. Everything in the backup was already here.";
    else message = "";
    problem = notes.join(" ");
  }

  const button =
    "inline-flex min-h-11 items-center gap-2 rounded-full px-4 font-semibold disabled:opacity-60";
</script>

<div class="flex flex-col gap-3 py-4">
  <div>
    <h3 class="font-semibold">Back up everything</h3>
    <p class="text-sm text-slate-600">
      One file with every story (each one a PDF you can also open on its own),
      your favorites and your photos. Open it here, or in another browser, to
      bring everything back.
    </p>
  </div>
  <div class="flex flex-wrap gap-2">
    <button
      type="button"
      class="{button} bg-accent text-white active:bg-accent-dark"
      disabled={busy !== null || app.stories.length === 0}
      onclick={save}
    >
      <Icon name="download" class="size-5" />
      {busy === "saving" ? "Making the backup…" : "Back up everything"}
    </button>
    <button
      type="button"
      class="{button} border-2 border-slate-300 text-slate-700 hover:bg-slate-50"
      disabled={busy !== null}
      onclick={() => input?.click()}
    >
      <Icon name="upload" class="size-5" />
      {busy === "opening" ? "Opening…" : "Open a backup"}
    </button>
    <input
      bind:this={input}
      type="file"
      accept=".zip,application/zip"
      class="hidden"
      onchange={(event) => {
        const file = event.currentTarget.files?.[0];
        event.currentTarget.value = "";
        if (file) void open(file);
      }}
    />
  </div>
  {#if message}
    <p class="text-sm font-semibold text-green-800" role="status">{message}</p>
  {/if}
  {#if problem}
    <p class="text-sm font-semibold text-red-700" role="alert">{problem}</p>
  {/if}
</div>

{#if asking}
  {@const { backup, here } = asking}
  <Modal
    title="Some stories are already here"
    size="small"
    onclose={() => (asking = null)}
  >
    <div class="flex flex-col gap-3 p-5">
      <p>
        {here === 1
          ? "1 of these stories is already here."
          : `${here} of these stories are already here.`}
        Replace {here === 1 ? "it" : "them"} with the {here === 1
          ? "one"
          : "ones"} in the backup, or keep both?
      </p>
      <p class="text-sm text-slate-600">
        Keeping both adds the backup's {here === 1 ? "copy" : "copies"} with “(copy)”
        after the title.
      </p>
    </div>
    {#snippet footer()}
      <div class="flex flex-wrap justify-end gap-2 p-4">
        <button
          type="button"
          class="{button} text-slate-700 hover:bg-slate-100"
          onclick={() => (asking = null)}>Cancel</button
        >
        <button
          type="button"
          class="{button} border-2 border-slate-300 text-slate-700 hover:bg-slate-50"
          onclick={() => add(backup, "keep-both")}>Keep both</button
        >
        <button
          type="button"
          class="{button} bg-accent text-white active:bg-accent-dark"
          onclick={() => add(backup, "replace")}>Replace</button
        >
      </div>
    {/snippet}
  </Modal>
{/if}
