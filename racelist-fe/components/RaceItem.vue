<template>
  <li
    class="grid grid-cols-1 sm:grid-cols-[130px_1fr_100px] items-center gap-2 sm:gap-5 py-5 border-b border-line"
  >
    <div class="font-mono">
      <div class="text-xs text-grey">{{ format(race.Date) }}</div>
      <div class="text-[11px] text-blue uppercase tracking-wide">
        {{ dayOfWeek(race.Date) }}
      </div>
    </div>

    <div>
      <NuxtLink
        :to="`/agwnas/${race.Slug}`"
        class="text-base sm:text-[17px] font-display font-semibold hover:text-blue-deep transition-colors"
        :class="race.Cancelled ? 'text-grey line-through' : 'text-ink'"
      >
        {{ race.Title }}
      </NuxtLink>
      <span
        v-if="race.Cancelled"
        class="ml-2 align-middle text-[11px] font-semibold px-2 py-0.5 rounded-full bg-cancel/15 text-cancel whitespace-nowrap"
      >
        Ακυρώθηκε
      </span>
      <div class="text-sm text-grey mt-0.5">{{ race.Location }}</div>
      <div v-if="race.Distances?.length" class="text-sm text-grey mt-0.5">
        <span class="font-medium text-ink">Αποστάσεις:</span>
        {{ race.Distances.join(', ') }}
      </div>
      <div v-if="past && !race.Cancelled" class="mt-1">
        <span
          class="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-paper-dim text-grey whitespace-nowrap"
        >
          Ολοκληρώθηκε
        </span>
      </div>
      <div v-else-if="race.SignupLink && !race.Cancelled" class="mt-1">
        <a
          :href="withUtm(race.SignupLink)"
          class="text-sm text-blue hover:text-blue-deep transition-colors"
          target="_blank"
          @click="trackRegistration"
        >
          Εγγραφή →
        </a>
      </div>
      <Countdown v-if="!race.Cancelled && !past" :date="race.Date" />
    </div>

    <div class="hidden sm:flex justify-end">
      <span
        class="text-[11px] font-semibold px-3 py-1.5 rounded-full text-center whitespace-nowrap"
        :class="
          trail
            ? 'bg-flag/20 text-trail'
            : 'bg-blue/15 text-blue-deep'
        "
      >
        {{ trail ? 'Ορεινός' : 'Οδικός' }}
      </span>
    </div>
  </li>
</template>

<script setup>
  import { computed } from 'vue';
  import { formatDate } from '~/shared/formatters';
  import { isTrail } from '~/shared/raceType';
  import { isPast, withUtm } from '~/shared/races';
  import { raceEventParams } from '~/shared/analytics';
  import { useAnalytics } from '~/composables/useAnalytics';

  const props = defineProps({
    race: {
      type: Object,
      default: () => ({}),
    },
  });

  const format = formatDate;
  const trail = computed(() => isTrail(props.race));
  const past = computed(() => isPast(props.race));

  const { triggerEvent } = useAnalytics();
  const trackRegistration = () =>
    triggerEvent('registration_click', {
      ...raceEventParams(props.race),
      placement: 'race_list',
    });

  const dayOfWeek = (dateString) =>
    new Date(dateString).toLocaleDateString('el-GR', { weekday: 'long' });
</script>
