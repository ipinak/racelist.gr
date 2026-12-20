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
        <path style="stroke: var(--color-blue)" :d="sheet.hatch" stroke-opacity="0.13" stroke-width="1" fill="none" />
        <path style="stroke: var(--color-blue)" :d="sheet.grid" stroke-opacity="0.16" stroke-width="0.6" fill="none" />
        <path style="stroke: var(--color-blue)" :d="sheet.depth" stroke-opacity="0.3" stroke-width="0.6" fill="none" />
        <path style="stroke: var(--color-blue)" :d="sheet.coast" stroke-opacity="0.6" stroke-width="1.4" fill="none" />
        <path style="stroke: var(--color-trail)" :d="sheet.minor" stroke-opacity="0.3" stroke-width="0.6" fill="none" />
        <path style="stroke: var(--color-trail)" :d="sheet.index" stroke-opacity="0.55" stroke-width="1.15" fill="none" />
        <path
          style="stroke: var(--color-grey)"
          :d="sheet.trails"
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
          <circle style="fill: var(--color-ink)" r="1.8" />
          <text style="fill: var(--color-grey)" x="5" y="3.5" font-size="9">{{ p.height }}</text>
        </g>
        <g
          v-for="p in sheet.peaks"
          :key="p.name"
          :transform="`translate(${p.x} ${p.y})`"
          class="font-mono"
        >
          <path style="fill: var(--color-ink)" d="M0 -8 L7 5 L-7 5 Z" />
          <circle style="fill: var(--color-paper)" r="1.4" cy="1" />
          <text v-if="p.name" style="fill: var(--color-ink)" x="11" y="-1" font-size="10.5" font-weight="500">
            {{ p.name }}
          </text>
          <text v-if="p.height" style="fill: var(--color-trail)" x="11" y="11" font-size="10">{{ p.height }}</text>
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
