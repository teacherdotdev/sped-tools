# Social Narratives

Make social narratives: short, personal picture stories that show someone what is
going to happen, how they might feel and what they can do. An adult (a teacher, an
occupational therapist, a family member) builds a story for one reader, reads it
with them, and hands it on as a PDF.

The words used in the code and the app (Story, Page, Picture, Layout, Story PDF…)
are defined in `GLOSSARY.md`, kept on the machine where it was written (it is
gitignored, with `docs/adr/`).

- **Everything stays on the device.** Stories and settings live in `localStorage`;
  photos live in IndexedDB.
- **High contrast** (Settings): every page turns black, with white words and bright
  yellow line-art symbols, on screen and in the PDF.

## Development

```sh
# from the repo root (see the root README):
bun install
bun run dev:social-narratives
# in this folder:
bun run check && bun run lint && bun run test && bun run build
```

Code layout: `src/lib/types.ts` (saved shapes), `src/lib/story.ts` (making and
checking Stories), `src/lib/state.svelte.ts` (the saved Stories and settings, tested
in `state.test.ts`). Symbol search, photos, the favorites file and the color palette
come from `packages/shared`.

The font is Atkinson Hyperlegible (`static/fonts`, SIL Open Font License), so the
screen and the PDF measure text with the same file.

Analytics: Cloudflare Web Analytics loads only when `CF_BEACON_TOKEN` is set at
build time (declared in `src/env.ts`), on the **Production** Vercel environment only.
