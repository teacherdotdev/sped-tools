<!--
  Pick one of a few options, as a row of buttons (a radio group, so arrow keys move
  between them). Used beside the Page for Layout, Picture Size and Text Size.
-->
<script lang="ts" generics="T extends string">
  import type { Snippet } from "svelte";

  let {
    label,
    options,
    value,
    onchange,
    picture,
    class: className = "flex gap-1.5",
  }: {
    /** What a screen reader hears for the group. */
    label: string;
    options: readonly { value: T; label: string }[];
    value: T;
    onchange: (value: T) => void;
    /** A small drawing above each option's words. */
    picture?: Snippet<[T]>;
    /** How the options are laid out (a row, unless given). */
    class?: string;
  } = $props();

  let buttons = $state<HTMLButtonElement[]>([]);

  function onkeydown(event: KeyboardEvent, index: number) {
    const step =
      event.key === "ArrowRight" || event.key === "ArrowDown"
        ? 1
        : event.key === "ArrowLeft" || event.key === "ArrowUp"
          ? -1
          : 0;
    if (!step) return;
    event.preventDefault();
    const next = (index + step + options.length) % options.length;
    onchange(options[next].value);
    buttons[next]?.focus();
  }
</script>

<div role="radiogroup" aria-label={label} class={className}>
  {#each options as option, i (option.value)}
    {@const chosen = option.value === value}
    <button
      bind:this={buttons[i]}
      type="button"
      role="radio"
      aria-checked={chosen}
      tabindex={chosen ? 0 : -1}
      class="flex min-h-11 flex-1 flex-col items-center justify-center gap-1 rounded-lg border-2 px-1.5 py-1.5 text-xs font-semibold {chosen
        ? 'border-accent bg-accent/10 text-slate-900'
        : 'border-slate-200 text-slate-600 hover:border-slate-300 hover:bg-slate-50'}"
      onclick={() => onchange(option.value)}
      onkeydown={(event) => onkeydown(event, i)}
    >
      {@render picture?.(option.value)}
      {option.label}
    </button>
  {/each}
</div>
