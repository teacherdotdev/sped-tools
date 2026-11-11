<!--
  Settings row: carry favorites and photos between the SpEd Tools apps. "Download
  favorites" saves a file of this app's favorite symbols and every photo on the device;
  "Add favorites file" adds one, made in any of the apps, here. The app's favorites
  come in as props, so this never touches the app's state itself.
-->
<script lang="ts">
  import { onMount } from "svelte";
  import { APP_NAMES, appName } from "../app.ts";
  import type { SymbolRef } from "../types.ts";
  import { downloadBlob, formatBytes, shareableFile } from "./backup.ts";
  import {
    addFavoritesFilePhotos,
    exportFavorites,
    favoritesFilename,
    readFavoritesFile,
  } from "./favorites.ts";
  import { BackupError } from "./manifest.ts";

  let {
    favorites,
    onadd,
  }: {
    /** This app's favorites, newest first. */
    favorites: readonly SymbolRef[];
    /** Add favorites from a file to the app's (skipping ones it has); returns how many were new. */
    onadd: (refs: SymbolRef[]) => number;
  } = $props();

  const others = Object.values(APP_NAMES)
    .filter((name) => name !== appName())
    .join(", ");

  let exporting = $state(false);
  let adding = $state(false);
  let ready = $state<{
    url: string;
    filename: string;
    size: number;
    file: File | null;
  } | null>(null);
  let message = $state<{ kind: "ok" | "error"; text: string } | null>(null);

  onMount(() => () => {
    if (ready) URL.revokeObjectURL(ready.url);
  });

  function plural(n: number, word: string) {
    return `${n} ${word}${n === 1 ? "" : "s"}`;
  }

  async function onDownload() {
    if (exporting) return;
    exporting = true;
    message = null;
    if (ready) {
      URL.revokeObjectURL(ready.url);
      ready = null;
    }
    try {
      const blob = await exportFavorites($state.snapshot(favorites));
      const filename = favoritesFilename();
      ready = {
        url: URL.createObjectURL(blob),
        filename,
        size: blob.size,
        file: shareableFile(blob, filename),
      };
      downloadBlob(blob, filename);
    } catch {
      message = {
        kind: "error",
        text: "The favorites file couldn't be made. Please try again.",
      };
    } finally {
      exporting = false;
    }
  }

  async function onShare() {
    if (!ready?.file) return;
    try {
      await navigator.share({ files: [ready.file], title: ready.filename });
    } catch {
      // Cancelled, or sharing failed: the save link is still there.
    }
  }

  async function onPicked(event: Event) {
    const input = event.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    input.value = "";
    if (!file || adding) return;
    adding = true;
    message = null;
    try {
      const parsed = await readFavoritesFile(file);
      const result = await addFavoritesFilePhotos(parsed);
      const added = onadd(result.favorites);
      const from = parsed.manifest.from
        ? ` from ${APP_NAMES[parsed.manifest.from]}`
        : "";
      let text = `Added ${plural(result.photos, "photo")} and ${plural(added, "new favorite")}${from}.`;
      if (parsed.missing > 0) {
        text += ` ${plural(parsed.missing, "photo")} couldn't be read and ${parsed.missing === 1 ? "was" : "were"} skipped.`;
      }
      message = { kind: "ok", text };
    } catch (err) {
      message = {
        kind: "error",
        text:
          err instanceof BackupError
            ? err.message
            : "The favorites file couldn't be added. Nothing was changed. Please try again.",
      };
    } finally {
      adding = false;
    }
  }
</script>

<div class="py-4">
  <div
    class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6"
  >
    <div>
      <h3 class="font-semibold">Share favorites between apps</h3>
      <p class="text-sm text-slate-600">
        A file with your {plural(favorites.length, "favorite")} and photos, to add
        to {others} (or this app on another device).
      </p>
    </div>
    <div class="flex shrink-0 flex-wrap gap-2">
      <button
        type="button"
        class="min-h-11 rounded-full border-2 border-slate-300 px-4 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
        onclick={onDownload}
        disabled={exporting}
      >
        {exporting ? "Making file…" : "Download favorites"}
      </button>
      <label
        class="inline-flex min-h-11 cursor-pointer items-center rounded-full border-2 border-slate-300 px-4 font-semibold text-slate-700 focus-within:outline-3 focus-within:outline-blue-700 hover:bg-slate-50 {adding
          ? 'pointer-events-none opacity-60'
          : ''}"
      >
        {adding ? "Adding…" : "Add favorites file"}
        <input
          type="file"
          accept=".zip,application/zip,application/x-zip-compressed"
          class="sr-only"
          onchange={onPicked}
          disabled={adding}
        />
      </label>
    </div>
  </div>

  {#if ready}
    <div
      class="mt-3 flex flex-col gap-2 rounded-xl bg-green-50 px-4 py-3 text-green-900 sm:flex-row sm:items-center sm:justify-between"
    >
      <p class="text-sm">
        Favorites file ready ({formatBytes(ready.size)}). Open the other app's
        Settings and choose <strong>Add favorites file</strong>.
      </p>
      <div class="flex flex-wrap gap-2">
        <!-- A blob: URL for the file just made, not a page of the app. -->
        <!-- eslint-disable svelte/no-navigation-without-resolve -->
        <a
          href={ready.url}
          download={ready.filename}
          class="inline-flex min-h-11 items-center rounded-full border border-green-600 bg-white px-4 font-semibold whitespace-nowrap text-green-800"
          >Save file</a
        >
        <!-- eslint-enable svelte/no-navigation-without-resolve -->
        {#if ready.file}
          <button
            type="button"
            class="min-h-11 rounded-full border border-green-600 bg-white px-4 font-semibold text-green-800"
            onclick={onShare}>Share…</button
          >
        {/if}
      </div>
    </div>
  {/if}
  {#if message}
    <p
      class="mt-3 rounded-xl px-4 py-3 text-sm {message.kind === 'ok'
        ? 'bg-green-50 text-green-900'
        : 'bg-red-50 text-red-800'}"
      role={message.kind === "ok" ? "status" : "alert"}
    >
      {message.text}
    </p>
  {/if}
</div>
