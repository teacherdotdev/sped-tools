<!--
  "Saved only on this device": everything is kept only in this browser, so the teacher
  should download a backup now and then (Settings). Put it in the app's root
  +layout.svelte; it opens when `showStorageNotice()` from `../storageNotice.svelte.ts`
  is called (opening the saved boards list, adding a photo), once per device.
-->
<script lang="ts">
  import { resolve } from "$app/paths";
  import { savedConfig } from "../app.ts";
  import {
    closeStorageNotice,
    storageNotice,
  } from "../storageNotice.svelte.ts";
  import Modal from "./Modal.svelte";

  let {
    things = savedConfig()?.many ?? "boards",
  }: {
    /** What the app keeps, e.g. "stories", when it isn't in `savedConfig()`. */
    things?: string;
  } = $props();
  const close = closeStorageNotice;
</script>

{#if storageNotice.open}
  <Modal title="Saved only on this device" size="small" onclose={close}>
    <div class="flex flex-col gap-3 overflow-y-auto px-5 py-4 text-slate-700">
      <p>
        Your {things}, favorites and photos are kept in this browser, on this
        device. Nothing is uploaded, and there's no account to sign in to.
      </p>
      <p>
        That means they can be lost: clearing the browser's website data erases
        them, and some browsers clear sites that haven't been opened for a
        while. Other devices and browsers don't see them.
      </p>
      <p>
        <strong>Download a backup now and then</strong> in Settings → Photos &amp;
        backup. Adding it back, here or on another device, brings everything back.
      </p>
    </div>
    {#snippet footer()}
      <div class="flex flex-wrap justify-end gap-2">
        <a
          href={resolve("/settings")}
          class="inline-flex min-h-11 items-center rounded-full border-2 border-slate-300 px-4 font-semibold text-slate-700 hover:bg-slate-50"
          onclick={close}>Go to Settings</a
        >
        <button
          type="button"
          data-autofocus
          class="min-h-11 rounded-full bg-accent px-5 font-semibold text-white"
          onclick={close}>Got it</button
        >
      </div>
    {/snippet}
  </Modal>
{/if}
