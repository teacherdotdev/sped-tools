<!--
  A Background Color control beside the Page: a swatch and its name that opens the
  shared palette. For a Page, the palette also offers going back to the Story's
  color (`onfollow`).
-->
<script lang="ts">
  import BoardColorPicker from "@sped-tools/shared/components/BoardColorPicker.svelte";
  import Modal from "@sped-tools/shared/components/Modal.svelte";
  import {
    boardColorSwatch,
    whiteNeedsOutline,
  } from "@sped-tools/shared/colors/boardColors.ts";
  import type { BoardColor } from "#lib/types.ts";

  let {
    title,
    color,
    note,
    onselect,
    onfollow,
  }: {
    /** The palette's heading, e.g. "Color for this page". */
    title: string;
    color: BoardColor;
    /** Words after the color's name, e.g. "(same as the story)". */
    note?: string;
    onselect: (color: BoardColor) => void;
    /** Offered for a Page that has its own color: follow the Story's again. */
    onfollow?: () => void;
  } = $props();

  let open = $state(false);
  const swatch = $derived(boardColorSwatch(color));
</script>

<button
  type="button"
  class="flex min-h-11 items-center gap-3 rounded-lg border-2 border-slate-200 px-3 py-1.5 text-left text-sm font-semibold text-slate-700 hover:border-slate-300 hover:bg-slate-50"
  aria-label="{title}: {swatch.name}{note ? ` ${note}` : ''}"
  onclick={() => (open = true)}
>
  <span
    class="size-7 shrink-0 rounded-full {whiteNeedsOutline(swatch)
      ? 'ring-1 ring-slate-300'
      : ''}"
    style:background-color={swatch.hex}
  ></span>
  <span class="min-w-0 flex-1">
    {swatch.name}
    {#if note}<span class="font-normal text-slate-500"> {note}</span>{/if}
  </span>
</button>

{#if open}
  <Modal {title} size="small" onclose={() => (open = false)}>
    <div class="flex flex-col items-center gap-4 overflow-y-auto p-5">
      <BoardColorPicker
        selected={color}
        autofocus
        onselect={(choice) => {
          onselect(choice);
          open = false;
        }}
      />
      {#if onfollow}
        <button
          type="button"
          class="min-h-11 rounded-full border-2 border-slate-300 px-4 font-semibold text-slate-700 hover:bg-slate-50"
          onclick={() => {
            onfollow();
            open = false;
          }}>Use the story's color</button
        >
      {/if}
    </div>
  </Modal>
{/if}
