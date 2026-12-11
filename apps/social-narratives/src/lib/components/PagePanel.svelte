<!--
  The controls beside the Page in the Builder: its Layout, Pictures and Picture
  Size, and deleting it. Each control changes only the Page on show. The app
  arranges the Pictures itself; the Adult only chooses them and their order.
-->
<script lang="ts">
  import Icon from "@sped-tools/shared/components/Icon.svelte";
  import SymbolImage from "@sped-tools/shared/components/SymbolImage.svelte";
  import { app } from "#lib/state.svelte.ts";
  import {
    MAX_PICTURES,
    type LayoutId,
    type Page,
    type PictureSize,
    type Story,
    type TextSize,
  } from "#lib/types.ts";
  import Choices from "./Choices.svelte";
  import ColorButton from "./ColorButton.svelte";

  let {
    story,
    page,
    number,
    onpicture,
    onduplicate,
    ondelete,
  }: {
    story: Story;
    page: Page;
    /** Counted from 1. */
    number: number;
    /** Choose the Picture for slot `index` (one past the last adds one). */
    onpicture: (index: number) => void;
    onduplicate: () => void;
    ondelete: () => void;
  } = $props();

  const LAYOUT_OPTIONS: { value: LayoutId; label: string }[] = [
    { value: "above", label: "Picture on top" },
    { value: "beside", label: "Side by side" },
    { value: "text", label: "Words only" },
  ];
  const SIZE_OPTIONS: { value: PictureSize; label: string }[] = [
    { value: "small", label: "Small" },
    { value: "medium", label: "Medium" },
    { value: "large", label: "Large" },
  ];

  const TEXT_SIZE_OPTIONS: { value: TextSize; label: string }[] = [
    { value: "small", label: "Small" },
    { value: "medium", label: "Medium" },
    { value: "large", label: "Large" },
    { value: "xlarge", label: "Extra large" },
  ];

  const textOnly = $derived(page.layout === "text");

  const heading = "text-sm font-bold tracking-wide text-slate-500 uppercase";
  const small =
    "inline-flex min-h-10 min-w-10 items-center justify-center gap-1.5 rounded-full px-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-30 disabled:hover:bg-transparent";
  const outline =
    "inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-slate-300 px-4 font-semibold text-slate-700 hover:bg-slate-50";
</script>

