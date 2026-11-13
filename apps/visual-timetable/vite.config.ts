import tailwindcss from "@tailwindcss/vite";
import adapter from "@sveltejs/adapter-static";
import { sveltekit } from "@sveltejs/kit/vite";
import { defineConfig } from "vitest/config";

export default defineConfig({
  // Teachers use older classroom tablets; keep the output runnable on iOS 15 Safari.
  build: { target: ["es2020", "safari15"] },
  plugins: [
    tailwindcss(),
    sveltekit({
      compilerOptions: {
        // Force runes mode for the project, except for libraries. Can be removed in svelte 6.
        runes: ({ filename }) =>
          filename.split(/[/\\]/).includes("node_modules") ? undefined : true,
      },
      adapter: adapter(),
    }),
  ],
  test: {
    // Tests drive plain TypeScript modules; no browser or DOM is needed.
    environment: "node",
    include: ["src/**/*.test.ts"],
  },
});
