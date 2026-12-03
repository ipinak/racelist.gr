<template>
  <!-- Rendered always; only visible when html.theme-xmas is set (see main.css). -->
  <div class="xmas-decor" aria-hidden="true">
    <div class="xmas-stripe xmas-stripe--top" />
    <div class="xmas-snow">
      <span
        v-for="(f, i) in flakes"
        :key="i"
        class="xmas-flake"
        :style="f"
      />
    </div>
  </div>
</template>

<script setup>
  // Deterministic positions (same on server and client, no hydration diff).
  const flakes = Array.from({ length: 16 }, (_, i) => {
    const size = 4 + (i % 4) * 2;
    return {
      left: `${(i * 37) % 100}%`,
      width: `${size}px`,
      height: `${size}px`,
      animationDuration: `${8 + (i % 5) * 3}s`,
      animationDelay: `-${i * 0.9}s`,
    };
  });
</script>
