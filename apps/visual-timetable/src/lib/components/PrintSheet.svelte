<!--
  The paper timetable, shown only when printing: one two-sided sheet with fold-over
  checks, like the paper schedules teachers make.

  Front: each step's picture, with its word small underneath, on the left half; the right half of each row is
  a flap, with dashed lines to cut between flaps and a dashed fold line down the middle.
  Back: a green check on the left half of each row. Printed on both sides flipping on
  the long edge, the back's left half sits behind the front's right half, so when a
  flap is folded over its step, the check lands exactly over the picture, upright.

  Front and back must line up, so both pages are laid out the same way: the same
  header height, the same rows, and equal page margins all round (layout.css).
-->
<script lang="ts">
  import { boardColorSwatch } from "@sped-tools/shared/colors/boardColors.ts";
  import SymbolImage from "@sped-tools/shared/components/SymbolImage.svelte";
  import type { Timetable } from "#lib/types.ts";

  let {
    timetable,
    lineArt = false,
  }: {
    timetable: Timetable;
    /** High contrast: black step cards with bright line-art pictograms. */
    lineArt?: boolean;
  } = $props();

  /** The step card's border: the timetable's color, so the paper copy matches. */
  const border = $derived(
    timetable.boardColor === "white"
      ? "#cbd5e1"
      : boardColorSwatch(timetable.boardColor).hex,
  );
</script>

<div
  class="print-sheet"
  aria-hidden="true"
  style:--rows={timetable.steps.length}
>
  <section class="page">
    <header>{timetable.name}</header>
    <ol>
      {#each timetable.steps as step (step.id)}
        <li>
          <div class="cell">
            <div
              class="card"
              class:line-art={lineArt}
              style:border-color={lineArt ? undefined : border}
            >
              {#if step.symbol}
                <span class="picture">
                  <SymbolImage symbol={step.symbol} {lineArt} />
                </span>
                <span class="word">{step.symbol.label}</span>
              {/if}
            </div>
          </div>
          <div class="cell flap">
            <span class="hint">← Fold over when done</span>
          </div>
        </li>
      {/each}
    </ol>
  </section>

  <section class="page">
    <!-- Empty, but as tall as the front's, so the rows line up. -->
    <header></header>
    <ol>
      {#each timetable.steps as step (step.id)}
        <li>
          <div class="cell">
            <div class="check">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="3.5"
                stroke-linecap="round"
                stroke-linejoin="round"
              >
                <path d="M4.5 12.5l5 5 10-11" />
              </svg>
            </div>
          </div>
          <div class="cell"></div>
        </li>
      {/each}
    </ol>
  </section>
</div>

<style>
  .print-sheet {
    display: none;
  }

  @media print {
    .print-sheet {
      display: block;
      color: #0f172a;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }

    /* Fits US Letter and A4 with the 0.5in margins. */
    .page {
      display: flex;
      flex-direction: column;
      height: 9.9in;
      overflow: hidden;
      break-after: page;
    }

    .page:last-child {
      break-after: auto;
    }

    header {
      display: flex;
      flex: none;
      align-items: center;
      height: 0.6in;
      overflow: hidden;
      font-size: 20pt;
      font-weight: 800;
      white-space: nowrap;
    }

    ol {
      display: grid;
      flex: 1;
      grid-template-rows: repeat(var(--rows), minmax(0, 1fr));
      margin: 0;
      padding: 0;
      list-style: none;
    }

    li {
      display: grid;
      grid-template-columns: 1fr 1fr;
      min-height: 0;
    }

    .cell {
      position: relative;
      min-height: 0;
    }

    /* Front: the step. */
    .card {
      position: absolute;
      inset: 0.08in;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.03in;
      padding: 0.06in;
      border: 4px solid;
      border-radius: 0.15in;
      background: #fff;
    }

    .card.line-art {
      border-color: #737373;
      background: #000;
      color: #fff;
    }

    /* The picture takes whatever height the word leaves. */
    .picture {
      flex: 1;
      width: 100%;
      min-height: 0;
    }

    /* The word: one small line under the picture. */
    .word {
      flex: none;
      max-width: 100%;
      overflow: hidden;
      font-size: min(12pt, calc(1.1in / var(--rows)));
      font-weight: 700;
      line-height: 1.15;
      text-align: center;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .word:empty {
      display: none;
    }

    /* Front: the flap, cut free along the dashed lines, folded along the middle. */
    .flap {
      display: flex;
      align-items: center;
      justify-content: center;
      border-top: 1.5px dashed #94a3b8;
      border-left: 2px dashed #64748b;
    }

    li:last-child .flap {
      border-bottom: 1.5px dashed #94a3b8;
    }

    .flap::after {
      content: "✂";
      position: absolute;
      top: -0.11in;
      right: 0;
      font-size: 10pt;
      line-height: 1;
      color: #64748b;
    }

    .hint {
      font-size: 9pt;
      color: #94a3b8;
    }

    /* Back: the check that covers a step once its flap is folded over. */
    .check {
      position: absolute;
      inset: 0.08in;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 0.15in;
      background: #16a34a;
      color: #fff;
    }

    .check svg {
      height: 75%;
    }
  }
</style>
