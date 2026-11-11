// Which app is running the shared code. Each app calls `configureApp` once, in its
// root `+layout.ts`, before anything is stored or shown.
//
// The id prefixes everything the app keeps in the browser: localStorage keys
// (`<id>:board`), database names (`<id>-uploads`, `<id>-pictograms`) and backup files
// (`<id>-backup-….zip`). Never change an app's id: teachers' saved boards and photos
// would seem to disappear.

/** Every app in the monorepo, by id. The name is what teachers see. */
export const APP_NAMES = {
  "first-then": "First / Then",
  "token-board": "Token Board",
  "visual-timetable": "Visual Timetable",
  "choice-board": "Choice Board",
} as const;

export type AppId = keyof typeof APP_NAMES;

export interface AppConfig {
  id: AppId;
  /**
   * The localStorage entries the app keeps (e.g. "board", "settings"), stored as
   * `<id>:<name>`. A backup saves and restores exactly these.
   */
  stateNames: readonly string[];
}

let current: AppConfig | null = null;

export function configureApp(config: AppConfig): void {
  current = config;
}

function config(): AppConfig {
  if (!current) {
    throw new Error(
      "configureApp() has not been called. Call it in the app's src/routes/+layout.ts.",
    );
  }
  return current;
}

export function appId(): AppId {
  return config().id;
}

/** The app's name as teachers see it, e.g. "Token Board". */
export function appName(): string {
  return APP_NAMES[config().id];
}

export function stateNames(): readonly string[] {
  return config().stateNames;
}

/** The localStorage key for one of the app's state entries, e.g. `token-board:board`. */
export function storageKey(name: string): string {
  return `${config().id}:${name}`;
}
