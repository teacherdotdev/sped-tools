// Each app's icon (also its favicon), for showing one app inside another.
import type { AppId } from "../../app.ts";
import choiceBoard from "../../assets/apps/choice-board.svg";
import firstThen from "../../assets/apps/first-then.svg";
import tokenBoard from "../../assets/apps/token-board.svg";
import socialNarratives from "../../assets/apps/social-narratives.svg";
import visualTimetable from "../../assets/apps/visual-timetable.svg";

export const APP_ICONS: Record<AppId, string> = {
  "first-then": firstThen,
  "token-board": tokenBoard,
  "visual-timetable": visualTimetable,
  "choice-board": choiceBoard,
  "social-narratives": socialNarratives,
};
