<!--
  Settings: the Account Backup. "Back up everything" downloads one .zip with every
  Story as a Story PDF plus the Favorites File. "Open a backup" adds it back, asking
  once, for the whole backup, what to do with Stories that are already here. The
  Story List has the same two in its Backup menu.
-->
<script lang="ts">
  import Icon from "@sped-tools/shared/components/Icon.svelte";
  import { BackupFlow } from "#lib/backup/backupFlow.svelte.ts";
  import { app } from "#lib/state.svelte.ts";
  import BackupQuestion from "./BackupQuestion.svelte";

  const flow = new BackupFlow();
  let input = $state<HTMLInputElement>();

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
      disabled={flow.busy !== null || app.stories.length === 0}
      onclick={() => flow.save()}
    >
      <Icon name="download" class="size-5" />
      {flow.busy === "saving" ? "Making the backup…" : "Back up everything"}
    </button>
    <button
      type="button"
      class="{button} border-2 border-slate-300 text-slate-700 hover:bg-slate-50"
      disabled={flow.busy !== null}
      onclick={() => input?.click()}
    >
      <Icon name="upload" class="size-5" />
      {flow.busy === "opening" ? "Opening…" : "Open a backup"}
    </button>
    <input
      bind:this={input}
      type="file"
      accept=".zip,application/zip"
      class="hidden"
      onchange={(event) => {
        const file = event.currentTarget.files?.[0];
        event.currentTarget.value = "";
        if (file) void flow.open(file);
      }}
    />
  </div>
  {#if flow.message}
    <p class="text-sm font-semibold text-green-800" role="status">
      {flow.message}
    </p>
  {/if}
  {#if flow.problem}
    <p class="text-sm font-semibold text-red-700" role="alert">
      {flow.problem}
    </p>
  {/if}
</div>

<BackupQuestion {flow} />
