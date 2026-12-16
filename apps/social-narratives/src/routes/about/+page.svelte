<script lang="ts">
  import Attribution from "@sped-tools/shared/arasaac/Attribution.svelte";
  import InfoPage from "@sped-tools/shared/components/InfoPage.svelte";
  import logo from "@sped-tools/shared/assets/teacher-dev-logo.svg";

  const card = "rounded-2xl bg-white p-5 shadow-sm";
  const link = "font-semibold text-accent-dark underline underline-offset-2";
</script>

<InfoPage
  title="About"
  lede="Make social narratives: short picture stories that show someone what's going to happen. Free for anyone to use."
  backLabel="Back to stories"
>
  <section class={card} aria-labelledby="how-title">
    <h2 id="how-title" class="text-lg font-bold">How it works</h2>
    <ul class="mt-2 grid list-disc gap-1.5 pl-5 leading-relaxed text-slate-700">
      <li>
        Write a story for one person, a page at a time: a picture and a sentence
        or two about what will happen, how they might feel and what they can do.
      </li>
      <li>
        Use it to get ready for something new, like a field trip, a doctor's
        visit or a change in routine.
      </li>
      <li>
        Read it together beforehand, then go back to single pages as things
        happen.
      </li>
      <li>
        Save it as a PDF to print or send to a family. Open that PDF here again
        to keep editing it.
      </li>
    </ul>
  </section>

  <section class={card} aria-labelledby="community-title">
    <div class="flex items-center gap-3">
      <img src={logo} alt="" width="40" height="40" />
      <h2 id="community-title" class="text-lg font-bold">From teacher.dev</h2>
    </div>
    <p class="mt-3 leading-relaxed text-slate-700">
      Social Narratives is a project from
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
    <h2 id="symbols-title" class="text-lg font-bold">Symbols and fonts</h2>
    <Attribution class="mt-2 leading-relaxed text-slate-700" />
    <p class="mt-3 leading-relaxed text-slate-700">
      Stories are set in Atkinson Hyperlegible, a font made by the Braille
      Institute to be easy to read for people with low vision. Photos you add
      are your own and never leave this device unless you share a story.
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
      href="mailto:support@teacher.dev?subject=Social%20Narratives%20feedback"
      class="mt-4 inline-flex min-h-12 items-center rounded-full bg-accent px-5 font-semibold text-white active:bg-accent-dark"
    >
      Email support@teacher.dev
    </a>
  </section>
</InfoPage>
