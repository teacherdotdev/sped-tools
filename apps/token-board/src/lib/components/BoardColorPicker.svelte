<!--
  The board color swatches, in their two groups (classroom colors, then high contrast,
  the only one with a visible heading).
  Used by the palette pop-up on the board and by the Board section of settings. Each
  swatch is a button named for its color; the current color is pressed and ticked.
-->
<script lang="ts">
  import {
    BOARD_COLOR_GROUPS,
    BOARD_COLORS,
    type BoardColor,
  } from "#lib/boardColors.ts";
  import Icon from "@sped-tools/shared/components/Icon.svelte";

  let {
    selected,
    onselect,
    size = "large",
    autofocus = false,
  }: {
    selected: BoardColor;
    onselect: (color: BoardColor) => void;
    /** "large" for the palette pop-up; "small" for the settings row. */
    size?: "large" | "small";
    /** Mark the selected swatch for a surrounding `Modal` to focus when it opens. */
    autofocus?: boolean;
  } = $props();

  const groupId = `board-colors-${Math.random().toString(36).slice(2, 9)}`;
</script>

<div class="flex flex-col {size === 'large' ? 'gap-5' : 'gap-4'}">
  {#each BOARD_COLOR_GROUPS as group (group.id)}
    <!-- Only high contrast gets a visible heading; the classroom colors come first
         and need no title, so screen readers get theirs from aria-label. -->
    {@const titled = group.id === "highContrast"}
    <div
      role="group"
      aria-labelledby={titled ? `${groupId}-${group.id}` : undefined}
      aria-label={titled ? undefined : group.title}
      class="flex flex-col gap-2"
    >
      {#if titled}
        <p
          id="{groupId}-{group.id}"
          class="text-sm font-semibold text-slate-600"
        >
          {group.title}
        </p>
      {/if}
      <!-- Four a row (all in one row on wider settings), so rows come out even. -->
      <div
        class={size === "large"
          ? "grid w-fit grid-cols-4 gap-3"
          : "grid w-fit grid-cols-4 gap-2 sm:flex sm:flex-wrap"}
      >
        {#each BOARD_COLORS.filter((color) => color.group === group.id) as color (color.id)}
          {@const checked = color.id === selected}
          <button
            type="button"
            class="inline-flex shrink-0 items-center justify-center rounded-full border-2 border-black/20 transition focus-visible:outline-offset-3 active:scale-95 {size ===
            'large'
              ? 'size-16'
              : 'size-12'} {checked
              ? 'ring-3 ring-slate-900 ring-offset-3'
              : ''}"
            style:background-color={color.hex}
            aria-label={color.name}
            aria-pressed={checked}
            title={color.name}
            data-autofocus={autofocus && checked ? "" : undefined}
            onclick={() => onselect(color.id)}
          >
            {#if checked}
              <Icon
                name="check"
                class="{size === 'large' ? 'size-8' : 'size-7'} {color.text ===
                'light'
                  ? 'text-white'
                  : 'text-slate-900'}"
              />
            {/if}
          </button>
        {/each}
      </div>
    </div>
  {/each}
</div>
