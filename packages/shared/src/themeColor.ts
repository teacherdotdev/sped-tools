// The browser's toolbar color (where it has one), matched to the board on screen.

/**
 * Set the page's `theme-color` to `hex`. Returns a function that puts back the color
 * it had before, so leaving the board (e.g. for Settings) doesn't keep its color.
 * Call it from an `$effect` and return what it returns.
 */
export function setThemeColor(hex: string): () => void {
  const meta = document.querySelector('meta[name="theme-color"]');
  const before = meta?.getAttribute("content");
  meta?.setAttribute("content", hex);
  return () => {
    if (before) meta?.setAttribute("content", before);
  };
}
