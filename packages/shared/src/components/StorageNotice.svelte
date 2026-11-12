<!--
  Shown once per device, on the first page load: everything is kept only in this
  browser, so the teacher should download a backup now and then (Settings). Put it in
  the app's root +layout.svelte. Whether it has been seen is kept in localStorage
  (`<id>:storage-notice-seen`), deliberately outside `stateNames`, so a backup never
  carries it. Where storage can't be read at all, it doesn't show.
-->
<script lang="ts">
  import { resolve } from "$app/paths";
  import { onMount } from "svelte";
  import { savedConfig, storageKey } from "../app.ts";
  import Modal from "./Modal.svelte";

  const seenKey = () => storageKey("storage-notice-seen");
  const things = savedConfig()?.many ?? "boards";

  let open = $state(false);

  onMount(() => {
    try {
      open = localStorage.getItem(seenKey()) === null;
    } catch {
      // Storage blocked: nothing is kept anyway, and it would show on every load.
    }
  });

  function close() {
    open = false;
    try {
      localStorage.setItem(seenKey(), new Date().toISOString());
    } catch {
      // It may show again next time; nothing else to do.
    }
  }
</script>

{#if open}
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
