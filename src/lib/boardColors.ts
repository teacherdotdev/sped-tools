// What each board color looks like. The full palette (classroom and neon colors)
// arrives with the board color swatch; for now there is only the default blue.
import type { BoardColor } from "#lib/types.ts";

export interface BoardColorStyle {
  /** Background of the whole board. */
  hex: string;
  /** Dark enough that "I am working for" and the controls should be light. */
  dark: boolean;
}

export const BOARD_COLOR_STYLES: Record<BoardColor, BoardColorStyle> = {
  blue: { hex: "#1d6fd8", dark: true },
};
