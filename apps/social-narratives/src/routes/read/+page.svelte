<!--
  The Reading View: one Page at a time, as large as the screen allows, for the Adult
  to read with the Reader (or on a projector for a group). Nothing else on screen
  but big back and next buttons, and a few quiet controls at the top: done, the
  page count, a row of thumbnails to jump to any Page, and full screen.

  Back and next: the buttons, the arrow keys (and Page Up/Down, which clickers send),
  or a swipe. Escape closes the thumbnails, then leaves. `?id=…&from=story` comes
  back to the Builder; otherwise to the Story List.
-->
<script lang="ts">
  import { goto } from "$app/navigation";
  import { resolve } from "$app/paths";
  import { page as route } from "$app/state";
  import { appName } from "@sped-tools/shared/app.ts";
  import Icon from "@sped-tools/shared/components/Icon.svelte";
  import PageView from "#lib/components/PageView.svelte";
  import { drawingFor, font, useFont } from "#lib/page/drawings.svelte.ts";
  import { PAPER_SIZES } from "#lib/page/geometry.ts";
  import { app } from "#lib/state.svelte.ts";
  import { displayTitle } from "#lib/story.ts";

  useFont();

  const storyId = $derived(route.url.searchParams.get("id") ?? "");
  const fromBuilder = $derived(route.url.searchParams.get("from") === "story");
  const story = $derived(app.find(storyId));

  let index = $state(0);
  let thumbnailsOpen = $state(false);

  // A different Story starts at its first Page (the page is reused between them).
  $effect.pre(() => {
    void storyId;
    index = 0;
    thumbnailsOpen = false;
  });
  let fullScreen = $state(false);

  const count = $derived(story?.pages.length ?? 0);
  /** The Page on show (kept in range if Pages are deleted meanwhile). */
  const at = $derived(Math.min(index, Math.max(count - 1, 0)));
  const current = $derived(story?.pages[at]);
  const drawing = $derived(
    story && current ? drawingFor(current, story) : null,
  );
  const paper = $derived(PAPER_SIZES[app.settings.paper]);

  function go(to: number) {
    if (to >= 0 && to < count) index = to;
  }

  function leave() {
    if (document.fullscreenElement) void document.exitFullscreen();
    // Not a link: where to go back to depends on where Reading began.
    if (!fromBuilder) return void goto(resolve("/"));
    // The path does go through resolve(); the rule can't see past the query string.
    // eslint-disable-next-line svelte/no-navigation-without-resolve
    void goto(`${resolve("/story")}?id=${encodeURIComponent(storyId)}`);
  }

  function toggleFullScreen() {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void document.documentElement.requestFullscreen?.();
  }

  function onkeydown(event: KeyboardEvent) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const target = event.target as HTMLElement | null;
    // Arrow keys inside the thumbnail row move along it, not the story.
    const inThumbnails = target?.closest("[data-thumbnails]");
    if (event.key === "Escape") {
      event.preventDefault();
      if (thumbnailsOpen) thumbnailsOpen = false;
      else leave();
    } else if (inThumbnails) {
      return;
    } else if (["ArrowRight", "PageDown", " "].includes(event.key)) {
      if (target?.tagName === "BUTTON" && event.key === " ") return;
      event.preventDefault();
      go(at + 1);
    } else if (["ArrowLeft", "PageUp"].includes(event.key)) {
      event.preventDefault();
      go(at - 1);
    } else if (event.key === "Home") {
      go(0);
    } else if (event.key === "End") {
      go(count - 1);
    }
  }

  // Swipe: a mostly sideways drag of at least 50 px turns the Page.
  let swipe: { x: number; y: number } | null = null;
  function onpointerdown(event: PointerEvent) {
    if (event.pointerType !== "mouse")
      swipe = { x: event.clientX, y: event.clientY };
  }
  function onpointerup(event: PointerEvent) {
    if (!swipe) return;
    const dx = event.clientX - swipe.x;
    const dy = event.clientY - swipe.y;
    swipe = null;
    if (Math.abs(dx) >= 50 && Math.abs(dx) > Math.abs(dy) * 1.5)
      go(dx < 0 ? at + 1 : at - 1);
  }

  const control =
    "inline-flex min-h-11 items-center gap-2 rounded-full px-4 font-semibold text-white/85 hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-white";
  const turn =
    "absolute top-1/2 z-10 flex size-16 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-white shadow-lg ring-1 ring-white/20 hover:bg-black/65 focus-visible:outline-4 focus-visible:outline-white sm:size-20";
</script>

<svelte:window {onkeydown} />
<svelte:document
  onfullscreenchange={() => (fullScreen = !!document.fullscreenElement)}
/>

