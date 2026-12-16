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
  "social-narratives": "Social Narratives",
} as const;

export type AppId = keyof typeof APP_NAMES;

/**
 * Where each app lives and what it's for, in a line (shown in every app's settings
 * under "More apps"). Each app's icon is `assets/apps/<id>.svg`.
 */
export const APP_SITES: Record<AppId, { domain: string; pitch: string }> = {
  "first-then": {
    domain: "firstthen.org",
    pitch: "Show what comes first, then what comes next, in pictures.",
  },
  "token-board": {
    domain: "tokenboard.org",
    pitch: "Students earn tokens, one at a time, toward a reward they chose.",
  },
  "visual-timetable": {
    domain: "visualtimetable.org",
    pitch: "The day's activities in order, checked off as they're done.",
  },
  "choice-board": {
    domain: "choiceboard.org",
    pitch: "Students make a choice by tapping a picture.",
  },
  "social-narratives": {
    domain: "socialnarratives.org",
    pitch: "Short picture stories that show what's going to happen.",
  },
};

export function isAppId(value: unknown): value is AppId {
  return typeof value === "string" && Object.hasOwn(APP_NAMES, value);
}

/** An app's saved boards (e.g. its timetables), for its backup file. */
export interface SavedConfig {
  /** The localStorage entry (one of `stateNames`) holding them, e.g. "timetables". */
  name: string;
  /** What teachers call one, and several, e.g. "timetable", "timetables". */
  one: string;
  many: string;
}

export interface AppConfig {
  id: AppId;
  /**
   * The localStorage entries the app keeps (e.g. "board", "settings"), stored as
   * `<id>:<name>`. A backup saves and restores exactly these.
   */
  stateNames: readonly string[];
  /**
   * Set when the app keeps several saved boards. Its favorites file then carries them
   * and is the app's one backup file (`FavoritesFilePanel` with `saved`).
   */
  saved?: SavedConfig;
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

export function savedConfig(): SavedConfig | undefined {
  return config().saved;
}

export function stateNames(): readonly string[] {
  return config().stateNames;
}

/** The localStorage key for one of the app's state entries, e.g. `token-board:board`. */
export function storageKey(name: string): string {
  return `${config().id}:${name}`;
}
