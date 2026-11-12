# Choice Board

A digital choice board for tablets and other devices, built for teachers of students
with high support needs. A student working for a reinforcer (or choosing a station at
choice time) sees a grid of pictures, each an AAC symbol from
[ARASAAC](https://arasaac.org) or the teacher's own photo, and taps one. The choice
lights up while the others fade back and a chime plays, so the student knows they
were understood.

- **Saved boards.** Teachers keep one per student or activity (e.g. "Lucas ·
  reinforcers", "Choice time"), listed by name. Copy one to make another. Each has
  its own background color.
- **Layouts** (Edit → Layout): 2 × 1, 3 × 1, 2 × 2, 3 × 2, 4 × 2, 3 × 3 and 5 × 2,
  across × down on a landscape screen; wide ones turn sideways on a portrait screen.
  Pictures a smaller layout hides are kept for a bigger one.
- **Edit mode** changes, moves (earlier/later in reading order) and empties spots.
  Outside edit mode a tap only chooses, and empty spots stay blank, so students can
  use it. A board with no pictures yet shows "Tap to choose" everywhere.
- **Chime** (Settings): made in code with Web Audio (`src/lib/chime.ts`); it can be
  turned off. There is deliberately no text-to-speech.
- **Everything stays on the device.** Boards, favorites and settings live in
  `localStorage`; photos live in IndexedDB.
- **One backup file** (Settings → _Download backup_): the favorites file with the
  saved boards in it. _Add backup_ here brings the boards back (one with the same
  name is replaced, the rest are added) along with favorites and photos; added in
  another SpEd Tools app it brings only the favorites and photos. Favorites files
  from the other apps, and old Choice Board backups, can be added too.
- **High contrast** (Settings): yellow line-art symbols on black on every board, for
  students with low vision.

## Development

```sh
# from the repo root (see the root README):
bun install
bun run dev:choice-board
# in this folder:
bun run check && bun run lint && bun run test && bun run build
```

Code layout: `src/lib/state.svelte.ts` (boards, layouts and settings, tested in
`state.test.ts`), `src/lib/types.ts` (saved shapes), `src/lib/chime.ts` (the chime) and `src/lib/components/` (the choice tile, choice sheet, board list and
layout sheet). Symbol search, photos, backups, the favorites file, the symbol picker
and the background color palette come from `packages/shared`.

Analytics: Cloudflare Web Analytics loads only when `CF_BEACON_TOKEN` is set at
build time (declared in `src/env.ts`), on the **Production** Vercel environment only.
