# SpEd Tools Agent Instructions

These apps began as prototypes during the 3-day "EdTech-a-thon" event, built by a team with varying technical expertise. They are now hosted long-term.

## Monorepo layout

A Bun workspace. Each app is its own SvelteKit site with its own Vercel project and domain:

| Folder                  | Package              | Site                     |
| ----------------------- | -------------------- | ------------------------ |
| `apps/first-then`       | `first-then`         | First / Then             |
| `apps/token-board`      | `token-board`        | Token Board              |
| `apps/visual-timetable` | `visual-timetable`   | visualtimetable.org      |
| `apps/choice-board`     | `choice-board`       | choiceboard.org          |
| `apps/social-narratives` | `social-narratives` | socialnarratives.org     |
| `packages/shared`       | `@sped-tools/shared` | (code used by every app) |

- Code that more than one app needs lives in `packages/shared` (see its README). Import it as `@sped-tools/shared/<path>`, e.g. `@sped-tools/shared/components/Modal.svelte`.
- Shared code never imports from an app. App-specific details (name, storage prefix) come from `configureApp()` in `@sped-tools/shared/app.ts`, which each app calls in `src/routes/+layout.ts`.
- **Never rename an app's `id`.** It prefixes the browser storage that holds teachers' boards and photos; changing it would make that data disappear.
- **Every app offers high contrast** (bright yellow line-art symbols on black, for students with low vision such as CVI) as one app-wide setting: keep `highContrast` in the app's settings, show `HighContrastSetting.svelte` on its settings page, call `applyHighContrast()` from `@sped-tools/shared/highContrast.ts` in its root `+layout.svelte`, pass `lineArt` to `SymbolImage`/`SymbolPicker`, and style the board with the `hc:` variant.
- **Every app offers the favorites file** (favorites and photos carried from one app to another, since each site's storage is separate): show `FavoritesFilePanel.svelte` in its settings' Photos & backup card, with an `addFavorites()` on the app state that merges with `mergeFavorites()` from `@sped-tools/shared/symbolRefs.ts`.
- **An app with several saved boards** (Visual Timetable's timetables, Choice Board's boards) has **one backup file**: set `saved` in its `APP_CONFIG` and pass `saved` to `FavoritesFilePanel` (no `BackupPanel`). The file carries the boards too; only the app that made it adds them, merging by name with `mergeByName()` from `@sped-tools/shared/mergeByName.ts` (same name replaces, the rest are added).
- **Every settings page uses the shared frame**: `SettingsPage.svelte` (header, section nav, More apps, credit) with one `SettingsSection.svelte` per section, from `@sped-tools/shared/components/settings/`. Cards are containers, so rows inside use `@lg:`-style container variants, not `sm:`. Each app's icon (and favicon) is `@sped-tools/shared/assets/apps/<id>.svg`, and its domain and one-line pitch are in `APP_SITES` in `app.ts`.
- Run `bun install` once at the repo root. From the root: `bun run check`, `bun run lint`, `bun run test`, `bun run build` run in every app; `bun run dev:<app>` starts one app.

## Default Web App Tech Stack

When the human has not specified a choice and there is no particular benefit to one option over another, default to the following for the sake of cross-team consistency:

- Runtime: Bun
- Package manager: Bun
- Language: Typescript
- Build tool: Vite-based tooling
- Linter: ESLint (for JS/TS projects)
- Formatter: Prettier (for JS/TS projects; by default, create a blank prettier config file that does not modify any settings)
- Framework: SvelteKit if using Svelte or Astro if not
- UI Library: Svelte
- UI / Styling: Tailwind CSS
- UI Rendering Method: Prefer DOM elements over canvas when possible for the sake of accessibility, using canvas only when it is unreasonable not to
