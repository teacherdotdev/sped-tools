<!--
  The Builder: one Story, edited a Page at a time. The current Page sits large in the
  middle, every Page is a thumbnail at the side, and the Page's controls are beside
  it. Every change is saved as it's made. The Story's id comes in the address
  (`/story?id=…`), so the Builder can be reloaded or bookmarked.
-->
<script lang="ts">
  import { resolve } from "$app/paths";
  import { page as route } from "$app/state";
  import Icon from "@sped-tools/shared/components/Icon.svelte";
  import SymbolPicker from "@sped-tools/shared/components/SymbolPicker.svelte";
  import UndoToast from "@sped-tools/shared/components/UndoToast.svelte";
  import { appName } from "@sped-tools/shared/app.ts";
  import { untrack } from "svelte";
  import ExportButton from "#lib/components/ExportButton.svelte";
  import PageEditor from "#lib/components/PageEditor.svelte";
  import PagePanel from "#lib/components/PagePanel.svelte";
  import PageStrip from "#lib/components/PageStrip.svelte";
  import StorySettings from "#lib/components/StorySettings.svelte";
  import { drawingFor, font, useFont } from "#lib/page/drawings.svelte.ts";
  import { app, type DeletedPage } from "#lib/state.svelte.ts";
  import { displayTitle, EMPTY_PAGE_PROMPT, UNTITLED } from "#lib/story.ts";
  import { MAX_TITLE_LENGTH } from "#lib/types.ts";

  useFont();

  const storyId = $derived(route.url.searchParams.get("id") ?? "");
  const story = $derived(app.find(storyId));

  let chosenPageId = $state("");
  /** The Page on show: the one chosen, or the first. */
  const current = $derived(
    story?.pages.find((p) => p.id === chosenPageId) ?? story?.pages[0],
  );
  const currentIndex = $derived(
    story && current ? story.pages.indexOf(current) : -1,
  );
  const drawing = $derived(
    story && current ? drawingFor(current, story) : null,
  );
  /**
   * The faint words on a Page with no Text yet, laid out as if they were its Text,
   * so they show the Page's Text Size and wrap and shrink the same way.
   */
  const placeholder = $derived(
    story && current && drawing && drawing.text.lines.length === 0
      ? drawingFor({ ...current, text: EMPTY_PAGE_PROMPT }, story)?.text
      : undefined,
  );

  let deletedPage = $state<DeletedPage | null>(null);
  /** The Picture slot being chosen for, while the picker is open. */
  let picking = $state<number | null>(null);
  let settingsOpen = $state(false);

  function addPage() {
    if (!story) return;
    const id = app.addPage(story.id, currentIndex);
    if (id) chosenPageId = id;
  }

  /** Delete a Page; if it was the one on show, show its neighbour instead. */
  function deletePage(pageId: string) {
    if (!story) return;
    const index = story.pages.findIndex((p) => p.id === pageId);
    const wasShown = pageId === current?.id;
    deletedPage = app.removePage(story.id, pageId);
    if (!wasShown) return;
    const pages = app.find(story.id)?.pages ?? [];
    chosenPageId = pages[Math.min(index, pages.length - 1)]?.id ?? "";
  }

  function duplicatePage(pageId: string) {
    if (!story) return;
    const id = app.duplicatePage(story.id, pageId);
    if (id) chosenPageId = id;
  }

  const toolButton =
    "inline-flex min-h-11 items-center gap-2 rounded-full px-4 font-semibold";
</script>

<svelte:head>
  <title>{story ? displayTitle(story) : "Story"} · {appName()}</title>
</svelte:head>

