<script lang="ts">
  import { resolve } from "$app/paths";
  import {
    BOARD_COLORS,
    boardColorSwatch,
  } from "@sped-tools/shared/colors/boardColors.ts";
  import BoardColorPicker from "@sped-tools/shared/components/BoardColorPicker.svelte";
  import Board from "#lib/components/Board.svelte";
  import BrandMenu from "@sped-tools/shared/components/BrandMenu.svelte";
  import Icon from "@sped-tools/shared/components/Icon.svelte";
  import Modal from "@sped-tools/shared/components/Modal.svelte";
  import LabelEditor from "#lib/components/LabelEditor.svelte";
  import SymbolPicker from "@sped-tools/shared/components/SymbolPicker.svelte";
  import { app, headingFor } from "#lib/state.svelte.ts";
  import type { BoardState, SymbolRef } from "#lib/types.ts";

  /** Index of the step being changed (0 is a real step, so compare with null). */
  let pickerFor = $state<number | null>(null);
  let labelFor = $state<number | null>(null);

  const highContrast = $derived(app.settings.highContrast);
  /** High contrast puts the board on black; its own color comes back after. */
  const color = $derived(
    boardColorSwatch(highContrast ? "black" : app.settings.boardColor),
  );
  const light = $derived(color.text === "light");
  let paletteOpen = $state(false);

  // The crayon colors only: a white slice would read as a gap in the ring.
  const ringColors = BOARD_COLORS.filter(
    (swatch) => swatch.group === "classroom" && swatch.id !== "white",
  ).map((swatch) => swatch.hex);
  const paletteRing = `conic-gradient(${ringColors.join(", ")}, ${ringColors[0]})`;

  // Match the browser's toolbar (where it has one) to the board.
  $effect(() => {
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", color.hex);
  });

  // The logo is mostly lime green, so on light boards its disc is nearly white to
  // keep the mark's shape; on dark boards it darkens the board behind it.
  const logoDisc = $derived(
    light
      ? "bg-black/15 ring-1 ring-white/40 hover:bg-black/30 active:bg-black/30 aria-expanded:bg-black/30"
      : "bg-white/70 ring-1 ring-black/25 hover:bg-white active:bg-white aria-expanded:bg-white",
  );

  const control =
    "inline-flex h-11 items-center rounded-full bg-white text-base font-semibold text-slate-600 shadow-sm ring-1 ring-slate-200 transition active:bg-slate-100 disabled:opacity-40 hc:bg-neutral-800 hc:text-neutral-200 hc:ring-neutral-600 hc:active:bg-neutral-700";

  /** Board as it was before "Clear", offered back for a few seconds. */
  let undoBoard = $state<BoardState | null>(null);
  let undoTimer: ReturnType<typeof setTimeout> | undefined;

  const isEmpty = $derived(app.visibleSlots.every((symbol) => !symbol));
  const labelSymbol = $derived(
    labelFor === null ? null : app.board.slots[labelFor],
  );

  function pick(ref: SymbolRef) {
    if (pickerFor === null) return;
    app.setSlot(pickerFor, ref);
    pickerFor = null;
  }

  function clearBoard() {
    if (isEmpty) return;
    undoBoard = $state.snapshot(app.board);
    app.clearBoard();
    clearTimeout(undoTimer);
    undoTimer = setTimeout(() => (undoBoard = null), 8000);
  }

  function undoClear() {
    if (undoBoard) app.restoreBoard(undoBoard);
    undoBoard = null;
    clearTimeout(undoTimer);
  }

  $effect(() => () => clearTimeout(undoTimer));
</script>

<svelte:head>
  <title>First / Then</title>
</svelte:head>

