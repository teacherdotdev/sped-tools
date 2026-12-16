// Measuring text with the very font file the Story PDF embeds, so the screen and the
// PDF break lines in the same places.
import fontkit from "@pdf-lib/fontkit";

export const FONT_URL = "/fonts/AtkinsonHyperlegible-Regular.ttf";
/** The CSS family name `layout.css` gives the same file. */
export const FONT_FAMILY = "Atkinson Hyperlegible";

/** What laying out a Page needs to know about the font. */
export interface FontMetrics {
  /** Width of `text` at a font size of 1 (multiply by the size). */
  width(text: string): number;
  /** Height above the baseline, at a font size of 1. */
  ascent: number;
  /** Depth below the baseline (positive), at a font size of 1. */
  descent: number;
}

export interface LoadedFont {
  /** The font file, to embed in a Story PDF. */
  bytes: Uint8Array;
  metrics: FontMetrics;
}

export function metricsFor(bytes: Uint8Array): FontMetrics {
  const font = fontkit.create(bytes);
  const em = font.unitsPerEm;
  // Words repeat a lot while fitting text, so each is measured once.
  const cache = new Map<string, number>();
  return {
    // Glyph advances without kerning, exactly as pdf-lib draws text (the screen
    // turns kerning off to match).
    width(text) {
      let width = cache.get(text);
      if (width === undefined) {
        width = 0;
        for (const glyph of font.layout(text).glyphs)
          width += glyph.advanceWidth;
        width /= em;
        if (cache.size > 5000) cache.clear();
        cache.set(text, width);
      }
      return width;
    },
    ascent: font.ascent / em,
    descent: -font.descent / em,
  };
}

let loading: Promise<LoadedFont> | undefined;

/** Fetch the font once per page load. */
export function loadFont(): Promise<LoadedFont> {
  loading ??= (async () => {
    const response = await fetch(FONT_URL);
    if (!response.ok) throw new Error(`Couldn't load ${FONT_URL}`);
    const bytes = new Uint8Array(await response.arrayBuffer());
    return { bytes, metrics: metricsFor(bytes) };
  })();
  loading.catch(() => (loading = undefined));
  return loading;
}
