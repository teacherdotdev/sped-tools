<script lang="ts">
  import "./layout.css";
  import { keepRecolored } from "#lib/arasaac/saved.ts";
  import favicon from "#lib/assets/favicon.svg";
  import { app } from "#lib/state.svelte.ts";
  import type { LayoutProps } from "./$types";

  let { children }: LayoutProps = $props();

  // Keep recolored pictograms in use stored on this device, so the board works offline.
  $effect(() => {
    keepRecolored([app.board.reinforcer, ...app.recents, ...app.favorites]);
  });

  // High contrast styles (`hc:` in layout.css) follow this attribute. It's on the
  // document, not the board, so the symbol picker's sheet shows line art the same way.
  $effect(() => {
    const root = document.documentElement;
    if (app.settings.highContrast) root.dataset.contrast = "high";
    else delete root.dataset.contrast;
  });
</script>

<svelte:head>
  <link rel="icon" href={favicon} />
</svelte:head>

{@render children()}
