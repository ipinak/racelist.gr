<template>
  <div class="max-w-4xl mx-auto px-4 py-8">
    <div v-if="race">
      <RaceMapBand :race="race" :distance="longestDistance" class="-mt-14" />
      <div
        class="relative z-[3] -mt-12 md:-mt-16 mb-8 bg-paper border border-line px-5 md:px-8 pt-4 pb-6 text-center"
      >
        <NuxtLink
          :to="backLink.to"
          class="inline-block mb-3 text-sm text-blue hover:text-blue-deep transition-colors"
        >
          ← {{ backLink.label }}
        </NuxtLink>
        <h1 class="font-display text-3xl font-semibold text-ink">{{ race.Title }}</h1>
        <div class="mt-2 font-mono text-[11px] uppercase tracking-[1px] text-grey">
          {{ race.Location }}
        </div>
      </div>

      <div
        v-if="race.Cancelled"
        class="mb-6 border border-cancel/40 bg-cancel/10 text-cancel font-semibold text-center px-4 py-3 rounded-lg"
        role="status"
      >
        Ο αγώνας έχει ακυρωθεί
      </div>

      <div
        v-else-if="past"
        class="mb-6 border border-line bg-paper-dim text-center px-4 py-4 rounded-lg"
        role="status"
      >
        <div class="font-semibold text-ink">Ο αγώνας ολοκληρώθηκε</div>
        <div class="mt-2 flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm">
          <a
            v-if="race.ResultsLink"
            :href="race.ResultsLink"
            target="_blank"
            rel="noopener"
            class="text-blue hover:text-blue-deep"
          >
            Αποτελέσματα →
          </a>
          <NuxtLink
            v-if="next"
            :to="`/agwnas/${next.Slug}`"
            class="text-blue hover:text-blue-deep"
          >
            Επόμενη διοργάνωση: {{ next.Title }} ({{ format(next.Date) }}) →
          </NuxtLink>
          <NuxtLink v-if="!next" to="/agwnes/" class="text-blue hover:text-blue-deep">
            Δες τους επερχόμενους αγώνες →
          </NuxtLink>
        </div>
      </div>

      <div
        class="bg-paper-dim border-l-4 p-6 rounded-lg"
        :class="race.Cancelled ? 'border-cancel' : 'border-blue'"
      >
        <div class="space-y-4">
          <FlipCountdown v-if="!race.Cancelled && !past" :date="race.Date" />
          <div>
            <span class="font-semibold">Ημερομηνία:</span>
            {{ format(race.Date) }}
            <span v-if="race.StartTime">· Εκκίνηση {{ race.StartTime }}</span>
          </div>
          <div>
            <span class="font-semibold">Τοποθεσία:</span> {{ race.Location }}
          </div>
          <div v-if="race.ElevationGain">
            <span class="font-semibold">Θετική υψομετρική:</span>
            +{{ race.ElevationGain }} μ
          </div>
          <div v-if="race.Price">
            <span class="font-semibold">Κόστος συμμετοχής:</span> {{ race.Price }}
          </div>
          <div v-if="race.GpxUrl">
            <span class="font-semibold">Διαδρομή:</span>
            <a :href="race.GpxUrl" class="text-blue hover:text-blue-deep" download>
              Λήψη GPX
            </a>
          </div>
          <div v-if="race.Description">
            <span class="font-semibold">Περιγραφή</span>
            <p class="mt-2">{{ race.Description }}</p>
          </div>
          <div v-if="race.Distances?.length">
            <span class="font-semibold text-xl">Αποστάσεις</span>
            <div class="mt-4 space-y-2">
              <DistanceBar
                v-for="distance in sortedDistances"
                :key="distance.text"
                :distance="distance"
              />
            </div>
          </div>
          <div v-if="race.SignupLink && !race.Cancelled && !past" class="mt-12 text-center">
            <CtaButton
              :href="withUtm(race.SignupLink)"
              target="_blank"
              size="lg"
              @click="trackRegistration"
            >
              Εγγραφή στον αγώνα
            </CtaButton>
          </div>
          <AddToCalendar v-if="!race.Cancelled && !past" :race="race" class="mt-6" />
        </div>
      </div>

      <div v-if="race.ExtraInfo?.RacePromoVideoId" class="mt-5">
        <h2 class="py-3 font-display text-2xl font-semibold text-blue text-center">
          Promo Βίντεο
        </h2>
        <YoutubeVideo :video-id="race.ExtraInfo.RacePromoVideoId" />
      </div>

      <div v-if="race.ExtraInfo?.RaceBriefVideoId" class="mt-5">
        <h2 class="py-3 font-display text-2xl font-semibold text-blue text-center">
          Briefing Βίντεο
        </h2>
        <YoutubeVideo :video-id="race.ExtraInfo.RaceBriefVideoId" />
      </div>

      <HouseAd placement="race-page" class="mt-10" />

      <RaceSuggestions />
    </div>
    <div v-else class="text-center text-lg text-grey">
      <NuxtLink to="/agwnes/" class="inline-block mb-6 text-blue hover:text-blue-deep transition-colors">
        ← Όλοι οι αγώνες
      </NuxtLink>
      <div>Ο αγώνας δεν βρέθηκε</div>
    </div>
  </div>
</template>

