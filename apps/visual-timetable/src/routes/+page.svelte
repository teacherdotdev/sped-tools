<script lang="ts">
  import { resolve } from "$app/paths";
  import { flip } from "svelte/animate";
  import {
    BOARD_COLORS,
    boardColorSwatch,
  } from "@sped-tools/shared/colors/boardColors.ts";
  import BoardColorPicker from "@sped-tools/shared/components/BoardColorPicker.svelte";
  import BrandMenu from "@sped-tools/shared/components/BrandMenu.svelte";
  import Icon from "@sped-tools/shared/components/Icon.svelte";
  import Modal from "@sped-tools/shared/components/Modal.svelte";
  import NameSheet from "@sped-tools/shared/components/NameSheet.svelte";
  import SymbolPicker from "@sped-tools/shared/components/SymbolPicker.svelte";
  import UndoToast from "@sped-tools/shared/components/UndoToast.svelte";
  import PrintInstructions from "#lib/components/PrintInstructions.svelte";
  import PrintSheet from "#lib/components/PrintSheet.svelte";
  import StepRow from "#lib/components/StepRow.svelte";
  import StepSheet from "#lib/components/StepSheet.svelte";
  import TimetableList from "#lib/components/TimetableList.svelte";
  import { DragToReorder } from "#lib/dragToReorder.svelte.ts";
  import { app } from "#lib/state.svelte.ts";
  import {
    MAX_NAME_LENGTH,
    type SymbolRef,
    type Timetable,
  } from "#lib/types.ts";

  const timetable = $derived(app.current);
  const highContrast = $derived(app.settings.highContrast);
  /** High contrast puts every timetable on black; its own color comes back after. */
  const color = $derived(
    boardColorSwatch(highContrast ? "black" : timetable.boardColor),
  );
  const light = $derived(color.text === "light");

  /** Teacher mode: reorder, add and remove steps. Off, a tap checks a step off. */
  let editing = $state(false);
  /** Index of the step whose picture is being chosen (0 is a real step). */
  let pickerFor = $state<number | null>(null);
  /** Index of the step whose sheet is open (edit mode). */
  let sheetFor = $state<number | null>(null);
  let listOpen = $state(false);

  /** Edit mode: drag a step up or down to move it. */
  const drag = new DragToReorder({
    ids: () => timetable.steps.map((step) => step.id),
    enabled: () => editing,
    onmove: (from, to) => app.moveStepTo(from, to),
  });
  /** The steps in the order shown: while dragging, the others make room. */
  const shown = $derived(
    drag.order
      ? drag.order
          .map((id) => timetable.steps.find((step) => step.id === id))
          .filter((step) => step !== undefined)
      : timetable.steps,
  );
  const reduceMotion =
    typeof matchMedia === "function" &&
    matchMedia("(prefers-reduced-motion: reduce)").matches;
  let paletteOpen = $state(false);
  let printOpen = $state(false);
  let nameSheet = $state<
    { mode: "new" } | { mode: "copy" | "rename"; timetable: Timetable } | null
  >(null);

  /** A short message with an Undo button, e.g. after deleting a timetable. */
  let toast = $state<{ message: string; undo: () => void } | null>(null);

  function showToast(message: string, undo: () => void) {
    toast = { message, undo };
  }

  // Match the browser's toolbar (where it has one) to the timetable.
  $effect(() => {
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", color.hex);
  });

  function pick(ref: SymbolRef) {
    if (pickerFor === null) return;
    app.setSymbol(pickerFor, ref);
    pickerFor = null;
  }

  function clearChecks() {
    const before = app.clearChecks();
    const id = timetable.id;
    showToast("Checks cleared", () => {
      app.open(id);
      app.restoreChecks(before);
    });
  }

  function addStep() {
    const index = app.addStep();
    if (index !== null) pickerFor = index;
  }

  function deleteStep(index: number) {
    const deleted = app.removeStep(index);
    if (!deleted) return;
    const id = timetable.id;
    const name = deleted.step.symbol?.label || `Step ${index + 1}`;
    showToast(`Deleted “${name}”`, () => {
      app.open(id);
      app.restoreStep(deleted);
    });
  }

  function deleteTimetable(t: Timetable) {
    const deleted = app.remove(t.id);
    if (deleted) {
      showToast(`Deleted “${t.name}”`, () => app.restore(deleted));
    }
  }

  function saveName(name: string) {
    if (!nameSheet) return;
    if (nameSheet.mode === "new") {
      app.create(name);
      editing = true;
    } else if (nameSheet.mode === "copy") {
      app.duplicate(nameSheet.timetable.id, name);
    } else {
      app.rename(nameSheet.timetable.id, name);
      listOpen = true;
    }
    nameSheet = null;
  }

  // Quiet pills: they darken (light text) or lighten (dark text) the color behind
  // their label, which keeps them readable on every timetable color.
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
  <title>{timetable.name} · Visual Timetable</title>
