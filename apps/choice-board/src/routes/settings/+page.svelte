<script lang="ts">
  import SettingsPage from "@sped-tools/shared/components/settings/SettingsPage.svelte";
  import SettingsSection from "@sped-tools/shared/components/settings/SettingsSection.svelte";
  import AppearancePicker from "@sped-tools/shared/arasaac/AppearancePicker.svelte";
  import HighContrastSetting from "@sped-tools/shared/components/HighContrastSetting.svelte";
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

  const row =
    "flex flex-col gap-3 py-4 @lg:flex-row @lg:items-center @lg:justify-between @lg:gap-6";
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

<SettingsPage
  backLabel="Back to choice board"
  sections={[
    { id: "display", label: "Display" },
    { id: "sound", label: "Sound" },
    { id: "symbols", label: "Symbols" },
    { id: "backup", label: "Photos & backup" },
  ]}
>
  <SettingsSection
    id="display"
    title="Display"
    description="How every board looks to the student."
  >
    <HighContrastSetting
      on={app.settings.highContrast}
      onchange={(on) => app.setHighContrast(on)}
      description="For students with low vision, such as with CVI: symbols are drawn as bright yellow lines on black, on every choice board."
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
          Also used for the words under pictures.
        </p>
      </div>
      <div
        role="radiogroup"
        aria-labelledby="language-title"
        class="inline-flex shrink-0 self-start rounded-full bg-slate-100 p-1 @lg:self-auto"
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
      saved={{
        items: app.boards,
        onadd: (items) => app.addBoards(items),
      }}
    />
  </SettingsSection>
</SettingsPage>
