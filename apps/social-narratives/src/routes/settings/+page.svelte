<script lang="ts">
  import SettingsPage from "@sped-tools/shared/components/settings/SettingsPage.svelte";
  import SettingsSection from "@sped-tools/shared/components/settings/SettingsSection.svelte";
  import HighContrastSetting from "@sped-tools/shared/components/HighContrastSetting.svelte";
  import { app } from "#lib/state.svelte.ts";
</script>

<SettingsPage
  backLabel="Back to stories"
  sections={[{ id: "display", label: "Display" }]}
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
  </SettingsSection>
</SettingsPage>
