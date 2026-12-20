<template>
  <!-- Full-bleed map band at the top of a race page: the race's region (or a
       generated terrain for other places) with a short route drawn across it. -->
  <div class="race-band relative h-[220px] md:h-[340px] overflow-hidden border-b border-line" aria-hidden="true">
    <!-- Route first, so the map's contours and peak labels print over it. -->
    <svg
      v-if="sheet"
      :viewBox="viewBox"
      preserveAspectRatio="xMidYMid slice"
      class="absolute inset-0 w-full h-full pointer-events-none z-0"
    >
      <path
        style="stroke: var(--color-ink)"
        :d="route.d"
        fill="none"
        stroke-opacity="0.35"
        stroke-width="1.5"
        stroke-dasharray="2 6"
        stroke-linecap="round"
      />
      <path style="stroke: var(--color-paper)" :d="route.d" fill="none" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" />
      <path
        class="race-band-draw"
        :d="route.d"
        pathLength="1"
        stroke-dasharray="1 1"
        fill="none"
        :style="{ stroke: cancelled ? 'var(--color-grey)' : 'var(--color-flag)' }"
        stroke-width="3.5"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
      <g :transform="`translate(${route.start.x} ${route.start.y})`">
        <rect style="fill: var(--color-ink)" x="-7" y="-7" width="14" height="14" />
      </g>
      <g :transform="`translate(${route.end.x} ${route.end.y})`">
        <rect style="fill: var(--color-ink)" x="-8" y="-8" width="8" height="8" />
        <rect style="fill: var(--color-paper); stroke: var(--color-ink)" x="0" y="-8" width="8" height="8" />
        <rect style="fill: var(--color-paper); stroke: var(--color-ink)" x="-8" y="0" width="8" height="8" />
        <rect style="fill: var(--color-ink)" x="0" y="0" width="8" height="8" />
        <text
          v-if="distance"
          class="hidden md:inline font-mono"
          style="fill: var(--color-ink)"
          x="-14"
          y="-14"
          text-anchor="end"
          font-size="11"
          font-weight="500"
        >
          ΤΕΡΜΑΤΙΣΜΟΣ · {{ distance.toUpperCase() }}
        </text>
      </g>
    </svg>
    <TopoSheet :sheet="sheet" :view-box="viewBox" />
  </div>
</template>

<script setup>
  import { shallowRef, ref, computed, watch, onMounted, onBeforeUnmount } from 'vue';
  import TopoSheet from '@/components/TopoSheet.vue';
  import { buildRaceSheet, hashString } from '~/shared/topoTerrain';
  import { isTrail } from '~/shared/raceType';

  const props = defineProps({
    race: { type: Object, required: true },
    // Longest distance, shown at the finish marker (e.g. "42km").
    distance: { type: String, default: '' },
  });

  const cancelled = computed(() => !!props.race?.Cancelled);

  // Phones get a closer crop, so the contours and labels don't shrink to nothing.
  const narrow = ref(false);
  const viewBox = computed(() => (narrow.value ? '300 250 600 450' : '0 0 1200 900'));

  const route = computed(() => {
    const ph = (hashString(props.race?.Slug || '') % 628) / 100;
    const pts = [];
    for (let x = 60; x <= 1140; x += 8) {
      const y = 450 + 55 * Math.sin(x / 150 + ph) + 20 * Math.sin(x / 47 + ph * 2);
      pts.push([x, Math.round(y * 10) / 10]);
    }
    const last = pts[pts.length - 1];
    return {
      d: `M${pts.map((p) => `${p[0]} ${p[1]}`).join('L')}`,
      start: { x: pts[0][0], y: pts[0][1] },
      end: { x: last[0], y: last[1] },
    };
  });

  // Built in the browser only: deterministic per race, but the contour data is
  // too large to put in the prerendered HTML of every race page.
  const sheet = shallowRef(null);
  const build = () => {
    const r = props.race;
    if (!r) return;
    sheet.value = buildRaceSheet({ slug: r.Slug, title: r.Title, location: r.Location, trail: isTrail(r) });
  };

  let mq = null;
  const onMq = () => {
    narrow.value = mq.matches;
  };
  onMounted(() => {
    mq = window.matchMedia('(max-width: 767px)');
    onMq();
    mq.addEventListener?.('change', onMq);
    build();
  });
  onBeforeUnmount(() => mq?.removeEventListener?.('change', onMq));
  watch(() => props.race?.Slug, build);
</script>

<style scoped>
  .race-band {
    width: 100vw;
    margin-left: calc(50% - 50vw);
  }
  .race-band-draw {
    animation: race-band-draw 1.8s ease-out both;
  }
  @keyframes race-band-draw {
    from {
      stroke-dashoffset: 1;
    }
    to {
      stroke-dashoffset: 0;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .race-band-draw {
      animation: none;
    }
  }
</style>
