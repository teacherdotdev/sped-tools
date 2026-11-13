// High contrast: every app offers it, as one app-wide setting on its settings page
// (`components/HighContrastSetting.svelte`). The `hc:` styles in theme.css follow the
// `data-contrast` attribute set here. It goes on the whole document, not just the
// board, so sheets such as the symbol picker show symbols the same way.

/** Turn the high contrast styles on or off for the whole page. */
export function applyHighContrast(on: boolean): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  if (on) root.dataset.contrast = "high";
  else delete root.dataset.contrast;
}
