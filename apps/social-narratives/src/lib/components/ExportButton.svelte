<!--
  "Save as PDF" for one Story: makes its Story PDF and downloads it. Shows that it's
  working, and says plainly if it couldn't.
-->
<script lang="ts">
  import Icon from "@sped-tools/shared/components/Icon.svelte";
  import { exportStory } from "#lib/pdf/exportStory.ts";
  import { app } from "#lib/state.svelte.ts";
  import { displayTitle } from "#lib/story.ts";
  import type { Story } from "#lib/types.ts";

  let {
    story,
    compact = false,
    labelClass = "",
    class: className = "",
  }: {
    story: Story;
    /** Just the icon (in the Story List), with the words for screen readers. */
    compact?: boolean;
    /** Classes for the words, e.g. to keep them only for screen readers on a phone. */
    labelClass?: string;
    class?: string;
  } = $props();

  let busy = $state(false);
  let failed = $state(false);

  async function save() {
    if (busy) return;
    busy = true;
    failed = false;
    try {
      await exportStory(story, app.settings);
    } catch (error) {
      console.error(error);
      failed = true;
    } finally {
      busy = false;
    }
  }
</script>

<span class="inline-flex items-center gap-2">
  <button
    type="button"
    class={className}
    aria-label={compact ? `Save ${displayTitle(story)} as a PDF` : undefined}
    title={compact ? "Save as PDF" : undefined}
    aria-busy={busy}
    disabled={busy}
    onclick={save}
  >
    <Icon name="download" class="size-5" />
    {#if !compact}<span class={labelClass}
        >{busy ? "Saving…" : "Save as PDF"}</span
      >{/if}
  </button>
  {#if failed}
    <span role="alert" class="text-sm font-semibold text-red-700">
      Couldn't make the PDF. Check the connection and try again.
    </span>
  {/if}
</span>
