<!--
  The controls beside the Page in the Builder: its Pictures, and deleting it. Each
  control changes only the Page on show.
-->
<script lang="ts">
  import Icon from "@sped-tools/shared/components/Icon.svelte";
  import SymbolImage from "@sped-tools/shared/components/SymbolImage.svelte";
  import { app } from "#lib/state.svelte.ts";
  import type { Page, Story } from "#lib/types.ts";

  let {
    story,
    page,
    number,
    onpicture,
    ondelete,
  }: {
    story: Story;
    page: Page;
    /** Counted from 1. */
    number: number;
    /** Choose the Picture for slot `index`. */
    onpicture: (index: number) => void;
    ondelete: () => void;
  } = $props();

  const heading = "text-sm font-bold tracking-wide text-slate-500 uppercase";
  const small =
    "inline-flex min-h-10 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-slate-700 hover:bg-slate-100";
  const outline =
    "inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-slate-300 px-4 font-semibold text-slate-700 hover:bg-slate-50";
</script>

<div class="flex flex-col gap-6">
  <h2 class="font-bold">
    Page {number}
    <span class="font-normal text-slate-500"> of {story.pages.length}</span>
  </h2>

  <section class="flex flex-col gap-2" aria-labelledby="pictures-title">
    <h3 id="pictures-title" class={heading}>Pictures</h3>
    {#if page.pictures.length === 0}
      <button type="button" class={outline} onclick={() => onpicture(0)}>
        <Icon name="photo" class="size-5" />
        Add a picture
      </button>
    {:else}
      <ul class="flex flex-col gap-2">
        {#each page.pictures as picture, i (i)}
          <li class="flex items-center gap-2">
            <span
              class="size-12 shrink-0 rounded-lg bg-white p-1 ring-1 ring-slate-200 hc:bg-black"
            >
              <SymbolImage
                symbol={picture}
                size={300}
                lineArt={app.settings.highContrast}
              />
            </span>
            <span
              class="line-clamp-2 min-w-0 flex-1 text-sm font-semibold break-words"
            >
              {picture.label || "Picture"}
            </span>
            <button
              type="button"
              class={small}
              aria-label="Change picture {i + 1}"
              onclick={() => onpicture(i)}>Change</button
            >
            <button
              type="button"
              class="{small} px-2"
              aria-label="Remove picture {i + 1}"
              title="Remove"
              onclick={() => app.removePicture(story.id, page.id, i)}
            >
              <Icon name="close" class="size-5" />
            </button>
          </li>
        {/each}
      </ul>
    {/if}
  </section>

  <button type="button" class="{outline} self-start" onclick={ondelete}>
    <Icon name="trash" class="size-5" />
    Delete page
  </button>
</div>
