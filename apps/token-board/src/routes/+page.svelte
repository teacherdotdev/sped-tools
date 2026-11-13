<script lang="ts">
  import { resolve } from "$app/paths";
  import {
    BOARD_COLORS,
    boardColorSwatch,
    whiteNeedsOutline,
  } from "@sped-tools/shared/colors/boardColors.ts";
  import BoardColorPicker from "@sped-tools/shared/components/BoardColorPicker.svelte";
  import BrandMenu from "@sped-tools/shared/components/BrandMenu.svelte";
  import Icon from "@sped-tools/shared/components/Icon.svelte";
  import Modal from "@sped-tools/shared/components/Modal.svelte";
  import Reinforcer from "#lib/components/Reinforcer.svelte";
  import SymbolPicker from "@sped-tools/shared/components/SymbolPicker.svelte";
  import Token from "#lib/components/Token.svelte";
  import { app } from "#lib/state.svelte.ts";

  const color = $derived(boardColorSwatch(app.settings.boardColor));
  const light = $derived(color.text === "light");
  /** On very light boards the white tokens and card get a thin outline. */
  const outlined = $derived(whiteNeedsOutline(color));
  let paletteOpen = $state(false);
  let pickerOpen = $state(false);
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
  /** Tokens per row: up to 5 side by side, then a second row (top row filled first). */
  const perRow = $derived(Math.min(app.board.earned.length, 5));
  /**
   * Largest a token may grow, as a share of the screen height. Two rows get less each
   * so the reinforcer keeps its room; on narrow screens the width limits them first.
   */
  const tokenMax = $derived(app.board.earned.length > 5 ? "16vh" : "22vh");

  // Quiet pills: they darken (light text) or lighten (dark text) the board behind the
  // label, which keeps it at least as readable as "I am working for".
  const control = $derived(
    `inline-flex h-11 items-center rounded-full text-base font-semibold ring-1 transition active:scale-95 ${
      light
        ? "bg-black/15 ring-white/40 active:bg-black/30"
        : "bg-white/25 ring-black/25 active:bg-white/45"
    }`,
  );

  // The logo is mostly lime green, so on light boards (yellow, neon green) its disc is
  // nearly white to keep the mark's shape; on dark boards it matches the controls.
  const logoDisc = $derived(
    light
      ? "bg-black/15 ring-1 ring-white/40 hover:bg-black/30 active:bg-black/30 aria-expanded:bg-black/30"
      : "bg-white/70 ring-1 ring-black/25 hover:bg-white active:bg-white aria-expanded:bg-white",
  );

  // The reinforcer card is the largest square that fits its share of the main row.
  let cardAreaWidth = $state(0);
  let cardAreaHeight = $state(0);
  const cardSize = $derived(Math.min(cardAreaWidth, cardAreaHeight));
  /** The empty space beside the centered card, which "I am working for" reaches across. */
  const cardSlack = $derived(Math.max(0, (cardAreaWidth - cardSize) / 2));
  /** The font size that just fits "I am working for" on one line of its box. */
  let labelWidth100 = $state(0);
  const labelFit = $derived(
    labelWidth100 ? `${(98 / labelWidth100) * 100}cqw` : "100vw",
  );
</script>

<svelte:head>
  <title>Token Board</title>
</svelte:head>

<main
  class="flex h-screen-safe flex-col gap-[clamp(0.5rem,2.5vmin,1.5rem)] overflow-hidden px-[max(clamp(0.75rem,3vmin,2rem),env(safe-area-inset-left))] pt-[max(clamp(0.25rem,1vmin,0.75rem),env(safe-area-inset-top))] pb-[max(clamp(0.5rem,2vmin,1.25rem),env(safe-area-inset-bottom))] {light
    ? 'text-white **:focus-visible:outline-white'
    : 'text-slate-900 **:focus-visible:outline-slate-900'}"
  style:background-color={color.hex}
