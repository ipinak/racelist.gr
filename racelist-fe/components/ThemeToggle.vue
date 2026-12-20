<template>
  <!-- The preference is only known in the browser (prerendered HTML can't
       know it), so render the button client-side to avoid a hydration
       mismatch. The placeholder keeps the header from shifting. -->
  <ClientOnly>
    <button
      type="button"
      class="theme-toggle"
      :aria-pressed="isDark"
      :title="isDark ? 'Φωτεινό θέμα' : 'Σκοτεινό θέμα'"
      @click="toggle"
    >
      <!-- Moon when light (switch to dark), sun when dark (switch to light). -->
      <svg
        v-if="isDark"
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
      </svg>
      <svg
        v-else
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
      </svg>
      <span class="sr-only">Σκοτεινό θέμα</span>
    </button>
    <template #fallback>
      <span class="theme-toggle" aria-hidden="true" />
    </template>
  </ClientOnly>
</template>

<script setup>
  // @nuxtjs/color-mode (via @nuxt/ui): `value` is the applied mode,
  // `preference` is what's stored ('system' until the visitor clicks).
  const colorMode = useColorMode();
  const isDark = computed(() => colorMode.value === 'dark');
  const toggle = () => {
    colorMode.preference = isDark.value ? 'light' : 'dark';
  };
</script>
