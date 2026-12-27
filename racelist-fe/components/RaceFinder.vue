<template>
  <div>
    <!-- Filters -->
    <div class="space-y-3 mb-6">
      <div class="relative">
        <label for="finder-q" class="sr-only">Αναζήτηση αγώνα</label>
        <input
          id="finder-q"
          v-model="q"
          type="search"
          placeholder="Αναζήτηση: όνομα, τόπος, απόσταση…"
          class="w-full p-3 pl-4 pr-10 border border-line rounded-lg focus:outline-none focus:border-blue text-ink bg-paper"
        />
        <svg
          class="absolute right-3 top-3.5 w-4 h-4 text-grey pointer-events-none"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          aria-hidden="true"
        >
          <circle cx="11" cy="11" r="8" />
          <line x1="21" y1="21" x2="16.65" y2="16.65" />
        </svg>
      </div>

      <div class="grid grid-cols-2 gap-3">
        <div>
          <label for="finder-region" class="sr-only">Περιοχή</label>
          <select id="finder-region" v-model="region" :class="selectClass">
            <option value="">Όλες οι περιοχές</option>
            <option v-for="r in regionOptions" :key="r.id" :value="r.id">
              {{ r.name }} ({{ r.count }})
            </option>
          </select>
        </div>
        <div>
          <label for="finder-month" class="sr-only">Μήνας</label>
          <select id="finder-month" v-model="month" :class="selectClass">
            <option value="">Όλοι οι μήνες</option>
            <option v-for="m in monthOptions" :key="m.key" :value="m.key">
              {{ m.label }} ({{ m.count }})
            </option>
          </select>
        </div>
      </div>

      <div class="flex flex-wrap gap-2" role="group" aria-label="Απόσταση">
        <button
          v-for="b in DISTANCE_BUCKETS"
          :key="b.id"
          type="button"
          :aria-pressed="dist === b.id"
          :class="chipClass(dist === b.id)"
          @click="dist = dist === b.id ? '' : b.id"
        >
          {{ b.label }}
        </button>
      </div>

      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="inline-flex border border-ink rounded-full overflow-hidden" role="group" aria-label="Τύπος">
          <button
            v-for="t in TYPES"
            :key="t.id"
            type="button"
            :aria-pressed="type === t.id"
            class="font-mono text-xs font-medium tracking-wide px-4 min-h-9 transition-colors cursor-pointer"
            :class="type === t.id ? 'bg-ink text-paper' : 'bg-transparent text-ink'"
            @click="type = t.id"
          >
            {{ t.label }}
          </button>
        </div>
        <button
          v-if="hasFilters"
          type="button"
          class="text-sm text-blue hover:text-blue-deep cursor-pointer"
          @click="clearAll"
        >
          Καθαρισμός φίλτρων
        </button>
      </div>
    </div>

    <p class="font-mono text-xs text-grey mb-2" aria-live="polite">
      {{ results.length }} {{ results.length === 1 ? 'αγώνας' : 'αγώνες' }}
      {{ hasFilters ? 'με αυτά τα φίλτρα' : 'από σήμερα' }}
    </p>

    <!-- Results grouped by month -->
    <div v-if="results.length">
      <section v-for="group in grouped" :key="group.key" class="mt-6">
        <h2
          class="flex items-baseline justify-between gap-3 border-b border-ink pb-2 font-display text-xl font-semibold text-ink"
        >
          <span>{{ group.label }}</span>
          <NuxtLink
            v-if="group.href"
            :to="group.href"
            class="font-mono text-[11px] font-medium text-blue uppercase tracking-wide"
          >
            Όλος ο μήνας →
          </NuxtLink>
        </h2>
        <ul>
          <RaceItem v-for="race in group.races" :key="race.ID" :race="race" />
        </ul>
      </section>
    </div>
    <div v-else class="text-center text-grey py-10">
      Δεν βρέθηκαν αγώνες.
      <button v-if="hasFilters" type="button" class="text-blue cursor-pointer" @click="clearAll">
        Καθαρισμός φίλτρων
      </button>
    </div>
  </div>
</template>

