<!-- Sheet for one step (edit mode): change its picture or word, star it, or remove it. -->
<script lang="ts">
  import Icon from "@sped-tools/shared/components/Icon.svelte";
  import Modal from "@sped-tools/shared/components/Modal.svelte";
  import SymbolImage from "@sped-tools/shared/components/SymbolImage.svelte";
  import { MAX_LABEL_LENGTH, type Step } from "#lib/types.ts";

  let {
    step,
    index,
    favorite,
    canRemove,
    lineArt = false,
    onpick,
    onsavelabel,
    ontogglefavorite,
    onremove,
    onclose,
  }: {
    step: Step;
    index: number;
    favorite: boolean;
    canRemove: boolean;
    /** High contrast: the picture as bright line art, as on the timetable. */
    lineArt?: boolean;
    onpick: () => void;
    onsavelabel: (label: string) => void;
    ontogglefavorite: () => void;
    onremove: () => void;
    onclose: () => void;
  } = $props();

  // Editing starts from the current word; later prop changes are ignored on purpose.
  // svelte-ignore state_referenced_locally
  let value = $state(step.symbol?.label ?? "");

  function submit(event: SubmitEvent) {
    event.preventDefault();
    onsavelabel(value);
  }

  const action =
    "inline-flex min-h-12 items-center justify-center gap-2 rounded-full border-2 border-slate-300 px-4 font-semibold text-slate-700 hover:bg-slate-50 active:bg-slate-100";
</script>

<Modal title="Step {index + 1}" size="small" {onclose}>
  <div class="flex flex-col gap-4 overflow-y-auto p-5">
    {#if step.symbol}
      <div class="mx-auto size-28">
        <SymbolImage symbol={step.symbol} size={300} {lineArt} />
      </div>
    {/if}

    <div class="flex flex-wrap justify-center gap-2">
      <button
        type="button"
        class={step.symbol
          ? action
          : "inline-flex min-h-12 items-center gap-2 rounded-full bg-accent px-5 font-semibold text-white active:bg-accent-dark"}
        onclick={onpick}
        data-autofocus={step.symbol ? undefined : ""}
      >
        <Icon name={step.symbol ? "swap" : "plus"} class="size-5" />
        {step.symbol ? "Change picture" : "Choose picture"}
      </button>
      {#if step.symbol}
        <button
          type="button"
          class={action}
          aria-pressed={favorite}
          onclick={ontogglefavorite}
        >
          <Icon
            name="star"
            filled={favorite}
            class="size-5 {favorite ? 'text-amber-500' : ''}"
          />
          <!-- Both labels share one cell so the button keeps the longer one's
               width, and the buttons don't re-wrap when it's starred. -->
          <span class="inline-grid justify-items-center">
            <span class="col-start-1 row-start-1 {favorite ? '' : 'invisible'}"
              >Favorite</span
            >
            <span class="col-start-1 row-start-1 {favorite ? 'invisible' : ''}"
              >Add to favorites</span
            >
          </span>
        </button>
      {/if}
      <button
        type="button"
        class="{action} text-red-700 disabled:opacity-40"
        disabled={!canRemove}
        onclick={onremove}
      >
        <Icon name="trash" class="size-5" />
        Remove step
      </button>
    </div>

    {#if step.symbol}
      <form class="flex flex-col gap-3" onsubmit={submit}>
        <label class="flex flex-col gap-1">
          <span class="font-semibold">Word beside the picture</span>
          <input
            bind:value
            type="text"
            maxlength={MAX_LABEL_LENGTH}
            autocomplete="off"
            autocapitalize="off"
            enterkeyhint="done"
            class="min-h-12 rounded-xl border-2 border-slate-300 px-3 text-xl focus:border-accent focus:outline-none"
          />
          <span class="text-sm text-slate-500"
            >Leave empty to show no word.</span
          >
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
            Save
          </button>
        </div>
      </form>
    {/if}
  </div>
</Modal>
