<template>
  <div class="w-full overflow-hidden leading-none">
    <div
      class="max-w-[1180px] mx-auto px-4 md:px-8 flex justify-between font-mono text-[11px] text-grey mb-1.5"
    >
      <span>0m</span>
      <span class="hidden sm:inline">ΖΑΓΟΡΙ · 54K TRAIL</span>
      <span class="hidden sm:inline">ΑΘΗΝΑ · 42K ΟΔΙΚΟΣ</span>
      <span class="hidden sm:inline">ΡΕΘΥΜΝΟ · 21K</span>
      <span>1,240m</span>
    </div>
    <svg
      viewBox="0 0 1200 120"
      width="100%"
      height="120"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <polyline
        style="stroke: var(--color-blue)"
        points="0,100 80,95 150,60 220,40 300,70 380,55 460,20 540,45 620,85 700,90 780,60 860,30 940,50 1020,75 1100,65 1200,95"
        fill="none"
        stroke-width="3"
      />
      <polygon
        style="fill: var(--color-blue)"
        points="0,100 80,95 150,60 220,40 300,70 380,55 460,20 540,45 620,85 700,90 780,60 860,30 940,50 1020,75 1100,65 1200,95 1200,120 0,120"
        opacity="0.12"
      />
      <circle style="fill: var(--color-flag)" cx="460" cy="20" r="5" />
      <circle style="fill: var(--color-sky)" cx="860" cy="30" r="5" />
    </svg>
  </div>
</template>
