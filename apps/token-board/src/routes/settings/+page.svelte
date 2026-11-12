<!--
  Settings, in the shared frame (`SettingsPage`, which adds More apps and the
  credit): each section is a `SettingsSection` card, and each setting a row in it.
  To add a section, add a `SettingsSection` and its entry in `sections`, in the order
  Board, Sound, Symbols, Photos & backup.
-->
<script lang="ts">
  import SettingsPage from "@sped-tools/shared/components/settings/SettingsPage.svelte";
  import SettingsSection from "@sped-tools/shared/components/settings/SettingsSection.svelte";
  import AppearancePicker from "@sped-tools/shared/arasaac/AppearancePicker.svelte";
  import HighContrastSetting from "@sped-tools/shared/components/HighContrastSetting.svelte";
  import BoardColorPicker from "@sped-tools/shared/components/BoardColorPicker.svelte";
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

  const row =
    "flex flex-col gap-3 py-4 @lg:flex-row @lg:items-center @lg:justify-between @lg:gap-6";
</script>

<!-- A row of choices where exactly one is picked, e.g. the search language. -->
{#snippet segmented(name: string, labelledby: string, choices: Choice[])}
  <div
    role="radiogroup"
    aria-labelledby={labelledby}
    class="inline-flex shrink-0 self-start rounded-full bg-slate-100 p-1 @lg:self-auto"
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

<SettingsPage
  backLabel="Back to board"
  sections={[
    { id: "board", label: "Board" },
    { id: "sound", label: "Sound" },
    { id: "symbols", label: "Symbols" },
    { id: "backup", label: "Photos & backup" },
  ]}
>
  <SettingsSection
    id="board"
    title="Board"
    description="How many tokens, and how the board looks."
  >
    <div class={row}>
      <div>
        <h3 id="token-count-title" class="font-semibold">Tokens</h3>
        <p class="text-sm text-slate-600">How many the student works toward.</p>
      </div>
      <!-- Every count is one tap away: 5 a row, or all 10 in one row in a wide card. -->
      <div
        role="radiogroup"
        aria-labelledby="token-count-title"
        class="grid shrink-0 grid-cols-5 gap-1 self-start rounded-3xl bg-slate-100 p-1 @lg:self-auto @3xl:grid-cols-10 @3xl:gap-0 @3xl:rounded-full"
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
  </SettingsSection>

  <SettingsSection
    id="sound"
    title="Sound"
    description="What the student hears."
  >
    {#each soundToggles as toggle (toggle.id)}
      {@render toggleRow(toggle)}
    {/each}
  </SettingsSection>

  <SettingsSection
    id="symbols"
    title="Symbols"
    description="Picture search, and the symbols you've used."
  >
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
          Skin and hair color each search starts with. You can change it in the
          search too.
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
        class="min-h-11 shrink-0 self-start rounded-full border-2 border-slate-300 px-4 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 @lg:self-auto"
        disabled={app.recents.length === 0}
        onclick={() => app.clearRecents()}
      >
        Clear recents
      </button>
    </div>
  </SettingsSection>

  <SettingsSection
    id="backup"
    title="Photos &amp; backup"
    description="Everything is saved only on this device, so keep a backup."
  >
    <FavoritesFilePanel
      favorites={app.favorites}
      onadd={(refs) => app.addFavorites(refs)}
    />
    <BackupPanel />
  </SettingsSection>
</SettingsPage>
