<!--
  Settings, in sections like first-then's: each section is a small uppercase heading
  over a white card, and each setting is a row in that card. To add a section, add
  another `<section>` (using `sectionTitle`, `card` and `row`) in the order Board,
  Sound, Symbols, Photos & backup, Credit.
-->
<script lang="ts">
  import { resolve } from "$app/paths";
  import AppearancePicker from "@sped-tools/shared/arasaac/AppearancePicker.svelte";
  import Attribution from "@sped-tools/shared/arasaac/Attribution.svelte";
  import HighContrastSetting from "@sped-tools/shared/components/HighContrastSetting.svelte";
  import BoardColorPicker from "@sped-tools/shared/components/BoardColorPicker.svelte";
  import Icon from "@sped-tools/shared/components/Icon.svelte";
  import BackupPanel from "@sped-tools/shared/uploads/BackupPanel.svelte";
  import FavoritesFilePanel from "@sped-tools/shared/uploads/FavoritesFilePanel.svelte";
  import { app } from "#lib/state.svelte.ts";
  import { MAX_TOKENS, MIN_TOKENS, type Language } from "#lib/types.ts";

  interface Choice {
    label: string;
    /** Spoken label, when the visible one is too short to make sense alone. */
    ariaLabel?: string;
    checked: boolean;
    select: () => void;
  }

  const tokenCountChoices: Choice[] = $derived(
    Array.from({ length: MAX_TOKENS - MIN_TOKENS + 1 }, (_, i) => {
      const count = MIN_TOKENS + i;
      return {
        label: String(count),
        ariaLabel: count === 1 ? "1 token" : `${count} tokens`,
        checked: app.settings.tokenCount === count,
        select: () => app.setTokenCount(count),
      };
    }),
  );

  const languages: { id: Language; label: string }[] = [
    { id: "en", label: "English" },
    { id: "es", label: "Español" },
  ];

  const languageChoices: Choice[] = $derived(
    languages.map((lang) => ({
      label: lang.label,
      checked: app.settings.language === lang.id,
      select: () => app.setLanguage(lang.id),
    })),
  );

  interface Toggle {
    id: string;
    title: string;
    description: string;
    on: boolean;
    set: (on: boolean) => void;
  }

  const soundToggles: Toggle[] = $derived([
    {
      id: "token-earned-sound",
      title: "Token earned",
      description: "A soft chime each time you award a token.",
      on: app.settings.tokenEarnedSound,
      set: (on) => app.setTokenEarnedSound(on),
    },
    {
      id: "completed-sound",
      title: "Board completed",
      description: "A short rising chime when every token is earned.",
      on: app.settings.completedSound,
      set: (on) => app.setCompletedSound(on),
    },
  ]);

  const card =
    "divide-y divide-slate-100 rounded-2xl bg-white px-4 shadow-sm sm:px-5";
  const row =
    "flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6";
  const sectionTitle =
    "px-1 pb-2 text-sm font-bold tracking-wide text-slate-500 uppercase";
</script>

<!-- A row of choices where exactly one is picked, e.g. the search language. -->
{#snippet segmented(name: string, labelledby: string, choices: Choice[])}
  <div
    role="radiogroup"
    aria-labelledby={labelledby}
    class="inline-flex shrink-0 self-start rounded-full bg-slate-100 p-1 sm:self-auto"
  >
    {#each choices as choice (choice.label)}
      <label
        class="relative inline-flex min-h-11 cursor-pointer items-center rounded-full px-4 font-semibold whitespace-nowrap has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-blue-700 {choice.checked
          ? 'bg-accent text-white shadow'
          : 'text-slate-700'}"
      >
        <input
          type="radio"
          {name}
          class="sr-only"
          aria-label={choice.ariaLabel}
          checked={choice.checked}
          onchange={choice.select}
        />
        {choice.label}
      </label>
    {/each}
  </div>
{/snippet}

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
  <title>Settings · Token Board</title>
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
        Back to board
      </a>
      <h1 class="sr-only">Settings</h1>
    </div>
  </header>

  <main class="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-5">
    <section aria-labelledby="board-title">
      <h2 id="board-title" class={sectionTitle}>Board</h2>
      <div class={card}>
        <div class={row}>
          <div>
            <h3 id="token-count-title" class="font-semibold">Tokens</h3>
            <p class="text-sm text-slate-600">
              How many the student works toward.
            </p>
          </div>
          <!-- Every count is one tap away: 5 a row on a phone, all 10 in one row wider up. -->
          <div
            role="radiogroup"
            aria-labelledby="token-count-title"
            class="grid shrink-0 grid-cols-5 gap-1 self-start rounded-3xl bg-slate-100 p-1 sm:grid-cols-10 sm:gap-0 sm:self-auto sm:rounded-full"
          >
            {#each tokenCountChoices as choice (choice.label)}
              <label
                class="relative inline-flex h-12 min-w-12 cursor-pointer items-center justify-center rounded-full text-lg font-bold has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-blue-700 {choice.checked
                  ? 'bg-accent text-white shadow'
                  : 'text-slate-700'}"
              >
                <input
                  type="radio"
                  name="token-count"
                  class="sr-only"
                  aria-label={choice.ariaLabel}
                  checked={choice.checked}
                  onchange={choice.select}
                />
                <span aria-hidden="true">{choice.label}</span>
              </label>
            {/each}
          </div>
        </div>

        <div class="flex flex-col gap-3 py-4">
          <div>
            <h3 class="font-semibold">Board color</h3>
            <p class="text-sm text-slate-600">
              Give each student their own color. High-contrast colors can help
              students with low vision.
            </p>
          </div>
          <BoardColorPicker
            size="small"
            selected={app.settings.boardColor}
            onselect={(color) => app.setBoardColor(color)}
          />
        </div>

        <HighContrastSetting
          on={app.settings.highContrast}
          onchange={(on) => app.setHighContrast(on)}
          description="For students with low vision, such as with CVI: symbols are drawn as bright yellow lines on a black card."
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
              Also used for the words under symbols you pick.
            </p>
          </div>
          {@render segmented("language", "language-title", languageChoices)}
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
              {app.recents.length} recent, {app.favorites.length}
              {app.favorites.length === 1 ? "favorite" : "favorites"}. Clearing
              recents keeps your favorites.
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
        />
        <BackupPanel />
      </div>
    </section>

    <section aria-labelledby="credit-title">
      <h2 id="credit-title" class={sectionTitle}>Credit</h2>
      <div class={card}>
        <p
          class="flex flex-wrap items-center gap-x-4 gap-y-2 py-4 font-semibold text-slate-600"
        >
          <a
            href="https://teacher.dev"
            target="_blank"
            rel="noopener noreferrer"
            class="inline-flex items-center gap-2 text-slate-800 hover:underline"
          >
            <img src="/teacher-dev-logo.svg" alt="" width="20" height="20" />
            Built by teacher.dev
          </a>
          <a href={resolve("/about")} class="hover:underline">About</a>
          <a href={resolve("/privacy")} class="hover:underline">Privacy</a>
        </p>
        <Attribution class="py-4 text-sm leading-relaxed text-slate-600" />
      </div>
    </section>
  </main>
</div>
