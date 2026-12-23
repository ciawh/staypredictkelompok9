/* Shared helpers: dates, money, and the trip kept in the page address. */
const pad = n => String(n).padStart(2, '0');
const toISO = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseISO = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (iso, n) => { const d = parseISO(iso); d.setDate(d.getDate() + n); return toISO(d); };
const todayISO = () => toISO(new Date());
const nightsBetween = (a, b) => Math.round((parseISO(b) - parseISO(a)) / 864e5);
const formatDate = (iso, year = true) => parseISO(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', ...(year && { year: 'numeric' }) });
const rupiah = n => 'Rp ' + Math.round(n).toLocaleString('id-ID');
const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;
const escapeHTML = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = (sel, root = document) => root.querySelector(sel);

const PRICE_MIN = 0, PRICE_MAX = 4000000, PRICE_STEP = 50000;
const MAX_NIGHTS = 30;

function defaultDates() { // the next Friday to Sunday that is at least a week away
  let d = addDays(todayISO(), 7);
  while (parseISO(d).getDay() !== 5) d = addDays(d, 1);
  return { in: d, out: addDays(d, 2) };
}

/* The trip lives in the address bar, so Back, refresh and shared links all work. */
function readTrip() {
  const p = new URLSearchParams(location.search);
  const dates = defaultDates();
  const rating = Number(p.get('rating'));
  return {
    q: (p.get('q') || '').trim(),
    rating: Number.isFinite(rating) ? Math.min(5, Math.max(0, rating)) : 0,
    ...dates,
    adults: 2, children: 0, rooms: 1,
    min: PRICE_MIN, max: PRICE_MAX
  };
}
function tripQuery(trip, extra = {}) {
  const p = new URLSearchParams();
  const values = { q: trip.q || '', rating: trip.rating || 0, ...extra };
  for (const [k, v] of Object.entries(values)) if (v !== '' && v != null) p.set(k, v);
  return '?' + p;
}
const datesLabel = t => `${formatDate(t.in, t.in.slice(0, 4) !== t.out.slice(0, 4))} – ${formatDate(t.out)} (${plural(nightsBetween(t.in, t.out), 'night')})`;
const guestsLabel = t => plural(t.adults, 'adult') + (t.children ? ` and ${plural(t.children, 'child', 'children')}` : '');

/* Guest rating out of 10, also drawn as five stars that fill to match. */
function starsHTML(h) {
  if (!h.stars) return '<span class="fine">No star classification</span>';
  const five = icon('star').repeat(5);
  return `<span class="stars" role="img" aria-label="Hotel class ${h.stars} out of 5"><span>${five}</span><span class="fill" style="width:${h.stars * 20}%">${five}</span></span>`;
}
const RATING_WORDS = { istimewa: 'Exceptional', mengesankan: 'Impressive', memuaskan: 'Satisfying', mengecewakan: 'Disappointing' };
const ratingWord = h => RATING_WORDS[h.ratingWord.toLowerCase()] || h.ratingWord;

/* One picture of a hotel: a real photo if the dataset has one, otherwise a drawing. */
const SHOTS = ['exterior', 'room', 'dining', 'bathroom'];
const SHOT_NAMES = { exterior: 'hotel building', room: 'guest room', dining: 'breakfast table', bathroom: 'bathroom' };
const pictureCount = h => h.photos.length || SHOTS.length;
const pictureName = (h, i) => h.photos.length ? `Photo ${i + 1}` : `Illustration of a ${SHOT_NAMES[SHOTS[i]]}`;
function pictureHTML(h, i) {
  return h.photos.length ? `<img src="${escapeHTML(h.photos[i])}" alt="" loading="lazy">` : drawScene(SHOTS[i], h);
}