<main
  class="flex h-screen-safe flex-col gap-[clamp(0.25rem,1.5vmin,0.75rem)] overflow-hidden bg-(--board-color) px-[max(clamp(0.5rem,2.5vmin,1.75rem),env(safe-area-inset-left))] pt-[max(clamp(0.25rem,1vmin,0.75rem),env(safe-area-inset-top))] pb-[max(clamp(0.5rem,2.5vmin,1.75rem),env(safe-area-inset-bottom))] print:bg-white print:px-0 print:pt-0 print:pb-0 hc:bg-black"
  style:--board-color={color.hex}
>
  <h1 class="sr-only">First / Then board</h1>

  <nav
    class="flex shrink-0 items-center gap-2 print:hidden {light
      ? '**:focus-visible:outline-white'
      : '**:focus-visible:outline-slate-900'}"
    aria-label="Board"
  >
    <BrandMenu buttonClass={logoDisc} />
    {#if !highContrast}
      <button
        type="button"
        class="{control} ml-auto w-11 justify-center"
        aria-label="Board color: {color.name}"
        title="Board color"
        aria-haspopup="dialog"
        aria-expanded={paletteOpen}
        onclick={() => (paletteOpen = true)}
      >
        <!-- The current color inside a thin ring of the palette, so it reads as "colors". -->
        <span
          class="flex size-6 items-center justify-center rounded-full"
          style:background-image={paletteRing}
          aria-hidden="true"
        >
          <span
            class="size-4 rounded-full ring-1 ring-slate-400"
            style:background-color={color.hex}
          ></span>
        </span>
      </button>
    {/if}
    <button
      type="button"
      class="{control} gap-2 px-4 {highContrast ? 'ml-auto' : ''}"
      onclick={clearBoard}
      disabled={isEmpty}
    >
      <Icon name="trash" class="size-5" />
      Clear
    </button>
    <a
      href={resolve("/settings")}
      class="{control} w-11 justify-center"
      aria-label="Settings"
    >
      <Icon name="gear" class="size-6" />
    </a>
  </nav>

  <Board
    onpick={(slot) => (pickerFor = slot)}
    oneditlabel={(slot) => (labelFor = slot)}
  />
</main>

{#if undoBoard}
  <div
    class="fixed inset-x-0 bottom-4 z-40 flex justify-center px-4 print:hidden"
    role="status"
  >
    <div
      class="flex items-center gap-3 rounded-full bg-slate-900 py-1.5 pr-1.5 pl-5 text-white shadow-xl"
    >
      <span class="font-semibold">Board cleared</span>
      <button
        type="button"
        class="inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-4 font-semibold text-slate-900"
        onclick={undoClear}
      >
        <Icon name="undo" class="size-5" />
        Undo
      </button>
    </div>
  </div>
{/if}

{#if pickerFor !== null}
  {@const slot = pickerFor}
  {@const heading = headingFor(app.settings, slot)}
  <SymbolPicker
    title="Choose {heading}"
    library={app}
    language={app.settings.language}
    defaultAppearance={app.settings.appearance}
    lineArt={app.settings.highContrast}
    clearLabel="Clear {heading}"
    onselect={pick}
    onclear={app.board.slots[slot]
      ? () => {
          app.clearSlot(slot);
          pickerFor = null;
        }
      : undefined}
    onclose={() => (pickerFor = null)}
  />
{/if}

{#if labelFor !== null && labelSymbol}
  {@const slot = labelFor}
  <LabelEditor
    heading={headingFor(app.settings, slot)}
    symbol={labelSymbol}
    onsave={(label) => {
      app.setLabel(slot, label);
      labelFor = null;
    }}
    onclose={() => (labelFor = null)}
  />
{/if}

{#if paletteOpen}
  <Modal title="Board color" size="small" onclose={() => (paletteOpen = false)}>
    <div class="flex justify-center overflow-y-auto p-5">
      <BoardColorPicker
        selected={app.settings.boardColor}
        autofocus
        onselect={(choice) => {
          app.updateSettings({ boardColor: choice });
          paletteOpen = false;
        }}
      />
    </div>
  </Modal>
{/if}
