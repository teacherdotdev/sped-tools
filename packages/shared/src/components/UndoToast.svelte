<!--
  A short message with an Undo button at the bottom of the screen, e.g. after deleting
  a board. It goes away by itself after 8 seconds; `onclose` then clears it.
-->
<script lang="ts">
  import Icon from "./Icon.svelte";

  let {
    message,
    onundo,
    onclose,
  }: {
    message: string;
    onundo: () => void;
    onclose: () => void;
  } = $props();

  $effect(() => {
    void message; // A new message starts the 8 seconds again.
    const timer = setTimeout(() => onclose(), 8000);
    return () => clearTimeout(timer);
  });
</script>

<div
  class="fixed inset-x-0 bottom-4 z-[60] flex justify-center px-4 print:hidden"
  role="status"
>
  <div
    class="flex items-center gap-3 rounded-full bg-slate-900 py-1.5 pr-1.5 pl-5 text-white shadow-xl"
  >
    <span class="font-semibold">{message}</span>
    <button
      type="button"
      class="inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-4 font-semibold text-slate-900"
      onclick={() => {
        onundo();
        onclose();
      }}
    >
      <Icon name="undo" class="size-5" />
      Undo
    </button>
  </div>
</div>
