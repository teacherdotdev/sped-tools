// Pages as the screen draws them: the shared geometry, with this browser's settings,
// once the font has loaded (until then there is nothing to measure with).
import { app } from "#lib/state.svelte.ts";
import type { Page, Story } from "#lib/types.ts";
import { loadFont, type LoadedFont } from "./font.ts";
import { drawPage, type PageDrawing } from "./geometry.ts";

export const font = $state<{ loaded: LoadedFont | null; failed: boolean }>({
  loaded: null,
  failed: false,
});

/** Start loading the font (once); Pages draw as soon as it's here. */
export function useFont(): void {
  if (font.loaded || typeof window === "undefined") return;
  loadFont().then(
    (loaded) => {
      font.loaded = loaded;
    },
    () => {
      font.failed = true;
    },
  );
}

/** How a Page of a Story looks on this device, or `null` while the font loads. */
export function drawingFor(
  page: Page,
  story: Pick<Story, "textSize" | "background">,
): PageDrawing | null {
  if (!font.loaded) return null;
  return drawPage(page, story, {
    paper: app.settings.paper,
    highContrast: app.settings.highContrast,
    font: font.loaded.metrics,
  });
}
