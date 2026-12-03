<template>
  <button
    type="button"
    class="xmas-toggle"
    :aria-pressed="enabled"
    :title="enabled ? 'Απενεργοποίηση χριστουγεννιάτικου θέματος' : 'Ενεργοποίηση χριστουγεννιάτικου θέματος'"
    @click="toggle"
  >
    <svg width="18" height="20" viewBox="0 0 26 30" aria-hidden="true">
      <path
        d="M13 1 L24 18 H18 L25 28 H1 L8 18 H2 Z"
        :fill="enabled ? '#2E8B57' : 'none'"
        stroke="currentColor"
        stroke-width="2"
      />
      <circle cx="13" cy="2" r="2.5" :fill="enabled ? '#F2C14E' : 'currentColor'" />
    </svg>
    <span class="sr-only">Χριστουγεννιάτικο θέμα</span>
  </button>
</template>

<script setup>
  const { enabled, sync, toggle } = useXmasTheme();
  onMounted(sync);
</script>
