<!--
  Thumbnails of every Page in the Builder, in order: click one to show it, or drag
  it to a new place (a finger presses and holds first, so a swipe still scrolls).
  Down the side on a wide screen, across the top on a narrower one. Ends with
  "Add page". Pointing at a thumbnail shows two buttons on it: delete at the
  top right, duplicate at the bottom right.
-->
<script lang="ts">
  import Icon from "@sped-tools/shared/components/Icon.svelte";
  import { DragToReorder } from "@sped-tools/shared/dragToReorder.svelte.ts";
  import { flip } from "svelte/animate";
  import { drawingFor } from "#lib/page/drawings.svelte.ts";
  import { app } from "#lib/state.svelte.ts";
  import type { Story } from "#lib/types.ts";
  import PageView from "./PageView.svelte";

  let {
    story,
    currentId,
    canAdd,
    onshow,
    onadd,
    onduplicate,
    ondelete,
  }: {
    story: Story;
    currentId: string;
    canAdd: boolean;
    onshow: (pageId: string) => void;
    onadd: () => void;
    onduplicate: (pageId: string) => void;
    ondelete: (pageId: string) => void;
  } = $props();

  /**
   * Sits on the thumbnail's right edge (the caller adds top or bottom). Hidden
   * until the thumbnail is pointed at or a button is tabbed to; a touch screen
   * can't point, so there the Page on show keeps its buttons showing.
   */
  const action =
    "absolute right-1.5 inline-flex size-8 items-center justify-center rounded-full bg-white text-slate-700 shadow-md ring-1 ring-slate-900/10 pointer-events-none opacity-0 transition-opacity group-hover:pointer-events-auto group-hover:opacity-100 focus-visible:pointer-events-auto focus-visible:opacity-100 hover:bg-slate-50 disabled:hidden lg:right-2";
  const touchShown =
    "[@media(hover:none)]:pointer-events-auto [@media(hover:none)]:opacity-100";

  const drag = new DragToReorder({
    ids: () => story.pages.map((page) => page.id),
    enabled: () => story.pages.length > 1,
    onmove: (from, to) => app.movePage(story.id, from, to),
  });
  /** The Pages in the order shown: while dragging, the others make room. */
  const shown = $derived(
    drag.order
      ? drag.order
          .map((id) => story.pages.find((page) => page.id === id))
          .filter((page) => page !== undefined)
      : story.pages,
  );
  const reduceMotion =
    typeof matchMedia === "function" &&
    matchMedia("(prefers-reduced-motion: reduce)").matches;
</script>

<nav aria-label="Pages" class="min-h-0 min-w-0">
  <ol
    {@attach drag.list}
    class="relative flex gap-3 overflow-x-auto p-3 lg:h-full lg:flex-col lg:overflow-x-visible lg:overflow-y-auto lg:pb-20"
  >
    {#each shown as page (page.id)}
      {@const i = story.pages.indexOf(page)}
      {@const drawing = drawingFor(page, story)}
      {@const current = page.id === currentId}
      {@const lifted = drag.dragId === page.id}
      <li
        data-id={page.id}
        class="group relative w-32 shrink-0 self-start lg:w-full {lifted
          ? 'z-10 cursor-grabbing drop-shadow-xl'
          : ''}"
        animate:flip={{ duration: lifted || reduceMotion ? 0 : 200 }}
      >
        <button
          type="button"
          class="flex w-full items-start gap-2 rounded-lg p-1 text-left {current
            ? 'bg-pink-100'
            : 'hover:bg-slate-200/60'}"
          aria-current={current ? "page" : undefined}
          aria-label="Page {i + 1}{page.text ? `: ${page.text}` : ''}"
          onclick={() => onshow(page.id)}
        >
          <span
            class="w-5 shrink-0 pt-0.5 text-right text-sm font-semibold text-slate-600"
            aria-hidden="true">{i + 1}</span
          >
          <span
            class="block min-w-0 flex-1 overflow-hidden rounded ring-1 {current
              ? 'ring-2 ring-accent'
              : 'ring-black/15'}"
          >
            {#if drawing}
              <PageView
                {drawing}
                pictures={page.pictures}
                lineArt={app.settings.highContrast}
                small
              />
            {:else}
              <span class="block aspect-[792/612] bg-white"></span>
            {/if}
          </span>
        </button>
        {#if !drag.dragId}
          <button
            type="button"
            data-no-drag
            class="{action} {current
              ? touchShown
              : ''} top-1.5 hover:text-red-700 lg:top-2"
            aria-label="Delete page {i + 1}"
            title="Delete"
            onclick={() => ondelete(page.id)}
          >
            <Icon name="trash" class="size-4" />
          </button>
          <button
            type="button"
            data-no-drag
            class="{action} {current ? touchShown : ''} bottom-1.5 lg:bottom-2"
            aria-label="Duplicate page {i + 1}"
            title="Duplicate"
            disabled={!canAdd}
            onclick={() => onduplicate(page.id)}
          >
            <Icon name="copy" class="size-4" />
          </button>
        {/if}
      </li>
    {/each}
    <li class="w-32 shrink-0 lg:w-full">
      <button
        type="button"
        class="flex aspect-[792/612] w-full flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-slate-300 pl-7 font-semibold text-slate-600 hover:border-accent hover:text-accent-dark disabled:opacity-40 lg:aspect-auto lg:min-h-16 lg:flex-row"
        disabled={!canAdd}
        onclick={onadd}
      >
        <Icon name="plus" class="size-5" />
        Add page
      </button>
    </li>
  </ol>
</nav>
