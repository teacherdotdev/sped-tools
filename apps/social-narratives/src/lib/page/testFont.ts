// The font for tests, read from the same file the site serves.
import { readFileSync } from "node:fs";
import { metricsFor, type LoadedFont } from "./font.ts";

const bytes = new Uint8Array(
  readFileSync(
    new URL(
      "../../../static/fonts/AtkinsonHyperlegible-Regular.ttf",
      import.meta.url,
    ),
  ),
);

export const testFont: LoadedFont = { bytes, metrics: metricsFor(bytes) };
