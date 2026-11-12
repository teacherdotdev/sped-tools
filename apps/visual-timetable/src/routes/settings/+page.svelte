<script lang="ts">
  import { resolve } from "$app/paths";
  import AppearancePicker from "@sped-tools/shared/arasaac/AppearancePicker.svelte";
  import Attribution from "@sped-tools/shared/arasaac/Attribution.svelte";
  import logo from "@sped-tools/shared/assets/teacher-dev-logo.svg";
  import HighContrastSetting from "@sped-tools/shared/components/HighContrastSetting.svelte";
  import Icon from "@sped-tools/shared/components/Icon.svelte";
  import FavoritesFilePanel from "@sped-tools/shared/uploads/FavoritesFilePanel.svelte";
  import PrintInstructions from "#lib/components/PrintInstructions.svelte";
  import PrintSheet from "#lib/components/PrintSheet.svelte";
  import { app } from "#lib/state.svelte.ts";
  import type { Language } from "#lib/types.ts";

  const languages: { id: Language; label: string }[] = [
    { id: "en", label: "English" },
    { id: "es", label: "Español" },
  ];

  const card =
    "divide-y divide-slate-100 rounded-2xl bg-white px-4 shadow-sm sm:px-5";
  const row =
    "flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6";
  /** The timetable to print: the open one, unless another is picked here. */
  let printId = $state<string | null>(null);
  const toPrint = $derived(
    app.timetables.find((t) => t.id === printId) ?? app.current,
  );

  const sectionTitle =
    "px-1 pb-2 text-sm font-bold tracking-wide text-slate-500 uppercase";
</script>

<svelte:head>
  <title>Settings · Visual Timetable</title>
</svelte:head>

<div class="min-h-screen-safe bg-board-bg print:hidden">
  <header
    class="sticky top-0 z-10 border-b border-slate-200 bg-white text-slate-800"
  >
    <div class="mx-auto flex max-w-3xl items-center gap-2 px-2 py-2">
      <a
        href={resolve("/")}
        class="inline-flex min-h-11 items-center gap-1 rounded-full pr-4 pl-2 font-semibold text-slate-600 active:bg-slate-100"
      >
        <Icon name="back" class="size-6" />
        Back to timetable
      </a>
      <h1 class="sr-only">Settings</h1>
    </div>
  </header>

  <main class="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-5">
    <section aria-labelledby="display-title">
      <h2 id="display-title" class={sectionTitle}>Display</h2>
      <div class={card}>
        <HighContrastSetting
          on={app.settings.highContrast}
          onchange={(on) => app.setHighContrast(on)}
          description="For students with low vision, such as with CVI: symbols are drawn as bright yellow lines on black, on every timetable."
        />
      </div>
    </section>

    <section aria-labelledby="symbols-title">
      <h2 id="symbols-title" class={sectionTitle}>Symbols</h2>
      <div class={card}>
        <div class={row}>
          <div>
            <h3 id="language-title" class="font-semibold">Search language</h3>
            <p class="text-sm text-slate-600">
              Also used for the words beside symbols.
            </p>
          </div>
          <div
            role="radiogroup"
            aria-labelledby="language-title"
            class="inline-flex shrink-0 self-start rounded-full bg-slate-100 p-1 sm:self-auto"
          >
            {#each languages as lang (lang.id)}
              {@const checked = app.settings.language === lang.id}
              <label
                class="relative inline-flex min-h-11 cursor-pointer items-center rounded-full px-4 font-semibold whitespace-nowrap has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-blue-700 {checked
                  ? 'bg-accent text-white shadow'
                  : 'text-slate-700'}"
              >
                <input
                  type="radio"
                  name="language"
                  class="sr-only"
                  {checked}
                  onchange={() => app.setLanguage(lang.id)}
                />
                {lang.label}
              </label>
            {/each}
          </div>
        </div>

        <div class="flex flex-col gap-3 py-4">
          <div>
            <h3 class="font-semibold">People in symbols</h3>
            <p class="text-sm text-slate-600">
              Skin and hair color each search starts with. You can change it in
              the search too.
            </p>
          </div>
          <AppearancePicker
            name="default-appearance"
            value={app.settings.appearance}
            onchange={(appearance) => app.setAppearance(appearance)}
          />
        </div>

        <div class={row}>
          <div>
            <h3 class="font-semibold">Recent symbols</h3>
            <p class="text-sm text-slate-600" role="status">
              {app.recents.length} recent, {app.favorites.length} favorites
            </p>
          </div>
          <button
            type="button"
            class="min-h-11 shrink-0 self-start rounded-full border-2 border-slate-300 px-4 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 sm:self-auto"
            disabled={app.recents.length === 0}
            onclick={() => app.clearRecents()}
          >
            Clear recents
          </button>
        </div>
      </div>
    </section>

    <section aria-labelledby="print-title">
      <h2 id="print-title" class={sectionTitle}>Print</h2>
      <div class="{card} flex flex-col gap-4 py-4">
        <PrintInstructions />
        <div
          class="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"
        >
          {#if app.timetables.length > 1}
            <label class="flex min-w-0 flex-col gap-1">
              <span class="font-semibold">Timetable</span>
              <select
                class="min-h-12 min-w-0 rounded-xl border-2 border-slate-300 bg-white px-3 text-lg"
                value={toPrint.id}
                onchange={(event) => (printId = event.currentTarget.value)}
              >
                {#each app.sorted as timetable (timetable.id)}
                  <option value={timetable.id}>{timetable.name}</option>
                {/each}
              </select>
            </label>
          {:else}
            <p class="min-w-0 break-words text-slate-700">
              Prints <strong>{toPrint.name}</strong>
            </p>
          {/if}
          <button
            type="button"
            class="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 self-start rounded-full bg-accent px-6 font-semibold text-white active:bg-accent-dark sm:self-auto"
            onclick={() => window.print()}
          >
            <Icon name="print" class="size-5" />
            Print
          </button>
        </div>
      </div>
    </section>

    <section aria-labelledby="backup-title">
      <h2 id="backup-title" class={sectionTitle}>Photos &amp; backup</h2>
      <div class={card}>
        <FavoritesFilePanel
          favorites={app.favorites}
          onadd={(refs) => app.addFavorites(refs)}
          saved={{
            items: app.timetables,
            onadd: (items) => app.addTimetables(items),
          }}
        />
      </div>
    </section>

    <footer
      class="flex flex-col items-center gap-3 px-1 pb-6 text-center text-sm text-slate-600"
    >
      <p
        class="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 font-semibold"
      >
        <a
          href="https://teacher.dev"
          target="_blank"
          rel="noopener noreferrer"
          class="inline-flex items-center gap-2 hover:underline"
        >
          <img src={logo} alt="" width="20" height="20" />
          Built by teacher.dev
        </a>
        <a href={resolve("/about")} class="hover:underline">About</a>
        <a href={resolve("/privacy")} class="hover:underline">Privacy</a>
      </p>
      <Attribution />
    </footer>
  </main>
</div>

<PrintSheet timetable={toPrint} lineArt={app.settings.highContrast} />