<script setup>
  import { formatDate } from '~/shared/formatters';
  import { parseLocation } from '~/shared/location';
  import allRaces from '~/public/min.races.json';
  import { raceEventParams } from '~/shared/analytics';
  import { useAnalytics } from '~/composables/useAnalytics';
  import RaceMapBand from '@/components/RaceMapBand.vue';
  import AddToCalendar from '@/components/AddToCalendar.vue';
  import { isPast, nextEdition, raceMonthPage, withUtm } from '~/shared/races';

  const format = formatDate;
  const route = useRoute();

  // Helper function to extract numeric value from distance string
  const extractDistanceValue = (distanceStr) => {
    // Match patterns like "5K", "10km", "21.1km", "42.195km", "Half Marathon", "Marathon"
    const str = distanceStr.toLowerCase();

    if (str.includes('marathon') && !str.includes('half')) {
      return 42.195; // Full marathon
    }
    if (str.includes('half') || str.includes('ημιμαραθώνιος')) {
      return 21.1; // Half marathon
    }

    // Extract number from string (handles formats like "5K", "10km", "21.1km")
    const match = str.match(/(\d+(?:\.\d+)?)/);
    if (match) {
      const num = parseFloat(match[1]);
      // If it's a small number (likely in km), return as is
      // If it's a large number (likely in meters), convert to km
      return num > 100 ? num / 1000 : num;
    }

    return 0; // Fallback for unparseable distances
  };

  // Computed property for sorted distances
  const sortedDistances = computed(() => {
    if (!race.value?.Distances?.length) return [];

    // Parse and sort distances
    const parsedDistances = race.value.Distances.map((distance) => ({
      text: distance,
      value: extractDistanceValue(distance),
    })).sort((a, b) => a.value - b.value);

    return parsedDistances;
  });

  const longestDistance = computed(() => {
    const d = sortedDistances.value;
    return d.length && d[d.length - 1].value > 0 ? d[d.length - 1].text : '';
  });

  const race = computed(
    () =>
      allRaces.find(
        (r) =>
          r.Slug === route.params.id || r.Slug === `${route.params.id}/`,
      ) ?? null,
  );

  const today = useToday();
  const past = computed(() => !!race.value && isPast(race.value, today.value));
  const next = computed(() => (race.value ? nextEdition(race.value, allRaces) : null));

  // "Back" goes to where the visitor came from when that was the race list
  // (keeping their filters), otherwise to the race's month page.
  const cameFrom = ref(null);
  onMounted(() => {
    const back = window.history.state?.back;
    if (typeof back === 'string' && back.startsWith('/agwnes')) cameFrom.value = back;
  });
  const backLink = computed(() => {
    if (cameFrom.value) {
      return {
        to: cameFrom.value,
        label: cameFrom.value.includes('?') ? 'Πίσω στα αποτελέσματα' : 'Πίσω στους αγώνες',
      };
    }
    const month = race.value ? raceMonthPage(race.value) : null;
    return month?.href
      ? { to: month.href, label: `Πίσω στον ${month.label}` }
      : { to: '/agwnes/', label: 'Όλοι οι αγώνες' };
  });

  const { triggerEvent } = useAnalytics();
  const trackRegistration = () =>
    triggerEvent('registration_click', {
      ...raceEventParams(race.value),
      placement: 'race_page',
    });

  // Keyed on slug so moving between races (e.g. via suggestions) counts each view
  if (import.meta.client) {
    watch(
      () => race.value?.Slug,
      (slug) => {
        if (slug) triggerEvent('race_view', raceEventParams(race.value));
      },
      { immediate: true },
    );
  }

  useHead(() => ({
    title: race.value
      ? `${race.value.Title}${race.value.Cancelled ? ' (Ακυρώθηκε)' : ''} | racelist.gr`
      : 'Αγώνας | racelist.gr',
    link: [
      race.value?.Slug
        ? {
            rel: 'canonical',
            href: `https://racelist.gr/agwnas/${race.value.Slug}`,
          }
        : {},
    ],
    meta: [
      {
        name: 'description',
        content: race.value
          ? `${race.value.Cancelled ? 'Ακυρώθηκε: ' : ''}${race.value.Title} στις ${race.value.Date} στην τοποθεσία ${
              race.value.Location
            }. ${race.value.Distances?.join(', ')}`
          : 'Λεπτομέρειες αγώνα δρόμου',
      },
    ],
  }));

  watchEffect(() => {
    if (!race.value?.Slug) return;

    const url = `https://racelist.gr/agwnas/${race.value.Slug}`;

    const { area, city } = parseLocation(race.value.Location);
    const distances = race.value.Distances?.join(', ');

    // organizer is left out on purpose: we don't have the real organizer and
    // naming racelist.gr would be wrong for Google's event rich results.
    useJsonld({
      '@context': 'https://schema.org',
      '@type': 'SportsEvent',
      name: race.value.Title,
      startDate: race.value.Date,
      endDate: race.value.Date,
      eventStatus: race.value.Cancelled
        ? 'https://schema.org/EventCancelled'
        : 'https://schema.org/EventScheduled',
      eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
      sport: 'Running',
      url,
      location: {
        '@type': 'Place',
        name: race.value.Location,
        address: {
          '@type': 'PostalAddress',
          addressLocality: area,
          ...(city ? { addressRegion: city } : {}),
          addressCountry: 'GR',
        },
      },
      description:
        race.value.Description ||
        `${race.value.Title} στις ${format(race.value.Date)}, ${race.value.Location}.${
          distances ? ` Αποστάσεις: ${distances}.` : ''
        }`,
      ...(race.value.SignupLink && !race.value.Cancelled && !past.value
        ? {
            offers: {
              '@type': 'Offer',
              url: race.value.SignupLink,
            },
          }
        : {}),
    });

    useHead({
      script: [
        {
          type: 'application/ld+json',
          innerHTML: JSON.stringify(
            buildBreadcrumbJsonld([
              { name: 'Αρχική', url: 'https://racelist.gr/' },
              { name: 'Αγώνες', url: 'https://racelist.gr/agwnes/' },
              { name: race.value.Title, url },
            ]),
          ),
        },
      ],
    });
  });
</script>
