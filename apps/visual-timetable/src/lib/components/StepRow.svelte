<!--
  One step of the timetable: the picture on the left, its word beside it.
  Tapping a filled step checks it off: the picture grays out and a round green check
  (the same one First / Then uses) sits in its middle, so the student can still see
  what they've done. In edit mode the step instead shows
  an edit button (and up/down arrows, except on phones), and tapping it opens the
  step's sheet. Steps are dragged into a new order by the list (dragToReorder.svelte.ts).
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
    lifted = false,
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
    /** Being dragged to a new place: raised off the page. */
    lifted?: boolean;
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

<div
  class="@container-size flex min-h-0 min-w-0 items-stretch gap-1 rounded-[clamp(0.25rem,0.75vmin,0.5rem)] bg-white ring-1 ring-black/10 transition-shadow hc:bg-black hc:shadow-none hc:ring-2 hc:ring-neutral-400 {lifted
    ? 'shadow-xl'
    : 'shadow-sm'} {editing ? 'touch-callout-none select-none' : ''}"
>
  {#if !symbol}
    <button
      type="button"
      class="m-1.5 flex min-w-0 flex-1 items-center justify-center gap-3 rounded-[clamp(0.125rem,0.4vmin,0.25rem)] border-[3px] border-dashed border-slate-300 bg-slate-50 text-slate-500 transition active:scale-[0.99] active:bg-slate-100 hc:border-neutral-400 hc:bg-black hc:text-neutral-300 hc:active:bg-neutral-900"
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
      class="flex min-w-0 flex-1 items-stretch gap-[clamp(0.5rem,2vmin,1.25rem)] rounded-[clamp(0.25rem,0.75vmin,0.5rem)] p-[clamp(0.25rem,1vmin,0.5rem)] text-left transition active:scale-[0.99]"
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
        class="relative aspect-square h-full shrink-0 overflow-hidden rounded-[clamp(0.125rem,0.4vmin,0.25rem)]"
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
            class="done-check absolute inset-0 flex items-center justify-center"
            aria-hidden="true"
          >
            <span
              class="flex size-3/5 items-center justify-center rounded-full border-[clamp(0.15rem,0.5vmin,0.35rem)] border-white bg-done-green text-white shadow-lg"
            >
              <Icon name="check" class="size-3/4 [stroke-width:3]" />
            </span>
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
    <div class="flex shrink-0 items-center gap-1.5 pr-2" data-no-drag>
      <button
        type="button"
        class="{arrow} phone:hidden"
        disabled={index === 0}
        aria-label="Move {name} up"
        onclick={() => onmove(-1)}
      >
        <Icon name="up" class="size-6" />
      </button>
      <button
        type="button"
        class="{arrow} phone:hidden"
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
</div>

<style>
  .touch-callout-none {
    -webkit-touch-callout: none;
  }

  .done-check {
    animation: pop 180ms ease-out;
  }

  @keyframes pop {
    from {
      opacity: 0;
      transform: scale(0.85);
    }
    to {
      opacity: 1;
      transform: scale(1);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .done-check {
      animation: none;
    }
  }
</style>