{#if !story}
  <main
    class="flex min-h-screen-safe flex-col items-center justify-center gap-4 bg-board-bg p-6 text-center"
  >
    <h1 class="text-2xl font-bold">This story isn't here</h1>
    <p class="max-w-md text-slate-600">
      It may have been deleted, or saved in another browser or on another
      device.
    </p>
    <a
      href={resolve("/")}
      class="{toolButton} bg-accent text-white active:bg-accent-dark"
      >Back to stories</a
    >
  </main>
{:else}
  <div
    class="flex h-screen-safe flex-col bg-board-bg text-slate-800 print:hidden"
  >
    <header class="border-b border-slate-200 bg-white">
      <div class="flex items-center gap-2 px-2 py-2 sm:px-4">
        <a
          href={resolve("/")}
          class="{toolButton} shrink-0 pr-4 pl-2 text-slate-600 hover:bg-slate-100"
        >
          <Icon name="back" class="size-6" />
          <span class="max-sm:sr-only">Stories</span>
        </a>
        {#key story.id}
          <label class="min-w-0 flex-1">
            <span class="sr-only">Story title</span>
            <!-- Filled once per Story, then left to the Adult: tidying it on every
                 key would eat the space they just typed. -->
            <input
              type="text"
              value={untrack(() => story.title)}
              maxlength={MAX_TITLE_LENGTH}
              placeholder={UNTITLED}
              autocomplete="off"
              class="min-h-11 w-full rounded-lg border-2 border-transparent px-2 text-xl font-bold placeholder:text-slate-400 hover:border-slate-200 focus:border-accent focus:outline-none"
              oninput={(event) =>
                app.setTitle(story.id, event.currentTarget.value)}
            />
          </label>
        {/key}
        <button
          type="button"
          class="{toolButton} shrink-0 border-2 border-slate-300 text-slate-700 hover:bg-slate-50"
          onclick={() => (settingsOpen = true)}
        >
          <Icon name="gear" class="size-5" />
          <span class="hidden md:inline">Story settings</span>
          <span class="sr-only md:hidden">Story settings</span>
        </button>
        <a
          href="{resolve('/read')}?id={encodeURIComponent(story.id)}&from=story"
          class="{toolButton} shrink-0 border-2 border-slate-300 text-slate-700 hover:bg-slate-50"
        >
          <Icon name="book" class="size-5" />
          <span class="hidden sm:inline">Read</span>
          <span class="sr-only sm:hidden">Read</span>
        </a>
        <ExportButton
          {story}
          class="{toolButton} shrink-0 bg-accent text-white active:bg-accent-dark disabled:opacity-60"
          labelClass="max-sm:sr-only"
        />
      </div>
    </header>

    <div
      class="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)] grid-rows-[auto_minmax(0,1fr)] lg:grid-cols-[11rem_minmax(0,1fr)_16rem] lg:grid-rows-1"
    >
      <div
        class="border-b border-slate-200 bg-slate-100 lg:border-r lg:border-b-0"
      >
        <PageStrip
          {story}
          currentId={current?.id ?? ""}
          canAdd={app.canAddPage(story.id)}
          onshow={(id) => (chosenPageId = id)}
          onadd={addPage}
          onduplicate={duplicatePage}
          ondelete={deletePage}
        />
      </div>

      <main
        class="flex min-h-0 flex-col items-center gap-4 overflow-y-auto p-4 sm:p-6 lg:justify-center"
      >
        <h2 class="sr-only">
          Page {currentIndex + 1} of {story.pages.length}
        </h2>
        <div class="w-full max-w-4xl">
          {#if current && drawing}
            {#key current.id}
              <PageEditor
                page={current}
                number={currentIndex + 1}
                {drawing}
                {placeholder}
                lineArt={app.settings.highContrast}
                ontext={(text) => app.setText(story.id, current.id, text)}
                onpicture={(index) => (picking = index)}
              />
            {/key}
            {#if drawing.text.crowded}
              <p
                class="mt-3 flex items-start gap-2 rounded-lg bg-amber-50 px-4 py-2.5 text-sm text-amber-900 ring-1 ring-amber-200"
                role="status"
              >
                This page has a lot of text. Splitting it into two pages may be
                easier to read.
              </p>
            {/if}
          {:else if font.failed}
            <p class="rounded-lg bg-white p-6 text-center text-slate-700">
              The page couldn't be drawn because its font didn't load. Check the
              internet connection and reload.
            </p>
          {:else}
            <div class="aspect-[792/612] w-full rounded-lg bg-white"></div>
          {/if}
        </div>
      </main>

      <aside
        aria-label="This page"
        class="overflow-y-auto border-t border-slate-200 bg-white p-4 pb-20 lg:border-t-0 lg:border-l lg:pb-4"
      >
        {#if current}
          <PagePanel
            {story}
            page={current}
            number={currentIndex + 1}
            onpicture={(index) => (picking = index)}
          />
        {/if}
      </aside>
    </div>
  </div>

  {#if picking !== null && current}
    {@const slot = picking}
    {@const page = current}
    <SymbolPicker
      title={slot < page.pictures.length
        ? `Change picture ${slot + 1}`
        : "Choose a picture"}
      library={app}
      language={app.settings.language}
      defaultAppearance={app.settings.appearance}
      lineArt={app.settings.highContrast}
      clearLabel="Remove picture"
      onselect={(ref) => {
        app.setPicture(story.id, page.id, slot, ref);
        picking = null;
      }}
      onclear={slot < page.pictures.length
        ? () => {
            app.removePicture(story.id, page.id, slot);
            picking = null;
          }
        : undefined}
      onclose={() => (picking = null)}
    />
  {/if}

  {#if settingsOpen}
    <StorySettings {story} onclose={() => (settingsOpen = false)} />
  {/if}

  {#if deletedPage}
    {@const deleted = deletedPage}
    <UndoToast
      message="Page {deleted.index + 1} deleted"
      onundo={() => {
        app.restorePage(deleted);
        chosenPageId = deleted.page.id;
      }}
      onclose={() => (deletedPage = null)}
    />
  {/if}
{/if}
