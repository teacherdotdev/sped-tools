<script lang="ts">
  import "./layout.css";
  import { applyHighContrast } from "@sped-tools/shared/highContrast.ts";
  import { keepRecolored } from "@sped-tools/shared/arasaac/saved.ts";
  import { page } from "$app/state";
  import HelpButton from "@sped-tools/shared/components/HelpButton.svelte";
  import StorageNotice from "@sped-tools/shared/components/StorageNotice.svelte";
  import favicon from "@sped-tools/shared/assets/apps/social-narratives.svg";
  import { app } from "#lib/state.svelte.ts";
  import type { LayoutProps } from "./$types";

  let { children }: LayoutProps = $props();

  // High contrast covers the whole page, so the symbol picker shows line art too.
  $effect(() => applyHighContrast(app.settings.highContrast));

  // Keep recolored pictograms in use stored on this device, so Stories work offline.
  $effect(() => {
    keepRecolored(app.symbolsInUse);
  });
</script>

<svelte:head>
  <link rel="icon" href={favicon} type="image/svg+xml" />
  <link rel="icon" href="/favicon.png" sizes="32x32" type="image/png" />
  <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
</svelte:head>

{@render children()}

<!-- On every page but the Reading View, which is the child's full screen. -->
{#if !page.route.id?.startsWith("/read")}
  <HelpButton />
{/if}

<!-- Once per device, on opening the Story List or adding a photo: keep a backup. -->
<StorageNotice things="stories" />
