// Making a Story PDF in the browser and saving it. pdf-lib is large, so it loads
// only the first time a Story is exported.
import { downloadBlob } from "@sped-tools/shared/uploads/backup.ts";
import { loadFont } from "#lib/page/font.ts";
import type { Settings, Story } from "#lib/types.ts";

/** Make a Story's PDF and save it to the Adult's computer. */
export async function exportStory(
  story: Story,
  settings: Pick<Settings, "paper" | "highContrast">,
): Promise<void> {
  const [{ writeStoryPdf, storyFilename }, font] = await Promise.all([
    import("./storyPdf.ts"),
    loadFont(),
  ]);
  const bytes = await writeStoryPdf(story, {
    paper: settings.paper,
    highContrast: settings.highContrast,
    font,
  });
  downloadBlob(
    new Blob([bytes as Uint8Array<ArrayBuffer>], { type: "application/pdf" }),
    storyFilename(story),
  );
}
