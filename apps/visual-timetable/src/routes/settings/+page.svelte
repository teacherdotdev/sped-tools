<script lang="ts">
  import SettingsPage from "@sped-tools/shared/components/settings/SettingsPage.svelte";
  import SettingsSection from "@sped-tools/shared/components/settings/SettingsSection.svelte";
  import AppearancePicker from "@sped-tools/shared/arasaac/AppearancePicker.svelte";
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

  const row =
    "flex flex-col gap-3 py-4 @lg:flex-row @lg:items-center @lg:justify-between @lg:gap-6";
  /** The timetable to print: the open one, unless another is picked here. */
  let printId = $state<string | null>(null);
  const toPrint = $derived(
    app.timetables.find((t) => t.id === printId) ?? app.current,
  );
</script>

<SettingsPage
  backLabel="Back to timetable"
  sections={[
    { id: "display", label: "Display" },
    { id: "symbols", label: "Symbols" },
    { id: "print", label: "Print" },
    { id: "backup", label: "Photos & backup" },
  ]}
>
  <SettingsSection
    id="display"
    title="Display"
    description="How every timetable looks to the student."
  >
    <HighContrastSetting
      on={app.settings.highContrast}
      onchange={(on) => app.setHighContrast(on)}
      description="For students with low vision, such as with CVI: symbols are drawn as bright yellow lines on black, on every timetable."
    />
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
          Also used for the words beside symbols.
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
    id="print"
    title="Print"
    description="A paper copy with fold-over checks."
    class="flex flex-col gap-4 py-4"
  >
    <PrintInstructions />
    <div
      class="flex flex-col gap-3 @lg:flex-row @lg:items-end @lg:justify-between"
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
        class="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 self-start rounded-full bg-accent px-6 font-semibold text-white active:bg-accent-dark @lg:self-auto"
        onclick={() => window.print()}
      >
        <Icon name="print" class="size-5" />
        Print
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
        items: app.timetables,
        onadd: (items) => app.addTimetables(items),
      }}
    />
  </SettingsSection>
</SettingsPage>

<PrintSheet timetable={toPrint} lineArt={app.settings.highContrast} />
