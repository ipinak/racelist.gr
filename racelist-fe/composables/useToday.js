// "Today" as a Date at local midnight.
// Pages are prerendered, so during SSR this is the build day. The value is
// carried in the payload (useState) so hydration matches, then corrected to
// the visitor's real day once mounted. Past/upcoming checks stay right on a
// page that was built days ago.
const midnight = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};

export const useToday = () => {
  const ts = useState('today', midnight);
  onMounted(() => {
    ts.value = midnight();
  });
  return computed(() => new Date(ts.value));
};
