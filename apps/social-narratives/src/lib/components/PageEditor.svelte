<!--
  The Page in the middle of the Builder. It is drawn like every other Page, with an
  editor laid over its text box: the Adult types straight onto the Page. While they
  type, the editor shows the words (at the size the Page has shrunk them to); the
  rest of the time the drawing does, with the exact line breaks of the Story PDF.
-->
<script lang="ts">
  import type { PageDrawing } from "#lib/page/geometry.ts";
  import { FONT_FAMILY } from "#lib/page/font.ts";
  import { LINE_HEIGHT } from "#lib/page/geometry.ts";
  import type { Page } from "#lib/types.ts";
  import PageView from "./PageView.svelte";

  let {
    page,
    number,
    drawing,
    ontext,
  }: {
    page: Page;
    /** Counted from 1, for what a screen reader hears. */
    number: number;
    drawing: PageDrawing;
    ontext: (text: string) => void;
  } = $props();

  let editing = $state(false);
  /** What the editor holds: the Page's words, except while the Adult types. */
  let value = $state("");

  /** A share of the Page's width or height, as a CSS percentage. */
  const across = (n: number) => `${(n / drawing.width) * 100}%`;
  const down = (n: number) => `${(n / drawing.height) * 100}%`;

  // Follow the Page's words, but never while the Adult is typing: putting back the
  // tidied words would move the cursor.
  $effect.pre(() => {
    const text = page.text;
    if (!editing) value = text;
  });
</script>

<div
  class="[container-type:inline-size] relative w-full overflow-hidden rounded-lg shadow-lg ring-1 ring-black/10"
>
  <PageView
    {drawing}
    hideText={editing}
    placeholder={editing ? "" : "Type what happens on this page"}
  />
  <div
    class="absolute flex flex-col justify-center"
    style:left={across(drawing.textBox.x)}
    style:top={down(drawing.textBox.y)}
    style:width={across(drawing.textBox.w)}
    style:height={down(drawing.textBox.h)}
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
</div>
