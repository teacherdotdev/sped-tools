// Where everything on a Page goes, worked out once for the screen and the Story PDF
// alike (docs/adr/0001 and 0002). Every number is in PDF points, measured from the
// Page's top-left corner; the screen draws the same numbers in an SVG viewBox.
//
// Only this file decides layout. The screen and the PDF only draw what it says.
import {
  BOARD_TEXT_COLORS,
  boardColorSwatch,
} from "@sped-tools/shared/colors/boardColors.ts";
import type { FontMetrics } from "./font.ts";
import type {
  BoardColor,
  Page,
  Paper,
  PictureSize,
  Story,
  TextSize,
} from "#lib/types.ts";

/** Landscape paper sizes, in points (72 to the inch). */
export const PAPER_SIZES: Record<Paper, { width: number; height: number }> = {
  letter: { width: 792, height: 612 },
  a4: { width: 841.89, height: 595.28 },
};

/** The largest the Text is drawn at, for each Text Size. */
export const TEXT_SIZE_POINTS: Record<TextSize, number> = {
  small: 24,
  medium: 32,
  large: 44,
  xlarge: 60,
};

/** Below this, a Page's Text is getting hard to read, so the Builder says so. */
export const READABLE_TEXT_SIZE = 24;
/** Text never shrinks below this; the Text length limit keeps it within the Page. */
export const MIN_TEXT_SIZE = 8;
/** Space between lines, as a multiple of the font size. */
export const LINE_HEIGHT = 1.25;

const MARGIN = 36;
export const GAP = 24;

/** How much of the Page the Pictures get, for each Picture Size. */
const PICTURE_SHARE: Record<PictureSize, number> = {
  small: 0.4,
  medium: 0.55,
  large: 0.68,
};

/** The page and line colors in high contrast. */
export const HIGH_CONTRAST = { background: "#000000", text: "#ffffff" };
/** Symbols' lines in high contrast (theme.css's `--color-hc-bright`). */
export const HIGH_CONTRAST_LINES = "#fde047";

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface TextLine {
  /** Empty for a blank line the Adult typed. */
  text: string;
  /** Where the middle of the line goes, across. */
  center: number;
  /** Where the line sits, down. */
  baseline: number;
}

export interface PageDrawing {
  width: number;
  height: number;
  background: string;
  textColor: string;
  /** Where the Pictures go, or `null` in "text only". */
  pictureArea: Box | null;
  /** One box per Picture, in order; each Picture is shown whole inside its box. */
  pictures: Box[];
  textBox: Box;
  text: TextDrawing;
}

/** A Page's Text, laid out. */
export interface TextDrawing {
  /** Font size, in points. */
  size: number;
  lines: TextLine[];
  /** Shrunk below `READABLE_TEXT_SIZE` to fit. */
  crowded: boolean;
}

export interface DrawOptions {
  paper: Paper;
  highContrast: boolean;
  font: FontMetrics;
}

/** The color behind a Page: its own, or else the Story's. */
export function pageColor(
  page: Pick<Page, "background">,
  story: Pick<Story, "background">,
): BoardColor {
  return page.background ?? story.background;
}

export function drawPage(
  page: Page,
  story: Pick<Story, "background">,
  { paper, highContrast, font }: DrawOptions,
): PageDrawing {
  const { width, height } = PAPER_SIZES[paper];
  const inner: Box = {
    x: MARGIN,
    y: MARGIN,
    w: width - 2 * MARGIN,
    h: height - 2 * MARGIN,
  };
  const { pictureArea, textBox } = splitPage(inner, page);
  const swatch = boardColorSwatch(pageColor(page, story));

  return {
    width,
    height,
    background: highContrast ? HIGH_CONTRAST.background : swatch.hex,
    textColor: highContrast
      ? HIGH_CONTRAST.text
      : BOARD_TEXT_COLORS[swatch.text],
    pictureArea,
    pictures: pictureArea ? arrange(pictureArea, page) : [],
    textBox,
    text: fitText(page.text, textBox, TEXT_SIZE_POINTS[page.textSize], font),
  };
}

/**
 * Share the Page between Pictures and Text, by Layout and Picture Size. Until a
 * picture Layout has a Picture, the Text has the whole Page: no empty space is
 * left in the PDF.
 */
function splitPage(
  inner: Box,
  page: Pick<Page, "layout" | "pictureSize" | "pictures">,
): { pictureArea: Box | null; textBox: Box } {
  if (page.pictures.length === 0) return { pictureArea: null, textBox: inner };
  const share = PICTURE_SHARE[page.pictureSize];
  if (page.layout === "above") {
    const h = (inner.h - GAP) * share;
    return {
      pictureArea: { ...inner, h },
      textBox: { ...inner, y: inner.y + h + GAP, h: inner.h - h - GAP },
    };
  }
  if (page.layout === "beside") {
    const w = (inner.w - GAP) * share;
    return {
      pictureArea: { ...inner, w },
      textBox: { ...inner, x: inner.x + w + GAP, w: inner.w - w - GAP },
    };
  }
  return { pictureArea: null, textBox: inner };
}

