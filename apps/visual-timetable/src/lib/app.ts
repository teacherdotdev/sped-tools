import type { AppConfig } from "@sped-tools/shared/app.ts";

/** Tells the shared code which app this is (it names the browser storage and backups). */
export const APP_CONFIG: AppConfig = {
  id: "visual-timetable",
  // Add a name here for each localStorage entry the app keeps, e.g. "board".
  stateNames: [],
};
