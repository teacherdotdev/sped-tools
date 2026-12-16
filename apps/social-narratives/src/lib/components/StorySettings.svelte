<!--
  Story Settings: what applies to every Page of one Story, its Background Color and
  Text Size. Opened from the Builder's header; each choice is saved as it's made.
-->
<script lang="ts">
  import BoardColorPicker from "@sped-tools/shared/components/BoardColorPicker.svelte";
  import Modal from "@sped-tools/shared/components/Modal.svelte";
  import { app } from "#lib/state.svelte.ts";
  import type { Story, TextSize } from "#lib/types.ts";
  import Choices from "./Choices.svelte";

  let { story, onclose }: { story: Story; onclose: () => void } = $props();

  const TEXT_SIZE_OPTIONS: { value: TextSize; label: string }[] = [
    { value: "small", label: "Small" },
    { value: "medium", label: "Medium" },
    { value: "large", label: "Large" },
    { value: "xlarge", label: "Extra large" },
  ];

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
    <section class="flex flex-col gap-2">
      <h3 class={heading}>Text size</h3>
      <Choices
        label="Text size"
        class="grid grid-cols-2 gap-1.5"
        options={TEXT_SIZE_OPTIONS}
        value={story.textSize}
        onchange={(size) => app.setTextSize(story.id, size)}
      >
        {#snippet picture(size: TextSize)}
          <span
            class="leading-none font-bold"
            style:font-size={{
              small: "0.8rem",
              medium: "1rem",
              large: "1.25rem",
              xlarge: "1.55rem",
            }[size]}
            aria-hidden="true">Aa</span
          >
        {/snippet}
      </Choices>
      <p class="text-xs text-slate-500">
        The largest the words get. A page with more words makes them smaller to
        fit.
      </p>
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
