<!-- The Story List: every Story saved in this browser, the latest first. -->
<script lang="ts">
  import { goto } from "$app/navigation";
  import { resolve } from "$app/paths";
  import BrandMenu from "@sped-tools/shared/components/BrandMenu.svelte";
  import Icon from "@sped-tools/shared/components/Icon.svelte";
  import UndoToast from "@sped-tools/shared/components/UndoToast.svelte";
  import { appName } from "@sped-tools/shared/app.ts";
  import teacherDevLogo from "@sped-tools/shared/assets/teacher-dev-logo.svg";
  import logo from "@sped-tools/shared/assets/apps/social-narratives.svg";
  import BackupMenu from "#lib/components/BackupMenu.svelte";
  import ExportButton from "#lib/components/ExportButton.svelte";
  import OpenStoryPdf from "#lib/components/OpenStoryPdf.svelte";
  import PageView from "#lib/components/PageView.svelte";
  import { drawingFor, useFont } from "#lib/page/drawings.svelte.ts";
  import { app, type DeletedStory } from "#lib/state.svelte.ts";
  import { displayTitle } from "#lib/story.ts";
  import type { Story } from "#lib/types.ts";

  useFont();

  let deleted = $state<DeletedStory | null>(null);
  /** Says which Story a PDF just brought in. */
  let opened = $state<string | null>(null);

  function newStory() {
    const id = app.create();
    // The path does go through resolve(); the rule can't see past the query string.
    // eslint-disable-next-line svelte/no-navigation-without-resolve
    if (id) goto(`${resolve("/story")}?id=${encodeURIComponent(id)}`);
  }

  function remove(story: Story) {
    deleted = app.remove(story.id);
  }

  const when = new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
  });

  const primary =
    "inline-flex min-h-12 shrink-0 items-center gap-2 rounded-full bg-accent px-5 font-semibold text-white active:bg-accent-dark disabled:opacity-40";
  const secondary =
    "inline-flex min-h-12 items-center gap-2 rounded-full border-2 border-slate-300 bg-white px-5 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60";
  const icon =
    "inline-flex size-11 shrink-0 items-center justify-center rounded-full text-slate-600 hover:bg-slate-100 active:bg-slate-200";
</script>

<svelte:head>
  <title>{appName()}</title>
</svelte:head>

