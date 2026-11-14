<script lang="ts">
  import { flip } from "svelte/animate";
  import { resolve } from "$app/paths";
  import {
    BOARD_COLORS,
    boardColorSwatch,
  } from "@sped-tools/shared/colors/boardColors.ts";
  import BoardColorPicker from "@sped-tools/shared/components/BoardColorPicker.svelte";
  import { setThemeColor } from "@sped-tools/shared/themeColor.ts";
  import BrandMenu from "@sped-tools/shared/components/BrandMenu.svelte";
  import Icon from "@sped-tools/shared/components/Icon.svelte";
  import Modal from "@sped-tools/shared/components/Modal.svelte";
  import NameSheet from "@sped-tools/shared/components/NameSheet.svelte";
  import SymbolPicker from "@sped-tools/shared/components/SymbolPicker.svelte";
  import UndoToast from "@sped-tools/shared/components/UndoToast.svelte";
  import { DragToReorder } from "@sped-tools/shared/dragToReorder.svelte.ts";
  import BoardList from "#lib/components/BoardList.svelte";
  import ChoiceSheet from "#lib/components/ChoiceSheet.svelte";
  import ChoiceTile from "#lib/components/ChoiceTile.svelte";
  import LayoutSheet from "#lib/components/LayoutSheet.svelte";
  import { playChime } from "#lib/chime.ts";
  import { app, layoutFor } from "#lib/state.svelte.ts";
  import { MAX_NAME_LENGTH, type Board, type SymbolRef } from "#lib/types.ts";

  const board = $derived(app.current);
  const layout = $derived(layoutFor(board.layout));
  const highContrast = $derived(app.settings.highContrast);
  /** High contrast puts every board on black; its own color comes back after. */
  const color = $derived(
    boardColorSwatch(highContrast ? "black" : board.boardColor),
  );
  const light = $derived(color.text === "light");

  /** Teacher mode: change pictures, move them, pick the layout. */
  let editing = $state(false);
  /** The spot the student chose, lit up until "Choose again". */
  let chosen = $state<number | null>(null);
  /** Bumped on every choice, so choosing the same picture again lights it up again. */
  let taps = $state(0);
  /** Index of the spot whose picture is being chosen. */
  let pickerFor = $state<number | null>(null);
  /** Index of the spot whose sheet is open (edit mode). */
  let sheetFor = $state<number | null>(null);
  let listOpen = $state(false);
  let paletteOpen = $state(false);
  let layoutOpen = $state(false);
  let nameSheet = $state<
    { mode: "new" } | { mode: "copy" | "rename"; board: Board } | null
  >(null);

  /**
   * Each spot's id for dragging, in board order. A moved picture keeps its id, so
   * its tile stays put when it's dropped; a new layout starts the ids afresh.
   */
  let moved = $state<string[]>([]);
  const ids = $derived(
    moved.length === app.shown.length
      ? moved
      : app.shown.map((_, index) => String(index)),
  );
  /** Edit mode: drag a picture to another spot. */
  const drag = new DragToReorder({
    ids: () => ids,
    enabled: () => editing,
    onmove: (from, to) => {
      const next = [...ids];
      next.splice(to, 0, ...next.splice(from, 1));
      moved = next;
      app.moveChoiceTo(from, to);
    },
  });
  /** The spots in the order shown, with where each is on the board. */
  const spots = $derived(
    (drag.order ?? ids).map((id) => ({ id, index: ids.indexOf(id) })),
  );
  const reduceMotion =
    typeof matchMedia === "function" &&
    matchMedia("(prefers-reduced-motion: reduce)").matches;

  /** A short message with an Undo button, e.g. after deleting a board. */
  let toast = $state<{ message: string; undo: () => void } | null>(null);

  // A choice belongs to one board and one round: switching board, layout or mode
  // starts afresh.
  $effect(() => {
    void board.id;
    void board.layout;
    void editing;
    chosen = null;
  });

  // Match the browser's toolbar (where it has one) to the board.
  $effect(() => setThemeColor(color.hex));

  function choose(index: number) {
    if (!app.shown[index]) return;
    chosen = index;
    taps += 1;
    if (app.settings.chime) playChime();
  }

  function pick(ref: SymbolRef) {
    if (pickerFor === null) return;
    app.setChoice(pickerFor, ref);
    pickerFor = null;
  }

  function deleteBoard(b: Board) {
    const deleted = app.remove(b.id);
    if (deleted) {
      toast = {
        message: `Deleted “${b.name}”`,
        undo: () => app.restore(deleted),
      };
    }
  }

  function saveName(name: string) {
    if (!nameSheet) return;
    if (nameSheet.mode === "new") {
      app.create(name);
      editing = true;
    } else if (nameSheet.mode === "copy") {
      app.duplicate(nameSheet.board.id, name);
    } else {
      app.rename(nameSheet.board.id, name);
      listOpen = true;
    }
    nameSheet = null;
  }

  // Quiet pills: they darken (light text) or lighten (dark text) the color behind
  // their label, which keeps them readable on every board color.
  const control = $derived(
    `inline-flex h-11 shrink-0 items-center rounded-full text-base font-semibold ring-1 transition active:scale-95 ${
      light
        ? "bg-black/15 ring-white/40 active:bg-black/30"
        : "bg-white/40 ring-black/20 active:bg-white/60"
    }`,
  );
  const logoDisc = $derived(
    light
      ? "bg-black/15 ring-1 ring-white/40 hover:bg-black/30 active:bg-black/30 aria-expanded:bg-black/30"
      : "bg-white/70 ring-1 ring-black/25 hover:bg-white active:bg-white aria-expanded:bg-white",
  );

  const ringColors = BOARD_COLORS.filter(
    (swatch) => swatch.group === "classroom" && swatch.id !== "white",
  ).map((swatch) => swatch.hex);
  const paletteRing = `conic-gradient(${ringColors.join(", ")}, ${ringColors[0]})`;
