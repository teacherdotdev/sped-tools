<!--
  Every saved choice board, by name, each with its color and a strip of its first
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
  import { app, layoutSize } from "#lib/state.svelte.ts";
  import type { Board } from "#lib/types.ts";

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
    oncopy: (board: Board) => void;
    onrename: (board: Board) => void;
    ondelete: (board: Board) => void;
    onclose: () => void;
  } = $props();

  // First time here: say these are kept only on this device.
  onMount(showStorageNotice);

  const PREVIEW = 6;

  const icon =
    "inline-flex size-11 shrink-0 items-center justify-center rounded-full text-slate-600 hover:bg-slate-100 active:bg-slate-200 disabled:opacity-40 disabled:hover:bg-transparent";
</script>

<Modal title="Choice boards" {onclose}>
  <ul class="flex flex-col gap-2 overflow-y-auto p-3 sm:p-4">
    {#each app.sorted as board (board.id)}
      {@const current = board.id === app.current.id}
      {@const pictures = board.choices
        .slice(0, layoutSize(board.layout))
        .filter((c) => c !== null)}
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
          onclick={() => onopen(board.id)}
        >
          <span
            class="size-8 shrink-0 rounded-full border-2 border-black/15"
            style:background-color={boardColorSwatch(board.boardColor).hex}
            aria-hidden="true"
          ></span>
          <span class="flex min-w-0 flex-1 flex-col gap-1">
            <span class="truncate text-lg font-bold">{board.name}</span>
            <span class="flex items-center gap-1" aria-hidden="true">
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
                <span class="text-sm font-semibold text-slate-500">
                  +{pictures.length - PREVIEW}
                </span>
              {/if}
            </span>
            <span class="sr-only">
              {board.layout.replace("x", " by ")}{current
                ? ", showing now"
                : ""}
            </span>
          </span>
        </button>
        <button
          type="button"
          class={icon}
          aria-label="Copy {board.name}"
          title="Copy"
          disabled={!app.canAddBoard}
          onclick={() => oncopy(board)}
        >
          <Icon name="copy" class="size-5" />
        </button>
        <button
          type="button"
          class={icon}
          aria-label="Rename {board.name}"
          title="Rename"
          onclick={() => onrename(board)}
        >
          <Icon name="pencil" class="size-5" />
        </button>
        <button
          type="button"
          class={icon}
          aria-label="Delete {board.name}"
          title="Delete"
          onclick={() => ondelete(board)}
        >
          <Icon name="trash" class="size-5" />
        </button>
      </li>
    {/each}
  </ul>

  {#snippet footer()}
    <div class="flex items-center justify-between gap-3">
      <p class="text-sm text-slate-600">
        Copy a student's board to start another, then change what's different.
      </p>
      <button
        type="button"
        class="inline-flex min-h-12 shrink-0 items-center gap-2 rounded-full bg-accent px-5 font-semibold text-white active:bg-accent-dark disabled:opacity-40"
        disabled={!app.canAddBoard}
        onclick={onnew}
      >
        <Icon name="plus" class="size-5" />
        New board
      </button>
    </div>
  {/snippet}
</Modal>
