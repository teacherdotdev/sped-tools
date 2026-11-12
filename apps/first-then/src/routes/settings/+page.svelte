<script lang="ts">
  import SettingsPage from "@sped-tools/shared/components/settings/SettingsPage.svelte";
  import SettingsSection from "@sped-tools/shared/components/settings/SettingsSection.svelte";
  import BoardColorPicker from "@sped-tools/shared/components/BoardColorPicker.svelte";
  import AppearancePicker from "@sped-tools/shared/arasaac/AppearancePicker.svelte";
  import HighContrastSetting from "@sped-tools/shared/components/HighContrastSetting.svelte";
  import Icon from "@sped-tools/shared/components/Icon.svelte";
  import { CARD_COLORS } from "#lib/cardColors.ts";
  import {
    app,
    cardColorFor,
    headingFor,
    MAX_HEADING_LENGTH,
  } from "#lib/state.svelte.ts";
  import { DEFAULT_SETTINGS, SLOT_COUNTS, type Language } from "#lib/types.ts";
  import BackupPanel from "@sped-tools/shared/uploads/BackupPanel.svelte";
  import FavoritesFilePanel from "@sped-tools/shared/uploads/FavoritesFilePanel.svelte";

  interface Choice {
    label: string;
    checked: boolean;
    select: () => void;
  }

  const languages: { id: Language; label: string }[] = [
    { id: "en", label: "English" },
    { id: "es", label: "Español" },
  ];

  const defaultHeadings = $derived(
    DEFAULT_SETTINGS.headings[app.settings.slotCount],
  );

  const headingColumns = {
    2: "grid-cols-2",
    3: "grid-cols-3",
    4: "grid-cols-2 @md:grid-cols-4",
  };

  const stepChoices: Choice[] = $derived(
    SLOT_COUNTS.map((count) => ({
      label: `${count} steps`,
      checked: app.settings.slotCount === count,
      select: () => app.updateSettings({ slotCount: count }),
    })),
  );

  const languageChoices: Choice[] = $derived(
    languages.map((lang) => ({
      label: lang.label,
      checked: app.settings.language === lang.id,
      select: () => app.updateSettings({ language: lang.id }),
    })),
  );

  const row =
    "flex flex-col gap-3 py-4 @lg:flex-row @lg:items-center @lg:justify-between @lg:gap-6";
  const key =
    "rounded border border-slate-300 bg-slate-50 px-1.5 font-sans text-xs font-semibold text-slate-700";
</script>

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
          checked={choice.checked}
          onchange={choice.select}
        />
        {choice.label}
      </label>
    {/each}
  </div>
{/snippet}

<SettingsPage
  backLabel="Back to board"
  sections={[
    { id: "board", label: "Board" },
    { id: "symbols", label: "Symbols" },
    { id: "backup", label: "Photos & backup" },
  ]}
>
  <SettingsSection
    id="board"
    title="Board"
    description="How the board looks to the student."
  >
    <div class={row}>
      <h3 id="steps-title" class="font-semibold">Steps</h3>
      {@render segmented("slot-count", "steps-title", stepChoices)}
    </div>

    <div class="flex flex-col gap-3 py-4">
      <div class="flex items-center justify-between gap-4">
        <div>
          <h3 id="headings-title" class="font-semibold">Headings</h3>
          <p class="text-sm text-slate-600">The big word over each step.</p>
        </div>
        <button
          type="button"
          class="min-h-11 shrink-0 rounded-full px-3 text-sm font-semibold text-accent-dark hover:bg-pink-50"
          onclick={() => app.resetHeadings()}
        >
          Reset<span class="sr-only"> headings</span>
        </button>
      </div>
      <div
        class="grid gap-2 {headingColumns[app.settings.slotCount]}"
        role="group"
        aria-labelledby="headings-title"
      >
        {#each defaultHeadings as placeholder, index (index)}
          <input
            type="text"
            class="min-h-11 min-w-0 rounded-xl border-2 border-slate-300 px-3 text-lg font-bold uppercase focus:border-accent focus:outline-none"
            aria-label="Step {index + 1} heading"
            value={app.settings.headings[app.settings.slotCount][index]}
            {placeholder}
            maxlength={MAX_HEADING_LENGTH}
            autocomplete="off"
            oninput={(e) => app.setHeading(index, e.currentTarget.value)}
          />
        {/each}
      </div>
    </div>

    <div class="flex flex-col gap-3 py-4">
      <div>
        <h3 class="font-semibold">Board color</h3>
        <p class="text-sm text-slate-600">
          Give each student their own color. High-contrast colors can help
          students with low vision.
          {#if app.settings.highContrast}
            Not shown while high contrast is on.
          {/if}
        </p>
      </div>
      <BoardColorPicker
        size="small"
        selected={app.settings.boardColor}
        onselect={(boardColor) => app.updateSettings({ boardColor })}
      />
    </div>

    <div class="flex flex-col gap-3 py-4">
      <div class="flex items-center justify-between gap-4">
        <div>
          <h3 class="font-semibold">Card colors</h3>
          <p class="text-sm text-slate-600">
            The color around each step, like a red First and a green Then.
            {#if app.settings.highContrast}
              Not shown while high contrast is on.
            {/if}
          </p>
        </div>
        <button
          type="button"
          class="min-h-11 shrink-0 rounded-full px-3 text-sm font-semibold text-accent-dark hover:bg-pink-50"
          onclick={() => app.resetCardColors()}
        >
          Reset<span class="sr-only"> card colors</span>
        </button>
      </div>
      {#each defaultHeadings, index (index)}
        {@const selected = cardColorFor(app.settings, index)}
        <div class="flex flex-col gap-2">
          <h4
            id="card-color-{index}"
            class="text-sm font-bold text-slate-600 uppercase"
          >
            {headingFor(app.settings, index)}
          </h4>
          <div
            role="radiogroup"
            aria-labelledby="card-color-{index}"
            class="flex flex-wrap gap-2"
          >
            {#each CARD_COLORS as swatch (swatch.id)}
              {@const checked = swatch.id === selected}
              <label
                class="relative inline-flex size-11 cursor-pointer items-center justify-center rounded-full border-2 border-slate-300 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-blue-700 {checked
                  ? 'ring-3 ring-accent ring-offset-2'
                  : ''}"
                style:background-color={swatch.hex}
                title={swatch.label}
              >
                <input
                  type="radio"
                  name="card-color-{index}"
                  class="sr-only"
                  {checked}
                  onchange={() => app.setCardColor(index, swatch.id)}
                />
                <span class="sr-only">{swatch.label}</span>
                {#if checked}
                  <Icon name="check" class="size-6 text-slate-900" />
                {/if}
              </label>
            {/each}
          </div>
        </div>
      {/each}
    </div>

    <HighContrastSetting
      on={app.settings.highContrast}
      onchange={(on) => app.updateSettings({ highContrast: on })}
      description="For students with low vision, such as with CVI: symbols are drawn as bright yellow lines on a black board."
    />

    <div class={row}>
      <div>
        <h3 class="font-semibold">Printing</h3>
        <p class="text-sm text-slate-600">
          On the board, press
          <kbd class={key}>Ctrl+P</kbd>
          (<kbd class={key}>⌘P</kbd> on a Mac) to print it.
        </p>
      </div>
    </div>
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
          Also used for the words under symbols.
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
        onchange={(appearance) => app.updateSettings({ appearance })}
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
