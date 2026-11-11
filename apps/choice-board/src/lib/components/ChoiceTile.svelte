<!--
  One spot on the choice board: a picture with its word underneath. When a student
  taps it, it lights up (a bright ring and a little bounce) while the others fade back,
  so the student sees their choice was understood. In edit mode the spot instead shows
  arrows to move it earlier or later, and tapping it opens its sheet.

  An empty spot shows "Tap to choose" while the teacher sets the board up (edit mode,
  or a board with no pictures yet); otherwise it stays blank, so a student can't open
  the symbol picker by accident.
-->
<script lang="ts">
  import Icon from "@sped-tools/shared/components/Icon.svelte";
  import SymbolImage from "@sped-tools/shared/components/SymbolImage.svelte";
  import type { SymbolRef } from "#lib/types.ts";

  let {
    symbol,
    index,
    count,
    editing,
    setup,
    chosen,
    dimmed,
    lineArt = false,
    onchoose,
    onpick,
    onedit,
    onmove,
  }: {
    symbol: SymbolRef | null;
    /** Position in reading order, 0 = first. */
    index: number;
    /** How many spots the layout has. */
    count: number;
    editing: boolean;
    /** Show empty spots as "Tap to choose" even outside edit mode. */
    setup: boolean;
    /** The student's choice: lit up. */
    chosen: boolean;
    /** Another spot was chosen: this one fades back. */
    dimmed: boolean;
    /** High contrast: pictograms as bright line art (the `hc:` styles do the rest). */
    lineArt?: boolean;
    /** A student chose this picture. */
    onchoose: () => void;
    /** Choose a picture for an empty spot. */
    onpick: () => void;
    /** Open the spot's sheet (edit mode). */
    onedit: () => void;
    onmove: (by: -1 | 1) => void;
  } = $props();

  const label = $derived(symbol?.label ?? "");
  const name = $derived(label || `Choice ${index + 1}`);

  const arrow =
    "inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-700 transition active:bg-slate-200 disabled:opacity-30 hc:bg-neutral-800 hc:text-neutral-100 hc:active:bg-neutral-700";
</script>

{#if !symbol}
  {#if editing || setup}
    <button
      type="button"
      class="flex min-h-0 min-w-0 flex-col items-center justify-center gap-2 rounded-[clamp(0.75rem,2.5vmin,1.75rem)] border-[3px] border-dashed border-slate-300 bg-white/70 text-slate-500 transition active:scale-[0.98] active:bg-slate-100 hc:border-neutral-400 hc:bg-black hc:text-neutral-300 hc:active:bg-neutral-900"
      onclick={onpick}
    >
      <Icon name="plus" class="size-10" />
      <span class="text-lg font-semibold">
        <span class="sr-only">Choice {index + 1}: </span>Tap to choose
      </span>
    </button>
  {:else}
    <div aria-hidden="true"></div>
  {/if}
{:else}
  <div
    class="tile @container-size relative flex min-h-0 min-w-0 flex-col rounded-[clamp(0.75rem,2.5vmin,1.75rem)] bg-white shadow-sm ring-1 ring-black/10 transition duration-300 hc:bg-black hc:shadow-none hc:ring-2 hc:ring-neutral-400"
    class:chosen
    class:dimmed
  >
    <button
      type="button"
      class="flex min-h-0 flex-1 flex-col items-center gap-[clamp(0.25rem,1vmin,0.5rem)] rounded-[inherit] p-[clamp(0.375rem,1.5vmin,1rem)] transition active:scale-[0.98]"
      aria-pressed={editing ? undefined : chosen}
      aria-label={editing ? `Edit choice ${index + 1}: ${name}` : name}
      onclick={editing ? onedit : onchoose}
    >
      <span class="flex min-h-0 w-full flex-1 items-center justify-center">
        <span class="aspect-square h-full max-w-full">
          <SymbolImage {symbol} size={500} {lineArt} />
        </span>
      </span>
      {#if label}
        <span
          class="w-full shrink-0 truncate text-center text-[clamp(1rem,min(12cqh,9cqw),3rem)] leading-tight font-bold text-slate-900 hc:text-white"
        >
          {label}
        </span>
      {/if}
    </button>

    {#if editing}
      <!-- Teacher controls: move earlier or later in reading order, or edit. -->
      <div
        class="flex shrink-0 items-center justify-center gap-1.5 px-2 pb-2 @max-[9rem]:hidden"
      >
        <button
          type="button"
          class={arrow}
          disabled={index === 0}
          aria-label="Move {name} earlier"
          onclick={() => onmove(-1)}
        >
          <Icon name="back" class="size-6" />
        </button>
        <button
          type="button"
          class={arrow}
          aria-label="Edit choice {index + 1}: {name}"
          onclick={onedit}
        >
          <Icon name="pencil" class="size-5" />
        </button>
        <button
          type="button"
          class={arrow}
          disabled={index === count - 1}
          aria-label="Move {name} later"
          onclick={() => onmove(1)}
        >
          <Icon name="back" class="size-6 rotate-180" />
        </button>
      </div>
    {/if}
  </div>
{/if}

<style>
  .tile.chosen {
    z-index: 1;
    box-shadow:
      0 0 0 clamp(6px, 1.2vmin, 12px) #fbbf24,
      0 0 clamp(24px, 6vmin, 64px) clamp(6px, 2vmin, 20px)
        rgb(251 191 36 / 0.75);
    animation: light-up 600ms ease-out;
  }

  /* High contrast: the ring in the board's bright yellow on black. */
  :global([data-contrast="high"]) .tile.chosen {
    box-shadow:
      0 0 0 clamp(6px, 1.2vmin, 12px) var(--color-hc-bright),
      0 0 clamp(24px, 6vmin, 64px) clamp(6px, 2vmin, 20px) rgb(253 224 71 / 0.6);
  }

  .tile.dimmed {
    opacity: 0.3;
    transform: scale(0.94);
  }

  @keyframes light-up {
    0% {
      transform: scale(1);
    }
    35% {
      transform: scale(1.07);
    }
    100% {
      transform: scale(1);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .tile.chosen {
      animation: none;
    }

    .tile.dimmed {
      transform: none;
    }
  }
</style>
