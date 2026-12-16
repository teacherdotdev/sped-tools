<!--
  The Story List's Backup menu: "Download a backup" (every Story, favorite and
  photo in one .zip) and "Open a backup…". The list closes on Escape, on a click
  outside, when focus leaves it, and after a choice; the arrow keys, Home and End
  move between its items. What happened is said in a small dialog afterwards.
-->
<script lang="ts">
  import Icon from "@sped-tools/shared/components/Icon.svelte";
  import Modal from "@sped-tools/shared/components/Modal.svelte";
  import { tick } from "svelte";
  import { BackupFlow } from "#lib/backup/backupFlow.svelte.ts";
  import { app } from "#lib/state.svelte.ts";
  import BackupQuestion from "./BackupQuestion.svelte";

  let { class: className = "" }: { class?: string } = $props();

  const flow = new BackupFlow();
  let open = $state(false);
  let root: HTMLDivElement;
  let button: HTMLButtonElement;
  let list = $state<HTMLDivElement>();
  let picker: HTMLInputElement;

  const items = () =>
    Array.from(
      list?.querySelectorAll<HTMLElement>(
        '[role="menuitem"]:not([aria-disabled="true"])',
      ) ?? [],
    );

  async function openAt(which: "first" | "last") {
    open = true;
    await tick();
    const all = items();
    (which === "first" ? all[0] : all.at(-1))?.focus();
  }

  function close(refocus = true) {
    open = false;
    if (refocus) button.focus();
  }

  function onmenukey(event: KeyboardEvent) {
    const all = items();
    const at = all.indexOf(document.activeElement as HTMLElement);
    const go = (i: number) => all[(i + all.length) % all.length]?.focus();
    if (event.key === "ArrowDown") go(at + 1);
    else if (event.key === "ArrowUp") go(at - 1);
    else if (event.key === "Home") go(0);
    else if (event.key === "End") go(all.length - 1);
    else return;
    event.preventDefault();
  }

  const empty = $derived(app.stories.length === 0);

  const item =
    "flex min-h-12 w-full items-center gap-3 px-4 py-2.5 text-left font-semibold whitespace-nowrap text-slate-700 hover:bg-slate-100 focus-visible:bg-slate-100 focus-visible:outline-none aria-disabled:cursor-not-allowed aria-disabled:opacity-40 aria-disabled:hover:bg-transparent";
</script>

<svelte:window
  onpointerdown={(event) => {
    if (open && !root.contains(event.target as Node)) close(false);
  }}
  onkeydown={(event) => {
    if (open && event.key === "Escape") {
      event.preventDefault();
      close();
    }
  }}
/>

<div
  bind:this={root}
  class="relative"
  onfocusout={(event) => {
    const next = event.relatedTarget as Node | null;
    if (open && next && !root.contains(next)) close(false);
  }}
>
  <button
    bind:this={button}
    type="button"
    class={className}
    aria-haspopup="menu"
    aria-expanded={open}
    aria-disabled={flow.busy !== null}
    onclick={() => {
      if (flow.busy) return;
      if (open) close(false);
      else void openAt("first");
    }}
    onkeydown={(event) => {
      if (flow.busy) return;
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        void openAt(event.key === "ArrowDown" ? "first" : "last");
      }
    }}
  >
    {#if flow.busy === "saving"}
      Making the backup…
    {:else if flow.busy === "opening"}
      Opening the backup…
    {:else}
      Backup
      <svg viewBox="0 0 20 20" class="size-4" aria-hidden="true">
        <path
          d="M5 8l5 5 5-5"
          fill="none"
          stroke="currentColor"
          stroke-width="2.5"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
    {/if}
  </button>

  {#if open}
    <div
      bind:this={list}
      role="menu"
      tabindex="-1"
      aria-label="Backup"
      class="absolute right-0 z-30 mt-2 min-w-60 overflow-hidden rounded-xl bg-white py-1 shadow-lg ring-1 ring-slate-200"
      onkeydown={onmenukey}
    >
      <button
        type="button"
        role="menuitem"
        tabindex="-1"
        class={item}
        aria-disabled={empty}
        title={empty ? "There are no stories to back up yet" : undefined}
        onclick={() => {
          if (empty) return;
          close(); // back to the Backup button, which says the backup is being made
          void flow.save();
        }}
      >
        <Icon name="download" class="size-5" />
        Download a backup
      </button>
      <button
        type="button"
        role="menuitem"
        tabindex="-1"
        class={item}
        onclick={() => {
          close(false);
          picker.click();
        }}
      >
        <Icon name="upload" class="size-5" />
        Open a backup…
      </button>
    </div>
  {/if}
</div>

<input
  bind:this={picker}
  type="file"
  accept=".zip,application/zip"
  class="hidden"
  onchange={(event) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (file) void flow.open(file);
  }}
/>

<BackupQuestion {flow} />

{#if flow.problem || (flow.message && flow.busy === null && !flow.asking)}
  <Modal
    title={flow.problem && !flow.message
      ? "Something went wrong"
      : "Backup opened"}
    size="small"
    onclose={() => flow.clear()}
  >
    <div class="flex flex-col gap-3 p-5">
      {#if flow.message}
        <p class="font-semibold text-green-800" role="status">
          {flow.message}
        </p>
      {/if}
      {#if flow.problem}
        <p class="text-red-700" role="alert">{flow.problem}</p>
      {/if}
    </div>
    {#snippet footer()}
      <div class="flex justify-end">
        <button
          type="button"
          data-autofocus
          class="min-h-11 rounded-full bg-accent px-6 font-semibold text-white active:bg-accent-dark"
          onclick={() => flow.clear()}>OK</button
        >
      </div>
    {/snippet}
  </Modal>
{/if}
