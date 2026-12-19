// Making and checking Stories. Anything read from storage, a Story PDF or a backup is
// untrusted (an older version, a damaged file), so `toStory` checks every field and
// repairs what it can.
import { isBoardColor } from "@sped-tools/shared/colors/boardColors.ts";
import { toSymbolRef } from "@sped-tools/shared/symbolRefs.ts";
import {
  LAYOUTS,
  MAX_PAGES,
  MAX_PICTURES,
  MAX_TEXT_LENGTH,
  MAX_TITLE_LENGTH,
  PICTURE_SIZES,
  TEXT_SIZES,
  type LayoutId,
  type Page,
  type PictureSize,
  type Story,
  type SymbolRef,
  type TextSize,
} from "#lib/types.ts";

/** Shown wherever a Story has no Title yet. */
export const UNTITLED = "Untitled story";

/** Shown faintly on a Page in the Builder until it has Text. */
export const EMPTY_PAGE_PROMPT = "Type what happens on this page";

export const NEW_TEXT_SIZE: TextSize = "large";

export function isLayoutId(value: unknown): value is LayoutId {
  return LAYOUTS.includes(value as LayoutId);
}

export function isPictureSize(value: unknown): value is PictureSize {
  return PICTURE_SIZES.includes(value as PictureSize);
}

export function isTextSize(value: unknown): value is TextSize {
  return TEXT_SIZES.includes(value as TextSize);
}

export function cleanTitle(value: unknown): string {
  return typeof value === "string"
    ? value.replace(/\s+/g, " ").trim().slice(0, MAX_TITLE_LENGTH)
    : "";
}

/** Keeps the Adult's line breaks, but not runs of blank lines or trailing space. */
export function cleanText(value: unknown): string {
  if (typeof value !== "string") return "";
  return value
    .replace(/\r\n?/g, "\n")
    .replace(/[^\S\n]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .slice(0, MAX_TEXT_LENGTH);
}

/** A Story's Title, or the stand-in for one without. */
export function displayTitle(story: Pick<Story, "title">): string {
  return story.title || UNTITLED;
}

export function blankPage(id: string, textSize = NEW_TEXT_SIZE): Page {
  return {
    id,
    text: "",
    layout: "above",
    pictures: [],
    pictureSize: "large",
    textSize,
    background: null,
  };
}

export function blankStory(
  newId: () => string,
  now: number,
  title = "",
): Story {
  return {
    id: newId(),
    title: cleanTitle(title),
    background: "white",
    pages: [blankPage(newId())],
    updatedAt: now,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function toPictures(value: unknown): SymbolRef[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => toSymbolRef(item))
    .filter((ref): ref is SymbolRef => ref !== null)
    .slice(0, MAX_PICTURES);
}

/**
 * A Page as saved, repaired; `null` if it isn't one at all. Text Size used to be
 * the Story's, so a Page saved before then takes `storyTextSize`.
 */
export function toPage(
  value: unknown,
  newId: () => string,
  storyTextSize: TextSize = NEW_TEXT_SIZE,
): Page | null {
  if (!isRecord(value)) return null;
  return {
    id: typeof value.id === "string" && value.id ? value.id : newId(),
    text: cleanText(value.text),
    layout: isLayoutId(value.layout) ? value.layout : "above",
    pictures: toPictures(value.pictures),
    pictureSize: isPictureSize(value.pictureSize) ? value.pictureSize : "large",
    textSize: isTextSize(value.textSize) ? value.textSize : storyTextSize,
    background: isBoardColor(value.background) ? value.background : null,
  };
}

/** A Story as saved, repaired; `null` if it isn't one at all. */
export function toStory(
  value: unknown,
  newId: () => string,
  now: number,
): Story | null {
  if (!isRecord(value) || !Array.isArray(value.pages)) return null;
  // Stories saved before Text Size moved to the Page kept it here.
  const storyTextSize = isTextSize(value.textSize)
    ? value.textSize
    : NEW_TEXT_SIZE;
  const pages: Page[] = [];
  const ids = new Set<string>();
  for (const item of value.pages.slice(0, MAX_PAGES)) {
    const page = toPage(item, newId, storyTextSize);
    if (!page) continue;
    if (ids.has(page.id)) page.id = newId();
    ids.add(page.id);
    pages.push(page);
  }
  if (pages.length === 0) pages.push(blankPage(newId()));
  return {
    id: typeof value.id === "string" && value.id ? value.id : newId(),
    title: cleanTitle(value.title),
    background: isBoardColor(value.background) ? value.background : "white",
    pages,
    updatedAt:
      typeof value.updatedAt === "number" && Number.isFinite(value.updatedAt)
        ? value.updatedAt
        : now,
  };
}

export function defaultId(): string {
  try {
    if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
      return crypto.randomUUID();
    }
  } catch {
    // randomUUID needs a secure context; fall through.
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