>
  <h1 class="sr-only">Token board</h1>

  <!-- Top bar: the teacher.dev logo menu on the left, on the same quiet disc as the
       teacher controls so it reads on every board color; the controls on the right. -->
  <div class="flex h-11 shrink-0 items-center justify-between">
    <BrandMenu buttonClass={logoDisc} />

    <!-- Teacher controls, top right: small and quiet so students leave them alone. -->
    <nav class="flex items-center gap-2" aria-label="Board">
      <button
        type="button"
        class="{control} w-11 justify-center"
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
            class="size-4 rounded-full ring-1 ring-current/60"
            style:background-color={color.hex}
          ></span>
        </span>
      </button>
      <button
        type="button"
        class="{control} gap-1.5 px-4"
        onclick={() => app.clear()}
      >
        <Icon name="trash" class="size-5" />
        Clear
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

  <!-- Main row: what the student is working for. Stacks in portrait. -->
  <div
    class="flex min-h-0 flex-1 items-center gap-[clamp(1rem,4vmin,3rem)] portrait:flex-col portrait:items-stretch"
  >
    <p
      class="relative leading-[1.05] font-extrabold tracking-tight portrait:shrink-0 portrait:text-center landscape:flex-1 landscape:text-right"
    >
      <!-- Reaches across the empty space beside the card, and shrinks the words to stay
           on one line there (down to 2rem, then they wrap). -->
      <span
        class="@container block landscape:-mr-(--card-slack)"
        style:--card-slack="{cardSlack}px"
      >
        <span
          class="block text-balance"
          style:font-size="max(2rem, min(clamp(2rem, 9vmin, 6.5rem), {labelFit}))"
        >
          I am working for
        </span>
      </span>
      <!-- The words' one-line width at 100px, to size them from. -->
      <span
        class="invisible absolute top-0 left-0 w-max text-[100px] whitespace-nowrap"
        aria-hidden="true"
        bind:clientWidth={labelWidth100}
      >
        I am working for
      </span>
    </p>
    <div
      class="flex min-h-0 min-w-0 flex-1 items-center justify-center self-stretch overflow-hidden landscape:flex-[1.25]"
      bind:clientWidth={cardAreaWidth}
      bind:clientHeight={cardAreaHeight}
    >
      <section
        aria-label="Reinforcer"
        style:width="{cardSize}px"
        style:height="{cardSize}px"
      >
        <Reinforcer
          reinforcer={app.board.reinforcer}
          completed={app.completed}
          {outlined}
          lineArt={app.settings.highContrast}
          onpick={() => (pickerOpen = true)}
          onsaveword={(word) => app.setLabel(word)}
        />
      </section>
    </div>
  </div>

  <!-- Tokens across the bottom, as large as fits: never wider than the screen. -->
  <div
    class="grid shrink-0 justify-center gap-[clamp(0.5rem,2.5vmin,1.5rem)]"
    style:grid-template-columns="repeat({perRow}, minmax(0, {tokenMax}))"
    role="group"
    aria-label="Tokens"
  >
    {#each app.board.earned as earned, index (index)}
      <Token
        {index}
        {earned}
        {outlined}
        ontoggle={() => app.toggleToken(index)}
      />
    {/each}
  </div>
  <p class="sr-only" role="status">{app.completed ? "Completed" : ""}</p>
</main>

{#if pickerOpen}
  <SymbolPicker
    title="Choose a reinforcer"
    library={app}
    language={app.settings.language}
    defaultAppearance={app.settings.appearance}
    lineArt={app.settings.highContrast}
    onselect={(ref) => {
      app.setReinforcer(ref);
      pickerOpen = false;
    }}
    onclose={() => (pickerOpen = false)}
  />
{/if}

{#if paletteOpen}
  <Modal title="Board color" size="small" onclose={() => (paletteOpen = false)}>
    <div class="flex justify-center overflow-y-auto p-5">
      <BoardColorPicker
        selected={app.settings.boardColor}
        autofocus
        onselect={(choice) => {
          app.setBoardColor(choice);
          paletteOpen = false;
        }}
      />
    </div>
  </Modal>
{/if}