{#snippet layoutPicture(layout: LayoutId)}
  <svg viewBox="0 0 40 30" class="h-6 w-8" aria-hidden="true">
    <rect
      x="0.75"
      y="0.75"
      width="38.5"
      height="28.5"
      rx="2"
      fill="white"
      stroke="currentColor"
      stroke-width="1.5"
    />
    {#if layout === "above"}
      <rect x="13" y="4" width="14" height="12" rx="1" fill="currentColor" />
      <rect x="9" y="20" width="22" height="2.5" rx="1" fill="currentColor" />
      <rect x="12" y="24" width="16" height="2.5" rx="1" fill="currentColor" />
    {:else if layout === "beside"}
      <rect x="4" y="7" width="14" height="16" rx="1" fill="currentColor" />
      <rect x="21" y="11" width="15" height="2.5" rx="1" fill="currentColor" />
      <rect x="21" y="16" width="12" height="2.5" rx="1" fill="currentColor" />
    {:else}
      <rect x="8" y="9" width="24" height="2.5" rx="1" fill="currentColor" />
      <rect x="6" y="14" width="28" height="2.5" rx="1" fill="currentColor" />
      <rect x="10" y="19" width="20" height="2.5" rx="1" fill="currentColor" />
    {/if}
  </svg>
{/snippet}

<div class="flex flex-col gap-6">
  <h2 class="font-bold">
    Page {number}
    <span class="font-normal text-slate-500"> of {story.pages.length}</span>
  </h2>

  <section class="flex flex-col gap-2">
    <h3 class={heading}>Layout</h3>
    <Choices
      label="Layout"
      options={LAYOUT_OPTIONS}
      value={page.layout}
      onchange={(layout) => app.setLayout(story.id, page.id, layout)}
      picture={layoutPicture}
    />
  </section>

  <section class="flex flex-col gap-2" aria-labelledby="pictures-title">
    <h3 id="pictures-title" class={heading}>Pictures</h3>
    {#if textOnly}
      <p class="text-sm text-slate-600">
        {page.pictures.length > 0
          ? "Hidden while this page has words only. Choose another layout to show them again."
          : "Choose another layout to add a picture."}
      </p>
    {:else if page.pictures.length === 0}
      <button type="button" class={outline} onclick={() => onpicture(0)}>
        <Icon name="photo" class="size-5" />
        Add a picture
      </button>
    {:else}
      <ul class="flex flex-col gap-1.5">
        {#each page.pictures as picture, i (i)}
          {@const n = i + 1}
          <li class="flex items-center gap-1">
            <button
              type="button"
              class="size-12 shrink-0 rounded-lg bg-white p-1 ring-1 ring-slate-200 hover:ring-2 hover:ring-accent hc:bg-black"
              aria-label="Change picture {n}: {picture.label || 'picture'}"
              title="Change picture"
              onclick={() => onpicture(i)}
            >
              <SymbolImage
                symbol={picture}
                size={300}
                lineArt={app.settings.highContrast}
              />
            </button>
            <!-- The name only fits beside one Picture; with several, the move
                 buttons need the room and the thumbnails say enough. -->
            <span class="min-w-0 flex-1 truncate px-1 text-sm font-semibold">
              {page.pictures.length === 1 ? picture.label : ""}
            </span>
            {#if page.pictures.length > 1}
              <button
                type="button"
                class={small}
                aria-label="Move picture {n} earlier"
                title="Move earlier"
                disabled={i === 0}
                onclick={() => app.movePicture(story.id, page.id, i, -1)}
              >
                <Icon name="up" class="size-5" />
              </button>
              <button
                type="button"
                class={small}
                aria-label="Move picture {n} later"
                title="Move later"
                disabled={i === page.pictures.length - 1}
                onclick={() => app.movePicture(story.id, page.id, i, 1)}
              >
                <Icon name="down" class="size-5" />
              </button>
            {/if}
            <button
              type="button"
              class={small}
              aria-label="Remove picture {n}"
              title="Remove"
              onclick={() => app.removePicture(story.id, page.id, i)}
            >
              <Icon name="close" class="size-5" />
            </button>
          </li>
        {/each}
      </ul>
      {#if page.pictures.length < MAX_PICTURES}
        <button
          type="button"
          class="{small} self-start px-3 text-slate-600"
          onclick={() => onpicture(page.pictures.length)}
        >
          <Icon name="plus" class="size-4" />
          Add another picture
        </button>
      {/if}
    {/if}
  </section>

  {#if !textOnly}
    <section class="flex flex-col gap-2">
      <h3 class={heading}>Picture size</h3>
      <Choices
        label="Picture size"
        options={SIZE_OPTIONS}
        value={page.pictureSize}
        onchange={(size) => app.setPictureSize(story.id, page.id, size)}
      />
    </section>
  {/if}

  <section class="flex flex-col gap-2">
    <h3 class={heading}>Page color</h3>
    <ColorButton
      title="Color for page {number}"
      color={page.background ?? story.background}
      note={page.background ? undefined : "(same as the story)"}
      onselect={(color) => app.setPageBackground(story.id, page.id, color)}
      onfollow={page.background
        ? () => app.setPageBackground(story.id, page.id, null)
        : undefined}
    />
  </section>

  <section class="flex flex-col gap-2">
    <h3 class={heading}>This page</h3>
    <div class="flex flex-wrap gap-1">
      <button
        type="button"
        class="{small} px-3"
        disabled={number === 1}
        onclick={() => app.movePage(story.id, number - 1, number - 2)}
      >
        <Icon name="up" class="size-5" />
        Move earlier
      </button>
      <button
        type="button"
        class="{small} px-3"
        disabled={number === story.pages.length}
        onclick={() => app.movePage(story.id, number - 1, number)}
      >
        <Icon name="down" class="size-5" />
        Move later
      </button>
      <button
        type="button"
        class="{small} px-3"
        disabled={!app.canAddPage(story.id)}
        onclick={onduplicate}
      >
        <Icon name="copy" class="size-5" />
        Duplicate
      </button>
      <button type="button" class="{small} px-3" onclick={ondelete}>
        <Icon name="trash" class="size-5" />
        Delete
      </button>
    </div>
  </section>

  <div class="flex flex-col gap-6 border-t border-slate-200 pt-5">
    <h2 class="font-bold">Whole story</h2>
    <section class="flex flex-col gap-2">
      <h3 class={heading}>Background color</h3>
      <ColorButton
        title="Color for the whole story"
        color={story.background}
        onselect={(color) => app.setBackground(story.id, color)}
      />
      {#if app.settings.highContrast}
        <p class="text-xs text-slate-500">
          High contrast is on, so every page shows black and white. Your colors
          come back when it's turned off in Settings.
        </p>
      {/if}
    </section>
    <section class="flex flex-col gap-2">
      <h3 class={heading}>Text size</h3>
      <Choices
        label="Text size"
        class="grid grid-cols-2 gap-1.5"
        options={TEXT_SIZE_OPTIONS}
        value={story.textSize}
        onchange={(size) => app.setTextSize(story.id, size)}
      >
        {#snippet picture(size: TextSize)}
          <span
            class="leading-none font-bold"
            style:font-size={{
              small: "0.8rem",
              medium: "1rem",
              large: "1.25rem",
              xlarge: "1.55rem",
            }[size]}
            aria-hidden="true">Aa</span
          >
        {/snippet}
      </Choices>
      <p class="text-xs text-slate-500">
        The largest the words get. A page with more words makes them smaller to
        fit.
      </p>
    </section>
  </div>
</div>
