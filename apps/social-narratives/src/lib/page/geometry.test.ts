import {
  BOARD_COLORS,
  BOARD_TEXT_COLORS,
} from "@sped-tools/shared/colors/boardColors.ts";
import { describe, expect, it } from "vitest";
import { blankPage } from "#lib/story.ts";
import type { Page, Story, TextSize } from "#lib/types.ts";
import {
  MIN_TEXT_SIZE,
  PAPER_SIZES,
  READABLE_TEXT_SIZE,
  TEXT_SIZE_POINTS,
  containIn,
  GAP,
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

/** One Picture, so a picture Layout keeps room for it. */
const ONE_PICTURE = [{ kind: "arasaac" as const, id: 1, label: "one" }];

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
    const pictures = ONE_PICTURE;
    expect(draw({ text: long, pictures }).text.size).toBeLessThan(
      TEXT_SIZE_POINTS.large,
    );
    expect(draw({ text: "Short.", pictures }).text.size).toBe(
      TEXT_SIZE_POINTS.large,
    );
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
    const pictures = ONE_PICTURE;
    expect(draw({ text: some, pictures }).text.crowded).toBe(false);
    const crowded = draw({ text: lots, layout: "beside", pictures });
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
  const pictures = [{ kind: "arasaac" as const, id: 1, label: "one" }];

  it("puts the Text under the Pictures in 'pictures above the text'", () => {
    const drawing = draw({ layout: "above", text: "Hi", pictures });
    const area = drawing.pictureArea!;
    expect(area.y + area.h).toBeLessThanOrEqual(drawing.textBox.y);
    expect(area.w).toBeCloseTo(drawing.textBox.w);
  });

  it("puts the Text to the right of the Pictures in 'pictures beside the text'", () => {
    const drawing = draw({ layout: "beside", text: "Hi", pictures });
    const area = drawing.pictureArea!;
    expect(area.x + area.w).toBeLessThanOrEqual(drawing.textBox.x);
    expect(area.h).toBeCloseTo(drawing.textBox.h);
  });

  it("gives the whole Page to the Text in 'text only'", () => {
    const drawing = draw({ layout: "text", text: "Hi" });
    expect(drawing.pictureArea).toBeNull();
    expect(drawing.textBox.w).toBeGreaterThan(
      draw({ layout: "beside", pictures }).textBox.w,
    );
    expect(drawing.textBox.h).toBeGreaterThan(
      draw({ layout: "above", pictures }).textBox.h,
    );
  });

  it("gives the Text the whole Page while a picture Layout has no Pictures yet", () => {
    for (const layout of ["above", "beside"] as const) {
      const drawing = draw({ layout, text: "Hi" });
      expect(drawing.pictureArea).toBeNull();
      expect(drawing.textBox).toEqual(
        draw({ layout: "text", text: "Hi" }).textBox,
      );
    }
  });
});

