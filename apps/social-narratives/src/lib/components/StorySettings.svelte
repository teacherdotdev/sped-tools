<!--
  Story Settings: what applies to every Page of one Story, its Background Color.
  Opened from the Builder's header; each choice is saved
  as it's made.
-->
<script lang="ts">
  import BoardColorPicker from "@sped-tools/shared/components/BoardColorPicker.svelte";
  import Modal from "@sped-tools/shared/components/Modal.svelte";
  import { app } from "#lib/state.svelte.ts";
  import type { Story } from "#lib/types.ts";

  let { story, onclose }: { story: Story; onclose: () => void } = $props();

  const heading = "text-sm font-bold tracking-wide text-slate-500 uppercase";
</script>

<Modal title="Story settings" size="small" {onclose}>
  <div class="flex flex-col gap-6 overflow-y-auto p-5">
    <section class="flex flex-col gap-2">
      <h3 class={heading}>Background color</h3>
      <BoardColorPicker
        selected={story.background}
        size="small"
        onselect={(color) => app.setBackground(story.id, color)}
      />
      <p class="text-xs text-slate-500">
        For every page, unless a page has its own color.
      </p>
      {#if app.settings.highContrast}
        <p class="text-xs text-slate-500">
          High contrast is on, so every page shows black and white. Your colors
          come back when it's turned off in Settings.
        </p>
      {/if}
    </section>
  </div>
  {#snippet footer()}
    <div class="flex justify-end">
      <button
        type="button"
        class="min-h-11 rounded-full bg-accent px-6 font-semibold text-white active:bg-accent-dark"
        onclick={onclose}>Done</button
      >
    </div>
  {/snippet}
</Modal>
