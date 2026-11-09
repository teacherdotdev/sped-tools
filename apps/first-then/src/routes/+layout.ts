import { configureApp } from "@sped-tools/shared/app.ts";
import { APP_CONFIG } from "#lib/app.ts";

configureApp(APP_CONFIG);

// Fully client-side app: all data lives on the device (localStorage + IndexedDB).
export const prerender = true;
export const ssr = false;
