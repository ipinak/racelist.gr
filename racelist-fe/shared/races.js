// Shared race helpers: dates, signup links, distance buckets, editions.
import { isTrail } from './raceType.js';
import { regionOf, normalize } from './regions.js';

// --- dates -----------------------------------------------------------------

// Race dates are plain YYYY-MM-DD. Compare them as local calendar days.
const parseDay = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
};

const startOfToday = () => {
  const t = new Date();
  t.setHours(0, 0, 0, 0);
  return t;
};

export const isPast = (race, today = startOfToday()) =>
  parseDay(race.Date) < today;

export const byDate = (a, b) =>
  a.Date < b.Date ? -1 : a.Date > b.Date ? 1 : a.Title.localeCompare(b.Title, 'el');

export const sortByDate = (races) => [...races].sort(byDate);

export const upcomingRaces = (races, today = startOfToday()) =>
  sortByDate(races.filter((r) => !isPast(r, today)));

// --- months ----------------------------------------------------------------

export const MONTH_SLUGS = [
  'ianouarios', 'febrouarios', 'martios', 'aprilios', 'maios', 'iounios',
  'ioulios', 'augoustos', 'septembrios', 'oktobrios', 'noembrios', 'dekembrios',
];
export const MONTH_NAMES = [
  'Ιανουάριος', 'Φεβρουάριος', 'Μάρτιος', 'Απρίλιος', 'Μάιος', 'Ιούνιος',
  'Ιούλιος', 'Αύγουστος', 'Σεπτέμβριος', 'Οκτώβριος', 'Νοέμβριος', 'Δεκέμβριος',
];
// Accusative, for "τον Ιανουάριο", "στον Ιανουάριο".
export const MONTH_ACC = [
  'Ιανουάριο', 'Φεβρουάριο', 'Μάρτιο', 'Απρίλιο', 'Μάιο', 'Ιούνιο',
  'Ιούλιο', 'Αύγουστο', 'Σεπτέμβριο', 'Οκτώβριο', 'Νοέμβριο', 'Δεκέμβριο',
];

// Month calendar pages that exist under pages/agwnes/.
const FIRST_MONTH_PAGE = '2025-02';
const LAST_MONTH_PAGE = '2027-12';

export const monthKey = (race) => race.Date.slice(0, 7);

export const monthPageHref = (year, monthIndex) => {
  const key = `${year}-${String(monthIndex + 1).padStart(2, '0')}`;
  if (key < FIRST_MONTH_PAGE || key > LAST_MONTH_PAGE) return null;
  return `/agwnes/kalentari-agwnwn-${MONTH_SLUGS[monthIndex]}-${year}/`;
};

export const raceMonthPage = (race) => {
  const d = parseDay(race.Date);
  return {
    href: monthPageHref(d.getFullYear(), d.getMonth()),
    label: MONTH_ACC[d.getMonth()],
  };
};

// --- signup links ----------------------------------------------------------

export const withUtm = (url) => {
  if (!url) return url;
  const [base, hash] = url.split('#');
  const sep = base.includes('?') ? '&' : '?';
  return `${base}${sep}utm_source=racelist.gr${hash !== undefined ? `#${hash}` : ''}`;
};

// --- distances -------------------------------------------------------------

export const distanceKm = (text) => {
  const s = normalize(text);
  if (s.includes('ημιμαραθων') || s.includes('half')) return 21.1;
  if (s.includes('μαραθων') || s.includes('marathon')) return 42.195;
  const m = s.match(/(\d+(?:[.,]\d+)?)\s*(km|χλμ|k|m|μ)?/);
  if (!m) return null;
  const n = parseFloat(m[1].replace(',', '.'));
  const unit = m[2];
  if (unit === 'm' || unit === 'μ') return n / 1000;
  if (!unit && n > 300) return n / 1000;
  return n;
};

export const DISTANCE_BUCKETS = [
  { id: '5', label: 'έως 5K', test: (km) => km <= 6 },
  { id: '10', label: '10K', test: (km) => km > 6 && km <= 15 },
  { id: '21', label: 'Ημιμαραθώνιος', test: (km) => km > 15 && km <= 25 },
  { id: '42', label: 'Μαραθώνιος', test: (km) => km > 25 && km <= 43 },
  { id: 'ultra', label: 'Ultra', test: (km) => km > 43 },
];

export const raceDistancesKm = (race) =>
  (race.Distances || []).map(distanceKm).filter((km) => km != null && km > 0);

export const matchesDistance = (race, bucketId) => {
  const bucket = DISTANCE_BUCKETS.find((b) => b.id === bucketId);
  if (!bucket) return true;
  const kms = raceDistancesKm(race);
  if (bucketId === 'ultra' && /backyard|ultra|last man/i.test(`${race.Title} ${race.Distances?.join(' ')}`))
    return true;
  return kms.some(bucket.test);
};

// --- filters ---------------------------------------------------------------

export const raceType = (race) => (isTrail(race) ? 'trail' : 'road');

export const raceRegion = (race) => regionOf(race.Location);

// --- editions --------------------------------------------------------------

// "Kalikantzaros Trail 2027" and "Kalikantzaros Trail 2026" are the same
// event. Strip years and Greek ordinals ("9ος", "2οι") to get a series key.
// (\b does not work on Greek letters, so filter whole tokens instead.)
const YEAR = /^(19|20)\d{2}$/;
const ORDINAL = /^\d+(ος|ης|η|ο|οι|ες|α|st|nd|rd|th)$/;
export const seriesKey = (race) =>
  normalize(race.Title)
    .split(/[^\p{L}\p{N}]+/u)
    .filter((t) => t && !YEAR.test(t) && !ORDINAL.test(t))
    .join(' ');

export const nextEdition = (race, races) => {
  const key = seriesKey(race);
  if (!key) return null;
  return (
    sortByDate(races).find(
      (r) => r.ID !== race.ID && r.Date > race.Date && seriesKey(r) === key,
    ) ?? null
  );
};

// --- add to calendar -------------------------------------------------------

const icsDate = (iso) => iso.replaceAll('-', '');
const nextDay = (iso) => {
  const d = parseDay(iso);
  d.setDate(d.getDate() + 1);
  return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
};
const icsEscape = (s) => (s || '').replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\n/g, '\\n');

export const raceUrl = (race) => `https://racelist.gr/agwnas/${race.Slug}`;

export const googleCalendarUrl = (race) => {
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: race.Title,
    dates: `${icsDate(race.Date)}/${nextDay(race.Date)}`,
    location: race.Location,
    details: `${(race.Distances || []).join(', ')}\n${raceUrl(race)}`,
  });
  return `https://calendar.google.com/calendar/render?${params}`;
};

export const icsContent = (race) =>
  [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//racelist.gr//races//EL',
    'BEGIN:VEVENT',
    `UID:race-${race.ID}@racelist.gr`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').split('.')[0]}Z`,
    `DTSTART;VALUE=DATE:${icsDate(race.Date)}`,
    `DTEND;VALUE=DATE:${nextDay(race.Date)}`,
    `SUMMARY:${icsEscape(race.Title)}`,
    `LOCATION:${icsEscape(race.Location)}`,
    `DESCRIPTION:${icsEscape(`${(race.Distances || []).join(', ')}\n${raceUrl(race)}`)}`,
    `URL:${raceUrl(race)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
