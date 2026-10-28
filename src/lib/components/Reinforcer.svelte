<!--
  The reinforcer card: a white card on the right of the main row. Tapping it opens the
  symbol picker. Before a reinforcer is chosen it shows a dashed "Tap to choose"
  placeholder; after, the symbol with its word underneath (no word when it's empty).
  A small pencil in the top corner edits the word. When the board is completed a thick
  gold border fades in on the card's own edge, so the card never changes size.
  In high contrast (`lineArt`, with the `hc:` styles) the card turns black with a white
  edge, so the bright line art stands out on any board color, including black.
-->
<script lang="ts">
  import type { SymbolRef } from "#lib/types.ts";
  import Icon from "./Icon.svelte";
  import SymbolImage from "./SymbolImage.svelte";

  let {
    reinforcer,
    completed,
    outlined = false,
    lineArt = false,
    onpick,
    oneditword,
  }: {
    reinforcer: SymbolRef | null;
    completed: boolean;
    /** Draw a thin dark edge, for very light boards (see `whiteNeedsOutline`). */
    outlined?: boolean;
    /** Draw pictograms as bright line art (high contrast). */
    lineArt?: boolean;
    /** Open the symbol picker. */
    onpick: () => void;
    /** Open the word editor (only offered once there is a reinforcer). */
    oneditword: () => void;
  } = $props();

  /** Inside the gold border, so the pencil never sits on it. */
  const border = "clamp(0.5rem,1.6vmin,1rem)";
</script>

<!-- The card's size is set by its container (see the board page). A size container,
     so the word scales with the card. -->
<div
  class="@container relative size-full rounded-[clamp(1rem,3vmin,2rem)] bg-white shadow-lg hc:bg-black hc:ring-[clamp(3px,0.6vmin,6px)] hc:ring-white hc:ring-inset {outlined &&
  !lineArt
    ? 'ring-2 ring-slate-900/45 ring-inset'
    : ''}"
>
  <button
    type="button"
    class="flex size-full flex-col items-center justify-center rounded-[inherit] p-[clamp(0.75rem,3vmin,1.75rem)] transition active:bg-slate-50 hc:active:bg-neutral-900"
    onclick={onpick}
    aria-haspopup="dialog"
    aria-label={reinforcer
      ? `${reinforcer.label || "Reinforcer"}. Change the reinforcer`
      : "Choose a reinforcer"}
  >
    {#if reinforcer}
      <span class="relative block min-h-0 w-full flex-1">
        <span class="absolute inset-0 flex items-center justify-center">
          <SymbolImage symbol={reinforcer} {lineArt} />
        </span>
      </span>
      {#if reinforcer.label}
        <span
          class="line-clamp-2 block w-full shrink-0 pt-[clamp(0.25rem,1vmin,0.5rem)] text-center text-[clamp(1.25rem,10cqw,3.5rem)] leading-tight font-bold break-words text-slate-900 hc:text-white"
        >
          {reinforcer.label}
        </span>
      {/if}
    {:else}
      <span
        class="flex size-full flex-col items-center justify-center gap-2 rounded-[clamp(0.5rem,2vmin,1.25rem)] border-[3px] border-dashed border-slate-300 bg-slate-50 text-slate-400 hc:border-neutral-400 hc:bg-black hc:text-neutral-300"
      >
        <Icon name="plus" class="size-[clamp(2.5rem,10vmin,6rem)]" />
        <span class="text-[clamp(1rem,2.5vmin,1.5rem)] font-semibold">
          Tap to choose
        </span>
      </span>
    {/if}
  </button>

  {#if reinforcer}
    <!-- Small and pale, so it reads as a teacher control rather than part of the picture. -->
    <button
      type="button"
      class="absolute inline-flex size-11 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 active:bg-slate-200 hc:text-neutral-400 hc:hover:bg-neutral-800 hc:hover:text-neutral-200 hc:active:bg-neutral-700"
      style:top="calc({border} + 0.125rem)"
      style:right="calc({border} + 0.125rem)"
      onclick={oneditword}
      aria-haspopup="dialog"
      aria-label="Edit the word under the reinforcer"
      title="Edit word"
    >
      <Icon name="pencil" class="size-5" />
    </button>
  {/if}

  <span
    class="pointer-events-none absolute inset-0 rounded-[inherit] border-[clamp(0.5rem,1.6vmin,1rem)] border-gold transition-opacity duration-500 ease-out motion-reduce:transition-none {completed
      ? 'opacity-100'
      : 'opacity-0'}"
    aria-hidden="true"
  ></span>
</div>
