<template>
  <svg
    ref="svgEl"
    :viewBox="`0 0 ${size.w} ${size.h}`"
    class="absolute left-0 top-0 w-full h-full pointer-events-none z-[2]"
    aria-hidden="true"
  >
    <template v-if="route">
      <path
        style="stroke: var(--color-ink)"
        :d="route.d"
        fill="none"
        stroke-opacity="0.35"
        stroke-width="1.5"
        stroke-dasharray="2 6"
        stroke-linecap="round"
      />
      <path
        style="stroke: var(--color-paper)"
        :d="route.d"
        fill="none"
        stroke-width="9"
        stroke-linecap="round"
        stroke-linejoin="round"
        :stroke-dasharray="`${route.length} ${route.length}`"
        :stroke-dashoffset="route.length - progress.done"
      />
      <path
        style="stroke: var(--color-flag)"
        :d="route.d"
        fill="none"
        stroke-width="4"
        stroke-linecap="round"
        stroke-linejoin="round"
        :stroke-dasharray="`${route.length} ${route.length}`"
        :stroke-dashoffset="route.length - progress.done"
      />
      <g v-for="t in route.ticks" :key="t.km" :transform="`translate(${t.x} ${t.y})`">
        <circle
          r="4.5"
          :style="{
            fill: 'var(--color-paper)',
            stroke: t.at <= progress.done ? 'var(--color-ink)' : 'var(--color-grey)',
          }"
          stroke-width="1.5"
        />
        <text
          class="hidden xl:inline font-mono"
          x="-10"
          y="4"
          text-anchor="end"
          font-size="11"
          :style="{ fill: t.at <= progress.done ? 'var(--color-ink)' : 'var(--color-grey)' }"
        >
          {{ t.km }} KM
        </text>
      </g>
      <g :transform="`translate(${route.start.x} ${route.start.y})`">
        <rect style="fill: var(--color-ink)" x="-7" y="-7" width="14" height="14" />
        <text
          style="fill: var(--color-ink)"
          class="hidden xl:inline font-mono"
          x="-14"
          y="4"
          text-anchor="end"
          font-size="11"
          font-weight="500"
        >
          ΑΦΕΤΗΡΙΑ · 0 KM
        </text>
      </g>
      <g :transform="`translate(${route.end.x} ${route.end.y})`">
        <rect style="fill: var(--color-ink)" x="-8" y="-8" width="8" height="8" />
        <rect style="fill: var(--color-paper); stroke: var(--color-ink)" x="0" y="-8" width="8" height="8" />
        <rect style="fill: var(--color-paper); stroke: var(--color-ink)" x="-8" y="0" width="8" height="8" />
        <rect style="fill: var(--color-ink)" x="0" y="0" width="8" height="8" />
        <text
          style="fill: var(--color-ink)"
          class="hidden xl:inline font-mono"
          x="-16"
          y="4"
          text-anchor="end"
          font-size="11"
          font-weight="500"
        >
          ΤΕΡΜΑΤΙΣΜΟΣ · 42.2 KM
        </text>
      </g>
      <g :transform="`translate(${progress.x} ${progress.y})`">
        <circle style="fill: var(--color-flag)" class="topo-pulse" r="8" />
        <circle style="fill: var(--color-flag); stroke: var(--color-paper)" r="8" stroke-width="3" />
      </g>
    </template>
  </svg>

  <div
    v-if="route"
    aria-hidden="true"
    data-snow="14"
    class="hidden sm:flex fixed left-5 bottom-5 z-30 bg-ink text-paper font-mono text-xs tracking-[0.5px] rounded-md overflow-hidden shadow-[0_6px_20px_rgba(15,31,46,0.25)]"
  >
    <div class="px-3.5 py-2.5 border-r border-paper/20">
      <div class="text-[10px] text-sky">KM</div>
      <div class="text-base font-medium">{{ hud.km }}</div>
    </div>
    <div class="px-3.5 py-2.5 border-r border-paper/20">
      <div class="text-[10px] text-sky">ΥΨΟΜΕΤΡΟ</div>
      <div class="text-base font-medium">{{ hud.elevation }}</div>
    </div>
    <div class="px-3.5 py-2.5">
      <div class="text-[10px] text-sky">ΦΥΛΛΟ</div>
      <div class="text-base font-medium">{{ hud.sheet }}</div>
    </div>
  </div>
</template>

