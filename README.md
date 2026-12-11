# SpEd Tools

Simple visual supports for teachers of students with high support needs. Each tool is
its own website; they share one codebase.

| App               | Folder                   | Site                                                 |
| ----------------- | ------------------------ | ---------------------------------------------------- |
| First / Then      | `apps/first-then`        | (existing domain)                                    |
| Token Board       | `apps/token-board`       | (existing domain)                                    |
| Visual Timetable  | `apps/visual-timetable`  | [visualtimetable.org](https://visualtimetable.org)   |
| Choice Board      | `apps/choice-board`      | [choiceboard.org](https://choiceboard.org)           |
| Social Narratives | `apps/social-narratives` | [socialnarratives.org](https://socialnarratives.org) |

`packages/shared` holds what the apps have in common: ARASAAC symbol search and
recoloring, the teacher's photos, backup/restore, the favorites file that carries
favorites and photos from one app to another, the symbol picker, the board color
palette, the high contrast setting, chimes, the about/privacy page shell, the
teacher.dev menu and the shared look (`theme.css`). See its [README](packages/shared/README.md).

## Development

```sh
bun install                # once, at the repo root
bun run dev:token-board    # or dev:first-then, dev:visual-timetable, dev:choice-board, dev:social-narratives
bun run check && bun run lint && bun run test && bun run build   # every app
```

Inside an app's folder the same scripts (`bun run check`, `lint`, `format`, `build`)
work for that app alone.

## Deploying (Vercel)

Each app is its own Vercel project, all pointing at this repository:

- **Root Directory:** the app's folder, e.g. `apps/choice-board`. Leave "Include files
  outside the root directory" on, so the build can see `packages/shared`.
- **Framework preset:** SvelteKit. Bun is picked up from `bun.lock` at the repo root.
- Each app's `vercel.json` skips a build when a commit touches neither that app nor
  `packages/` (or the root `package.json`/`bun.lock`).
- `CF_BEACON_TOKEN` (Cloudflare Web Analytics) goes on the **Production** environment
  only.

## Licensing

App code: Apache-2.0 (see `LICENSE.txt`). ARASAAC pictograms are not bundled; they are
loaded from ARASAAC at runtime. The pictographic symbols used are the property of the
Government of Aragón and have been created by Sergio Palao for ARASAAC
(https://arasaac.org), that distributes them under Creative Commons License BY-NC-SA.
The ARASAAC API may only be used by non-commercial applications.
