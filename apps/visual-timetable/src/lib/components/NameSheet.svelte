<!-- Small sheet asking for a timetable's name (new, copy or rename). -->
<script lang="ts">
  import Modal from "@sped-tools/shared/components/Modal.svelte";
  import { MAX_NAME_LENGTH } from "#lib/types.ts";

  let {
    title,
    initial = "",
    submitLabel = "Save",
    onsave,
    onclose,
  }: {
    title: string;
    initial?: string;
    submitLabel?: string;
    onsave: (name: string) => void;
    onclose: () => void;
  } = $props();

  // svelte-ignore state_referenced_locally
  let value = $state(initial);
  let input: HTMLInputElement;

  $effect(() => {
    input.focus();
    input.select();
  });

  function submit(event: SubmitEvent) {
    event.preventDefault();
    onsave(value);
  }
</script>

<Modal {title} size="small" {onclose}>
  <form class="flex flex-col gap-4 p-5" onsubmit={submit}>
    <label class="flex flex-col gap-1">
      <span class="font-semibold">Name</span>
      <input
        bind:this={input}
        bind:value
        type="text"
        maxlength={MAX_NAME_LENGTH}
        placeholder="e.g. Sam · Monday morning"
        autocomplete="off"
        enterkeyhint="done"
        class="min-h-12 rounded-xl border-2 border-slate-300 px-3 text-xl focus:border-accent focus:outline-none"
      />
      <span class="text-sm text-slate-500">
        Start with the student's name to keep their timetables together.
      </span>
    </label>
    <div class="flex justify-end gap-3">
      <button
        type="button"
        class="min-h-12 rounded-full px-5 font-semibold text-slate-700 hover:bg-slate-100"
        onclick={onclose}
      >
        Cancel
      </button>
      <button
        type="submit"
        class="min-h-12 rounded-full bg-accent px-6 font-semibold text-white active:bg-accent-dark"
      >
        {submitLabel}
      </button>
    </div>
  </form>
</Modal>
