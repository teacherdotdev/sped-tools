<script lang="ts">
  import { resolve } from "$app/paths";
  import AppearancePicker from "@sped-tools/shared/arasaac/AppearancePicker.svelte";
  import Attribution from "@sped-tools/shared/arasaac/Attribution.svelte";
  import logo from "@sped-tools/shared/assets/teacher-dev-logo.svg";
  import HighContrastSetting from "@sped-tools/shared/components/HighContrastSetting.svelte";
  import Icon from "@sped-tools/shared/components/Icon.svelte";
  import FavoritesFilePanel from "@sped-tools/shared/uploads/FavoritesFilePanel.svelte";
  import { app } from "#lib/state.svelte.ts";
  import type { Language } from "#lib/types.ts";

  interface Toggle {
    id: string;
    title: string;
    description: string;
    on: boolean;
    set: (on: boolean) => void;
  }

  const soundToggles: Toggle[] = $derived([
    {
      id: "chime",
      title: "Chime",
      description: "A bright chime when a student taps a picture.",
      on: app.settings.chime,
      set: (on) => app.setChime(on),
    },
  ]);

  const languages: { id: Language; label: string }[] = [
    { id: "en", label: "English" },
    { id: "es", label: "Español" },
  ];

  const card =
    "divide-y divide-slate-100 rounded-2xl bg-white px-4 shadow-sm sm:px-5";
  const row =
    "flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6";
  const sectionTitle =
    "px-1 pb-2 text-sm font-bold tracking-wide text-slate-500 uppercase";
</script>

<!-- An on/off switch row: the title names the switch, the description explains it. -->
{#snippet toggleRow(toggle: Toggle)}
  <div class="flex items-center justify-between gap-4 py-4 sm:gap-6">
    <div>
      <h3 id="{toggle.id}-title" class="font-semibold">{toggle.title}</h3>
      <p id="{toggle.id}-description" class="text-sm text-slate-600">
        {toggle.description}
      </p>
    </div>
    <button
      type="button"
      role="switch"
      aria-checked={toggle.on}
      aria-labelledby="{toggle.id}-title"
      aria-describedby="{toggle.id}-description"
      class="inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-2 rounded-full px-1 focus-visible:outline-3 focus-visible:outline-blue-700"
      onclick={() => toggle.set(!toggle.on)}
    >
      <span
        aria-hidden="true"
        class="w-8 text-right text-sm font-semibold {toggle.on
          ? 'text-slate-800'
          : 'text-slate-500'}">{toggle.on ? "On" : "Off"}</span
      >
      <span
        aria-hidden="true"
        class="relative h-8 w-14 rounded-full transition-colors {toggle.on
          ? 'bg-accent'
          : 'bg-slate-300'}"
      >
        <span
          class="absolute top-1 left-1 size-6 rounded-full bg-white shadow transition-transform motion-reduce:transition-none {toggle.on
            ? 'translate-x-6'
            : ''}"
        ></span>
      </span>
    </button>
  </div>
{/snippet}

<svelte:head>
  <title>Settings · Choice Board</title>
</svelte:head>

<div class="min-h-screen-safe bg-board-bg">
  <header
    class="sticky top-0 z-10 border-b border-slate-200 bg-white text-slate-800"
  >
    <div class="mx-auto flex max-w-3xl items-center gap-2 px-2 py-2">
      <a
        href={resolve("/")}
        class="inline-flex min-h-11 items-center gap-1 rounded-full pr-4 pl-2 font-semibold text-slate-600 active:bg-slate-100"
      >
        <Icon name="back" class="size-6" />
        Back to choice board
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
          description="For students with low vision, such as with CVI: symbols are drawn as bright yellow lines on black, on every choice board."
        />
      </div>
    </section>

    <section aria-labelledby="sound-title">
      <h2 id="sound-title" class={sectionTitle}>Sound</h2>
      <div class={card}>
        {#each soundToggles as toggle (toggle.id)}
          {@render toggleRow(toggle)}
        {/each}
      </div>
    </section>

    <section aria-labelledby="symbols-title">
      <h2 id="symbols-title" class={sectionTitle}>Symbols</h2>
      <div class={card}>
        <div class={row}>
          <div>
            <h3 id="language-title" class="font-semibold">Search language</h3>
            <p class="text-sm text-slate-600">
              Also used for the words under pictures.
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

    <section aria-labelledby="backup-title">
      <h2 id="backup-title" class={sectionTitle}>Photos &amp; backup</h2>
      <div class={card}>
        <FavoritesFilePanel
          favorites={app.favorites}
          onadd={(refs) => app.addFavorites(refs)}
          saved={{
            items: app.boards,
            onadd: (items) => app.addBoards(items),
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
