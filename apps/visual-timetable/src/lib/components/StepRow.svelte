<!--
  One step of the timetable: the picture on the left, its word beside it.
  Tapping a filled step checks it off: like the paper checkmark Meghan folds down,
  the picture grays out and a green flap with a check covers its lower half, so the
  student can still see what they've done. In edit mode the step instead shows
  up/down arrows and an edit button, and tapping it opens the step's sheet.
-->
<script lang="ts">
  import Icon from "@sped-tools/shared/components/Icon.svelte";
  import SymbolImage from "@sped-tools/shared/components/SymbolImage.svelte";
  import type { Step } from "#lib/types.ts";

  let {
    step,
    index,
    count,
    editing,
    lineArt = false,
    onpick,
    onedit,
    ontoggle,
    onmove,
  }: {
    step: Step;
    /** Position on the timetable, 0 = top. */
    index: number;
    /** How many steps the timetable has. */
    count: number;
    editing: boolean;
    /** High contrast: pictograms as bright line art (the `hc:` styles do the rest). */
    lineArt?: boolean;
    /** Choose a picture for an empty step. */
    onpick: () => void;
    /** Open the step's sheet (every tap does, in edit mode). */
    onedit: () => void;
    ontoggle: () => void;
    onmove: (by: -1 | 1) => void;
  } = $props();

  const symbol = $derived(step.symbol);
  const label = $derived(symbol?.label ?? "");
  const name = $derived(label || `Step ${index + 1}`);

  const arrow =
    "inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-700 transition active:bg-slate-200 disabled:opacity-30 hc:bg-neutral-800 hc:text-neutral-100 hc:active:bg-neutral-700";
</script>

<li
  class="@container-size flex min-h-0 min-w-0 items-stretch gap-1 rounded-[clamp(0.75rem,2vmin,1.5rem)] bg-white shadow-sm ring-1 ring-black/10 hc:bg-black hc:shadow-none hc:ring-2 hc:ring-neutral-400"
>
  {#if !symbol}
    <button
      type="button"
      class="m-1.5 flex min-w-0 flex-1 items-center justify-center gap-3 rounded-[clamp(0.5rem,1.5vmin,1rem)] border-[3px] border-dashed border-slate-300 bg-slate-50 text-slate-500 transition active:scale-[0.99] active:bg-slate-100 hc:border-neutral-400 hc:bg-black hc:text-neutral-300 hc:active:bg-neutral-900"
      onclick={editing ? onedit : onpick}
    >
      <Icon name="plus" class="size-8 shrink-0" />
      <span class="text-lg font-semibold">
        <span class="sr-only">Step {index + 1}: </span>Tap to choose
      </span>
    </button>
  {:else}
    <button
      type="button"
      class="flex min-w-0 flex-1 items-stretch gap-[clamp(0.5rem,2vmin,1.25rem)] rounded-[clamp(0.75rem,2vmin,1.5rem)] p-[clamp(0.25rem,1vmin,0.5rem)] text-left transition active:scale-[0.99]"
      onclick={editing ? onedit : ontoggle}
      aria-pressed={editing ? undefined : step.done}
      aria-label={editing
        ? `Edit step ${index + 1}: ${name}`
        : step.done
          ? `${name}: done. Tap to mark not done.`
          : `${name}. Tap to mark done.`}
    >
      <!-- The picture: a square as tall as the step. -->
      <span
        class="relative aspect-square h-full shrink-0 overflow-hidden rounded-[clamp(0.5rem,1.5vmin,1rem)]"
      >
        <span
          class="absolute inset-0 flex items-center justify-center p-[6%] transition {step.done
            ? 'opacity-40 grayscale'
            : ''}"
        >
          <SymbolImage {symbol} size={300} {lineArt} />
        </span>
        {#if step.done}
          <span
            class="done-flap absolute inset-x-0 bottom-0 flex h-1/2 items-center justify-center border-t-4 border-white/70 bg-done-green text-white hc:border-white"
            aria-hidden="true"
          >
            <Icon name="check" class="h-4/5 [stroke-width:3.5]" />
          </span>
        {/if}
      </span>
      <span
        class="flex min-w-0 flex-1 items-center text-[clamp(1.125rem,min(40cqh,8cqw),3rem)] leading-tight font-bold break-words transition {step.done
          ? 'text-slate-400 hc:text-neutral-500'
          : 'text-slate-900 hc:text-white'}"
      >
        {label}
      </span>
    </button>
  {/if}

  {#if editing}
    <!-- Teacher controls: reorder, and open the step's sheet. -->
    <div class="flex shrink-0 items-center gap-1.5 pr-2">
      <button
        type="button"
        class={arrow}
        disabled={index === 0}
        aria-label="Move {name} up"
        onclick={() => onmove(-1)}
      >
        <Icon name="up" class="size-6" />
      </button>
      <button
        type="button"
        class={arrow}
        disabled={index === count - 1}
        aria-label="Move {name} down"
        onclick={() => onmove(1)}
      >
        <Icon name="down" class="size-6" />
      </button>
      <button
        type="button"
        class="{arrow} @max-[22rem]:hidden"
        aria-label="Edit step {index + 1}: {name}"
        onclick={onedit}
      >
        <Icon name="pencil" class="size-5" />
      </button>
    </div>
  {/if}
</li>

<style>
  .done-flap {
    transform-origin: top;
    animation: fold 200ms ease-out;
  }

  @keyframes fold {
    from {
      transform: scaleY(0);
    }
    to {
      transform: scaleY(1);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .done-flap {
      animation: none;
    }
  }
</style>
