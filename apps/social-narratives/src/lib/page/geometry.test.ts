import { describe, expect, it } from "vitest";
import { blankPage } from "#lib/story.ts";
import type { Page, Story, TextSize } from "#lib/types.ts";
import {
  MIN_TEXT_SIZE,
  PAPER_SIZES,
  READABLE_TEXT_SIZE,
  TEXT_SIZE_POINTS,
  drawPage,
  type PageDrawing,
} from "./geometry.ts";
import { testFont } from "./testFont.ts";

const font = testFont.metrics;

function draw(
  page: Partial<Page>,
  story: Partial<Pick<Story, "textSize" | "background">> = {},
  options: { paper?: "letter" | "a4"; highContrast?: boolean } = {},
): PageDrawing {
  return drawPage(
    { ...blankPage("p"), ...page },
    { textSize: "large", background: "white", ...story },
    { paper: "letter", highContrast: false, font, ...options },
  );
}

const inside = (inner: PageDrawing["textBox"], outer: PageDrawing["textBox"]) =>
  inner.x >= outer.x - 0.01 &&
  inner.y >= outer.y - 0.01 &&
  inner.x + inner.w <= outer.x + outer.w + 0.01 &&
  inner.y + inner.h <= outer.y + outer.h + 0.01;

/** The space the drawn lines take up, from the top of the first to the bottom of the last. */
function linesBox(drawing: PageDrawing) {
  const { lines, size } = drawing.text;
  const widths = lines.map((l) => font.width(l.text) * size);
  const top = lines[0].baseline - font.ascent * size;
  const bottom = lines.at(-1)!.baseline + font.descent * size;
  const w = Math.max(...widths);
  return { x: lines[0].center - w / 2, y: top, w, h: bottom - top };
}

describe("the Page's shape", () => {
  it("is landscape US Letter, or A4 when chosen", () => {
    expect(draw({})).toMatchObject({ width: 792, height: 612 });
    const a4 = draw({}, {}, { paper: "a4" });
    expect(a4.width).toBeCloseTo(PAPER_SIZES.a4.width);
    expect(a4.width).toBeGreaterThan(a4.height);
  });
});

describe("Text", () => {
  it("is drawn at the Story's Text Size when it fits", () => {
    for (const textSize of [
      "small",
      "medium",
      "large",
      "xlarge",
    ] as TextSize[]) {
      const drawing = draw({ text: "I am going to the zoo." }, { textSize });
      expect(drawing.text.size).toBe(TEXT_SIZE_POINTS[textSize]);
      expect(drawing.text.crowded).toBe(false);
    }
  });

  it("is centered in its box, line by line", () => {
    const drawing = draw({ layout: "text", text: "Hello" });
    const box = drawing.textBox;
    expect(drawing.text.lines).toHaveLength(1);
    expect(drawing.text.lines[0].center).toBeCloseTo(box.x + box.w / 2);
    const lines = linesBox(drawing);
    expect(lines.y - box.y).toBeCloseTo(box.y + box.h - (lines.y + lines.h), 0);
  });

  it("breaks long text into lines no wider than its box", () => {
    const text =
      "Before my surgery I can not eat or drink anything. My tummy might feel empty and that is OK.";
    const drawing = draw({ text });
    expect(drawing.text.lines.length).toBeGreaterThan(1);
    expect(drawing.text.lines.map((l) => l.text).join(" ")).toBe(text);
    expect(inside(linesBox(drawing), drawing.textBox)).toBe(true);
  });

  it("keeps the Adult's line breaks", () => {
    const drawing = draw({ layout: "text", text: "First line\n\nAfter a gap" });
    expect(drawing.text.lines.map((l) => l.text)).toEqual([
      "First line",
      "",
      "After a gap",
    ]);
  });

  it("shrinks a full Page's Text until it fits, never cutting any off", () => {
    const text = Array.from(
      { length: 12 },
      () => "It is OK to feel scared.",
    ).join(" ");
    const drawing = draw({ text }, { textSize: "xlarge" });
    expect(drawing.text.size).toBeLessThan(TEXT_SIZE_POINTS.xlarge);
    expect(drawing.text.lines.map((l) => l.text).join(" ")).toBe(text);
    expect(inside(linesBox(drawing), drawing.textBox)).toBe(true);
  });

  it("only shrinks the Page that needs it", () => {
    const long = Array.from(
      { length: 12 },
      () => "It is OK to feel scared.",
    ).join(" ");
    expect(draw({ text: long }).text.size).toBeLessThan(TEXT_SIZE_POINTS.large);
    expect(draw({ text: "Short." }).text.size).toBe(TEXT_SIZE_POINTS.large);
  });

  it("says a Page is crowded once its Text shrinks below a readable size", () => {
    const some = Array.from(
      { length: 6 },
      () => "It is OK to feel scared.",
    ).join(" ");
    const lots = Array.from(
      { length: 24 },
      () => "It is OK to feel scared.",
    ).join(" ");
    expect(draw({ text: some }).text.crowded).toBe(false);
    const crowded = draw({ text: lots, layout: "beside" });
    expect(crowded.text.size).toBeLessThan(READABLE_TEXT_SIZE);
    expect(crowded.text.size).toBeGreaterThanOrEqual(MIN_TEXT_SIZE);
    expect(crowded.text.crowded).toBe(true);
  });

  it("breaks a word too long for a line instead of cutting it off", () => {
    const word = "Supercalifragilisticexpialidocious".repeat(3);
    const drawing = draw(
      { layout: "text", text: word },
      { textSize: "xlarge" },
    );
    expect(drawing.text.lines.map((l) => l.text).join("")).toBe(word);
    expect(inside(linesBox(drawing), drawing.textBox)).toBe(true);
  });

  it("draws nothing for an empty Page", () => {
    expect(draw({ text: "   " }).text.lines).toEqual([]);
  });
});

describe("Layouts", () => {
  it("puts the Text under the Pictures in 'pictures above the text'", () => {
    const drawing = draw({ layout: "above", text: "Hi" });
    const area = drawing.pictureArea!;
    expect(area.y + area.h).toBeLessThanOrEqual(drawing.textBox.y);
    expect(area.w).toBeCloseTo(drawing.textBox.w);
  });

  it("puts the Text to the right of the Pictures in 'pictures beside the text'", () => {
    const drawing = draw({ layout: "beside", text: "Hi" });
    const area = drawing.pictureArea!;
    expect(area.x + area.w).toBeLessThanOrEqual(drawing.textBox.x);
    expect(area.h).toBeCloseTo(drawing.textBox.h);
  });

  it("gives the whole Page to the Text in 'text only'", () => {
    const drawing = draw({ layout: "text", text: "Hi" });
    expect(drawing.pictureArea).toBeNull();
    expect(drawing.textBox.w).toBeGreaterThan(
      draw({ layout: "beside" }).textBox.w,
    );
    expect(drawing.textBox.h).toBeGreaterThan(
      draw({ layout: "above" }).textBox.h,
    );
  });
});
