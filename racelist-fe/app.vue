<template>
  <div class="relative min-h-screen flex flex-col bg-paper text-ink font-sans">
    <XmasDecor />
    <HouseAd placement="sitewide" />
    <Header />
    <main class="flex-1 container mx-auto px-4 py-6">
      <NuxtPage />
      <HouseAd
        v-if="isArticle"
        placement="article"
        class="max-w-4xl mx-auto mt-10"
      />
    </main>
    <Footer />
    <ConsentBanner />
    <div class="xmas-stripe xmas-stripe--bottom" aria-hidden="true" />
  </div>
</template>

<script setup>
  import Header from '@/components/Header.vue';
  import Footer from '@/components/Footer.vue';
  import HouseAd from '@/components/HouseAd.vue';
  import ConsentBanner from '@/components/ConsentBanner.vue';
  import XmasDecor from '@/components/XmasDecor.vue';
  import { XMAS_BOOT_SCRIPT } from '@/composables/useXmasTheme';

  // Apply the seasonal theme class before first paint (no flash).
  useHead({ script: [{ innerHTML: XMAS_BOOT_SCRIPT, tagPosition: 'head' }] });

  const route = useRoute();
  const isArticle = computed(() => /^\/arthra\/.+/.test(route.path));
</script>
