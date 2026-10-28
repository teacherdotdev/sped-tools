<!--
  The reinforcer card: a white card on the right of the main row. Before a reinforcer
  is chosen it shows a dashed "Tap to choose" placeholder. When the board is completed
  a thick gold border fades in on the card's own edge, so the card never changes size.
-->
<script lang="ts">
  import type { SymbolRef } from "#lib/types.ts";
  import Icon from "./Icon.svelte";

  let {
    reinforcer,
    completed,
    outlined = false,
  }: {
    reinforcer: SymbolRef | null;
    completed: boolean;
    /** Draw a thin dark edge, for very light boards (see `whiteNeedsOutline`). */
    outlined?: boolean;
  } = $props();
</script>

<!-- The card's size is set by its container (see the board page). -->
<div
  class="relative flex size-full flex-col items-center justify-center rounded-[clamp(1rem,3vmin,2rem)] bg-white p-[clamp(0.75rem,3vmin,1.75rem)] shadow-lg {outlined
    ? 'ring-2 ring-slate-900/45 ring-inset'
    : ''}"
>
  {#if reinforcer}
    <!-- Placeholder until symbols arrive: shows the reinforcer's word. -->
    <span
      class="text-center text-[clamp(1.5rem,6vmin,3.5rem)] leading-tight font-bold break-words text-slate-900"
    >
      {reinforcer.label}
    </span>
  {:else}
    <div
      class="flex size-full flex-col items-center justify-center gap-2 rounded-[clamp(0.5rem,2vmin,1.25rem)] border-[3px] border-dashed border-slate-300 bg-slate-50 text-slate-400"
    >
      <Icon name="plus" class="size-[clamp(2.5rem,10vmin,6rem)]" />
      <span class="text-[clamp(1rem,2.5vmin,1.5rem)] font-semibold">
        Tap to choose
      </span>
    </div>
  {/if}

  <span
    class="pointer-events-none absolute inset-0 rounded-[inherit] border-[clamp(0.5rem,1.6vmin,1rem)] border-gold transition-opacity duration-500 ease-out motion-reduce:transition-none {completed
      ? 'opacity-100'
      : 'opacity-0'}"
    aria-hidden="true"
  ></span>
</div>
