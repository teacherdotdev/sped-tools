// Making a Story PDF in the browser and saving it. pdf-lib is large, so it loads
// only the first time a Story is exported.
import { downloadBlob } from "@sped-tools/shared/uploads/backup.ts";
import { loadFont } from "#lib/page/font.ts";
import { photosOf, pictureFile } from "./pictureFiles.ts";
import type { Settings, Story } from "#lib/types.ts";

/** Make a Story's PDF and save it to the Adult's computer. */
export async function exportStory(
  story: Story,
  settings: Pick<Settings, "paper" | "highContrast">,
): Promise<void> {
  const [{ writeStoryPdf, storyFilename }, font, photos] = await Promise.all([
    import("./storyPdf.ts"),
    loadFont(),
    photosOf(story),
  ]);
  const bytes = await writeStoryPdf(story, {
    paper: settings.paper,
    highContrast: settings.highContrast,
    font,
    picture: (ref) => pictureFile(ref, settings.highContrast),
    photos,
  });
  downloadBlob(
    new Blob([bytes as Uint8Array<ArrayBuffer>], { type: "application/pdf" }),
    storyFilename(story),
  );
}
