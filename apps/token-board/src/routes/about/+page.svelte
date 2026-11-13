<script lang="ts">
  import Attribution from "@sped-tools/shared/arasaac/Attribution.svelte";
  import InfoPage from "@sped-tools/shared/components/InfoPage.svelte";

  const card = "rounded-2xl bg-white p-5 shadow-sm";
  const link = "font-semibold text-accent-dark underline underline-offset-2";

  /** How the board works, in the words the app uses (see GLOSSARY.md). */
  const steps: { term: string; text: string }[] = [
    {
      term: "Reinforcer",
      text: "Tap the card to choose what the student is working for: an ARASAAC symbol, or a picture from My photos. You can change the word under it.",
    },
    {
      term: "Tokens",
      text: "Tap a token to award it. An earned token shows a gold star; tap it again to make it empty. Choose 1 to 10 tokens in settings.",
    },
    {
      term: "Completed",
      text: "When every token is earned, a gold border fades in around the reinforcer.",
    },
    {
      term: "Clear",
      text: "Empties every token, ready to start again.",
    },
    {
      term: "Board color",
      text: "Give each student their own color so they know the board is theirs. Neon and black boards, and the high contrast setting, help students with low vision.",
    },
    {
      term: "Sounds",
      text: "A soft chime for each earned token and a rising one when the board is completed. Turn either off in settings.",
    },
  ];
</script>

<InfoPage
  title="About"
  lede="A simple digital token board for special-education classrooms, free for anyone to use."
>
  <section class={card} aria-labelledby="how-title">
    <h2 id="how-title" class="text-lg font-bold">How it works</h2>
    <p class="mt-2 leading-relaxed text-slate-700">
      The student earns tokens one at a time toward the reinforcer they are
      working for. When every token is earned, they get it.
    </p>
    <dl class="mt-4 grid gap-3">
      {#each steps as step (step.term)}
        <div class="leading-relaxed">
          <dt class="font-bold text-slate-800">{step.term}</dt>
          <dd class="text-slate-700">{step.text}</dd>
        </div>
      {/each}
    </dl>
  </section>

  <section class={card} aria-labelledby="community-title">
    <div class="flex items-center gap-3">
      <img src="/teacher-dev-logo.svg" alt="" width="40" height="40" />
      <h2 id="community-title" class="text-lg font-bold">From teacher.dev</h2>
    </div>
    <p class="mt-3 leading-relaxed text-slate-700">
      Token Board is a project from
      <a class={link} href="https://teacher.dev" target="_blank" rel="noopener"
        >teacher.dev</a
      >, a community of builders making free tools for classrooms. Learn more
      about who we are and what else we're building at
      <a class={link} href="https://teacher.dev" target="_blank" rel="noopener"
        >teacher.dev</a
      >.
    </p>
    <figure
      class="mx-auto mt-6 w-full max-w-md -rotate-1 rounded-sm bg-white p-3 pb-5 shadow-lg ring-1 ring-slate-200"
    >
      <img
        src="/teacher-dev-2026.jpg"
        alt="The teacher.dev community in 2026"
        class="block w-full bg-slate-100"
      />
      <figcaption
        class="pt-4 text-center font-['Segoe_Script','Bradley_Hand','Snell_Roundhand','Comic_Sans_MS',cursive] text-lg text-slate-600"
      >
        EdTech-a-thon 2026
      </figcaption>
    </figure>
  </section>

  <section class={card} aria-labelledby="symbols-title">
    <h2 id="symbols-title" class="text-lg font-bold">Symbols</h2>
    <Attribution class="mt-2 leading-relaxed text-slate-700" />
    <p class="mt-3 leading-relaxed text-slate-700">
      Photos you add are your own and never leave this device.
    </p>
  </section>

  <section class={card} aria-labelledby="promise-title">
    <h2 id="promise-title" class="text-lg font-bold">Our promise</h2>
    <ul class="mt-3 grid gap-2 font-bold text-slate-800">
      <li class="flex items-center gap-3">
        <span class="size-2 rounded-xs bg-accent" aria-hidden="true"></span>
        Zero paywalls.
      </li>
      <li class="flex items-center gap-3">
        <span class="size-2 rounded-xs bg-accent" aria-hidden="true"></span>
        Zero ads.
      </li>
      <li class="flex items-center gap-3">
        <span class="size-2 rounded-xs bg-accent" aria-hidden="true"></span>
        Zero tracking of personal data.
      </li>
    </ul>
  </section>

  <section class={card} aria-labelledby="feedback-title">
    <h2 id="feedback-title" class="text-lg font-bold">Feedback &amp; ideas</h2>
    <p class="mt-2 leading-relaxed text-slate-700">
      We'd love to hear from you. Tell us what's working, what's not, or pitch
      us an idea for a tool you wish existed. We're here to help.
    </p>
    <a
      href="mailto:support@teacher.dev?subject=Token%20Board%20feedback"
      class="mt-4 inline-flex min-h-12 items-center rounded-full bg-accent px-5 font-semibold text-white active:bg-accent-dark"
    >
      Email support@teacher.dev
    </a>
  </section>
</InfoPage>