/**
 * Boxes for a Page's Pictures in its picture area: one fills it; above the text, two
 * or three share a row; beside the text, two stack; otherwise two by two (three
 * leave the last box of the grid empty).
 */
function arrange(area: Box, page: Pick<Page, "layout" | "pictures">): Box[] {
  const count = page.pictures.length;
  if (count === 0) return [];
  // One Picture may be any shape (a wide photo), so it gets the whole area.
  if (count === 1) return [area];

  // Several: square cells, in whichever rows and columns make them largest, kept
  // together in the middle of the area.
  const gap = GAP / 2;
  let columns = 1;
  let side = 0;
  for (let c = 1; c <= count; c++) {
    const rows = Math.ceil(count / c);
    const fit = Math.min(
      (area.w - gap * (c - 1)) / c,
      (area.h - gap * (rows - 1)) / rows,
    );
    if (fit > side) [columns, side] = [c, fit];
  }
  const rows = Math.ceil(count / columns);
  const x = area.x + (area.w - (columns * side + gap * (columns - 1))) / 2;
  const y = area.y + (area.h - (rows * side + gap * (rows - 1))) / 2;
  return page.pictures.map((_, i) => {
    const row = Math.floor(i / columns);
    // A short last row sits in the middle too.
    const inRow = row === rows - 1 ? count - row * columns : columns;
    const shift = ((columns - inRow) * (side + gap)) / 2;
    return {
      x: x + shift + (i % columns) * (side + gap),
      y: y + row * (side + gap),
      w: side,
      h: side,
    };
  });
}

/** A picture `width` × `height`, as large as fits in `box`, in its middle. */
export function containIn(box: Box, width: number, height: number): Box {
  const scale = Math.min(box.w / width, box.h / height);
  const w = width * scale;
  const h = height * scale;
  return { x: box.x + (box.w - w) / 2, y: box.y + (box.h - h) / 2, w, h };
}

/** The largest size, up to `max`, at which `text` fits in `box`, and its lines. */
function fitText(
  text: string,
  box: Box,
  max: number,
  font: FontMetrics,
): TextDrawing {
  if (text.trim() === "") return { size: max, lines: [], crowded: false };
  const fits = (size: number) => {
    const lines = wrap(text, box.w / size, font);
    return lines.length * LINE_HEIGHT * size <= box.h ? lines : null;
  };

  // Whole points, largest first, by halving the range.
  let size = max;
  let lines = fits(max);
  if (!lines) {
    let low = MIN_TEXT_SIZE;
    let high = max - 1;
    size = MIN_TEXT_SIZE;
    lines = wrap(text, box.w / MIN_TEXT_SIZE, font);
    while (low <= high) {
      const middle = Math.floor((low + high) / 2);
      const fitted = fits(middle);
      if (fitted) {
        size = middle;
        lines = fitted;
        low = middle + 1;
      } else high = middle - 1;
    }
  }

  // The block of lines sits in the middle of the box, each line centered.
  const lineHeight = LINE_HEIGHT * size;
  const top = box.y + (box.h - lines.length * lineHeight) / 2;
  // Inside each line, the letters sit in the middle of its height.
  const glyphs = (font.ascent + font.descent) * size;
  const firstBaseline = top + (lineHeight - glyphs) / 2 + font.ascent * size;
  return {
    size,
    lines: lines.map((line, i) => ({
      text: line,
      center: box.x + box.w / 2,
      baseline: firstBaseline + i * lineHeight,
    })),
    crowded: size < READABLE_TEXT_SIZE,
  };
}

/**
 * Break text into lines no wider than `width` (at a font size of 1), keeping the
 * Adult's own line breaks. A word too long for a line is broken across lines.
 */
export function wrap(text: string, width: number, font: FontMetrics): string[] {
  const space = font.width(" ");
  const lines: string[] = [];
  for (const paragraph of text.trim().split("\n")) {
    let line = "";
    let lineWidth = 0;
    for (const word of paragraph.split(" ").filter(Boolean)) {
      const wordWidth = font.width(word);
      if (line && lineWidth + space + wordWidth <= width) {
        line += ` ${word}`;
        lineWidth += space + wordWidth;
        continue;
      }
      if (line) lines.push(line);
      if (wordWidth <= width) {
        line = word;
        lineWidth = wordWidth;
        continue;
      }
      // Too long for any line: as many letters as fit, then the rest.
      let rest = word;
      while (font.width(rest) > width && rest.length > 1) {
        let cut = rest.length - 1;
        while (cut > 1 && font.width(rest.slice(0, cut)) > width) cut--;
        lines.push(rest.slice(0, cut));
        rest = rest.slice(cut);
      }
      line = rest;
      lineWidth = font.width(rest);
    }
    lines.push(line);
  }
  return lines;
}
