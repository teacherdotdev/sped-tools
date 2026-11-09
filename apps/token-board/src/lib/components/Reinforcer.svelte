<!--
  The reinforcer card: a white card on the right of the main row. Tapping it opens the
  symbol picker. Before a reinforcer is chosen it shows a dashed "Tap to choose"
  placeholder; after, the symbol with its word underneath (no word when it's empty).
  A small pencil next to the word turns the word into a text box right there (the
  pencil is on its own when there's no word). Enter or tapping away saves; Escape
  cancels. When the board is completed a thick gold border fades in on the card's own edge, so the card
  never changes size.
  In high contrast (`lineArt`, with the `hc:` styles) the card turns black with a white
  edge, so the bright line art stands out on any board color, including black.
-->
<script lang="ts">
  import { tick } from "svelte";
  import { MAX_LABEL_LENGTH, type SymbolRef } from "#lib/types.ts";
  import Icon from "@sped-tools/shared/components/Icon.svelte";
  import SymbolImage from "@sped-tools/shared/components/SymbolImage.svelte";

  let {
    reinforcer,
    completed,
    outlined = false,
    lineArt = false,
    onpick,
    onsaveword,
  }: {
    reinforcer: SymbolRef | null;
    completed: boolean;
    /** Draw a thin dark edge, for very light boards (see `whiteNeedsOutline`). */
    outlined?: boolean;
    /** Draw pictograms as bright line art (high contrast). */
    lineArt?: boolean;
    /** Open the symbol picker. */
    onpick: () => void;
    /** Save a new word under the reinforcer (only offered once there is one). */
    onsaveword: (word: string) => void;
  } = $props();

  let editing = $state(false);
  let draft = $state("");
  let input = $state<HTMLInputElement>();
  let pencil = $state<HTMLButtonElement>();
  /** Set when a tap on the card ends editing, so that tap doesn't also open the picker. */
  let tapEndedEditing = false;

  $effect(() => {
    input?.focus();
    input?.select();
  });

  function startEditing() {
    draft = reinforcer?.label ?? "";
    editing = true;
  }

  async function stopEditing(save: boolean, refocus = false) {
    if (!editing) return;
    editing = false;
    if (save) onsaveword(draft);
    if (refocus) {
      await tick();
      pencil?.focus();
    }
  }

  function onInputKeydown(event: KeyboardEvent) {
    if (event.key === "Enter") {
      event.preventDefault();
      void stopEditing(true, true);
    } else if (event.key === "Escape") {
      event.preventDefault();
      void stopEditing(false, true);
    }
  }

  function onCardClick() {
    if (tapEndedEditing) {
      tapEndedEditing = false;
      return;
    }
    onpick();
  }
</script>

<!-- The card's size is set by its container (see the board page). A size container,
     so the word scales with the card. -->
<div
  class="@container relative size-full rounded-[clamp(1rem,3vmin,2rem)] bg-white shadow-lg hc:bg-black hc:ring-[clamp(3px,0.6vmin,6px)] hc:ring-white hc:ring-inset {outlined &&
  !lineArt
    ? 'ring-2 ring-slate-900/45 ring-inset'
    : ''}"
>
  <!-- The whole card picks the reinforcer. It sits behind the content, which lets taps
       through, so the pencil next to the word can be its own button. -->
  <button
    type="button"
    class="absolute inset-0 rounded-[inherit] transition active:bg-slate-50 hc:active:bg-neutral-900"
    onpointerdown={() => (tapEndedEditing = editing)}
    onclick={onCardClick}
    aria-haspopup="dialog"
    aria-label={reinforcer
      ? `${reinforcer.label || "Reinforcer"}. Change the reinforcer`
      : "Choose a reinforcer"}
  ></button>

  <div
    class="pointer-events-none relative flex size-full flex-col items-center justify-center p-[clamp(0.75rem,3vmin,1.75rem)]"
  >
    {#if reinforcer}
      <span class="relative block min-h-0 w-full flex-1">
        <span class="absolute inset-0 flex items-center justify-center">
          <SymbolImage symbol={reinforcer} {lineArt} />
        </span>
      </span>
      <span
        class="flex w-full shrink-0 items-center justify-center gap-1 pt-[clamp(0.25rem,1vmin,0.5rem)]"
      >
        {#if editing}
          <input
            bind:this={input}
            bind:value={draft}
            type="text"
            maxlength={MAX_LABEL_LENGTH}
            autocomplete="off"
            autocapitalize="off"
            enterkeyhint="done"
            placeholder="Type a word"
            aria-label="Word under the reinforcer"
            class="pointer-events-auto w-full min-w-0 rounded-lg bg-slate-100 text-center text-[clamp(1.25rem,10cqw,3.5rem)] leading-tight font-bold text-slate-900 outline-none placeholder:font-semibold placeholder:text-slate-400 focus:ring-2 focus:ring-accent hc:bg-neutral-900 hc:text-white hc:placeholder:text-neutral-500"
            onkeydown={onInputKeydown}
            onblur={() => stopEditing(true)}
          />
        {:else}
          {#if reinforcer.label}
            <span
              class="line-clamp-2 min-w-0 text-center text-[clamp(1.25rem,10cqw,3.5rem)] leading-tight font-bold break-words text-slate-900 hc:text-white"
              aria-hidden="true"
            >
              {reinforcer.label}
            </span>
          {/if}
          <!-- Small and pale, so it reads as a teacher control rather than part of the picture. -->
          <button
            bind:this={pencil}
            type="button"
            class="pointer-events-auto inline-flex size-11 shrink-0 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 active:bg-slate-200 hc:text-neutral-400 hc:hover:bg-neutral-800 hc:hover:text-neutral-200 hc:active:bg-neutral-700"
            onclick={startEditing}
            aria-label="Edit the word under the reinforcer"
            title="Edit word"
          >
            <Icon name="pencil" class="size-5" />
          </button>
        {/if}
      </span>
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
  </div>

  <span
    class="pointer-events-none absolute inset-0 rounded-[inherit] border-[clamp(0.5rem,1.6vmin,1rem)] border-gold transition-opacity duration-500 ease-out motion-reduce:transition-none {completed
      ? 'opacity-100'
      : 'opacity-0'}"
    aria-hidden="true"
  ></span>
</div>
