<!--
  One section of a settings page (inside `SettingsPage`): a heading, a line on what
  it's for, and a white card of settings rows. On a phone or tablet the heading sits
  over the card; on a wide screen it sits to the left.

  The card is a container (`@container`), so rows inside lay themselves out by the
  card's width, not the screen's: use `@lg:flex-row` rather than `sm:flex-row`.
-->
<script lang="ts">
  import type { Snippet } from "svelte";

  let {
    id,
    title,
    description,
    class: cardClass = "divide-y divide-slate-100",
    card = true,
    children,
  }: {
    /** Anchor for the section nav; the heading's id is `<id>-title`. */
    id: string;
    title: string;
    description?: string;
    /** Extra classes for the card; rows are divided by a line unless replaced. */
    class?: string;
    /** False to lay out `children` without the white card (e.g. a grid of cards). */
    card?: boolean;
    children: Snippet;
  } = $props();
</script>

<section
  {id}
  aria-labelledby="{id}-title"
  class="scroll-mt-32 lg:grid lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-8 xl:scroll-mt-24"
>
  <div class="px-1 pb-3 lg:pt-3 lg:pb-0">
    <h2 id="{id}-title" class="text-lg font-bold text-slate-900">{title}</h2>
    {#if description}
      <p class="mt-0.5 text-sm text-slate-600">{description}</p>
    {/if}
  </div>
  {#if card}
    <div
      class="@container rounded-2xl bg-white px-4 shadow-sm ring-1 ring-slate-900/5 sm:px-5 {cardClass}"
    >
      {@render children()}
    </div>
  {:else}
    <div class="@container">{@render children()}</div>
  {/if}
</section>