describe("Pictures", () => {
  const symbol = (id: number) => ({
    kind: "arasaac" as const,
    id,
    label: `s${id}`,
  });
  const pictures = (n: number) =>
    Array.from({ length: n }, (_, i) => symbol(i + 1));

  it("gives one Picture the whole picture area", () => {
    const drawing = draw({ layout: "above", pictures: pictures(1) });
    expect(drawing.pictures).toEqual([drawing.pictureArea]);
  });

  it("puts two or three Pictures in a row above the text", () => {
    for (const n of [2, 3]) {
      const { pictures: boxes, pictureArea } = draw({
        layout: "above",
        pictures: pictures(n),
      });
      expect(boxes).toHaveLength(n);
      expect(new Set(boxes.map((b) => b.y)).size).toBe(1);
      expect(boxes.every((b) => inside(b, pictureArea!))).toBe(true);
    }
  });

  it("chooses the rows and columns that show the Pictures largest", () => {
    for (const layout of ["above", "beside"] as const)
      for (const pictureSize of ["small", "medium", "large"] as const)
        for (const n of [2, 3, 4]) {
          const drawing = draw({ layout, pictureSize, pictures: pictures(n) });
          const area = drawing.pictureArea!;
          const side = drawing.pictures[0].w;
          expect(
            drawing.pictures.every((b) => b.w === side && b.h === side),
          ).toBe(true);
          for (let columns = 1; columns <= n; columns++) {
            const rows = Math.ceil(n / columns);
            const other = Math.min(
              (area.w - (GAP / 2) * (columns - 1)) / columns,
              (area.h - (GAP / 2) * (rows - 1)) / rows,
            );
            expect(side).toBeGreaterThanOrEqual(other - 1e-9);
          }
        }
  });

  it("keeps several Pictures together in the middle of the picture area", () => {
    for (const layout of ["above", "beside"] as const)
      for (const n of [2, 3, 4]) {
        const { pictures: boxes, pictureArea: area } = draw({
          layout,
          pictures: pictures(n),
        });
        const left = Math.min(...boxes.map((b) => b.x));
        const right = Math.max(...boxes.map((b) => b.x + b.w));
        const top = Math.min(...boxes.map((b) => b.y));
        const bottom = Math.max(...boxes.map((b) => b.y + b.h));
        expect((left + right) / 2).toBeCloseTo(area!.x + area!.w / 2);
        expect((top + bottom) / 2).toBeCloseTo(area!.y + area!.h / 2);
        expect(boxes.every((b) => inside(b, area!))).toBe(true);
      }
  });

  it("stacks two Pictures beside the text", () => {
    const { pictures: boxes } = draw({
      layout: "beside",
      pictures: pictures(2),
    });
    expect(new Set(boxes.map((b) => b.x)).size).toBe(1);
    expect(boxes[0].y).toBeLessThan(boxes[1].y);
  });

  it("never overlaps two Pictures", () => {
    for (const layout of ["above", "beside"] as const) {
      for (const n of [2, 3, 4]) {
        const { pictures: boxes } = draw({ layout, pictures: pictures(n) });
        for (let i = 0; i < n; i++)
          for (let j = i + 1; j < n; j++) {
            const [a, b] = [boxes[i], boxes[j]];
            const apart =
              a.x + a.w <= b.x ||
              b.x + b.w <= a.x ||
              a.y + a.h <= b.y ||
              b.y + b.h <= a.y;
            expect(apart).toBe(true);
          }
      }
    }
  });

  it("draws no Pictures in 'text only', but keeps them on the Page", () => {
    const drawing = draw({ layout: "text", pictures: pictures(2) });
    expect(drawing.pictures).toEqual([]);
  });
});

describe("fitting a picture in its box", () => {
  it("shows the whole picture, as large as fits, in the middle", () => {
    const box = { x: 0, y: 0, w: 200, h: 100 };
    expect(containIn(box, 100, 100)).toEqual({ x: 50, y: 0, w: 100, h: 100 });
    expect(containIn(box, 400, 100)).toEqual({ x: 0, y: 25, w: 200, h: 50 });
  });
});

describe("Background Color", () => {
  const hexOf = (id: string) => BOARD_COLORS.find((c) => c.id === id)!.hex;

  it("uses the Story's color", () => {
    expect(draw({}, { background: "blue" }).background).toBe(hexOf("blue"));
  });

  it("uses a Page's own color over the Story's", () => {
    expect(
      draw({ background: "yellow" }, { background: "blue" }).background,
    ).toBe(hexOf("yellow"));
  });

  it("picks readable text for every palette color", () => {
    for (const color of BOARD_COLORS) {
      const drawing = draw({}, { background: color.id });
      expect(drawing.textColor).toBe(BOARD_TEXT_COLORS[color.text]);
    }
  });

  it("is black with white text in High Contrast, whatever the colors", () => {
    const drawing = draw(
      { background: "yellow" },
      { background: "blue" },
      { highContrast: true },
    );
    expect(drawing.background).toBe("#000000");
    expect(drawing.textColor).toBe("#ffffff");
  });
});
