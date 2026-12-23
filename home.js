/* Home page: the search form. */
const trip = readTrip();
$('#skyline').innerHTML = drawSkyline();

/* Destination with suggestions */
const q = $('#q'), list = $('#suggestions'), rating = $('#rating');
let picked = -1;
q.value = trip.q;
rating.value = String(trip.rating);
function suggest() {
  const text = q.value.trim().toLowerCase();
  const has = s => s.toLowerCase().includes(text);
  const cities = PLACES.filter(p => has(`${p.city}, ${p.country}`) || p.alsoCalled.some(has)).map(p => ({ name: `${p.city}, ${p.country}`, kind: 'pin', note: plural(p.count, 'hotel') }));
  const areas = AREAS.filter(a => has(a.name)).map(a => ({ name: a.name, kind: 'pin', note: plural(a.count, 'hotel') }));
  const hotels = text ? HOTELS.filter(h => has(h.name)).map(h => ({ name: h.name, kind: 'building', note: h.area.split(',')[0] })) : [];
  const found = [...cities, ...areas.slice(0, 4), ...hotels].slice(0, 8);
  picked = -1;
  q.removeAttribute('aria-activedescendant');
  list.innerHTML = found.map((s, i) => `<li role="option" id="s${i}" aria-selected="false" data-name="${escapeHTML(s.name)}">${icon(s.kind)}<span>${escapeHTML(s.name)}</span><small>${escapeHTML(s.note)}</small></li>`).join('');
  showList(found.length > 0);
}
function showList(on) { list.hidden = !on; q.setAttribute('aria-expanded', on); }
function choose(li) { q.value = li.dataset.name; showList(false); }
q.addEventListener('focus', () => { closePanel(); suggest(); });
q.addEventListener('input', suggest);
q.addEventListener('blur', () => showList(false));
q.addEventListener('keydown', e => {
  const items = [...list.children];
  if (e.key === 'Escape') showList(false);
  if (e.key === 'Enter' && !list.hidden && picked >= 0) { e.preventDefault(); choose(items[picked]); }
  if (!['ArrowDown', 'ArrowUp'].includes(e.key) || !items.length) return;
  e.preventDefault();
  if (list.hidden) return suggest();
  picked = (picked + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
  items.forEach((li, i) => li.setAttribute('aria-selected', i === picked));
  items[picked].scrollIntoView({ block: 'nearest' });
  q.setAttribute('aria-activedescendant', 's' + picked);
});
list.addEventListener('pointerdown', e => { const li = e.target.closest('li'); if (li) { e.preventDefault(); choose(li); } });

/* Search uses only location and minimum hotel star rating. */
q.insertAdjacentHTML('afterend', icon('search'));

$('form').addEventListener('submit', e => {
  e.preventDefault();
  trip.q = q.value.trim();
  trip.rating = Number(rating.value) || 0;
  location.href = 'hotels.html' + tripQuery(trip);
});

showPriceNote({ ai: AI_CONNECTED, failed: false });
