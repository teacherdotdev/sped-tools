# @sped-tools/shared

Code every SpEd Tools app uses. Apps import files directly by path, e.g.

```ts
import SymbolPicker from "@sped-tools/shared/components/SymbolPicker.svelte";
import { symbolKey, type SymbolRef } from "@sped-tools/shared/types.ts";
```

| Path                      | What it is                                                                                                            |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `app.ts`                  | `configureApp()`: which app is running (names storage, databases, backups)                                            |
| `types.ts`                | Symbols, photos, skin/hair appearance, language                                                                       |
| `theme.css`               | Tailwind, colors, fonts, the `hc:` high-contrast variant                                                              |
| `arasaac/`                | ARASAAC search, recoloring, saved pictograms, attribution                                                             |
| `symbolRefs.ts`           | Checking symbols read from storage or files, and merging favorites                                                    |
| `mergeByName.ts`          | Adding saved boards from a backup file: same name replaces, the rest are added                                        |
| `sounds.ts`               | Chimes made with Web Audio (each app names its own notes)                                                             |
| `dragToReorder.svelte.ts` | `DragToReorder`: drag items of a list or grid into a new order (edit mode)                                            |
| `highContrast.ts`         | `applyHighContrast()`: turns on the `hc:` styles for the whole page (every app offers it)                             |
| `themeColor.ts`           | `setThemeColor()`: the browser toolbar matches the board, and goes back on leaving it                                 |
| `colors/`                 | Board background palette (checked for readable text) and WCAG contrast                                                |
| `uploads/`                | The teacher's photos (IndexedDB), camera, backup .zip, the favorites file, their settings UI                          |
| `components/settings/`    | The settings page frame, its sections, and the More apps cards                                                        |
| `components/`             | Symbol picker, symbol image, modal, icon, about/privacy shell, brand menu, board color picker, name sheet, undo toast |

## Using it in an app

1. Add `"@sped-tools/shared": "workspace:*"` to the app's `dependencies`.
2. Start `src/routes/layout.css` with `@import "@sped-tools/shared/theme.css";`.
3. Call `configureApp(APP_CONFIG)` in `src/routes/+layout.ts`, with the app's id (from
   `APP_NAMES` in `app.ts`) and the names of its localStorage entries. **Never change
   an app's id**: it names the browser storage holding teachers' boards and photos.
4. Add `"../../packages/shared/src"` to the app's `tsconfig.json` `include`, so
   `bun run check` type-checks the shared code against the app. Shared components
   link to `/`, `/about` and `/privacy`, so the app needs those pages.

Shared code never imports from an app. When an app needs something different, pass
it in (a prop or a callback), as `SymbolPicker` does with its `library` and `onclear`.

`bun run lint` and `bun run test` work in this folder; type checking happens in the
apps.
