<!--
  One spot on the choice board: a picture with its word underneath. When a student
  taps it, it lights up (a bright ring and a little bounce) while the others fade back,
  so the student sees their choice was understood. In edit mode a pencil sits beside the
  word, tapping the spot opens its sheet, and the board drags spots into a new order
  (DragToReorder from the shared package).

  An empty spot always shows "Tap to choose", in or out of edit mode.
-->
<script lang="ts">
  import Icon from "@sped-tools/shared/components/Icon.svelte";
  import SymbolImage from "@sped-tools/shared/components/SymbolImage.svelte";
  import type { SymbolRef } from "#lib/types.ts";

  let {
    symbol,
    index,
    editing,
    lifted = false,
    chosen,
    taps = 0,
    dimmed,
    lineArt = false,
    onchoose,
    onpick,
    onedit,
  }: {
    symbol: SymbolRef | null;
    /** Position in reading order, 0 = first. */
    index: number;
    editing: boolean;
    /** Being dragged to a new spot: raised off the board. */
    lifted?: boolean;
    /** The student's choice: lit up. */
    chosen: boolean;
    /** Counts every choice, so choosing this picture again replays its light-up. */
    taps?: number;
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
  } = $props();

  const label = $derived(symbol?.label ?? "");
  const name = $derived(label || `Choice ${index + 1}`);

  let tile = $state<HTMLDivElement>();

  // Choosing the same picture again replays the light-up. The tile is never rebuilt
  // for it, so the button keeps focus for students using a switch or keyboard.
  $effect(() => {
    void taps;
    if (!chosen || !tile || typeof tile.getAnimations !== "function") return;
    for (const animation of tile.getAnimations()) {
      if ("animationName" in animation) {
        animation.currentTime = 0;
        animation.play();
      }
    }
  });
</script>

{#if !symbol}
  <button
    type="button"
    data-no-drag
    class="flex min-h-0 min-w-0 flex-col items-center justify-center gap-2 rounded-[clamp(0.75rem,2.5vmin,1.75rem)] border-[3px] border-dashed border-slate-300 bg-white/70 text-slate-500 transition active:scale-[0.98] active:bg-slate-100 hc:border-neutral-400 hc:bg-black hc:text-neutral-300 hc:active:bg-neutral-900"
    onclick={onpick}
  >
    <Icon name="plus" class="size-10" />
    <span class="text-lg font-semibold">
      <span class="sr-only">Choice {index + 1}: </span>Tap to choose
    </span>
  </button>
{:else}
  <div
    bind:this={tile}
    class="tile @container-size relative flex min-h-0 min-w-0 flex-col rounded-[clamp(0.75rem,2.5vmin,1.75rem)] bg-white shadow-sm ring-1 ring-black/10 transition duration-300 hc:bg-black hc:shadow-none hc:ring-2 hc:ring-neutral-400"
    class:chosen
    class:dimmed
    class:lifted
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
      {#if label || editing}
        <span
          class="flex w-full shrink-0 items-center justify-center gap-[0.3em] text-[clamp(1rem,min(12cqh,9cqw),3rem)] leading-tight font-bold text-slate-900 hc:text-white"
        >
          {#if label}<span class="truncate">{label}</span>{/if}
          {#if editing}
            <Icon
              name="pencil"
              class="size-[0.75em] shrink-0 text-slate-500 hc:text-neutral-300"
            />
          {/if}
        </span>
      {/if}
    </button>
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

  .tile.lifted {
    box-shadow: 0 12px 32px rgb(0 0 0 / 0.3);
    transform: scale(1.04);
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

    .tile.lifted {
      box-shadow: 0 12px 32px rgb(0 0 0 / 0.3);
      transform: scale(1.04);
    }

    .tile.dimmed {
      transform: none;
    }
  }
</style>
