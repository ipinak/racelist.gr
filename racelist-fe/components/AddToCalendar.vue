<template>
  <div class="flex flex-wrap items-center justify-center gap-2 text-sm">
    <span class="text-grey">Πρόσθεσε στο ημερολόγιο:</span>
    <a
      :href="googleCalendarUrl(race)"
      target="_blank"
      rel="noopener"
      class="inline-flex items-center rounded-full border border-line px-3 py-1.5 text-blue-deep hover:border-blue-deep transition-colors"
      @click="track('google')"
    >
      Google
    </a>
    <button
      type="button"
      class="inline-flex items-center rounded-full border border-line px-3 py-1.5 text-blue-deep hover:border-blue-deep transition-colors cursor-pointer"
      @click="downloadIcs"
    >
      Apple / Outlook (.ics)
    </button>
  </div>
</template>

<script setup>
  import { googleCalendarUrl, icsContent } from '~/shared/races';
  import { raceEventParams } from '~/shared/analytics';
  import { useAnalytics } from '~/composables/useAnalytics';
  import { useConsent } from '~/composables/useConsent';

  const props = defineProps({
    race: { type: Object, required: true },
  });

  const { triggerEvent } = useAnalytics();
  const { choice } = useConsent();
  // Only when the visitor accepted analytics cookies. Without this check,
  // Consent Mode would still send a cookieless ping when consent is denied.
  const track = (target) => {
    if (!choice.value?.analytics) return;
    triggerEvent('add_to_calendar', { ...raceEventParams(props.race), target });
  };

  const downloadIcs = () => {
    const blob = new Blob([icsContent(props.race)], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${props.race.Slug.replace(/\/$/, '')}.ics`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    track('ics');
  };
</script>
