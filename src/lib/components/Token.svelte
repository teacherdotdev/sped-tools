<!--
  One token: a plain white circle when empty, a gold star on white when earned. On
  boards so light that white fades into them, a thin outline keeps the circle's shape.
-->
<script lang="ts">
  let {
    index,
    earned,
    outlined = false,
    ontoggle,
  }: {
    /** Position on the board, 0 = first token. */
    index: number;
    earned: boolean;
    /** Draw a thin dark edge, for very light boards (see `whiteNeedsOutline`). */
    outlined?: boolean;
    ontoggle: () => void;
  } = $props();
</script>

<button
  type="button"
  class="flex aspect-square w-full items-center justify-center rounded-full bg-white shadow-md transition active:scale-95 {outlined
    ? 'ring-2 ring-slate-900/45'
    : ''}"
  onclick={ontoggle}
  aria-label="Token {index + 1}, {earned ? 'earned' : 'empty'}"
>
  {#if earned}
    <svg
      class="star size-[78%]"
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
    >
      <path
        class="fill-gold stroke-star-outline"
        stroke-width="1.1"
        stroke-linejoin="round"
        d="M12 1.8l3.05 6.18 6.82.99-4.94 4.81 1.17 6.79L12 17.37l-6.1 3.2 1.17-6.79-4.94-4.81 6.82-.99z"
      />
    </svg>
  {/if}
</button>

<style>
  .star {
    animation: pop 160ms ease-out;
  }

  @keyframes pop {
    from {
      opacity: 0;
      transform: scale(0.7);
    }
    to {
      opacity: 1;
      transform: scale(1);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .star {
      animation: none;
    }
  }
</style>
