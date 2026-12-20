<template>
  <div class="absolute inset-0 z-0 pointer-events-none" aria-hidden="true">
    <Transition name="topo-fade">
      <svg
        v-if="sheet"
        :key="sheet.minor.length"
        :viewBox="viewBox"
        preserveAspectRatio="xMidYMid slice"
        class="absolute inset-0 w-full h-full"
      >
        <path :d="sheet.hatch" stroke="#1f5fa8" stroke-opacity="0.13" stroke-width="1" fill="none" />
        <path :d="sheet.grid" stroke="#1f5fa8" stroke-opacity="0.16" stroke-width="0.6" fill="none" />
        <path :d="sheet.depth" stroke="#1f5fa8" stroke-opacity="0.3" stroke-width="0.6" fill="none" />
        <path :d="sheet.coast" stroke="#1f5fa8" stroke-opacity="0.6" stroke-width="1.4" fill="none" />
        <path :d="sheet.minor" stroke="#8a5a16" stroke-opacity="0.3" stroke-width="0.6" fill="none" />
        <path :d="sheet.index" stroke="#8a5a16" stroke-opacity="0.55" stroke-width="1.15" fill="none" />
        <path
          :d="sheet.trails"
          stroke="#5c6570"
          stroke-opacity="0.7"
          stroke-width="0.9"
          stroke-dasharray="5 3"
          fill="none"
        />
        <g
          v-for="(p, i) in sheet.spots"
          :key="`s${i}`"
          :transform="`translate(${p.x} ${p.y})`"
          class="font-mono"
        >
          <circle r="1.8" fill="#0f1f2e" />
          <text x="5" y="3.5" font-size="9" fill="#5c6570">{{ p.height }}</text>
        </g>
        <g
          v-for="p in sheet.peaks"
          :key="p.name"
          :transform="`translate(${p.x} ${p.y})`"
          class="font-mono"
        >
          <path d="M0 -8 L7 5 L-7 5 Z" fill="#0f1f2e" />
          <circle r="1.4" cy="1" fill="#f3f5f8" />
          <text v-if="p.name" x="11" y="-1" font-size="10.5" font-weight="500" fill="#0f1f2e">
            {{ p.name }}
          </text>
          <text v-if="p.height" x="11" y="11" font-size="10" fill="#8a5a16">{{ p.height }}</text>
        </g>
      </svg>
    </Transition>
    <div
      v-if="sheet"
      class="hidden md:block absolute bottom-5 right-6 z-[3] font-mono text-[11px] tracking-[1px] text-blue-deep bg-paper/90 border border-line px-2.5 py-1.5"
    >
      ΦΥΛΛΟ<template v-if="number"> {{ String(number).padStart(2, '0') }}</template>
      · {{ sheet.name }} — {{ sheet.area }}
    </div>
  </div>
</template>

<script setup>
  defineProps({
    sheet: { type: Object, default: null },
    number: { type: Number, default: 0 },
    viewBox: { type: String, default: '0 0 1200 900' },
  });
</script>

<style scoped>
  .topo-fade-enter-active,
  .topo-fade-leave-active {
    transition: opacity 0.6s ease;
  }
  .topo-fade-enter-from,
  .topo-fade-leave-to {
    opacity: 0;
  }
  @media (prefers-reduced-motion: reduce) {
    .topo-fade-enter-active,
    .topo-fade-leave-active {
      transition: none;
    }
  }
</style>
