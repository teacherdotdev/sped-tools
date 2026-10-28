<script lang="ts">
  import { resolve } from "$app/paths";
  import { BOARD_COLOR_STYLES } from "#lib/boardColors.ts";
  import Icon from "#lib/components/Icon.svelte";
  import Reinforcer from "#lib/components/Reinforcer.svelte";
  import Token from "#lib/components/Token.svelte";
  import { app } from "#lib/state.svelte.ts";

  const color = $derived(BOARD_COLOR_STYLES[app.settings.boardColor]);
  /** Tokens per row: up to 5 side by side, then a second row (top row filled first). */
  const perRow = $derived(Math.min(app.board.earned.length, 5));
  /**
   * Largest a token may grow, as a share of the screen height. Two rows get less each
   * so the reinforcer keeps its room; on narrow screens the width limits them first.
   */
  const tokenMax = $derived(app.board.earned.length > 5 ? "16vh" : "22vh");

  const control = $derived(
    `inline-flex h-11 items-center rounded-full text-base font-semibold opacity-80 ring-1 transition hover:opacity-100 active:scale-95 ${
      color.dark
        ? "bg-white/10 ring-white/30 active:bg-white/20"
        : "bg-black/5 ring-black/20 active:bg-black/10"
    }`,
  );

  // The reinforcer card is the largest square that fits its share of the main row.
  let cardAreaWidth = $state(0);
  let cardAreaHeight = $state(0);
  const cardSize = $derived(Math.min(cardAreaWidth, cardAreaHeight));
</script>

<svelte:head>
  <title>Token Board</title>
</svelte:head>

<main
  class="flex h-screen-safe flex-col gap-[clamp(0.5rem,2.5vmin,1.5rem)] overflow-hidden px-[max(clamp(0.75rem,3vmin,2rem),env(safe-area-inset-left))] pt-[max(clamp(0.25rem,1vmin,0.75rem),env(safe-area-inset-top))] pb-[max(clamp(0.5rem,2vmin,1.25rem),env(safe-area-inset-bottom))] {color.dark
    ? 'text-white **:focus-visible:outline-white'
    : 'text-slate-900'}"
  style:background-color={color.hex}
>
  <h1 class="sr-only">Token board</h1>

  <!-- Room in the top-left corner for the teacher.dev logo menu. -->
  <div class="h-11 shrink-0" aria-hidden="true"></div>

  <!-- Main row: what the student is working for. Stacks in portrait. -->
  <div
    class="flex min-h-0 flex-1 items-center gap-[clamp(1rem,4vmin,3rem)] portrait:flex-col portrait:items-stretch"
  >
    <p
      class="text-[clamp(2rem,9vmin,6.5rem)] leading-[1.05] font-extrabold tracking-tight portrait:shrink-0 portrait:text-center landscape:flex-1"
    >
      I am working for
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
      <Token {index} {earned} ontoggle={() => app.toggleToken(index)} />
    {/each}
  </div>
  <p class="sr-only" role="status">{app.completed ? "Completed" : ""}</p>

  <!-- Teacher controls: small and quiet so students leave them alone. -->
  <nav class="flex shrink-0 items-center justify-end gap-2" aria-label="Board">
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
</main>
