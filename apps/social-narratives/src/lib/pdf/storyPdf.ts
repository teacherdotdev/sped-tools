// The Story PDF, the one file a single Story is saved and shared as (docs/adr/0001):
// an ordinary printable PDF with one landscape sheet per Page, drawn from the same
// Page geometry as the screen, that also carries the Story itself as an attached
// JSON file, so the app can open it again for editing.
import fontkit from "@pdf-lib/fontkit";
import {
  decodePDFRawStream,
  PDFArray,
  PDFDict,
  PDFDocument,
  PDFHexString,
  PDFName,
  PDFRawStream,
  PDFString,
  rgb,
  type PDFFont,
  type PDFPage,
} from "pdf-lib";
import { APP_NAMES } from "@sped-tools/shared/app.ts";
import type { LoadedFont } from "#lib/page/font.ts";
import { drawPage, type PageDrawing } from "#lib/page/geometry.ts";
import { defaultId, displayTitle, toStory, UNTITLED } from "#lib/story.ts";
import type { Paper, Story } from "#lib/types.ts";

const APP_NAME = APP_NAMES["social-narratives"];

/** Bumped whenever the embedded Story changes shape; older ones must still open. */
export const FORMAT_VERSION = 1;

const ATTACHMENT_NAME = "story.json";
const FORMAT = "teacher.dev social narrative";
/** Stays in the PDF's keywords even if another program drops the attachment. */
const KEYWORD = "social-narrative-pdf";

interface Envelope {
  format: string;
  version: number;
  story: unknown;
}

export type ReadProblem =
  "not-pdf" | "not-story" | "data-lost" | "newer-version" | "damaged";

export type ReadResult =
  { ok: true; story: Story } | { ok: false; problem: ReadProblem };

export interface PdfOptions {
  paper: Paper;
  highContrast: boolean;
  font: LoadedFont;
}

export async function writeStoryPdf(
  story: Story,
  { paper, highContrast, font }: PdfOptions,
  /** Only tests change this, to make a PDF from a "newer" app. */
  { version = FORMAT_VERSION }: { version?: number } = {},
): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  // The whole font rather than a subset: pdf-lib's subsetting can garble spacing.
  const embedded = await pdf.embedFont(font.bytes, { subset: false });

  pdf.setTitle(displayTitle(story), { showInWindowTitleBar: true });
  pdf.setSubject("Social narrative");
  pdf.setKeywords([KEYWORD]);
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

  const envelope: Envelope = { format: FORMAT, version, story };
  await pdf.attach(
    new TextEncoder().encode(JSON.stringify(envelope)),
    ATTACHMENT_NAME,
    {
      mimeType: "application/json",
      description: `This story, so ${APP_NAME} can open it again for editing`,
    },
  );
  return pdf.save();
}

/** The Story inside a Story PDF, or why there isn't one. */
export async function readStoryPdf(bytes: Uint8Array): Promise<ReadResult> {
  let pdf: PDFDocument;
  try {
    pdf = await PDFDocument.load(bytes, {
      ignoreEncryption: true,
      updateMetadata: false,
    });
  } catch {
    return { ok: false, problem: "not-pdf" };
  }

  const json = attachment(pdf, ATTACHMENT_NAME);
  if (json === null) {
    const marked = (pdf.getKeywords() ?? "").includes(KEYWORD);
    return { ok: false, problem: marked ? "data-lost" : "not-story" };
  }

  let envelope: Partial<Envelope>;
  try {
    envelope = JSON.parse(new TextDecoder().decode(json));
  } catch {
    return { ok: false, problem: "damaged" };
  }
  if (envelope?.format !== FORMAT) return { ok: false, problem: "not-story" };
  if (typeof envelope.version !== "number")
    return { ok: false, problem: "damaged" };
  if (envelope.version > FORMAT_VERSION)
    return { ok: false, problem: "newer-version" };

  const story = toStory(envelope.story, defaultId, Date.now());
  return story ? { ok: true, story } : { ok: false, problem: "damaged" };
}

/** The bytes of a file attached to the PDF, or null if there's none. */
function attachment(pdf: PDFDocument, name: string): Uint8Array | null {
  try {
    const names = pdf.catalog.lookupMaybe(PDFName.of("Names"), PDFDict);
    const tree = names?.lookupMaybe(PDFName.of("EmbeddedFiles"), PDFDict);
    return tree ? findInNameTree(tree, name, 0) : null;
  } catch {
    return null;
  }
}

/** Searches a PDF name tree, flat or split into /Kids by another program. */
function findInNameTree(
  node: PDFDict,
  name: string,
  depth: number,
): Uint8Array | null {
  if (depth > 32) return null;
  const list = node.lookupMaybe(PDFName.of("Names"), PDFArray);
  for (let i = 0; list && i + 1 < list.size(); i += 2) {
    const key = list.lookup(i);
    const keyText =
      key instanceof PDFString || key instanceof PDFHexString
        ? key.decodeText()
        : null;
    if (keyText !== name) continue;
    const spec = list.lookup(i + 1, PDFDict);
    const stream = spec
      .lookup(PDFName.of("EF"), PDFDict)
      .lookup(PDFName.of("F"));
    if (!(stream instanceof PDFRawStream)) return null;
    return decodePDFRawStream(stream).decode();
  }
  const kids = node.lookupMaybe(PDFName.of("Kids"), PDFArray);
  for (let i = 0; kids && i < kids.size(); i++) {
    const found = findInNameTree(kids.lookup(i, PDFDict), name, depth + 1);
    if (found) return found;
  }
  return null;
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
