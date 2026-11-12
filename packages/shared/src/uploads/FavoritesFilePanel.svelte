<!--
  Settings row: carry favorites and photos between the SpEd Tools apps. "Download
  favorites" saves a file of this app's favorite symbols and every photo on the device;
  "Add favorites file" adds one, made in any of the apps, here. The app's favorites
  come in as props, so this never touches the app's state itself.

  An app that keeps saved boards (`savedConfig()`, e.g. Visual Timetable's timetables)
  passes `saved`: then the file also holds them and is the app's one backup file, so
  this row replaces `BackupPanel`. Adding a file made by this app brings its boards
  back (a board with the same name is replaced, the rest are added); a file from
  another app brings only its favorites and photos.
-->
<script lang="ts">
  import { onMount } from "svelte";
  import Icon from "../components/Icon.svelte";
  import { APP_NAMES, appId, appName, savedConfig } from "../app.ts";
  import type { SymbolRef } from "../types.ts";
  import { downloadBlob, formatBytes, shareableFile } from "./backup.ts";
  import {
    addFavoritesFilePhotos,
    exportFavorites,
    favoritesFilename,
    readFavoritesFile,
  } from "./favorites.ts";
  import { uploadStats, uploadsVersion } from "./db.ts";
  import { BackupError } from "./manifest.ts";

  let {
    favorites,
    onadd,
    saved,
  }: {
    /** This app's favorites, newest first. */
    favorites: readonly SymbolRef[];
    /** Add favorites from a file to the app's (skipping ones it has); returns how many were new. */
    onadd: (refs: SymbolRef[]) => number;
    /** The app's saved boards, when it keeps them (see `savedConfig()`). */
    saved?: {
      items: readonly unknown[];
      /** Add boards from this app's file: same name replaces, the rest are added. */
      onadd: (items: unknown[]) => {
        added: number;
        replaced: number;
        skipped: number;
      };
    };
  } = $props();

  const config = savedConfig();
  const isBackup = $derived(saved !== undefined && config !== undefined);

  let stats = $state<{ count: number; bytes: number } | null>(null);
  $effect(() => {
    if (!isBackup) return;
    uploadsVersion();
    let cancelled = false;
    uploadStats()
      .then((s) => {
        if (!cancelled) stats = s;
      })
      .catch(() => {
        // The count just doesn't show.
      });
    return () => {
      cancelled = true;
    };
  });

  const otherNames = Object.values(APP_NAMES).filter(
    (name) => name !== appName(),
  );
  const others = otherNames.join(", ");
  /** e.g. "First / Then, Token Board or Choice Board". */
  const othersOr = `${otherNames.slice(0, -1).join(", ")} or ${otherNames.at(-1)}`;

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
      const blob = await exportFavorites(
        $state.snapshot(favorites),
        isBackup && saved ? $state.snapshot(saved.items) : undefined,
      );
      const filename = favoritesFilename(
        new Date(),
        isBackup ? appId() : undefined,
      );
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
        text: isBackup
          ? "The backup couldn't be made. Please try again."
          : "The favorites file couldn't be made. Please try again.",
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
      const fromHere = parsed.manifest.from === appId();
      const boards =
        fromHere && saved && config && parsed.manifest.saved
          ? saved.onadd(parsed.manifest.saved)
          : null;
      const from =
        parsed.manifest.from && !fromHere
          ? ` from ${APP_NAMES[parsed.manifest.from]}`
          : "";
      const parts = [
        plural(result.photos, "photo"),
        plural(added, "new favorite"),
      ];
      if (boards && config) {
        parts.push(
          `${boards.added} new ${boards.added === 1 ? config.one : config.many}`,
        );
      }
      let text = `Added ${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}${from}.`;
      if (boards && config && boards.replaced > 0) {
        text += ` Replaced ${boards.replaced} ${boards.replaced === 1 ? config.one : config.many} with the same name.`;
      }
      if (boards && config && boards.skipped > 0) {
        text += ` ${boards.skipped} ${boards.skipped === 1 ? config.one : config.many} didn't fit and ${boards.skipped === 1 ? "was" : "were"} left out.`;
      }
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
            : "The file couldn't be added. Nothing was changed. Please try again.",
      };
    } finally {
      adding = false;
    }
  }
</script>

<div class="py-4">
  <div
    class="flex flex-col gap-3 @xl:flex-row @xl:items-center @xl:justify-between @xl:gap-6"
  >
    {#if isBackup && saved && config}
      <div>
        <h3 class="font-semibold">Backup</h3>
        <p class="text-sm text-slate-600">
          Saved only on this device, so keep a backup. It holds your {saved
            .items.length}
          {saved.items.length === 1 ? config.one : config.many}, {plural(
            favorites.length,
            "favorite",
          )} and {stats ? plural(stats.count, "photo") : "photos"}{stats &&
          stats.count > 0
            ? ` (${formatBytes(stats.bytes)})`
            : ""}. Add it here to bring them back, or in {othersOr} for the favorites
          and photos.
        </p>
      </div>
    {:else}
      <div>
        <h3 class="font-semibold">Share favorites between apps</h3>
        <p class="text-sm text-slate-600">
          A file with your {plural(favorites.length, "favorite")} and photos, to add
          to {others} (or this app on another device).
        </p>
      </div>
    {/if}
    <div class="flex shrink-0 flex-wrap gap-2">
      <button
        type="button"
        class="min-h-11 rounded-full px-4 font-semibold disabled:opacity-60 {isBackup
          ? 'bg-accent text-white'
          : 'border-2 border-slate-300 text-slate-700 hover:bg-slate-50'}"
        onclick={onDownload}
        disabled={exporting}
      >
        {#if isBackup}
          {exporting ? "Making backup…" : "Download backup"}
        {:else}
          {exporting ? "Making file…" : "Download favorites"}
        {/if}
      </button>
      <label
        class="inline-flex min-h-11 cursor-pointer items-center rounded-full border-2 border-slate-300 px-4 font-semibold text-slate-700 focus-within:outline-3 focus-within:outline-blue-700 hover:bg-slate-50 {adding
          ? 'pointer-events-none opacity-60'
          : ''}"
      >
        {adding ? "Adding…" : isBackup ? "Add backup" : "Add favorites file"}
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
      class="mt-3 flex flex-col gap-2 rounded-xl bg-green-50 px-4 py-3 text-green-900 @lg:flex-row @lg:items-center @lg:justify-between"
    >
      <p class="text-sm">
        {#if isBackup}
          Backup ready ({formatBytes(ready.size)}). Didn't download?
        {:else}
          Favorites file ready ({formatBytes(ready.size)}). Open the other app's
          Settings and choose <strong>Add favorites file</strong>.
        {/if}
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

{#if isBackup && config}
  <details class="group py-1">
    <summary
      class="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 font-semibold text-slate-700 [&::-webkit-details-marker]:hidden"
    >
      Good to know
      <Icon
        name="back"
        class="size-5 -rotate-90 transition group-open:rotate-90"
      />
    </summary>
    <ul class="list-disc space-y-1 pb-3 pl-5 text-sm text-slate-600">
      <li>
        Other devices, browsers and Home Screen apps each have their own
        storage.
      </li>
      <li>
        Clearing your browser's website data deletes your photos and {config.many}.
        Your browser may also clear sites that haven't been opened in a while.
      </li>
      <li>
        Adding a backup keeps what's here: a {config.one} with the same name is replaced
        by the backup's, and the rest are added.
      </li>
      <li>
        Added in {othersOr}, the file brings only its favorites and photos.
      </li>
      <li>The backup contains your photos, so keep it private.</li>
    </ul>
  </details>
{/if}
