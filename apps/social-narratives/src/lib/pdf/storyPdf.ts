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
  type PDFImage,
  type PDFPage,
} from "pdf-lib";
import { APP_NAMES } from "@sped-tools/shared/app.ts";
import type { LoadedFont } from "#lib/page/font.ts";
import { containIn, drawPage, type PageDrawing } from "#lib/page/geometry.ts";
import { defaultId, displayTitle, toStory, UNTITLED } from "#lib/story.ts";
import {
  symbolKey,
  type Paper,
  type Story,
  type SymbolRef,
} from "#lib/types.ts";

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
  /** The Adult's photos the Story uses, so they come back on another device. */
  photos?: { id: string; name: string; type: string; data: string }[];
}

/** A picture's file, ready to draw. */
export interface PictureFile {
  bytes: Uint8Array;
  type: "png" | "jpg";
}

/** One of the Adult's photos, as carried inside a Story PDF. */
export interface CarriedPhoto {
  id: string;
  name: string;
  /** e.g. "image/jpeg". */
  type: string;
  bytes: Uint8Array;
}

export type ReadProblem =
  "not-pdf" | "not-story" | "data-lost" | "newer-version" | "damaged";

export type ReadResult =
  | { ok: true; story: Story; photos: CarriedPhoto[] }
  | { ok: false; problem: ReadProblem };

export interface PdfOptions {
  paper: Paper;
  highContrast: boolean;
  font: LoadedFont;
  /** The file to draw for a Picture, or `null` if it can't be found (it's left out). */
  picture?: (ref: SymbolRef) => Promise<PictureFile | null>;
  /** The Adult's photos the Story uses, to carry inside it. */
  photos?: CarriedPhoto[];
}

/** Required wherever ARASAAC symbols appear (CC BY-NC-SA). */
export const ARASAAC_CREDIT =
  "Pictographic symbols: property of the Government of Aragón, created by Sergio Palao for ARASAAC (arasaac.org), CC BY-NC-SA.";

export async function writeStoryPdf(
  story: Story,
  {
    paper,
    highContrast,
    font,
    picture = async () => null,
    photos = [],
  }: PdfOptions,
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

  // Each picture is embedded once, however many Pages show it.
  const images = new Map<string, Promise<PDFImage | null>>();
  const image = (ref: SymbolRef) => {
    const key = symbolKey(ref);
    if (!images.has(key))
      images.set(
        key,
        picture(ref)
          .then((file) =>
            !file
              ? null
              : file.type === "png"
                ? pdf.embedPng(file.bytes)
                : pdf.embedJpg(file.bytes),
          )
          .catch(() => null),
      );
    return images.get(key)!;
  };

  const usesSymbols = story.pages.some((p) =>
    p.pictures.some((ref) => ref.kind === "arasaac"),
  );
  for (const [i, page] of story.pages.entries()) {
    const drawing = drawPage(page, story, {
      paper,
      highContrast,
      font: font.metrics,
    });
    const sheet = pdf.addPage([drawing.width, drawing.height]);
    const pictures = await Promise.all(page.pictures.map(image));
    drawSheet(sheet, drawing, embedded, pictures);
    if (usesSymbols && i === story.pages.length - 1)
      drawCredit(sheet, drawing, embedded);
  }

  const envelope: Envelope = {
    format: FORMAT,
    version,
    story,
    photos: photos.map((photo) => ({
      id: photo.id,
      name: photo.name,
      type: photo.type,
      data: toBase64(photo.bytes),
    })),
  };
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
  if (!story) return { ok: false, problem: "damaged" };
  return { ok: true, story, photos: readPhotos(envelope.photos) };
}

/** The photos carried in a Story PDF; any that are damaged are left out. */
function readPhotos(value: unknown): CarriedPhoto[] {
  if (!Array.isArray(value)) return [];
  const photos: CarriedPhoto[] = [];
  for (const item of value) {
    if (typeof item !== "object" || item === null) continue;
    const { id, name, type, data } = item as Record<string, unknown>;
    if (typeof id !== "string" || !id || typeof data !== "string") continue;
    if (typeof type !== "string" || !/^image\/(png|jpeg)$/.test(type)) continue;
    try {
      photos.push({
        id,
        name: typeof name === "string" ? name : "",
        type,
        bytes: fromBase64(data),
      });
    } catch {
      // Not base64: leave this photo out.
    }
  }
  return photos;
}

function toBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000)
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}

function fromBase64(text: string): Uint8Array {
  return Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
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
function drawSheet(
  sheet: PDFPage,
  drawing: PageDrawing,
  font: PDFFont,
  pictures: (PDFImage | null)[],
): void {
  const { width, height, text } = drawing;
  sheet.drawRectangle({
    x: 0,
    y: 0,
    width,
    height,
    color: hex(drawing.background),
  });
  drawing.pictures.forEach((box, i) => {
    const image = pictures[i];
    if (!image) return;
    const fit = containIn(box, image.width, image.height);
    sheet.drawImage(image, {
      x: fit.x,
      y: height - fit.y - fit.h,
      width: fit.w,
      height: fit.h,
    });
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

/** The ARASAAC credit, small, along the bottom edge of the last sheet. */
function drawCredit(sheet: PDFPage, drawing: PageDrawing, font: PDFFont) {
  const size = 7;
  const width = font.widthOfTextAtSize(ARASAAC_CREDIT, size);
  sheet.drawText(ARASAAC_CREDIT, {
    x: (drawing.width - width) / 2,
    y: 14,
    size,
    font,
    color: hex(drawing.textColor),
    opacity: 0.7,
  });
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