<div class="flex min-h-screen-safe flex-col bg-board-bg text-slate-800">
  <header class="border-b border-slate-200 bg-white">
    <div class="mx-auto flex max-w-6xl items-center gap-2 px-2 py-2 sm:px-4">
      <h1 class="flex items-center gap-2 pl-2 text-xl font-bold">
        <img src={logo} alt="" width="32" height="32" class="size-8" />
        {appName()}
      </h1>
      <a
        href={resolve("/settings")}
        class="{icon} ml-auto"
        aria-label="Settings"
        title="Settings"
      >
        <Icon name="gear" class="size-6" />
      </a>
      <BrandMenu buttonClass="hover:bg-slate-100" align="right" />
    </div>
  </header>

  <main
    class="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6"
  >
    <div class="flex flex-wrap items-center justify-between gap-3">
      <h2 class="text-2xl font-bold">Your stories</h2>
      <div class="flex flex-wrap items-center gap-2">
        <BackupMenu class={secondary} />
        <OpenStoryPdf
          class={secondary}
          onadded={(story) =>
            (opened = `“${displayTitle(story)}” is in your stories, ready to edit.`)}
        />
        <button
          type="button"
          class={primary}
          disabled={!app.canAddStory}
          onclick={newStory}
        >
          <Icon name="plus" class="size-5" />
          New story
        </button>
      </div>
    </div>

    {#if opened}
      <p
        role="status"
        class="flex items-center justify-between gap-3 rounded-xl bg-emerald-50 px-4 py-2 font-semibold text-emerald-900 ring-1 ring-emerald-200"
      >
        {opened}
        <button
          type="button"
          class="inline-flex size-10 items-center justify-center rounded-full hover:bg-emerald-100"
          aria-label="Dismiss"
          onclick={() => (opened = null)}
        >
          <Icon name="close" class="size-5" />
        </button>
      </p>
    {/if}

    {#if app.stories.length === 0}
      <section
        class="flex flex-col items-center gap-3 rounded-2xl bg-white px-6 py-12 text-center shadow-sm"
      >
        <p class="text-xl font-bold">No stories yet</p>
        <p class="max-w-md text-slate-600">
          A story is a few pages of pictures and words that show someone what's
          going to happen, how they might feel and what they can do.
        </p>
        <button type="button" class="{primary} mt-2" onclick={newStory}>
          <Icon name="plus" class="size-5" />
          Start your first story
        </button>
      </section>
    {:else}
      <ul class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {#each app.sorted as story (story.id)}
          {@const drawing = drawingFor(story.pages[0], story)}
          {@const title = displayTitle(story)}
          <li
            class="flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-900/5"
          >
            <a
              href="{resolve('/story')}?id={encodeURIComponent(story.id)}"
              class="group flex flex-col gap-3 p-3 pb-1"
            >
              <span
                class="block overflow-hidden rounded-lg ring-1 ring-black/10 transition group-hover:ring-2 group-hover:ring-accent"
              >
                {#if drawing}
                  <PageView
                    {drawing}
                    pictures={story.pages[0].pictures}
                    lineArt={app.settings.highContrast}
                    small
                  />
                {:else}
                  <span class="block aspect-[792/612] bg-white"></span>
                {/if}
              </span>
              <span class="flex flex-col px-1">
                <span
                  class="truncate text-lg font-bold {story.title
                    ? ''
                    : 'text-slate-500'}">{title}</span
                >
                <span class="text-sm text-slate-600">
                  {story.pages.length}
                  {story.pages.length === 1 ? "page" : "pages"} · changed {when.format(
                    story.updatedAt,
                  )}
                </span>
              </span>
            </a>
            <div class="flex items-center gap-1 px-2 pb-2">
              <a
                href="{resolve('/read')}?id={encodeURIComponent(story.id)}"
                class="mr-auto inline-flex min-h-11 items-center gap-2 rounded-full px-3 font-semibold text-accent hover:bg-accent/10"
                aria-label="Read {title}"
              >
                <Icon name="book" class="size-5" />
                Read
              </a>
              <ExportButton {story} compact class={icon} />
              <button
                type="button"
                class={icon}
                aria-label="Duplicate {title}"
                title="Duplicate"
                disabled={!app.canAddStory}
                onclick={() => app.duplicateStory(story.id)}
              >
                <Icon name="copy" class="size-5" />
              </button>
              <button
                type="button"
                class={icon}
                aria-label="Delete {title}"
                title="Delete"
                onclick={() => remove(story)}
              >
                <Icon name="trash" class="size-5" />
              </button>
            </div>
          </li>
        {/each}
      </ul>
    {/if}
  </main>

  <footer
    class="flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 px-5 pt-4 pb-20 text-sm text-slate-500"
  >
    <a
      href="https://teacher.dev"
      target="_blank"
      rel="noopener noreferrer"
      class="inline-flex items-center gap-2 hover:text-accent-dark hover:underline hover:underline-offset-4"
    >
      <img src={teacherDevLogo} alt="" width="24" height="24" />
      Built by teacher.dev
    </a>
    <a
      href={resolve("/about")}
      class="hover:text-accent-dark hover:underline hover:underline-offset-4"
      >About</a
    >
    <a
      href={resolve("/privacy")}
      class="hover:text-accent-dark hover:underline hover:underline-offset-4"
      >Privacy</a
    >
  </footer>
</div>

{#if deleted}
  {@const story = deleted}
  <UndoToast
    message="“{displayTitle(story.story)}” deleted"
    onundo={() => app.restore(story)}
    onclose={() => (deleted = null)}
  />
{/if}
