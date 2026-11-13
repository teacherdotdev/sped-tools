<script lang="ts">
  import { applyHighContrast } from "@sped-tools/shared/highContrast.ts";
  import { untrack } from "svelte";
  import "./layout.css";
  import { keepRecolored } from "@sped-tools/shared/arasaac/saved.ts";
  import favicon from "@sped-tools/shared/assets/apps/token-board.svg";
  import { app } from "#lib/state.svelte.ts";
  import { symbolKey } from "#lib/types.ts";
  import type { LayoutProps } from "./$types";

  let { children }: LayoutProps = $props();

  // Keep recolored pictograms in use stored on this device, so the board works offline.
  // `app.board` is replaced on every token tap, so the effect follows only a string of
  // the symbols in use: it reruns (and starts a storage sync) only when that changes.
  const symbolsInUse = $derived(
    [app.board.reinforcer, ...app.recents, ...app.favorites]
      .map((ref) => (ref ? symbolKey(ref) : ""))
      .join("\n"),
  );
  $effect(() => {
    void symbolsInUse;
    untrack(() =>
      keepRecolored([app.board.reinforcer, ...app.recents, ...app.favorites]),
    );
  });

  // Another tab changed the board or settings (or restored a backup, or cleared
  // storage): read them again, so this tab's next change doesn't overwrite them.
  function onStorage(event: StorageEvent) {
    if (event.key === null || event.key.startsWith("token-board:")) {
      app.reloadFromStorage();
    }
  }

  // High contrast covers the whole page, so the symbol picker shows line art too.
  $effect(() => applyHighContrast(app.settings.highContrast));
</script>

<svelte:window onstorage={onStorage} />

<svelte:head>
  <link rel="icon" href={favicon} />
</svelte:head>

{@render children()}
