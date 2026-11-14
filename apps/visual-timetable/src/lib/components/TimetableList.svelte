<!--
  Every saved timetable, by name, each with its color and a strip of its first
  pictures so the right one is quick to spot. Tap one to show it; copy, rename or
  delete it from its row; or start a new one.
-->
<script lang="ts">
  import { boardColorSwatch } from "@sped-tools/shared/colors/boardColors.ts";
  import Icon from "@sped-tools/shared/components/Icon.svelte";
  import Modal from "@sped-tools/shared/components/Modal.svelte";
  import SymbolImage from "@sped-tools/shared/components/SymbolImage.svelte";
  import { showStorageNotice } from "@sped-tools/shared/storageNotice.svelte.ts";
  import { onMount } from "svelte";
  import { app } from "#lib/state.svelte.ts";
  import type { Timetable } from "#lib/types.ts";

  let {
    onopen,
    onnew,
    oncopy,
    onrename,
    ondelete,
    onclose,
  }: {
    onopen: (id: string) => void;
    onnew: () => void;
    oncopy: (timetable: Timetable) => void;
    onrename: (timetable: Timetable) => void;
    ondelete: (timetable: Timetable) => void;
    onclose: () => void;
  } = $props();

  // First time here: say these are kept only on this device.
  onMount(showStorageNotice);

  const PREVIEW = 6;

  const icon =
    "inline-flex size-11 shrink-0 items-center justify-center rounded-full text-slate-600 hover:bg-slate-100 active:bg-slate-200 disabled:opacity-40 disabled:hover:bg-transparent";
</script>

<Modal title="Timetables" {onclose}>
  <ul class="flex flex-col gap-2 overflow-y-auto p-3 sm:p-4">
    {#each app.sorted as timetable (timetable.id)}
      {@const current = timetable.id === app.current.id}
      {@const pictures = timetable.steps.flatMap((s) =>
        s.symbol ? [s.symbol] : [],
      )}
      <li
        class="flex items-center gap-1 rounded-2xl pr-1 ring-1 {current
          ? 'bg-pink-50 ring-2 ring-accent'
          : 'bg-white ring-slate-200'}"
      >
        <button
          type="button"
          class="flex min-h-16 min-w-0 flex-1 items-center gap-3 rounded-2xl py-2 pl-3 text-left"
          aria-current={current ? "true" : undefined}
          data-autofocus={current ? "" : undefined}
          onclick={() => onopen(timetable.id)}
        >
          <span
            class="size-8 shrink-0 rounded-full border-2 border-black/15"
            style:background-color={boardColorSwatch(timetable.boardColor).hex}
            aria-hidden="true"
          ></span>
          <span class="flex min-w-0 flex-1 flex-col gap-1">
            <span class="truncate text-lg font-bold">{timetable.name}</span>
            <!-- One row of whole pictures: any that don't fit (and then the count)
                 wrap onto a hidden second line, so none run under the buttons. -->
            <span
              class="flex h-8 flex-wrap items-center gap-1 overflow-hidden"
              aria-hidden="true"
            >
              {#each pictures.slice(0, PREVIEW) as symbol, i (i)}
                <span class="size-8 shrink-0">
                  <SymbolImage
                    {symbol}
                    size={300}
                    lineArt={app.settings.highContrast}
                  />
                </span>
              {/each}
              {#if pictures.length > PREVIEW}
                <span
                  class="flex h-8 items-center text-sm font-semibold text-slate-500"
                >
                  +{pictures.length - PREVIEW}
                </span>
              {/if}
            </span>
            <span class="sr-only">
              {timetable.steps.length} steps{current ? ", showing now" : ""}
            </span>
          </span>
        </button>
        <button
          type="button"
          class={icon}
          aria-label="Copy {timetable.name}"
          title="Copy"
          disabled={!app.canAddTimetable}
          onclick={() => oncopy(timetable)}
        >
          <Icon name="copy" class="size-5" />
        </button>
        <button
          type="button"
          class={icon}
          aria-label="Rename {timetable.name}"
          title="Rename"
          onclick={() => onrename(timetable)}
        >
          <Icon name="pencil" class="size-5" />
        </button>
        <button
          type="button"
          class={icon}
          aria-label="Delete {timetable.name}"
          title="Delete"
          onclick={() => ondelete(timetable)}
        >
          <Icon name="trash" class="size-5" />
        </button>
      </li>
    {/each}
  </ul>

  {#snippet footer()}
    <div class="flex items-center justify-end gap-3">
      <button
        type="button"
        class="inline-flex min-h-12 shrink-0 items-center gap-2 rounded-full bg-accent px-5 font-semibold text-white active:bg-accent-dark disabled:opacity-40"
        disabled={!app.canAddTimetable}
        onclick={onnew}
      >
        <Icon name="plus" class="size-5" />
        New timetable
      </button>
    </div>
  {/snippet}
</Modal>
