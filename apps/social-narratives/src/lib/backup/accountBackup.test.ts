import { zipSync } from "fflate";
import { describe, expect, it } from "vitest";
import {
  backupFilename,
  buildAccountBackup,
  readAccountBackup,
} from "./accountBackup.ts";

const bytes = (...values: number[]) => Uint8Array.from(values);
const pdf = (n: number) => bytes(0x25, 0x50, 0x44, 0x46, n); // "%PDF" + n

describe("Account Backup", () => {
  it("holds every Story PDF and the Favorites File, and gives them back", () => {
    const zip = buildAccountBackup({
      stories: [
        { filename: "My surgery.pdf", bytes: pdf(1) },
        { filename: "My surgery.pdf", bytes: pdf(2) },
        { filename: "Field trip.pdf", bytes: pdf(3) },
      ],
      favorites: {
        filename: "sped-tools-favorites-2026-12-11.zip",
        bytes: bytes(9, 9),
      },
    });
    const read = readAccountBackup(zip);
    if (!read.ok) throw new Error(read.problem);
    expect(read.stories.map((s) => [...s])).toEqual([
      [...pdf(1)],
      [...pdf(2)],
      [...pdf(3)],
    ]);
    expect([...read.favorites!]).toEqual([9, 9]);
  });

  it("names two Stories with the same title apart, so both are kept", () => {
    const zip = buildAccountBackup({
      stories: [
        { filename: "Trip.pdf", bytes: pdf(1) },
        { filename: "Trip.pdf", bytes: pdf(2) },
      ],
      favorites: null,
    });
    const read = readAccountBackup(zip);
    expect(read.ok && read.stories).toHaveLength(2);
    expect(read.ok && read.favorites).toBeNull();
  });

  it("says plainly when a file isn't an Account Backup", () => {
    expect(readAccountBackup(bytes(1, 2, 3))).toEqual({
      ok: false,
      problem: "not-backup",
    });
    const other = zipSync({ "manifest.json": new TextEncoder().encode("{}") });
    expect(readAccountBackup(other)).toEqual({
      ok: false,
      problem: "not-backup",
    });
  });

  it("is named for the app and the day", () => {
    expect(backupFilename(new Date(2026, 11, 1))).toBe(
      "social-narratives-backup-2026-12-01.zip",
    );
  });
});

describe("Account Backup with real Story PDFs", () => {
  it("brings back the same Stories", async () => {
    const { writeStoryPdf, readStoryPdf, storyFilename } =
      await import("#lib/pdf/storyPdf.ts");
    const { testFont } = await import("#lib/page/testFont.ts");
    const { blankPage } = await import("#lib/story.ts");
    const stories = [
      {
        id: "s1",
        title: "Trip",
        background: "blue" as const,
        updatedAt: 1,
        pages: [{ ...blankPage("p1"), text: "We take the bus." }],
      },
      {
        id: "s2",
        title: "Trip",
        background: "white" as const,
        updatedAt: 2,
        pages: [
          {
            ...blankPage("p1", "small"),
            text: "Lunch",
            layout: "text" as const,
          },
        ],
      },
    ];
    const options = {
      paper: "letter" as const,
      highContrast: false,
      font: testFont,
    };
    const zip = buildAccountBackup({
      stories: await Promise.all(
        stories.map(async (story) => ({
          filename: storyFilename(story),
          bytes: await writeStoryPdf(story, options),
        })),
      ),
      favorites: null,
    });
    const read = readAccountBackup(zip);
    if (!read.ok) throw new Error(read.problem);
    const back = await Promise.all(
      read.stories.map((pdf) => readStoryPdf(pdf)),
    );
    expect(back.map((r) => (r.ok ? r.story : r.problem))).toEqual(stories);
  });
});
