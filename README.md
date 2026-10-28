# Token Board

A simple digital token board for tablets and other devices, built for teachers of
students with high support needs. The board shows the reinforcer a student is
working for and a row of tokens. Tap a token to mark it earned; when every token
is earned the board is completed, and **Clear** gets it ready to start again.

- **Everything stays on the device.** The board and settings live in the
  browser; nothing is uploaded.
- **Supported:** Safari 15.4+ and current Chrome, Edge and Firefox.

## Development

```sh
bun install
# from the workspace root (/home/duncan/edtech-a-thon); never run `bun run dev` directly:
./scripts/agent-dev.mjs digital-token-board --no-pocketbase
# back in this directory:
bun run check && bun run lint && bun run test && bun run build
```

`bun run format` formats the code with Prettier.

Analytics: Cloudflare Web Analytics loads only when `CF_BEACON_TOKEN` is set
at build time (declared in `src/env.ts`). Set it on the **Production** environment in
Vercel only, so local and preview builds count no visits.

## Licensing

App code: Apache-2.0 (see `LICENSE.txt`).
