<!-- The Story List: every Story saved in this browser, the latest first. -->
<script lang="ts">
  import { resolve } from "$app/paths";
  import BrandMenu from "@sped-tools/shared/components/BrandMenu.svelte";
  import Icon from "@sped-tools/shared/components/Icon.svelte";
  import { appName } from "@sped-tools/shared/app.ts";
  import { app } from "#lib/state.svelte.ts";
  import { displayTitle } from "#lib/story.ts";
</script>

<svelte:head>
  <title>{appName()}</title>
</svelte:head>

<div class="min-h-screen-safe bg-board-bg text-slate-800">
  <header class="border-b border-slate-200 bg-white">
    <div class="mx-auto flex max-w-5xl items-center gap-2 px-2 py-2 sm:px-4">
      <BrandMenu buttonClass="hover:bg-slate-100" />
      <h1 class="text-xl font-bold">{appName()}</h1>
      <a
        href={resolve("/settings")}
        class="ml-auto inline-flex size-11 items-center justify-center rounded-full text-slate-600 hover:bg-slate-100"
        aria-label="Settings"
        title="Settings"
      >
        <Icon name="gear" class="size-6" />
      </a>
    </div>
  </header>

  <main class="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-6 sm:px-6">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <h2 class="text-2xl font-bold">Your stories</h2>
    </div>

    {#if app.stories.length === 0}
      <section
        class="flex flex-col items-center gap-3 rounded-2xl bg-white px-6 py-12 text-center shadow-sm"
      >
        <p class="text-xl font-bold">No stories yet</p>
        <p class="max-w-md text-slate-600">
          A story is a few pages of pictures and words that show someone what's
          going to happen, how they might feel and what they can do.
        </p>
      </section>
    {:else}
      <ul class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {#each app.sorted as story (story.id)}
          <li class="rounded-2xl bg-white p-4 shadow-sm">
            <span class="text-lg font-bold">{displayTitle(story)}</span>
            <span class="block text-sm text-slate-600">
              {story.pages.length}
              {story.pages.length === 1 ? "page" : "pages"}
            </span>
          </li>
        {/each}
      </ul>
    {/if}
  </main>
</div>