<script setup>
  import Fuse from 'fuse.js';
  import RaceItem from '~/components/RaceItem.vue';
  import {
    DISTANCE_BUCKETS,
    MONTH_NAMES,
    matchesDistance,
    monthKey,
    monthPageHref,
    raceRegion,
    raceType,
    upcomingRaces,
  } from '~/shared/races';
  import { REGIONS } from '~/shared/regions';
  import { useAnalytics } from '~/composables/useAnalytics';

  const props = defineProps({
    races: { type: Array, required: true },
  });

  const TYPES = [
    { id: '', label: 'Όλοι' },
    { id: 'road', label: 'Οδικοί' },
    { id: 'trail', label: 'Ορεινοί' },
  ];

  const selectClass =
    'w-full p-3 border border-line rounded-lg focus:outline-none focus:border-blue text-ink bg-paper text-sm';
  const chipClass = (on) => [
    'rounded-full border px-3.5 min-h-9 text-sm transition-colors cursor-pointer',
    on ? 'bg-blue-deep border-blue-deep text-paper' : 'border-line text-ink hover:border-blue-deep',
  ];

  const q = ref('');
  const region = ref('');
  const month = ref('');
  const dist = ref('');
  const type = ref('');

  const today = useToday();
  const upcoming = computed(() => upcomingRaces(props.races, today.value));

  const fuse = computed(
    () =>
      new Fuse(upcoming.value, {
        keys: ['Title', 'Location', 'Distances'],
        threshold: 0.3,
        ignoreLocation: true,
      }),
  );

  const filterBy = (except) => {
    let list = upcoming.value;
    if (q.value.trim()) {
      const ids = new Set(fuse.value.search(q.value.trim()).map((r) => r.item.ID));
      list = list.filter((r) => ids.has(r.ID));
    }
    if (except !== 'region' && region.value)
      list = list.filter((r) => raceRegion(r)?.id === region.value);
    if (except !== 'month' && month.value) list = list.filter((r) => monthKey(r) === month.value);
    if (dist.value) list = list.filter((r) => matchesDistance(r, dist.value));
    if (type.value) list = list.filter((r) => raceType(r) === type.value);
    return list;
  };

  const results = computed(() => filterBy());

  // Option counts reflect the other active filters, so a region showing
  // "(3)" really has three races for the chosen month/distance.
  const regionOptions = computed(() => {
    const counts = {};
    for (const r of filterBy('region')) {
      const id = raceRegion(r)?.id;
      if (id) counts[id] = (counts[id] || 0) + 1;
    }
    return REGIONS.filter((r) => counts[r.id] || r.id === region.value).map((r) => ({
      id: r.id,
      name: r.name,
      count: counts[r.id] || 0,
    }));
  });

  const monthLabel = (key) => {
    const [y, m] = key.split('-').map(Number);
    return `${MONTH_NAMES[m - 1]} ${y}`;
  };

  const monthOptions = computed(() => {
    const counts = {};
    for (const r of filterBy('month')) counts[monthKey(r)] = (counts[monthKey(r)] || 0) + 1;
    if (month.value && !counts[month.value]) counts[month.value] = 0;
    return Object.keys(counts)
      .sort()
      .map((key) => ({ key, label: monthLabel(key), count: counts[key] }));
  });

  const grouped = computed(() => {
    const groups = [];
    for (const race of results.value) {
      const key = monthKey(race);
      let g = groups[groups.length - 1];
      if (!g || g.key !== key) {
        const [y, m] = key.split('-').map(Number);
        g = { key, label: monthLabel(key), href: monthPageHref(y, m - 1), races: [] };
        groups.push(g);
      }
      g.races.push(race);
    }
    return groups;
  });

  const hasFilters = computed(
    () => !!(q.value.trim() || region.value || month.value || dist.value || type.value),
  );
  const clearAll = () => {
    q.value = region.value = month.value = dist.value = type.value = '';
  };

  // --- URL sync: filters live in the query string, so results can be shared
  // and the race page's "back" link returns to the same filtered list.
  const route = useRoute();
  const router = useRouter();
  const ready = ref(false);

  onMounted(async () => {
    const qs = route.query;
    q.value = String(qs.q || '');
    region.value = REGIONS.some((r) => r.id === qs.region) ? String(qs.region) : '';
    month.value = /^\d{4}-\d{2}$/.test(String(qs.month || '')) ? String(qs.month) : '';
    dist.value = DISTANCE_BUCKETS.some((b) => b.id === qs.dist) ? String(qs.dist) : '';
    type.value = ['road', 'trail'].includes(String(qs.type)) ? String(qs.type) : '';
    // Let the watcher see the restored values first, so restoring the URL
    // does not count as a filter use.
    await nextTick();
    ready.value = true;
  });

  const { triggerEvent } = useAnalytics();
  let qTimer = null;

  watch([q, region, month, dist, type], ([nq, nr, nm, nd, nt], old) => {
    if (!ready.value) return;
    const query = {};
    if (nq.trim()) query.q = nq.trim();
    if (nr) query.region = nr;
    if (nm) query.month = nm;
    if (nd) query.dist = nd;
    if (nt) query.type = nt;
    router.replace({ query });

    const names = ['search', 'region', 'month', 'distance', 'type'];
    [nq, nr, nm, nd, nt].forEach((v, i) => {
      if (v === old[i] || !v) return;
      if (i === 0) {
        clearTimeout(qTimer);
        qTimer = setTimeout(() => {
          if (v.trim().length >= 3) triggerEvent('filter_use', { filter_type: 'search', filter_value: v.trim().slice(0, 100) });
        }, 1500);
      } else {
        triggerEvent('filter_use', { filter_type: names[i], filter_value: v });
      }
    });
  });
</script>
