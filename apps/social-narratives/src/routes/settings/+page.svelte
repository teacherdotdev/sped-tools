<script lang="ts">
  import SettingsPage from "@sped-tools/shared/components/settings/SettingsPage.svelte";
  import SettingsSection from "@sped-tools/shared/components/settings/SettingsSection.svelte";
  import HighContrastSetting from "@sped-tools/shared/components/HighContrastSetting.svelte";
  import FavoritesFilePanel from "@sped-tools/shared/uploads/FavoritesFilePanel.svelte";
  import UploadPicker from "@sped-tools/shared/uploads/UploadPicker.svelte";
  import AccountBackupPanel from "#lib/components/AccountBackupPanel.svelte";
  import { app } from "#lib/state.svelte.ts";
  import type { Paper } from "#lib/types.ts";

  const papers: { id: Paper; label: string }[] = [
    { id: "letter", label: "US Letter" },
    { id: "a4", label: "A4" },
  ];

  const row =
    "flex flex-col gap-3 py-4 @lg:flex-row @lg:items-center @lg:justify-between @lg:gap-6";
</script>

<SettingsPage
  backLabel="Back to stories"
  sections={[
    { id: "display", label: "Display" },
    { id: "backup", label: "Photos & backup" },
  ]}
>
  <SettingsSection
    id="display"
    title="Display"
    description="How every story looks, on screen and in its PDF."
  >
    <HighContrastSetting
      on={app.settings.highContrast}
      onchange={(on) => app.setHighContrast(on)}
      description="For readers with low vision, such as with CVI: every page turns black, with white words and symbols drawn as bright yellow lines."
    />

    <div class={row}>
      <div>
        <h3 id="paper-title" class="font-semibold">Paper size</h3>
        <p class="text-sm text-slate-600">
          For the PDF, one page of the story on each sheet, sideways. Pages on
          screen take the same shape.
        </p>
      </div>
      <div
        role="radiogroup"
        aria-labelledby="paper-title"
        class="inline-flex shrink-0 self-start rounded-full bg-slate-100 p-1 @lg:self-auto"
      >
        {#each papers as paper (paper.id)}
          {@const checked = app.settings.paper === paper.id}
          <label
            class="relative inline-flex min-h-11 cursor-pointer items-center rounded-full px-4 font-semibold whitespace-nowrap has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-blue-700 {checked
              ? 'bg-accent text-white shadow'
              : 'text-slate-700'}"
          >
            <input
              type="radio"
              name="paper"
              class="sr-only"
              {checked}
              onchange={() => app.setPaper(paper.id)}
            />
            {paper.label}
          </label>
        {/each}
      </div>
    </div>
  </SettingsSection>
  <SettingsSection
    id="backup"
    title="Photos &amp; backup"
    description="Everything is saved only in this browser, so keep a backup."
  >
    <div class="flex flex-col gap-3 py-4">
      <div>
        <h3 class="font-semibold">Your photos</h3>
        <p class="text-sm text-slate-600">
          Add, rename or delete photos here. To put one on a page, choose “Add a
          picture” beside the page.
        </p>
      </div>
      <UploadPicker
        onselect={() => {}}
        onforget={(id) => app.forgetUpload(id)}
      />
    </div>
    <AccountBackupPanel />
    <FavoritesFilePanel
      favorites={app.favorites}
      onadd={(refs) => app.addFavorites(refs)}
    />
  </SettingsSection>
</SettingsPage>
