import type { AppConfig } from "@sped-tools/shared/app.ts";
import { STORAGE_KEYS } from "#lib/types.ts";

/** Tells the shared code which app this is (it names the browser storage). */
export const APP_CONFIG: AppConfig = {
  id: "social-narratives",
  stateNames: Object.keys(STORAGE_KEYS),
  // No `saved`: Stories are backed up as Story PDFs in this app's own Account
  // Backup (docs/adr/0003), not in the shared favorites file.
};
