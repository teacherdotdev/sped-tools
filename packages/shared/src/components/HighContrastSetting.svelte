<!--
  The high contrast switch, the same in every app's settings. One app-wide setting:
  symbols are drawn as bright yellow lines on black, and the board turns black.
  The app keeps the setting and passes it in; `applyHighContrast` (highContrast.ts)
  shows it.
-->
<script lang="ts">
  let {
    on,
    onchange,
    description = "For students with low vision, such as with CVI: symbols are drawn as bright yellow lines on black.",
  }: {
    on: boolean;
    onchange: (on: boolean) => void;
    /** What it changes in this app, if more than the usual. */
    description?: string;
  } = $props();
</script>

<div class="flex items-center justify-between gap-4 py-4 sm:gap-6">
  <div>
    <h3 id="high-contrast-title" class="font-semibold">High contrast</h3>
    <p id="high-contrast-description" class="text-sm text-slate-600">
      {description}
    </p>
  </div>
  <button
    type="button"
    role="switch"
    aria-checked={on}
    aria-labelledby="high-contrast-title"
    aria-describedby="high-contrast-description"
    class="inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-2 rounded-full px-1 focus-visible:outline-3 focus-visible:outline-blue-700"
    onclick={() => onchange(!on)}
  >
    <span
      aria-hidden="true"
      class="w-8 text-right text-sm font-semibold {on
        ? 'text-slate-800'
        : 'text-slate-500'}">{on ? "On" : "Off"}</span
    >
    <span
      aria-hidden="true"
      class="relative h-8 w-14 rounded-full transition-colors {on
        ? 'bg-accent'
        : 'bg-slate-300'}"
    >
      <span
        class="absolute top-1 left-1 size-6 rounded-full bg-white shadow transition-transform motion-reduce:transition-none {on
          ? 'translate-x-6'
          : ''}"
      ></span>
    </span>
  </button>
</div>
