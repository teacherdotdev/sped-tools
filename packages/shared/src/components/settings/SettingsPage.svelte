<!--
  The frame of every app's settings page, so all four look and work alike:

  - Phone: one column. The header holds the way back and a row of section chips
    that scrolls sideways.
  - Tablet: the same, wider, with roomier cards.
  - Laptop / landscape tablet (lg): each section's heading sits beside its card.
  - Desktop (xl): the chips become a sidebar that follows the page and shows where
    you are.

  The app passes its sections (`SettingsSection`s) as children, in the order of
  `sections`. "More apps" and the credit are added here, so every app has them.
-->
<script lang="ts">
  import { resolve } from "$app/paths";
  import { onMount, type Snippet } from "svelte";
  import Attribution from "../../arasaac/Attribution.svelte";
  import { appId, appName } from "../../app.ts";
  import logo from "../../assets/teacher-dev-logo.svg";
  import Icon from "../Icon.svelte";
  import { APP_ICONS } from "./appIcons.ts";
  import OtherApps from "./OtherApps.svelte";
  import SettingsSection from "./SettingsSection.svelte";

  let {
    backLabel,
    sections,
    children,
  }: {
    /** e.g. "Back to timetable". */
    backLabel: string;
    /** The app's sections, in order: each `id` matches a `SettingsSection`. */
    sections: { id: string; label: string }[];
    children: Snippet;
  } = $props();

  const nav = $derived([...sections, { id: "more-apps", label: "More apps" }]);

  let active = $state("");
  let chips = $state<HTMLElement>();

  onMount(() => {
    active = nav[0]?.id ?? "";
    const elements = nav
      .map((item) => document.getElementById(item.id))
      .filter((el): el is HTMLElement => el !== null);
    // Only read inside the observer callback, never reactive state.
    // eslint-disable-next-line svelte/prefer-svelte-reactivity
    const visible = new Set<string>();
    // A section is "where you are" once it reaches the upper part of the screen.
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) visible.add(entry.target.id);
          else visible.delete(entry.target.id);
        }
        const first = nav.find((item) => visible.has(item.id));
        if (first) active = first.id;
      },
      { rootMargin: "-25% 0px -60% 0px" },
    );
    for (const el of elements) observer.observe(el);
    return () => observer.disconnect();
  });

  // Keep the chip for where you are in view, without moving the page.
  $effect(() => {
    const chip = chips?.querySelector<HTMLElement>(`[data-id="${active}"]`);
    if (!chips || !chip) return;
    const left = chip.offsetLeft - 16;
    const right = chip.offsetLeft + chip.offsetWidth + 16 - chips.clientWidth;
    if (chips.scrollLeft > left) chips.scrollTo({ left });
    else if (chips.scrollLeft < right) chips.scrollTo({ left: right });
  });
</script>

<svelte:head>
  <title>Settings · {appName()}</title>
</svelte:head>

<div class="min-h-screen-safe bg-board-bg text-slate-800 print:hidden">
  <header
    class="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/85"
  >
    <div
      class="mx-auto flex max-w-6xl items-center gap-2 px-2 py-2 sm:px-4 xl:px-6"
    >
      <a
        href={resolve("/")}
        class="inline-flex min-h-11 items-center gap-1 rounded-full pr-4 pl-2 font-semibold text-slate-600 hover:bg-slate-100 active:bg-slate-200"
      >
        <Icon name="back" class="size-6" />
        {backLabel}
      </a>
      <span
        class="ml-auto hidden items-center gap-2 pr-2 font-bold text-slate-700 sm:inline-flex"
      >
        <img src={APP_ICONS[appId()]} alt="" width="28" height="28" />
        {appName()}
      </span>
    </div>

    <nav aria-label="Settings sections" class="xl:hidden">
      <ul
        bind:this={chips}
        class="mx-auto flex max-w-6xl [scrollbar-width:none] gap-2 overflow-x-auto px-4 pb-2.5 sm:px-6 [&::-webkit-scrollbar]:hidden"
      >
        {#each nav as item (item.id)}
          <li class="shrink-0">
            <a
              href="#{item.id}"
              data-id={item.id}
              aria-current={active === item.id ? "location" : undefined}
              class="inline-flex min-h-10 items-center rounded-full px-4 text-sm font-semibold whitespace-nowrap transition-colors {active ===
              item.id
                ? 'bg-slate-800 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}"
              >{item.label}</a
            >
          </li>
        {/each}
      </ul>
    </nav>
  </header>

  <div
    class="mx-auto max-w-6xl px-4 pt-6 pb-24 sm:px-6 sm:pt-8 xl:grid xl:grid-cols-[13rem_minmax(0,1fr)] xl:gap-12"
  >
    <aside class="hidden xl:block">
      <nav aria-label="Settings sections" class="sticky top-24">
        <ul class="flex flex-col gap-1 border-l-2 border-slate-200">
          {#each nav as item (item.id)}
            <li>
              <a
                href="#{item.id}"
                aria-current={active === item.id ? "location" : undefined}
                class="-ml-0.5 flex min-h-10 items-center border-l-2 pl-4 font-semibold transition-colors {active ===
                item.id
                  ? 'border-accent text-slate-900'
                  : 'border-transparent text-slate-500 hover:border-slate-400 hover:text-slate-800'}"
                >{item.label}</a
              >
            </li>
          {/each}
        </ul>
      </nav>
    </aside>

    <main>
      <h1 class="px-1 text-3xl font-bold tracking-tight text-slate-900">
        Settings
      </h1>
      <p class="mt-1 px-1 text-slate-600">
        Saved in this browser on this device.
      </p>

      <div class="mt-8 flex flex-col gap-10 lg:gap-12">
        {@render children()}

        <SettingsSection
          id="more-apps"
          title="More apps"
          description="Free from teacher.dev, with the same symbols. A favorites file brings your favorites and photos along."
          card={false}
        >
          <OtherApps />
        </SettingsSection>
      </div>

      <footer
        class="mt-12 flex flex-col gap-3 border-t border-slate-200 px-1 pt-6 text-sm text-slate-600"
      >
        <p class="flex flex-wrap items-center gap-x-5 gap-y-2 font-semibold">
          <a
            href="https://teacher.dev"
            target="_blank"
            rel="noopener noreferrer"
            class="inline-flex items-center gap-2 text-slate-800 hover:underline"
          >
            <img src={logo} alt="" width="20" height="20" />
            Built by teacher.dev
          </a>
          <a href={resolve("/about")} class="hover:underline">About</a>
          <a href={resolve("/privacy")} class="hover:underline">Privacy</a>
        </p>
        <Attribution class="max-w-3xl text-xs leading-relaxed text-slate-500" />
      </footer>
    </main>
  </div>
</div>
