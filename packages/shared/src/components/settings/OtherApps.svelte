<!-- The other SpEd Tools apps, each a link to its own site. -->
<script lang="ts">
  import { APP_NAMES, APP_SITES, appId, type AppId } from "../../app.ts";
  import { APP_ICONS } from "./appIcons.ts";

  const others = (Object.keys(APP_NAMES) as AppId[]).filter(
    (id) => id !== appId(),
  );
</script>

<ul class="grid gap-3 @xl:grid-cols-3">
  {#each others as id (id)}
    {@const site = APP_SITES[id]}
    <li>
      <a
        href="https://{site.domain}"
        target="_blank"
        rel="noopener"
        class="group flex h-full items-start gap-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-900/5 transition hover:-translate-y-0.5 hover:shadow-md hover:ring-slate-900/10 focus-visible:outline-3 focus-visible:outline-blue-700 motion-reduce:transition-none motion-reduce:hover:translate-y-0 @xl:flex-col @xl:gap-3"
      >
        <img
          src={APP_ICONS[id]}
          alt=""
          width="56"
          height="56"
          class="size-14 shrink-0"
        />
        <span class="flex min-w-0 flex-1 flex-col gap-1">
          <span class="text-lg leading-tight font-bold text-slate-900"
            >{APP_NAMES[id]}</span
          >
          <span class="text-sm text-slate-600">{site.pitch}</span>
          <span
            class="mt-auto pt-1 text-sm font-semibold text-accent-dark group-hover:underline"
          >
            {site.domain}<span aria-hidden="true"> ↗</span><span
              class="sr-only"
            >
              (opens in a new tab)</span
            >
          </span>
        </span>
      </a>
    </li>
  {/each}
</ul>
