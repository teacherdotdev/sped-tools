<script lang="ts">
  import InfoPage from "@sped-tools/shared/components/InfoPage.svelte";

  const link = "font-semibold text-accent-dark underline underline-offset-2";
</script>

<InfoPage
  title="Privacy"
  lede="What we collect, what we don't, and why."
  backLabel="Back to stories"
>
  <section
    class="flex flex-col gap-3 rounded-2xl bg-white p-5 leading-relaxed text-slate-700 shadow-sm"
  >
    <p>
      Social Narratives has no accounts and collects no personal information
      from anyone who makes or reads a story. It has no ads and sets no cookies.
    </p>
    <p>
      We use Cloudflare Web Analytics to anonymously count the number of visits,
      which helps us understand how Social Narratives is being used. Cloudflare
      Web Analytics is cookieless, does not fingerprint visitors, and does not
      track users across other sites; see Cloudflare's
      <a
        class={link}
        href="https://www.cloudflare.com/privacypolicy/"
        target="_blank"
        rel="noopener">privacy policy</a
      > for details. We do not share, sell, or otherwise transfer any visitor data
      to third parties.
    </p>
    <p>
      Stories often hold photos of real people and private things, like a
      surgery or a loss in the family, so they stay with you. Your stories,
      favorites, recent symbols and settings are kept in this browser's local
      storage, and photos you add are stored in the browser's own database on
      this device. None of it is uploaded: Social Narratives has no server to
      send it to.
    </p>
    <p>
      A story's PDF and a backup .zip are made on this device and go only where
      you save or send them. A story's PDF carries the story and the photos in
      it, so anyone you send it to can read it and open it here to edit their
      own copy.
    </p>
    <p>
      A backup (from the Backup menu on your stories page, or Settings) is one
      .zip with every story as its own PDF, plus your favorites and all your
      photos. Keep it somewhere private, since it holds those photos. Opening it
      in another browser brings everything back there; nothing is sent anywhere
      along the way.
    </p>
    <p>
      When you search for a symbol, the words you type are sent to
      <a class={link} href="https://arasaac.org" target="_blank" rel="noopener"
        >ARASAAC</a
      >, and the symbol pictures are loaded from ARASAAC's servers, the way any
      website loads images. ARASAAC never receives your photos or your stories.
    </p>
    <p>
      Clearing this site's data in your browser erases everything Social
      Narratives has stored on this device.
    </p>
    <p>
      Questions or concerns? Email
      <a
        class={link}
        href="mailto:support@teacher.dev?subject=Social%20Narratives%20privacy"
        >support@teacher.dev</a
      >.
    </p>
  </section>
</InfoPage>