<script setup>
  import { ref, computed, onMounted, onBeforeUnmount } from 'vue';
  import { SHEET_W, SHEET_H } from '~/shared/topoTerrain';

  // A marathon-length route that winds down the page's left gutter and draws
  // itself as you scroll. Measures its parent (the page root) and the
  // [data-sheet] sections inside it, whose terrain gives the HUD's elevation.
  const props = defineProps({
    sheets: { type: Array, default: () => [] },
    // Must match the page's content column: max width and left padding.
    maxWidth: { type: Number, default: 1180 },
    gutter: { type: Number, default: 176 },
    mobileGutter: { type: Number, default: 56 },
  });

  const KM = 42.195;
  const svgEl = ref(null);
  const size = ref({ w: 0, h: 0 });
  const target = ref(0);
  const sections = ref([]);

  const r1 = (v) => Math.round(v * 10) / 10;

  const route = computed(() => {
    const { w, h } = size.value;
    if (!w || !h) return null;
    const mobile = w < 768;
    const gx = mobile ? props.mobileGutter / 2 : Math.max(0, (w - props.maxWidth) / 2) + props.gutter / 2;
    const amp = mobile ? 10 : 50;
    const y0 = 120;
    const y1 = h - 150;
    const pts = [];
    for (let y = y0; y <= y1; y += 6) {
      pts.push([r1(gx + amp * (0.72 * Math.sin(y / 230 + 0.6) + 0.28 * Math.sin(y / 61 + 1.3))), y]);
    }
    if (pts.length < 2) return null;
    const cum = [0];
    for (let i = 1; i < pts.length; i++) {
      cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    }
    const length = cum[cum.length - 1];
    const ticks = [];
    for (let km = 5; km < KM; km += 5) {
      const at = (km / KM) * length;
      let i = cum.findIndex((c) => c >= at);
      if (i < 0) i = pts.length - 1;
      ticks.push({ km, at, x: pts[i][0], y: pts[i][1] });
    }
    const last = pts[pts.length - 1];
    return {
      d: `M${pts.map((p) => `${p[0]} ${p[1]}`).join('L')}`,
      pts,
      cum,
      length: r1(length),
      ticks,
      start: { x: pts[0][0], y: pts[0][1] },
      end: { x: last[0], y: last[1] },
    };
  });

  const progress = computed(() => {
    const r = route.value;
    if (!r) return { done: 0, x: 0, y: 0, i: 0 };
    let i = r.pts.findIndex((p) => p[1] >= target.value);
    if (i < 0) i = r.pts.length - 1;
    return { done: r1(r.cum[i]), x: r.pts[i][0], y: r.pts[i][1], i };
  });

  const hud = computed(() => {
    const r = route.value;
    const p = progress.value;
    const km = r ? ((p.done / r.length) * KM).toFixed(1).replace('.', ',') : '0,0';
    let cur = 0;
    sections.value.forEach((s, i) => {
      if (p.y >= s.top) cur = i;
    });
    const sec = sections.value[cur];
    const sheet = props.sheets[cur];
    let elevation = '—';
    if (sec && sheet) {
      // Undo the SVG's "xMidYMid slice" fit to find the terrain under the marker.
      const sc = Math.max(sec.w / SHEET_W, sec.h / SHEET_H);
      const sx = (p.x - (sec.w - SHEET_W * sc) / 2) / sc;
      const sy = (p.y - sec.top - (sec.h - SHEET_H * sc) / 2) / sc;
      elevation = `${Math.max(0, Math.round(sheet.elevation(sx, sy))).toLocaleString('el-GR')} m`;
    }
    return { km, elevation, sheet: sheet ? sheet.name : '' };
  });

  let raf = 0;
  let mq = null;
  let ro = null;

  function measure() {
    raf = 0;
    const root = svgEl.value?.parentElement;
    if (!root) return;
    const rect = root.getBoundingClientRect();
    size.value = { w: Math.round(rect.width), h: Math.round(root.offsetHeight) };
    sections.value = Array.from(root.querySelectorAll('[data-sheet]')).map((s) => {
      const b = s.getBoundingClientRect();
      return { top: b.top - rect.top, h: b.height, w: b.width };
    });
    // Reduced motion: show the whole route, no scroll-driven drawing.
    target.value = mq?.matches ? Infinity : Math.round(-rect.top + window.innerHeight * 0.6);
  }

  function schedule() {
    if (!raf) raf = requestAnimationFrame(measure);
  }

  onMounted(() => {
    mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    mq.addEventListener?.('change', schedule);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    ro = new ResizeObserver(schedule);
    if (svgEl.value?.parentElement) ro.observe(svgEl.value.parentElement);
    measure();
  });

  onBeforeUnmount(() => {
    mq?.removeEventListener?.('change', schedule);
    window.removeEventListener('scroll', schedule);
    window.removeEventListener('resize', schedule);
    ro?.disconnect();
    if (raf) cancelAnimationFrame(raf);
  });
</script>

<style scoped>
  .topo-pulse {
    animation: topo-pulse 1.8s ease-out infinite;
    transform-origin: center;
    transform-box: fill-box;
  }
  @keyframes topo-pulse {
    from {
      opacity: 0.55;
      transform: scale(1);
    }
    to {
      opacity: 0;
      transform: scale(3.2);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .topo-pulse {
      animation: none;
      opacity: 0;
    }
  }
</style>