</script>

<svelte:head>
  <title>{board.name} · Choice Board</title>
</svelte:head>

<main
  class="flex h-screen-safe flex-col gap-[clamp(0.5rem,2vmin,1rem)] overflow-hidden px-[max(clamp(0.5rem,2.5vmin,1.5rem),env(safe-area-inset-left))] pt-[max(clamp(0.25rem,1vmin,0.75rem),env(safe-area-inset-top))] pb-[max(clamp(0.5rem,2vmin,1.25rem),env(safe-area-inset-bottom))] {light
    ? 'text-white **:focus-visible:outline-white'
    : 'text-slate-900 **:focus-visible:outline-slate-900'}"
  style:background-color={color.hex}
>
  <h1 class="sr-only">Choice board: {board.name}</h1>

  <div class="flex h-11 shrink-0 items-center gap-2">
    <BrandMenu buttonClass={logoDisc} />

    <button
      type="button"
      class="{control} min-w-0 !shrink gap-2 px-4"
      aria-haspopup="dialog"
      aria-expanded={listOpen}
      onclick={() => (listOpen = true)}
    >
      <Icon name="list" class="size-5 shrink-0" />
      <span class="sr-only">Choice boards. Showing:</span>
      <span class="truncate">{board.name}</span>
    </button>

    {#if editing}
      <!-- On a phone the header has no room; the Done button says it all. -->
      <p
        class="mx-auto shrink-0 px-2 text-base font-bold tracking-wide uppercase max-md:hidden"
        role="status"
      >
        Edit mode
      </p>
    {/if}

    <nav class="ml-auto flex items-center gap-2" aria-label="Choice board">
      {#if chosen !== null && !editing}
        <button
          type="button"
          class="{control} gap-1.5 px-3 sm:px-4"
          onclick={() => (chosen = null)}
        >
          <Icon name="undo" class="size-5" />
          <span class="max-sm:sr-only">Choose again</span>
        </button>
      {/if}
      {#if !highContrast}
        <button
          type="button"
          class="{control} w-11 justify-center"
          aria-label="Background color: {color.name}"
          title="Background color"
          aria-haspopup="dialog"
          aria-expanded={paletteOpen}
          onclick={() => (paletteOpen = true)}
        >
          <span
            class="flex size-6 items-center justify-center rounded-full"
            style:background-image={paletteRing}
            aria-hidden="true"
          >
            <span
              class="size-4 rounded-full ring-1 ring-current/60"
              style:background-color={color.hex}
            ></span>
          </span>
        </button>
      {/if}
      <button
        type="button"
        class="{control} gap-1.5 px-3 sm:px-4 {editing
          ? light
            ? '!bg-white !text-slate-900'
            : '!bg-slate-900 !text-white'
          : ''}"
        aria-pressed={editing}
        onclick={() => (editing = !editing)}
      >
        <Icon name={editing ? "check" : "pencil"} class="size-5" />
        <span class={editing ? "" : "max-sm:sr-only"}>
          {editing ? "Done" : "Edit"}
        </span>
      </button>
      <a
        href={resolve("/settings")}
        class="{control} w-11 justify-center"
        aria-label="Settings"
        title="Settings"
      >
        <Icon name="gear" class="size-5" />
      </a>
    </nav>
  </div>

  <!-- The grid fills the screen. A wide layout turns sideways on a portrait screen
       (see the styles below), so each picture stays as big as it can be. -->
  <div
    {@attach drag.list}
    class="choices relative grid min-h-0 flex-1 gap-[clamp(0.5rem,2.5vmin,1.5rem)] p-[clamp(0.25rem,1vmin,0.75rem)]"
    class:wide={layout.columns > layout.rows}
    style:--columns={layout.columns}
    style:--rows={layout.rows}
    role="group"
    aria-label="Choices"
  >
    {#each spots as { id, index } (id)}
      {@const symbol = app.shown[index] ?? null}
      {@const lifted = drag.dragId === id}
      <div
        data-id={id}
        class="grid min-h-0 min-w-0 {lifted
          ? 'relative z-10 cursor-grabbing'
          : editing && symbol
            ? 'cursor-grab'
            : ''}"
        animate:flip={{ duration: lifted || reduceMotion ? 0 : 200 }}
      >
        {#key chosen === index ? taps : 0}
          <ChoiceTile
            {symbol}
            {index}
            {editing}
            {lifted}
            chosen={chosen === index}
            dimmed={chosen !== null && chosen !== index}
            lineArt={highContrast}
            onchoose={() => choose(index)}
            onpick={() => (pickerFor = index)}
            onedit={() => (sheetFor = index)}
          />
        {/key}
      </div>
    {/each}
  </div>

  {#if editing}
    <div class="flex w-full shrink-0 justify-center gap-2 px-1">
      <button
        type="button"
        class="{control} gap-2 px-5"
        aria-haspopup="dialog"
        onclick={() => (layoutOpen = true)}
      >
        <span
          class="grid size-5 gap-px"
          style:grid-template-columns="repeat({layout.columns}, 1fr)"
          aria-hidden="true"
        >
          {#each { length: layout.columns * layout.rows }, i (i)}
            <span class="rounded-[1px] bg-current"></span>
          {/each}
        </span>
        Layout: {layout.columns} × {layout.rows}
      </button>
    </div>
  {/if}
</main>

{#if toast}
  {#key toast}
    <UndoToast
      message={toast.message}
      onundo={toast.undo}
      onclose={() => (toast = null)}
    />
  {/key}
{/if}

{#if pickerFor !== null}
  {@const index = pickerFor}
  <SymbolPicker
    title="Choose choice {index + 1}"
    library={app}
    language={app.settings.language}
    defaultAppearance={app.settings.appearance}
    lineArt={highContrast}
    clearLabel="Empty this spot"
    onselect={pick}
    onclear={app.shown[index]
      ? () => {
          app.clearChoice(index);
          pickerFor = null;
        }
      : undefined}
    onclose={() => (pickerFor = null)}
  />
{/if}

{#if sheetFor !== null && app.shown[sheetFor]}
  {@const index = sheetFor}
  {@const symbol = app.shown[index]!}
  <ChoiceSheet
    {symbol}
    {index}
    favorite={app.isFavorite(symbol)}
    lineArt={highContrast}
    onpick={() => {
      // Read `index` before clearing `sheetFor`: an {@const} follows its source.
      pickerFor = index;
      sheetFor = null;
    }}
    onsavelabel={(label) => {
      app.setLabel(index, label);
      sheetFor = null;
    }}
    ontogglefavorite={() => app.toggleFavorite(symbol)}
    onremove={() => {
      app.clearChoice(index);
      sheetFor = null;
    }}
    onclose={() => (sheetFor = null)}
  />
{/if}

{#if listOpen}
  <BoardList
    onopen={(id) => {
      app.open(id);
      listOpen = false;
    }}
    onnew={() => {
      listOpen = false;
      nameSheet = { mode: "new" };
    }}
    oncopy={(b) => {
      listOpen = false;
      nameSheet = { mode: "copy", board: b };
    }}
    onrename={(b) => {
      listOpen = false;
      nameSheet = { mode: "rename", board: b };
    }}
    ondelete={deleteBoard}
    onclose={() => (listOpen = false)}
  />
{/if}

{#if nameSheet}
  {@const sheet = nameSheet}
  <NameSheet
    title={sheet.mode === "new"
      ? "New choice board"
      : sheet.mode === "copy"
        ? `Copy “${sheet.board.name}”`
        : "Rename choice board"}
    initial={sheet.mode === "new"
      ? ""
      : sheet.mode === "copy"
        ? `${sheet.board.name} (copy)`
        : sheet.board.name}
    submitLabel={sheet.mode === "new"
      ? "Create"
      : sheet.mode === "copy"
        ? "Copy"
        : "Save"}
    placeholder="e.g. Lucas · reinforcers"
    hint="Start with the student's name to keep their boards together."
    maxlength={MAX_NAME_LENGTH}
    onsave={saveName}
    onclose={() => {
      if (sheet.mode === "rename") listOpen = true;
      nameSheet = null;
    }}
  />
{/if}

{#if layoutOpen}
  <LayoutSheet
    selected={board.layout}
    hiddenBy={(id) => app.hiddenBy(id)}
    onselect={(id) => {
      app.setLayout(board.id, id);
      layoutOpen = false;
    }}
    onclose={() => (layoutOpen = false)}
  />
{/if}

{#if paletteOpen}
  <Modal
    title="Background color"
    size="small"
    onclose={() => (paletteOpen = false)}
  >
    <div class="flex justify-center overflow-y-auto p-5">
      <BoardColorPicker
        selected={board.boardColor}
        autofocus
        onselect={(choice) => {
          app.setBoardColor(board.id, choice);
          paletteOpen = false;
        }}
      />
    </div>
  </Modal>
{/if}

<style>
  .choices {
    grid-template-columns: repeat(var(--columns), minmax(0, 1fr));
    grid-template-rows: repeat(var(--rows), minmax(0, 1fr));
  }

  @media (orientation: portrait) {
    .choices.wide {
      grid-template-columns: repeat(var(--rows), minmax(0, 1fr));
      grid-template-rows: repeat(var(--columns), minmax(0, 1fr));
    }
  }
</style>
