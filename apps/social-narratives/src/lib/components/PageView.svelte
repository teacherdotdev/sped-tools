<!--
  One Page, drawn from its geometry (src/lib/page/geometry.ts) in PDF points, so it
  looks the same at any size and the same as the Story PDF. The background and Text
  are an SVG; each Picture sits over it in its box, shown whole, through the shared
  `SymbolImage` (photos, recolored and line-art symbols, and missing pictures).
  Used for the Builder's Page, thumbnails, the Story List and the Reading View.
-->
<script lang="ts">
  import SymbolImage from "@sped-tools/shared/components/SymbolImage.svelte";
  import type { Snippet } from "svelte";
  import { FONT_FAMILY } from "#lib/page/font.ts";
  import type { Box, PageDrawing, TextDrawing } from "#lib/page/geometry.ts";
  import type { SymbolRef } from "#lib/types.ts";

  let {
    drawing,
    pictures,
    lineArt = false,
    small = false,
    label,
    hideText = false,
    placeholder,
    children,
  }: {
    drawing: PageDrawing;
    /** The Page's Pictures, one per box in `drawing.pictures`. */
    pictures: readonly SymbolRef[];
    /** High contrast: symbols as bright line art. */
    lineArt?: boolean;
    /** A thumbnail: load the smaller pictograms. */
    small?: boolean;
    /** What a screen reader hears; leave out where the Page is decoration. */
    label?: string;
    /** Leave the Text out (the Builder shows it in its editor instead). */
    hideText?: boolean;
    /** Faint words laid out where a Page has no Text yet (Builder only). */
    placeholder?: TextDrawing;
    /** More on top (the Builder's editor and picture buttons). */
    children?: Snippet;
  } = $props();

  const { width, height, text } = $derived(drawing);

  /** Where a box goes, as percentages of the Page. */
  function place(box: Box) {
    return `left:${(box.x / width) * 100}%;top:${(box.y / height) * 100}%;width:${(box.w / width) * 100}%;height:${(box.h / height) * 100}%`;
  }
</script>

<div
  class="[container-type:inline-size] relative w-full"
  role={label ? "img" : undefined}
  aria-label={label}
>
  <svg
    viewBox="0 0 {width} {height}"
    class="block h-auto w-full"
    aria-hidden="true"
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
        <g
          fill={drawing.textColor}
          font-family="'{FONT_FAMILY}', sans-serif"
          font-size={placeholder.size}
          text-anchor="middle"
          opacity="0.45"
          style="font-kerning: none"
        >
          {#each placeholder.lines as line, i (i)}
            <text x={line.center} y={line.baseline}>{line.text}</text>
          {/each}
        </g>
      {/if}
    {/if}
  </svg>
  {#each drawing.pictures as box, i (i)}
    {#if pictures[i]}
      <div class="absolute" style={place(box)} aria-hidden="true">
        <SymbolImage symbol={pictures[i]} {lineArt} size={small ? 300 : 500} />
      </div>
    {/if}
  {/each}
  {@render children?.()}
</div>
