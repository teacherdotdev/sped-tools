# Visual Timetable

A digital visual timetable ("First / Then, but longer") for tablets and other devices,
built for teachers of students with high support needs. Each step is a picture (an
AAC symbol from [ARASAAC](https://arasaac.org) or the teacher's own photo) and a word,
top to bottom. Tap a step when it's over: the picture grays out and a round green check
appears in its middle.

- **Saved timetables.** Teachers keep one per student and part of the day (e.g.
  "Sam · Monday morning"), listed by name so a student's sit together. Copy Monday's
  to make Tuesday's, then change what's different. Each has its own background color.
- **Edit mode** adds, removes and reorders steps (1 to 10; new timetables start
  with 4). Outside edit mode a tap only checks a step off, so students can use it.
- **Everything stays on the device.** Timetables, favorites and settings live in
  `localStorage`; photos live in IndexedDB.
- **One backup file** (Settings → _Download backup_): the favorites file with the
  saved timetables in it. _Add backup_ here brings the timetables back (one with the
  same name is replaced, the rest are added) along with favorites and photos; added
  in another SpEd Tools app it brings only the favorites and photos. Favorites files
  from the other apps, and old Visual Timetable backups, can be added too.
- **High contrast** (Settings): yellow line-art symbols on black on every timetable,
  for students with low vision. The paper copy follows it too.
- **Printing** (Edit → Print, or Ctrl+P / ⌘P): one two-sided sheet like a paper
  schedule with fold-over checks. The front has each step on the left half and a flap
  on the right; the back has a green check behind each flap. Printed flipping on the
  long edge, folding a flap over its step puts the check right over the picture.
  See `src/lib/components/PrintSheet.svelte`.

## Development

```sh
# from the repo root (see the root README):
bun install
bun run dev:visual-timetable
# in this folder:
bun run check && bun run lint && bun run test && bun run build
```

Code layout: `src/lib/state.svelte.ts` (timetables, steps and settings, tested in
`state.test.ts`), `src/lib/types.ts` (saved shapes) and `src/lib/components/` (the
step row, step sheet, timetable list). Symbol search, photos, backups, the symbol
picker and the background color palette come from `packages/shared`.

Analytics: Cloudflare Web Analytics loads only when `CF_BEACON_TOKEN` is set at
build time (declared in `src/env.ts`), on the **Production** Vercel environment only.
