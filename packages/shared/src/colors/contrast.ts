// WCAG 2 color contrast, used to check that every board color keeps its text readable
// and to decide where plain white tokens need an outline to stay visible.

/** Relative luminance of a `#rrggbb` color, as defined by WCAG 2. */
function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((start) => {
    const channel = parseInt(hex.slice(start, start + 2), 16) / 255;
    return channel <= 0.04045
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * Contrast ratio between two `#rrggbb` colors, from 1 (same) to 21 (black on white).
 * Normal-size text needs at least 4.5; large text and shapes need at least 3.
 */
export function contrastRatio(a: string, b: string): number {
  const [lighter, darker] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (lighter + 0.05) / (darker + 0.05);
}
