<template>
  <!-- Full-bleed: break out of the layout's container so the map sheets span the window. -->
  <div class="topo-page relative -mt-6 -mb-6">
    <TopoRoute :sheets="sheets" />

    <!-- SHEET 1 · HERO -->
    <section data-sheet="0" class="relative pt-8 md:pt-12 pb-8 md:pb-12">
      <TopoSheet :sheet="sheets[0]" :number="1" />
      <div class="topo-wrap">
        <div data-snow class="max-w-[720px] bg-paper/85 border border-line p-5 md:p-7">
          <div
            v-if="upcoming.length"
            class="font-mono text-xs tracking-[2px] uppercase text-blue mb-3 flex items-center gap-2.5"
          >
            <span class="w-6 h-px bg-blue inline-block" />
            {{ upcoming.length }} ΕΠΕΡΧΟΜΕΝΟΙ ΑΓΩΝΕΣ
          </div>
          <h1
            class="font-display font-semibold text-3xl md:text-[46px] leading-[1.08] tracking-[-1px] mb-3"
          >
            Όλοι οι αγώνες δρόμου και βουνού.
            <span class="text-blue italic font-medium">Βρες</span>
            τον επόμενό σου.
          </h1>
          <p class="text-base text-grey max-w-lg leading-relaxed mb-5">
            Ημερολόγιο αγώνων σε όλη την Ελλάδα, με φίλτρα ανά περιοχή,
            απόσταση και τύπο, και εργαλεία προπόνησης.
          </p>
          <div class="flex flex-wrap gap-4">
            <NuxtLink
              to="/agwnes"
              data-snow="60"
              class="bg-blue-deep text-paper px-7 py-3.5 rounded-full text-sm font-semibold inline-flex items-center gap-2 hover:bg-ink transition-colors"
            >
              Βρες αγώνα →
            </NuxtLink>
            <NuxtLink
              to="/tools-for-runners"
              data-snow="60"
              class="border-[1.5px] border-blue-deep text-blue-deep px-7 py-3.5 rounded-full text-sm font-semibold hover:bg-paper-dim transition-colors"
            >
              Εργαλεία δρομέα
            </NuxtLink>
          </div>
        </div>
        <div class="mt-3 flex flex-wrap items-center gap-x-6 gap-y-3">
          <button
            type="button"
            class="min-h-11 inline-flex items-center gap-2 rounded-full border border-line bg-paper/85 px-4 font-mono text-[11px] tracking-[1px] text-blue-deep hover:border-blue-deep transition-colors cursor-pointer"
            @click="reshuffle"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M3 12a9 9 0 0 1 15.5-6.2L21 8" /><path d="M21 3v5h-5" />
              <path d="M21 12a9 9 0 0 1-15.5 6.2L3 16" /><path d="M3 21v-5h5" />
            </svg>
            ΝΕΟΙ ΧΑΡΤΕΣ
          </button>
        </div>
      </div>
    </section>

    <!-- SHEET 2 · RACES -->
    <section data-sheet="1" class="relative pt-4 pb-16 md:pb-24">
      <TopoSheet :sheet="sheets[1]" :number="2" />
      <div class="topo-wrap">
        <div data-snow class="bg-paper/95 border border-line">
          <div class="flex flex-wrap justify-between items-baseline gap-4 px-6 md:px-8 pt-7 pb-5">
            <div>
              <div class="font-mono text-[11px] uppercase tracking-wide text-blue mb-1">
                Ημερολόγιο
              </div>
              <h2 class="font-display font-semibold text-2xl tracking-[-0.5px]">
                Οι επόμενοι αγώνες
              </h2>
            </div>
            <NuxtLink
              to="/agwnes"
              class="font-mono text-xs font-medium text-blue border-blue border-b pb-0.5"
            >
              ΟΛΟΙ ΟΙ ΑΓΩΝΕΣ &amp; ΦΙΛΤΡΑ →
            </NuxtLink>
          </div>
          <div class="px-5 md:px-8 pb-8 border-t border-ink">
            <ul>
              <RaceItem v-for="race in nextRaces" :key="race.ID" :race="race" />
            </ul>
            <div class="mt-6 text-center">
              <NuxtLink
                to="/agwnes"
                data-snow="60"
                class="bg-blue-deep text-paper px-7 py-3.5 rounded-full text-sm font-semibold inline-flex items-center gap-2 hover:bg-ink transition-colors"
              >
                Όλοι οι αγώνες, με φίλτρα περιοχής &amp; απόστασης →
              </NuxtLink>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- SHEET 3 · TURBO RUN -->
    <section data-sheet="2" class="relative py-20 md:py-28 border-t border-line md:min-h-[640px]">
      <TopoSheet :sheet="sheets[2]" :number="3" />
      <div class="topo-wrap">
        <NuxtLink
          to="/turbo-run"
          data-snow
          class="group block rounded-2xl border-[1.5px] border-blue-deep bg-paper-dim/95 no-underline transition-colors hover:bg-paper"
        >
          <div class="flex flex-wrap items-center justify-between gap-6 px-6 md:px-10 py-8 md:py-10">
            <div class="max-w-xl">
              <div class="font-mono text-[11px] uppercase tracking-wide text-blue mb-1">
                Νέο · Παιχνίδι
              </div>
              <div class="font-display font-semibold text-2xl md:text-3xl tracking-[-0.5px] text-ink">
                Turbo Run — <span class="text-blue italic font-medium">τρέξε τη διαδρομή</span>
              </div>
              <p class="mt-3 text-[15px] text-grey leading-relaxed">
                Τρέξε σε 6 διαδρομές — Ζαγόρι, Όλυμπο, Αθήνα, Θεσσαλονίκη, Ιωάννινα,
                Ηράκλειο. Απόφυγε πέτρες, πιάσε νερό & gel, κέρδισε τους αντιπάλους.
              </p>
            </div>
            <span
              data-snow="60"
              class="bg-blue-deep text-paper px-7 py-3.5 rounded-full text-sm font-semibold inline-flex items-center gap-2 group-hover:bg-ink transition-colors"
            >
              Παίξε τώρα →
            </span>
          </div>
        </NuxtLink>
      </div>
    </section>

    <!-- SHEET 4 · TOOLS -->
    <section data-sheet="3" class="relative py-20 md:py-28 border-t border-line md:min-h-[820px]">
      <TopoSheet :sheet="sheets[3]" :number="4" />
      <div class="topo-wrap">
        <div data-snow class="bg-blue-deep/95 text-paper px-6 md:px-10 py-9 md:py-10">
          <div class="flex flex-wrap justify-between items-baseline gap-4 mb-8">
            <div>
              <div class="font-mono text-[11px] uppercase tracking-wide text-sky mb-1">
                Δεδομένα δρομέα
              </div>
              <h2 class="font-display font-semibold text-2xl tracking-[-0.5px] text-paper">
                Εργαλεία προπόνησης
              </h2>
            </div>
            <NuxtLink
              to="/tools-for-runners"
              class="font-mono text-xs font-medium text-flag border-flag border-b pb-0.5"
            >
              ΟΛΑ ΤΑ ΕΡΓΑΛΕΙΑ →
            </NuxtLink>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
            <NuxtLink
              v-for="tool in tools"
              :key="tool.href"
              :to="tool.href"
              class="border-t-2 border-white/25 pt-4 hover:border-flag transition-colors"
            >
              <div class="font-mono text-xs text-flag mb-2.5">{{ tool.code }}</div>
              <div class="text-base sm:text-[17px] font-semibold mb-2">{{ tool.name }}</div>
              <div class="text-[13px] text-paper/75 leading-relaxed">{{ tool.desc }}</div>
            </NuxtLink>
          </div>
        </div>
      </div>
    </section>

    <!-- SHEET 5 · ARTICLES + NEWSLETTER -->
    <section data-sheet="4" class="relative pt-20 md:pt-28 pb-40 md:pb-48 border-t border-line md:min-h-[900px]">
      <TopoSheet :sheet="sheets[4]" :number="5" />
      <div class="topo-wrap flex flex-col gap-10">
        <div data-snow class="bg-paper/95 border border-line">
          <div class="flex flex-wrap justify-between items-baseline gap-4 px-6 md:px-8 pt-7 pb-5">
            <div>
              <div class="font-mono text-[11px] uppercase tracking-wide text-blue mb-1">
                Γνώση
              </div>
              <h2 class="font-display font-semibold text-2xl tracking-[-0.5px]">
                Πρόσφατα άρθρα
              </h2>
            </div>
            <NuxtLink
              to="/arthra"
              class="font-mono text-xs font-medium text-blue border-blue border-b pb-0.5"
            >
              ΟΛΑ ΤΑ ΑΡΘΡΑ →
            </NuxtLink>
          </div>
          <ul class="grid grid-cols-1 lg:grid-cols-3 gap-px bg-line border-t border-line">
            <ArticleComponent
              v-for="(article, i) in latestArticles"
              :key="article.href"
              :article="article"
              :latest="i === 0"
            />
          </ul>
        </div>

        <div data-snow class="bg-paper/95 border border-line px-6 md:px-8 py-8">
          <div class="font-mono text-[11px] uppercase tracking-wide text-trail mb-1.5">
            Σημείο τροφοδοσίας
          </div>
          <h2 class="font-display text-xl font-semibold mb-6">
            Ενημερωθείτε για νέους αγώνες &amp; άρθρα
          </h2>
          <div class="flex justify-center">
            <NewsletterSubmissionForm />
          </div>
          <div class="flex justify-center mt-10 max-w-xl mx-auto">
            <SubmitRaceInfo />
          </div>
        </div>
      </div>
      <div class="absolute inset-x-0 bottom-6">
        <p class="topo-wrap font-mono text-[11px] tracking-[0.5px] text-grey">
          <span class="bg-paper/85 px-2 py-1">ΙΣΟΫΨΕΙΣ ΑΝΑ 100 M · ΕΝΔΕΙΚΤΙΚΟ ΑΝΑΓΛΥΦΟ</span>
        </p>
      </div>
    </section>
  </div>
