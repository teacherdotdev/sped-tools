<!--
  "Open a story PDF": brings a Story PDF back into the Story List for editing. If the
  Story is already here, asks whether to replace it or keep both. If the PDF holds no
  Story, says why in plain words.
-->
<script lang="ts">
  import type { CarriedPhoto } from "#lib/pdf/storyPdf.ts";
  import Icon from "@sped-tools/shared/components/Icon.svelte";
  import Modal from "@sped-tools/shared/components/Modal.svelte";
  import type { ReadProblem } from "#lib/pdf/storyPdf.ts";
  import { app } from "#lib/state.svelte.ts";
  import { displayTitle } from "#lib/story.ts";
  import type { Story } from "#lib/types.ts";

  let {
    class: className = "",
    onadded,
  }: {
    class?: string;
    /** A Story was added or replaced. */
    onadded: (story: Story) => void;
  } = $props();

  const PROBLEMS: Record<ReadProblem | "unreadable" | "full", string> = {
    "not-pdf": "That file isn't a PDF, so there's no story in it to open.",
    "not-story":
      "This PDF wasn't made with Social Narratives, so it can't be edited here.",
    "data-lost":
      "This PDF was made with Social Narratives, but another program has saved over it and the story inside was lost. It can still be printed and read, but not edited here.",
    "newer-version":
      "This story was made with a newer version of Social Narratives. Reload this page to get the newest version, then open it again.",
    damaged: "The story in this PDF is damaged, so it can't be opened.",
    unreadable: "That file couldn't be read. Try saving it again first.",
    full: "There's no room for another story. Delete one you no longer need, then try again.",
  };

  let input = $state<HTMLInputElement>();
  let busy = $state(false);
  let problem = $state<string | null>(null);
  /** A Story whose twin is already in the list, waiting for "replace or keep both". */
  let twin = $state<Story | null>(null);

  async function open(file: File) {
    busy = true;
    try {
      const [{ readStoryPdf }, bytes] = await Promise.all([
        import("#lib/pdf/storyPdf.ts"),
        file.arrayBuffer(),
      ]);
      const result = await readStoryPdf(new Uint8Array(bytes));
      if (!result.ok) problem = PROBLEMS[result.problem];
      else {
        photos = result.photos;
        if (app.has(result.story.id)) twin = result.story;
        else await add(result.story, "keep-both");
      }
    } catch (error) {
      console.error(error);
      problem = PROBLEMS.unreadable;
    } finally {
      busy = false;
    }
  }

  /** The opened Story's photos, kept only once it's added (Cancel adds nothing). */
  let photos: CarriedPhoto[] = [];

  async function add(story: Story, choice: "replace" | "keep-both") {
    twin = null;
    // The photos join this browser's photo library first, so the Story's Pictures
    // show as soon as it's added.
    const { keepPhotos } = await import("#lib/pdf/pictureFiles.ts");
    await keepPhotos(photos);
    photos = [];
    const id = app.addStory(story, choice);
    const added = id ? app.find(id) : undefined;
    if (added) onadded(added);
    else problem = PROBLEMS.full;
  }
</script>

<input
  bind:this={input}
  type="file"
  accept="application/pdf,.pdf"
  class="sr-only"
  tabindex="-1"
  aria-hidden="true"
  onchange={(event) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (file) open(file);
  }}
/>
<button
  type="button"
  class={className}
  disabled={busy}
  aria-busy={busy}
  onclick={() => input?.click()}
>
  <Icon name="upload" class="size-5" />
  {busy ? "Opening…" : "Open a story PDF"}
</button>

{#if twin}
  {@const story = twin}
  <Modal
    title="This story is already here"
    size="small"
    onclose={() => (twin = null)}
  >
    <p class="px-5 py-4 text-slate-700">
      You already have “{displayTitle(story)}”. Replace the one you have with
      the one in this PDF, or keep both?
    </p>
    {#snippet footer()}
      <div class="flex flex-wrap justify-end gap-2">
        <button
          type="button"
          class="min-h-11 rounded-full px-4 font-semibold text-slate-700 hover:bg-slate-100"
          onclick={() => (twin = null)}>Cancel</button
        >
        <button
          type="button"
          class="min-h-11 rounded-full border-2 border-slate-300 px-4 font-semibold text-slate-700 hover:bg-slate-50"
          onclick={() => add(story, "keep-both")}>Keep both</button
        >
        <button
          type="button"
          data-autofocus
          class="min-h-11 rounded-full bg-accent px-5 font-semibold text-white active:bg-accent-dark"
          onclick={() => add(story, "replace")}>Replace</button
        >
      </div>
    {/snippet}
  </Modal>
{/if}

{#if problem}
  <Modal
    title="Can't open this story"
    size="small"
    onclose={() => (problem = null)}
  >
    <p class="px-5 py-4 text-slate-700">{problem}</p>
    {#snippet footer()}
      <div class="flex justify-end">
        <button
          type="button"
          data-autofocus
          class="min-h-11 rounded-full bg-accent px-5 font-semibold text-white"
          onclick={() => (problem = null)}>OK</button
        >
      </div>
    {/snippet}
  </Modal>
{/if}