<svelte:head>
  <title>{story ? displayTitle(story) : "Story"} · {appName()}</title>
</svelte:head>

<div class="fixed inset-0 flex flex-col bg-slate-950 text-white select-none">
  {#if !story}
    <div
      class="m-auto flex max-w-md flex-col items-center gap-4 p-6 text-center"
    >
      <h1 class="text-2xl font-bold">This story isn't here</h1>
      <p class="text-white/75">
        It may have been deleted, or saved in a different browser.
      </p>
      <a
        href={resolve("/")}
        class="rounded-full bg-white px-5 py-2.5 font-semibold text-slate-900"
        >Go to your stories</a
      >
    </div>
  {:else}
    <header class="flex shrink-0 items-center gap-1 px-2 py-1.5 sm:px-4">
      <button type="button" class={control} onclick={leave}>
        <Icon name="close" class="size-5" />
        Done
      </button>
      <h1 class="sr-only">{displayTitle(story)}</h1>
      <p class="flex-1 text-center text-sm font-semibold text-white/70">
        Page {at + 1} of {count}
      </p>
      <button
        type="button"
        class={control}
        aria-expanded={thumbnailsOpen}
        aria-controls="thumbnails"
        onclick={() => (thumbnailsOpen = !thumbnailsOpen)}
      >
        <Icon name="list" class="size-5" />
        <span class="hidden sm:inline">Pages</span>
      </button>
      <button
        type="button"
        class={control}
        aria-pressed={fullScreen}
        onclick={toggleFullScreen}
      >
        <Icon name={fullScreen ? "close" : "forward"} class="size-5" />
        <span class="hidden sm:inline"
          >{fullScreen ? "Leave full screen" : "Full screen"}</span
        >
        <span class="sr-only sm:hidden"
          >{fullScreen ? "Leave full screen" : "Full screen"}</span
        >
      </button>
    </header>

    <main
      class="relative flex min-h-0 flex-1 touch-pan-y items-center justify-center px-3 pb-3 sm:px-6 sm:pb-6"
      {onpointerdown}
      {onpointerup}
      onpointercancel={() => (swipe = null)}
    >
      <!-- As wide as the screen, or as tall: whichever the Page's shape allows. -->
      <div
        class="w-full overflow-hidden rounded-md shadow-2xl"
        style:max-width="calc((100dvh - {thumbnailsOpen ? 12 : 5}rem) * {paper.width /
          paper.height})"
        aria-live="polite"
      >
        {#if current && drawing}
          <PageView
            {drawing}
            pictures={current.pictures}
            lineArt={app.settings.highContrast}
            label="Page {at + 1} of {count}. {current.text}"
          />
        {:else if font.failed}
          <p class="bg-white p-8 text-center text-slate-800">
            The page couldn't be drawn because its font didn't load. Check the
            internet connection and reload.
          </p>
        {:else}
          <div
            class="bg-white/10"
            style:aspect-ratio="{paper.width} / {paper.height}"
          ></div>
        {/if}
      </div>

      {#if at > 0}
        <button
          type="button"
          class="{turn} left-2 sm:left-4"
          aria-label="Back"
          title="Back"
          onclick={() => go(at - 1)}
        >
          <Icon name="back" class="size-9" />
        </button>
      {/if}
      {#if at < count - 1}
        <button
          type="button"
          class="{turn} right-2 sm:right-4"
          aria-label="Next"
          title="Next"
          onclick={() => go(at + 1)}
        >
          <Icon name="forward" class="size-9" />
        </button>
      {/if}
    </main>

    {#if thumbnailsOpen}
      <nav
        id="thumbnails"
        aria-label="Pages"
        data-thumbnails
        class="shrink-0 border-t border-white/10 bg-black/40"
      >
        <ol class="flex gap-3 overflow-x-auto px-4 py-3">
          {#each story.pages as page, i (page.id)}
            {@const thumb = drawingFor(page, story)}
            <li class="w-28 shrink-0">
              <button
                type="button"
                class="block w-full overflow-hidden rounded ring-2 {i === at
                  ? 'ring-white'
                  : 'ring-transparent hover:ring-white/50'} focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                aria-label="Page {i + 1}"
                aria-current={i === at ? "page" : undefined}
                onclick={() => {
                  go(i);
                  thumbnailsOpen = false;
                }}
              >
                {#if thumb}
                  <PageView
                    drawing={thumb}
                    pictures={page.pictures}
                    lineArt={app.settings.highContrast}
                    small
                  />
                {/if}
              </button>
              <p class="mt-1 text-center text-xs text-white/60">{i + 1}</p>
            </li>
          {/each}
        </ol>
      </nav>
    {/if}
  {/if}
</div>
