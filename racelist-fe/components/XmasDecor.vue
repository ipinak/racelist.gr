<template>
  <!-- Rendered always; only visible when html.theme-xmas is set (see main.css). -->
  <div class="xmas-decor" aria-hidden="true">
    <div class="xmas-stripe xmas-stripe--top" />
    <div ref="layer" class="snow-layer" />
    <canvas ref="sky" class="snow-sky" />
  </div>
</template>

<script setup>
  import { usePreferredReducedMotion } from '@vueuse/core';

  const layer = ref(null);
  const sky = ref(null);

  const { enabled, sync } = useXmasTheme();
  onMounted(sync);

  const route = useRoute();
  const motion = usePreferredReducedMotion();
  // Turbo Run is a full-page game with its own touch controls.
  const isGame = computed(() => /^\/turbo-run\/?$/.test(route.path));
  const active = computed(
    () => enabled.value && motion.value !== 'reduce' && !isGame.value,
  );

  useSnow({ layer, sky, active });
</script>