</svelte:head>

<main
  class="flex h-screen-safe flex-col gap-[clamp(0.5rem,2vmin,1rem)] overflow-hidden px-[max(clamp(0.5rem,2.5vmin,1.5rem),env(safe-area-inset-left))] pt-[max(clamp(0.25rem,1vmin,0.75rem),env(safe-area-inset-top))] pb-[max(clamp(0.5rem,2vmin,1.25rem),env(safe-area-inset-bottom))] print:hidden {light
    ? 'text-white **:focus-visible:outline-white'
    : 'text-slate-900 **:focus-visible:outline-slate-900'}"
  style:background-color={color.hex}
>
  <h1 class="sr-only">Visual timetable: {timetable.name}</h1>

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
      <span class="sr-only">Timetables. Showing:</span>
      <span class="truncate">{timetable.name}</span>
    </button>

    <nav class="ml-auto flex items-center gap-2" aria-label="Timetable">
      {#if app.anyDone && !editing}
        <button
          type="button"
          class="{control} gap-1.5 px-3 sm:px-4"
          onclick={clearChecks}
        >
          <Icon name="undo" class="size-5" />
          <span class="max-sm:sr-only">Clear checks</span>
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
      <!-- On a phone, printing is in Settings, to leave room for the timetable's name. -->
      <button
        type="button"
        class="{control} w-11 justify-center phone:hidden"
        aria-label="Print"
        title="Print"
        aria-haspopup="dialog"
        aria-expanded={printOpen}
        onclick={() => (printOpen = true)}
      >
        <Icon name="print" class="size-5" />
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

  <!-- Always one column, top to bottom, never two. A size container, so a step can be
       measured against the space the list has. -->
  <div class="@container-size min-h-0 w-full flex-1">
    <ol
      {@attach drag.list}
      class="steps relative mx-auto grid h-full w-full max-w-3xl grid-cols-1 content-start gap-(--gap) overflow-y-auto p-1"
      style:--rows={timetable.steps.length}
      style:--fit={timetable.steps.length > 7 ? 6.5 : 7}
    >
      {#each shown as step (step.id)}
        {@const index = timetable.steps.indexOf(step)}
        {@const lifted = drag.dragId === step.id}
        <li
          data-id={step.id}
          class="grid min-h-0 min-w-0 {lifted
            ? 'relative z-10 cursor-grabbing'
            : editing
              ? 'cursor-grab'
              : ''}"
          animate:flip={{ duration: lifted || reduceMotion ? 0 : 200 }}
        >
          <StepRow
            {step}
            {index}
            count={timetable.steps.length}
            {editing}
            {lifted}
            lineArt={highContrast}
            onpick={() => (pickerFor = index)}
            onedit={() => (sheetFor = index)}
            ontoggle={() => app.toggleDone(index)}
            canDelete={app.canRemoveStep}
            onmove={(by) => app.moveStep(index, by)}
            ondelete={() => deleteStep(index)}
          />
        </li>
      {/each}
    </ol>
  </div>

  {#if editing}
    <div class="flex w-full shrink-0 justify-center gap-2 px-1">
      <button
        type="button"
        class="{control} gap-2 px-5 disabled:opacity-50"
        disabled={!app.canAddStep}
        onclick={addStep}
      >
        <Icon name="plus" class="size-5" />
        {app.canAddStep ? "Add a step" : "10 steps is the most"}
      </button>
    </div>
  {/if}
</main>

<PrintSheet {timetable} lineArt={highContrast} />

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
    title="Choose step {index + 1}"
    library={app}
    language={app.settings.language}
    defaultAppearance={app.settings.appearance}
    lineArt={highContrast}
    clearLabel="Clear step {index + 1}"
    onselect={pick}
    onclear={timetable.steps[index]?.symbol
      ? () => {
          app.clearSymbol(index);
          pickerFor = null;
        }
      : undefined}
    onclose={() => (pickerFor = null)}
  />
{/if}

{#if sheetFor !== null && timetable.steps[sheetFor]}
  {@const index = sheetFor}
  {@const step = timetable.steps[index]}
  <StepSheet
    {step}
    {index}
    favorite={step.symbol ? app.isFavorite(step.symbol) : false}
    canRemove={app.canRemoveStep}
    onpick={() => {
      // Read `index` before clearing `sheetFor`: an {@const} follows its source.
      pickerFor = index;
      sheetFor = null;
    }}
    onsavelabel={(label) => {
      app.setLabel(index, label);
      sheetFor = null;
    }}
    ontogglefavorite={() => step.symbol && app.toggleFavorite(step.symbol)}
    onremove={() => {
      deleteStep(index);
      sheetFor = null;
    }}
    onclose={() => (sheetFor = null)}
  />
{/if}

{#if listOpen}
  <TimetableList
    onopen={(id) => {
      app.open(id);
      listOpen = false;
    }}
    onnew={() => {
      listOpen = false;
      nameSheet = { mode: "new" };
    }}
    oncopy={(t) => {
      listOpen = false;
      nameSheet = { mode: "copy", timetable: t };
    }}
    onrename={(t) => {
      listOpen = false;
      nameSheet = { mode: "rename", timetable: t };
    }}
    ondelete={deleteTimetable}
    onclose={() => (listOpen = false)}
  />
{/if}

{#if nameSheet}
  {@const sheet = nameSheet}
  <NameSheet
    title={sheet.mode === "new"
      ? "New timetable"
      : sheet.mode === "copy"
        ? `Copy “${sheet.timetable.name}”`
        : "Rename timetable"}
    initial={sheet.mode === "new"
      ? ""
      : sheet.mode === "copy"
        ? `${sheet.timetable.name} (copy)`
        : sheet.timetable.name}
    submitLabel={sheet.mode === "new"
      ? "Create"
      : sheet.mode === "copy"
        ? "Copy"
        : "Save"}
    placeholder="e.g. Sam · Monday morning"
    hint="Start with the student's name to keep their timetables together."
    maxlength={MAX_NAME_LENGTH}
    onsave={saveName}
    onclose={() => {
      if (sheet.mode === "rename") listOpen = true;
      nameSheet = null;
    }}
  />
{/if}

{#if printOpen}
  <Modal
    title="Print a paper copy"
    size="small"
    onclose={() => (printOpen = false)}
  >
    <div class="flex flex-col gap-4 overflow-y-auto p-5">
      <PrintInstructions />
      <div class="flex justify-end gap-3">
        <button
          type="button"
          class="min-h-12 rounded-full px-5 font-semibold text-slate-700 hover:bg-slate-100"
          onclick={() => (printOpen = false)}
        >
          Cancel
        </button>
        <button
          type="button"
          class="inline-flex min-h-12 items-center gap-2 rounded-full bg-accent px-6 font-semibold text-white active:bg-accent-dark"
          data-autofocus
          onclick={() => {
            printOpen = false;
            // Let the sheet close before the print dialog takes over the page.
            setTimeout(() => window.print(), 50);
          }}
        >
          <Icon name="print" class="size-5" />
          Print
        </button>
      </div>
    </div>
  </Modal>
{/if}

{#if paletteOpen}
  <Modal
    title="Background color"
    size="small"
    onclose={() => (paletteOpen = false)}
  >
    <div class="flex justify-center overflow-y-auto p-5">
      <BoardColorPicker
        selected={timetable.boardColor}
        autofocus
        onselect={(choice) => {
          app.setBoardColor(timetable.id, choice);
          paletteOpen = false;
        }}
      />
    </div>
  </Modal>
{/if}

<style>
  .steps {
    /* Each step grows to fill the list, but no taller than 13rem. It is never
       shorter than a seventh of the list (so the pictures stay big), nor than a
       finger's tap: past seven steps the list scrolls, the next step peeking out. */
    --gap: clamp(0.25rem, 1vmin, 0.5rem);
    grid-template-rows: repeat(
      var(--rows),
      minmax(
        max(
          4.25rem,
          calc((100cqh - 0.5rem - (var(--fit) - 1) * var(--gap)) / var(--fit))
        ),
        13rem
      )
    );
  }
</style>
