// The Story PDF: an ordinary printable PDF with one landscape sheet per Page, drawn
// from the same Page geometry as the screen (docs/adr/0001).
import fontkit from "@pdf-lib/fontkit";
import { PDFDocument, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import { APP_NAMES } from "@sped-tools/shared/app.ts";
import type { LoadedFont } from "#lib/page/font.ts";
import { drawPage, type PageDrawing } from "#lib/page/geometry.ts";
import { displayTitle, UNTITLED } from "#lib/story.ts";
import type { Paper, Story } from "#lib/types.ts";

const APP_NAME = APP_NAMES["social-narratives"];

export interface PdfOptions {
  paper: Paper;
  highContrast: boolean;
  font: LoadedFont;
}

export async function writeStoryPdf(
  story: Story,
  { paper, highContrast, font }: PdfOptions,
): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  // The whole font rather than a subset: pdf-lib's subsetting can garble spacing.
  const embedded = await pdf.embedFont(font.bytes, { subset: false });

  pdf.setTitle(displayTitle(story), { showInWindowTitleBar: true });
  pdf.setSubject("Social narrative");
  pdf.setCreator(APP_NAME);
  pdf.setProducer(APP_NAME);
  pdf.setLanguage("en");

  for (const page of story.pages) {
    const drawing = drawPage(page, story, {
      paper,
      highContrast,
      font: font.metrics,
    });
    drawSheet(pdf.addPage([drawing.width, drawing.height]), drawing, embedded);
  }
  return pdf.save();
}

/** One Page, drawn from its geometry (top-left points) on a bottom-left PDF page. */
function drawSheet(sheet: PDFPage, drawing: PageDrawing, font: PDFFont): void {
  const { width, height, text } = drawing;
  sheet.drawRectangle({
    x: 0,
    y: 0,
    width,
    height,
    color: hex(drawing.background),
  });
  for (const line of text.lines) {
    if (!line.text) continue;
    const lineWidth = font.widthOfTextAtSize(line.text, text.size);
    sheet.drawText(line.text, {
      x: line.center - lineWidth / 2,
      y: height - line.baseline,
      size: text.size,
      font,
      color: hex(drawing.textColor),
    });
  }
}

function hex(color: string) {
  const n = parseInt(color.slice(1), 16);
  return rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
}

/** The Story PDF's file name: its Title, without characters file systems refuse. */
export function storyFilename(story: Pick<Story, "title">): string {
  const name = story.title
    // Control characters can't be typed into the Title field, so these are enough.
    .replace(/[\\/:*?"<>|]+/g, " ")
    .replace(/\s+/g, " ")
    .replace(/^[\s.]+|[\s.]+$/g, "");
  return `${name || UNTITLED}.pdf`;
}
