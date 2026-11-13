<script lang="ts">
  import "./layout.css";
  import { applyHighContrast } from "@sped-tools/shared/highContrast.ts";
  import { keepRecolored } from "@sped-tools/shared/arasaac/saved.ts";
  import favicon from "@sped-tools/shared/assets/apps/first-then.svg";
  import { app } from "#lib/state.svelte.ts";
  import type { LayoutProps } from "./$types";

  let { children }: LayoutProps = $props();

  // Keep recolored pictograms in use stored on this device, so the board works offline.
  // High contrast covers the whole page, so the symbol picker shows line art too.
  $effect(() => applyHighContrast(app.settings.highContrast));

  $effect(() => {
    keepRecolored([...app.board.slots, ...app.recents, ...app.favorites]);
  });
</script>

<svelte:head>
  <link rel="icon" href={favicon} />
</svelte:head>

{@render children()}
