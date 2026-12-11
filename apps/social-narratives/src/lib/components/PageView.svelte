<!--
  One Page, drawn from its geometry (src/lib/page/geometry.ts) as an SVG in PDF
  points, so it looks the same at any size and the same as the Story PDF. Used for
  the Builder's page, thumbnails, the Story List and the Reading View.
-->
<script lang="ts">
  import type { Snippet } from "svelte";
  import { FONT_FAMILY } from "#lib/page/font.ts";
  import type { PageDrawing } from "#lib/page/geometry.ts";

  let {
    drawing,
    label,
    hideText = false,
    placeholder = "",
    children,
  }: {
    drawing: PageDrawing;
    /** What a screen reader hears; leave out where the Page is decoration. */
    label?: string;
    /** Leave the Text out (the Builder shows it in its editor instead). */
    hideText?: boolean;
    /** Faint words shown where a Page has no Text yet (Builder only). */
    placeholder?: string;
    /** Extra drawing on top, in the same points. */
    children?: Snippet;
  } = $props();

  const { width, height, textBox, text } = $derived(drawing);
</script>

<svg
  viewBox="0 0 {width} {height}"
  class="block h-auto w-full"
  role={label ? "img" : undefined}
  aria-label={label}
  aria-hidden={label ? undefined : "true"}
  focusable="false"
>
  <rect {width} {height} fill={drawing.background} />
  {#if !hideText}
    <g
      fill={drawing.textColor}
      font-family="'{FONT_FAMILY}', sans-serif"
      font-size={text.size}
      text-anchor="middle"
      style="font-kerning: none"
    >
      {#each text.lines as line, i (i)}
        {#if line.text}
          <text x={line.center} y={line.baseline} xml:space="preserve"
            >{line.text}</text
          >
        {/if}
      {/each}
    </g>
    {#if text.lines.length === 0 && placeholder}
      <text
        x={textBox.x + textBox.w / 2}
        y={textBox.y + textBox.h / 2}
        dominant-baseline="middle"
        text-anchor="middle"
        font-family="'{FONT_FAMILY}', sans-serif"
        font-size="28"
        fill={drawing.textColor}
        opacity="0.45">{placeholder}</text
      >
    {/if}
  {/if}
  {@render children?.()}
</svg>
