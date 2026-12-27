<template>
  <div class="max-w-4xl mx-auto px-4 py-8">
    <h1 class="font-display text-3xl font-semibold text-ink text-center mb-3">
      Αγώνες Δρόμου &amp; Βουνού
    </h1>
    <p class="text-grey text-center max-w-2xl mx-auto mb-8">
      Όλοι οι επερχόμενοι αγώνες τρεξίματος στην Ελλάδα, από σήμερα και μετά:
      μαραθώνιοι, ημιμαραθώνιοι, 10άρια και ορεινοί αγώνες. Φίλτραρε ανά
      περιοχή, μήνα, απόσταση και τύπο.
    </p>

    <RaceFinder :races="allRaces" />

    <h2 class="font-display text-2xl text-center text-ink mt-14 mb-4">
      Ενημερωθείτε για νέους αγώνες
    </h2>
    <div class="flex justify-center">
      <NewsletterSubmissionForm />
    </div>

    <section class="mt-14">
      <h2 class="font-display text-xl font-semibold text-grey mb-4">Αρχείο αγώνων</h2>
      <div v-for="group in archive" :key="group.year" class="mb-6">
        <h3 class="font-mono text-xs uppercase tracking-wide text-grey mb-2">
          {{ group.year }}
        </h3>
        <ul class="flex flex-wrap gap-2 list-none p-0">
          <li v-for="m in group.months" :key="m.href">
            <NuxtLink
              :to="m.href"
              class="inline-block border border-line rounded-full px-3 py-1.5 text-sm text-grey hover:text-ink hover:border-ink transition-colors"
            >
              {{ m.short }}
            </NuxtLink>
          </li>
        </ul>
      </div>
    </section>
  </div>
</template>

<script setup>
  import allRaces from '~/public/min.races.json';
  import RaceFinder from '~/components/RaceFinder.vue';
  import NewsletterSubmissionForm from '~/components/NewsletterSubmissionForm.vue';
  import { MONTH_NAMES, monthPageHref } from '~/shared/races';

  const now = new Date();
  const year = now.getFullYear();

  // Every month calendar page, oldest first.
  const monthPages = [];
  for (let y = 2025; y <= 2027; y++) {
    for (let m = 0; m < 12; m++) {
      const href = monthPageHref(y, m);
      if (href) monthPages.push({ year: y, month: m, href, label: `${MONTH_NAMES[m]} ${y}`, short: MONTH_NAMES[m] });
    }
  }

  // Months that have fully passed go to the archive (newest year first).
  const isPastMonth = (p) => p.year < year || (p.year === year && p.month < now.getMonth());
  const archive = [...new Set(monthPages.filter(isPastMonth).map((p) => p.year))]
    .sort((a, b) => b - a)
    .map((y) => ({ year: y, months: monthPages.filter((p) => p.year === y && isPastMonth(p)) }));

  useHead({
    title: `Καλένταρι Αγώνων Δρόμου & Βουνού ${year} | racelist.gr`,
    link: [
      {
        rel: 'canonical',
        href: 'https://racelist.gr/agwnes/',
      },
    ],
    meta: [
      {
        name: 'description',
        content: `Ανακάλυψε όλους τους αγώνες τρεξίματος δρόμου και βουνού με φίλτρα ανά περιοχή, μήνα, απόσταση και τύπο. Δες το πλήρες καλένταρι αγώνων σε όλη την Ελλάδα.`,
      },
      {
        name: 'keywords',
        content: `καλένταρι αγώνων, αγώνες τρεξίματος δρόμου ${year}, trail running ${year}, αγώνες βουνού Ελλάδα, προγραμματισμός αγώνων, τρέξιμο ${year}, ημερολόγιο δρομέα`,
      },
      {
        name: 'author',
        content: 'racelist.gr',
      },
      {
        property: 'og:title',
        content: `Καλένταρι Αγώνων Δρόμου & Βουνού ${year} | racelist.gr`,
      },
      {
        property: 'og:description',
        content: `Όλοι οι αγώνες τρεξίματος δρόμου και βουνού στην Ελλάδα για το ${year}. Βρες τον επόμενο αγώνα σου με φίλτρα ανά περιοχή και απόσταση.`,
      },
      {
        property: 'og:type',
        content: 'website',
      },
      {
        property: 'og:url',
        content: 'https://racelist.gr/agwnes',
      },
      {
        property: 'og:image',
        content: 'https://racelist.gr/racelist-banner.jpg',
      },
      {
        name: 'twitter:title',
        content: `Καλένταρι Αγώνων Δρόμου & Βουνού ${year} | racelist.gr`,
      },
      {
        name: 'twitter:description',
        content: `Όλοι οι αγώνες τρεξίματος δρόμου και βουνού στην Ελλάδα για το ${year}. Βρες τον επόμενο αγώνα σου με φίλτρα ανά περιοχή και απόσταση.`,
      },
      {
        name: 'twitter:image',
        content: 'https://racelist.gr/racelist-banner.jpg',
      },
    ],
  });

  useJsonld([
    {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: `Καλένταρι Αγώνων Δρόμου & Βουνού ${year}`,
      description: `Όλοι οι αγώνες τρεξίματος δρόμου και βουνού στην Ελλάδα με φίλτρα ανά περιοχή, μήνα, απόσταση και τύπο.`,
      url: 'https://racelist.gr/agwnes/',
      isPartOf: {
        '@type': 'WebSite',
        name: 'racelist.gr',
        url: 'https://racelist.gr',
      },
      mainEntity: {
        '@type': 'ItemList',
        itemListElement: [
          ...monthPages,
        ].map(
          (month, index) => ({
            '@type': 'ListItem',
            position: index + 1,
            name: month.label,
            url: `https://racelist.gr${month.href}`,
          }),
        ),
      },
    },
    buildBreadcrumbJsonld([
      { name: 'Αρχική', url: 'https://racelist.gr/' },
      { name: 'Αγώνες', url: 'https://racelist.gr/agwnes/' },
    ]),
  ]);
</script>
