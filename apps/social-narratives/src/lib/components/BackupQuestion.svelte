<!-- Asked when an opened backup has Stories that are already here: replace or keep both. -->
<script lang="ts">
  import Modal from "@sped-tools/shared/components/Modal.svelte";
  import type { BackupFlow } from "#lib/backup/backupFlow.svelte.ts";

  let { flow }: { flow: BackupFlow } = $props();

  const button =
    "inline-flex min-h-11 items-center gap-2 rounded-full px-4 font-semibold disabled:opacity-60";
</script>

{#if flow.asking}
  {@const { backup, here } = flow.asking}
  <Modal
    title="Some stories are already here"
    size="small"
    onclose={() => (flow.asking = null)}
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
          onclick={() => (flow.asking = null)}>Cancel</button
        >
        <button
          type="button"
          class="{button} border-2 border-slate-300 text-slate-700 hover:bg-slate-50"
          onclick={() => flow.add(backup, "keep-both")}>Keep both</button
        >
        <button
          type="button"
          class="{button} bg-accent text-white active:bg-accent-dark"
          onclick={() => flow.add(backup, "replace")}>Replace</button
        >
      </div>
    {/snippet}
  </Modal>
{/if}
