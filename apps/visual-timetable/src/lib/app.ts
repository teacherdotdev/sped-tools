import type { AppConfig } from "@sped-tools/shared/app.ts";
import { STORAGE_KEYS } from "#lib/types.ts";

/** Tells the shared code which app this is (it names the browser storage and backups). */
export const APP_CONFIG: AppConfig = {
  id: "visual-timetable",
  stateNames: Object.keys(STORAGE_KEYS),
};
