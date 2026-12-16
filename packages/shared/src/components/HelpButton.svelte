<!--
  The help button, fixed at the bottom left of the screen: a question mark that
  opens a small dialog with the support email. Every teacher.dev site has one.
-->
<script lang="ts">
  import { appName } from "../app.ts";
  import Icon from "./Icon.svelte";
  import Modal from "./Modal.svelte";

  const SUPPORT_EMAIL = "support@teacher.dev";

  let open = $state(false);
</script>

<button
  type="button"
  class="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-4 z-40 inline-flex size-11 items-center justify-center rounded-full bg-white text-slate-600 shadow-md ring-1 ring-slate-900/10 hover:text-accent-dark print:hidden"
  aria-label="Help"
  aria-haspopup="dialog"
  title="Help"
  onclick={() => (open = true)}
>
  <Icon name="help" class="size-6" />
</button>

{#if open}
  <Modal
    title="Need a hand?"
    size="small"
    closeLabel="Close help"
    onclose={() => (open = false)}
  >
    <p class="p-5 text-slate-700">
      If you’re running into trouble or have suggestions, email us at
      <a
        class="font-semibold text-accent-dark underline underline-offset-2"
        href="mailto:{SUPPORT_EMAIL}?subject={encodeURIComponent(appName())}"
        >{SUPPORT_EMAIL}</a
      >.
    </p>
  </Modal>
{/if}
