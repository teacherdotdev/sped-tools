import fontkit from "@pdf-lib/fontkit";
import {
  decodePDFRawStream,
  PDFArray,
  PDFDocument,
  PDFName,
  PDFRawStream,
  type PDFPage,
} from "pdf-lib";
import { describe, expect, it } from "vitest";
import { drawPage } from "#lib/page/geometry.ts";
import { testFont } from "#lib/page/testFont.ts";
import { blankPage } from "#lib/story.ts";
import type { Story } from "#lib/types.ts";
import { storyFilename, writeStoryPdf } from "./storyPdf.ts";

const story: Story = {
  id: "s1",
  title: "Going to the hospital",
  textSize: "large",
  background: "white",
  updatedAt: 0,
  pages: [
    {
      ...blankPage("p1"),
      text: "Soon I will have surgery at the hospital. The doctors and nurses will help me.",
    },
    {
      ...blankPage("p2"),
      layout: "text",
      text: "Before surgery\nI can not eat.",
    },
    { ...blankPage("p3"), text: "" },
    { ...blankPage("p4"), text: "Mañana voy al médico. ¡Está bien!" },
  ],
};

async function write(
  s: Story = story,
  options: { paper?: "letter" | "a4"; highContrast?: boolean } = {},
) {
  const bytes = await writeStoryPdf(s, {
    paper: "letter",
    highContrast: false,
    font: testFont,
    ...options,
  });
  return PDFDocument.load(bytes);
}

/** Everything drawn on a PDF page, as its raw content-stream text. */
function contents(page: PDFPage): string {
  const raw = page.node.Contents();
  const streams = raw instanceof PDFArray ? raw.asArray() : [raw];
  return streams
    .map((ref) => page.doc.context.lookup(ref))
    .filter((s): s is PDFRawStream => s instanceof PDFRawStream)
    .map((s) =>
      new TextDecoder("latin1").decode(decodePDFRawStream(s).decode()),
    )
    .join("\n");
}

/** Where each piece of text starts: the `Tm` operators' x and y. */
const positions = (drawn: string) =>
  [...drawn.matchAll(/1 0 0 1 (-?[\d.]+) (-?[\d.]+) Tm/g)].map((m) => ({
    x: Number(m[1]),
    y: Number(m[2]),
  }));

/** How pdf-lib writes `text` in this font: glyph ids as 4-digit hex. */
const font = fontkit.create(testFont.bytes);
const glyphHex = (text: string) =>
  font
    .layout(text)
    .glyphs.map((g) => g.id.toString(16).padStart(4, "0").toUpperCase())
    .join("");

describe("a Story PDF", () => {
  it("has one landscape sheet per Page, in order", async () => {
    const pdf = await write();
    expect(pdf.getPageCount()).toBe(4);
    for (const page of pdf.getPages()) {
      expect(page.getSize()).toEqual({ width: 792, height: 612 });
    }
  });

  it("is A4 when the setting says so", async () => {
    const pdf = await write(story, { paper: "a4" });
    const { width, height } = pdf.getPage(0).getSize();
    expect(width).toBeCloseTo(841.89);
    expect(height).toBeCloseTo(595.28);
  });

  it("is titled after the Story", async () => {
    const pdf = await write();
    expect(pdf.getTitle()).toBe("Going to the hospital");
    const untitled = await write({ ...story, title: "" });
    expect(untitled.getTitle()).toBe("Untitled story");
  });

  it("draws every line where the screen does, as real text", async () => {
    const pdf = await write();
    story.pages.forEach((page, i) => {
      const drawing = drawPage(page, story, {
        paper: "letter",
        highContrast: false,
        font: testFont.metrics,
      });
      const drawn = contents(pdf.getPage(i));
      for (const line of drawing.text.lines.filter((l) => l.text)) {
        expect(drawn).toContain(`<${glyphHex(line.text)}> Tj`);
        const width = testFont.metrics.width(line.text) * drawing.text.size;
        const x = line.center - width / 2;
        const y = drawing.height - line.baseline;
        const near = positions(drawn).some(
          (p) => Math.abs(p.x - x) < 0.05 && Math.abs(p.y - y) < 0.05,
        );
        expect(near, `"${line.text}" at ${x}, ${y}`).toBe(true);
      }
    });
  });

  it("carries a ToUnicode map, so its text can be copied and searched", async () => {
    const pdf = await write();
    const fonts = pdf.getPage(0).node.Resources()!.lookup(PDFName.of("Font"));
    expect(fonts).toBeDefined();
    const saved = new TextDecoder("latin1").decode(
      await pdf.save({ useObjectStreams: false }),
    );
    expect(saved).toContain("/ToUnicode");
  });
});

describe("naming the file", () => {
  it("uses the Title, made safe for a file name", () => {
    expect(storyFilename({ title: "Going to the hospital" })).toBe(
      "Going to the hospital.pdf",
    );
    expect(storyFilename({ title: 'Field trip: "zoo" / day 1?' })).toBe(
      "Field trip zoo day 1.pdf",
    );
    expect(storyFilename({ title: "" })).toBe("Untitled story.pdf");
    expect(storyFilename({ title: "..." })).toBe("Untitled story.pdf");
  });
});