</template>

<script setup>
  import SubmitRaceInfo from '@/components/SubmitRaceInfo.vue';
  import NewsletterSubmissionForm from '@/components/NewsletterSubmissionForm.vue';
  import RaceItem from '@/components/RaceItem.vue';
  import { upcomingRaces } from '~/shared/races';
  import TopoRoute from '@/components/TopoRoute.vue';
  import TopoSheet from '@/components/TopoSheet.vue';
  import { buildSheets } from '~/shared/topoTerrain';
  import ArticleComponent from '@/components/ArticleComponent.vue';
  import { computed, shallowRef, onMounted } from 'vue';

  // Only upcoming races (as of build) go into the prerender payload, not the
  // whole dataset. The client re-filters by its own "today".
  const { data: soon } = await useAsyncData('home-upcoming', async () => {
    const { default: all } = await import('~/public/min.races.json');
    return upcomingRaces(all);
  });
  const today = useToday();
  const upcoming = computed(() => upcomingRaces(soon.value || [], today.value));
  const nextRaces = computed(() => upcoming.value.slice(0, 10));

  const { articles } = useArticles();
  const latestArticles = articles.slice(0, 3);

  const tools = [
    { code: 'PACE', name: 'Υπολογιστής ρυθμού', desc: 'Στόχευσε τον χρόνο τερματισμού και δες τον ρυθμό ανά χιλιόμετρο.', href: '/pace-calculator' },
    { code: 'H₂O', name: 'Πλάνο ενυδάτωσης', desc: 'Ανάλογα με απόσταση, θερμοκρασία και υψόμετρο διαδρομής.', href: '/hydration-calculator' },
    { code: 'FUEL', name: 'Πλάνο gel αγώνα', desc: 'Πότε και πόσα gel να πάρεις στη διαδρομή σου.', href: '/gel-calculator' },
    { code: 'VO₂', name: 'Τεστ Cooper', desc: 'Εκτίμησε την αερόβια ικανότητά σου σε 12 λεπτά.', href: '/cooper-test' },
    { code: 'TIME', name: 'Πρόβλεψη χρόνου αγώνα', desc: 'Υπολόγισε τον αναμενόμενο χρόνο σου σε νέα απόσταση.', href: '/race-time-predictor' },
    { code: 'SHOE', name: 'Κόστος παπουτσιών', desc: 'Παρακολούθησε το κόστος ανά χιλιόμετρο των παπουτσιών σου.', href: '/shoe-cost-tracker' },
  ];

  useHead({
    link: [{ rel: 'canonical', href: 'https://racelist.gr/' }],
    meta: [{ property: 'og:url', content: 'https://racelist.gr/' }],
  });

  // Terrain is random per visit, so it is built in the browser only: the
  // prerendered HTML stays deterministic and small.
  const sheets = shallowRef([]);
  const reshuffle = () => {
    sheets.value = buildSheets(Math.floor(Math.random() * 1e6));
  };

  onMounted(reshuffle);
</script>

<style scoped>
  .topo-page {
    width: 100vw;
    margin-left: calc(50% - 50vw);
  }
  .topo-wrap {
    position: relative;
    z-index: 3;
    max-width: 1180px;
    margin: 0 auto;
    padding: 0 16px 0 56px;
    box-sizing: border-box;
  }
  @media (min-width: 768px) {
    .topo-wrap {
      padding: 0 32px 0 176px;
    }
  }
</style>
