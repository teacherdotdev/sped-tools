<!-- Sheet for choosing the board's grid, from 2 × 1 (two choices) to 5 × 2 (ten). -->
<script lang="ts">
  import Modal from "@sped-tools/shared/components/Modal.svelte";
  import { LAYOUTS, type LayoutId } from "#lib/types.ts";

  let {
    selected,
    hiddenBy,
    onselect,
    onclose,
  }: {
    selected: LayoutId;
    /** How many filled choices a layout would hide. */
    hiddenBy: (layout: LayoutId) => number;
    onselect: (layout: LayoutId) => void;
    onclose: () => void;
  } = $props();
</script>

<Modal title="Layout" size="small" {onclose}>
  <div class="flex flex-col gap-4 overflow-y-auto p-5">
    <div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {#each LAYOUTS as layout (layout.id)}
        {@const current = layout.id === selected}
        {@const size = layout.columns * layout.rows}
        {@const hidden = current ? 0 : hiddenBy(layout.id)}
        <button
          type="button"
          class="flex flex-col items-center gap-2 rounded-2xl p-3 ring-1 transition active:scale-95 {current
            ? 'bg-pink-50 ring-2 ring-accent'
            : 'bg-white ring-slate-200 hover:bg-slate-50'}"
          aria-pressed={current}
          data-autofocus={current ? "" : undefined}
          onclick={() => onselect(layout.id)}
        >
          <span
            class="grid h-12 w-16 gap-0.5"
            style:grid-template-columns="repeat({layout.columns}, 1fr)"
            aria-hidden="true"
          >
            {#each { length: size }, i (i)}
              <span
                class="rounded-[3px] {current ? 'bg-accent' : 'bg-slate-300'}"
              ></span>
            {/each}
          </span>
          <span class="text-lg leading-none font-bold">
            {layout.columns} × {layout.rows}
          </span>
          <span class="text-sm text-slate-600">
            {size} choices{#if hidden > 0}<br /><span class="text-amber-700"
                >hides {hidden}</span
              >{/if}
          </span>
        </button>
      {/each}
    </div>
    <p class="text-sm leading-relaxed text-slate-600">
      Across × down, on a landscape screen; turned sideways on a portrait one so
      the pictures stay big. Pictures a smaller layout hides come back with a
      bigger one.
    </p>
  </div>
</Modal>
