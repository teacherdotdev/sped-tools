<!-- Shown for an address the app doesn't have, or a page that failed to load. -->
<script lang="ts">
  import { resolve } from "$app/paths";
  import { page } from "$app/state";
  import { appName } from "@sped-tools/shared/app.ts";
</script>

<svelte:head>
  <title
    >{page.status === 404 ? "Page not found" : "Something went wrong"} · {appName()}</title
  >
</svelte:head>

<main
  class="flex min-h-screen-safe flex-col items-center justify-center gap-4 bg-board-bg p-6 text-center text-slate-800"
>
  <h1 class="text-2xl font-bold">
    {page.status === 404 ? "This page isn't here" : "Something went wrong"}
  </h1>
  <p class="max-w-md text-slate-600">
    {page.status === 404
      ? "The address may have a typo, or the page may have moved."
      : "Reloading the page usually fixes it."}
  </p>
  <a
    href={resolve("/")}
    class="inline-flex min-h-11 items-center rounded-full bg-accent px-5 font-semibold text-white active:bg-accent-dark"
    >Back to stories</a
  >
</main>
