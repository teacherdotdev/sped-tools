<!--
  The Page in the middle of the Builder. It is drawn like every other Page, with
  controls laid over it:

  - Text: an editor over the text box, so the Adult types straight onto the Page.
    While they type, it shows the words at the size the Page has shrunk them to;
    the rest of the time the drawing does, with the exact line breaks of the PDF.
  - Pictures: each one is a button that changes it. Until a picture Layout has a
    Picture, the words have the whole Page and a small "Add a picture" button sits
    in the top margin (it's never drawn in the PDF).
-->
<script lang="ts">
  import Icon from "@sped-tools/shared/components/Icon.svelte";
  import { FONT_FAMILY } from "#lib/page/font.ts";
  import {
    LINE_HEIGHT,
    type Box,
    type PageDrawing,
    type TextDrawing,
  } from "#lib/page/geometry.ts";
  import type { Page } from "#lib/types.ts";
  import PageView from "./PageView.svelte";

  let {
    page,
    number,
    drawing,
    placeholder,
    lineArt,
    ontext,
    onpicture,
  }: {
    page: Page;
    /** Counted from 1, for what a screen reader hears. */
    number: number;
    drawing: PageDrawing;
    /** Faint words laid out where a Page has no Text yet. */
    placeholder?: TextDrawing;
    lineArt: boolean;
    ontext: (text: string) => void;
    /** Choose the Picture for slot `index` (one past the last adds a Picture). */
    onpicture: (index: number) => void;
  } = $props();

  let editing = $state(false);
  /** What the editor holds: the Page's words, except while the Adult types. */
  let value = $state("");

  /** Where a box goes, as percentages of the Page. */
  function place(box: Box) {
    return `left:${(box.x / drawing.width) * 100}%;top:${(box.y / drawing.height) * 100}%;width:${(box.w / drawing.width) * 100}%;height:${(box.h / drawing.height) * 100}%`;
  }

  // Follow the Page's words, but never while the Adult is typing: putting back the
  // tidied words would move the cursor.
  $effect.pre(() => {
    const text = page.text;
    if (!editing) value = text;
  });
</script>

<div class="overflow-hidden rounded-lg shadow-lg ring-1 ring-black/10">
  <PageView
    {drawing}
    pictures={page.pictures}
    {lineArt}
    hideText={editing}
    placeholder={editing ? undefined : placeholder}
  >
    {#if page.layout !== "text" && page.pictures.length === 0}
      <!-- In the top margin, where words never go. Not part of the Page itself. -->
      <button
        type="button"
        class="absolute top-[1.2%] left-1/2 flex -translate-x-1/2 items-center gap-[0.6cqw] rounded-full border-2 border-dashed border-current px-[1.4cqw] py-[0.35cqw] text-[1.5cqw] font-semibold opacity-60 hover:opacity-100"
        style:color={drawing.textColor}
        onclick={() => onpicture(0)}
      >
        <Icon name="photo" class="size-[2.2cqw]" />
        Add a picture
      </button>
    {/if}
    {#each drawing.pictures as box, i (i)}
      <button
        type="button"
        class="absolute rounded-lg hover:ring-4 hover:ring-blue-500/40"
        style={place(box)}
        aria-label="Change picture {i + 1}: {page.pictures[i]?.label ||
          'picture'}"
        title="Change picture"
        onclick={() => onpicture(i)}
      ></button>
    {/each}
    <div
      class="absolute flex flex-col justify-center"
      style={place(drawing.textBox)}
    >
      <div
        bind:innerText={value}
        contenteditable="plaintext-only"
        role="textbox"
        tabindex="0"
        aria-multiline="true"
        aria-label="Words on page {number}"
        spellcheck="true"
        class="max-h-full w-full cursor-text overflow-hidden text-center break-words whitespace-pre-wrap outline-offset-4 focus:outline-2 focus:outline-blue-700/60 {editing
          ? ''
          : 'text-transparent'}"
        style:font-family="'{FONT_FAMILY}', sans-serif"
        style:font-size="{(drawing.text.size / drawing.width) * 100}cqw"
        style:line-height={LINE_HEIGHT}
        style:color={editing ? drawing.textColor : undefined}
        style:caret-color={drawing.textColor}
        style:font-kerning="none"
        onfocus={() => (editing = true)}
        onblur={() => {
          editing = false;
          value = page.text;
        }}
        oninput={(event) => ontext(event.currentTarget.innerText)}
      ></div>
    </div>
  </PageView>
</div>
