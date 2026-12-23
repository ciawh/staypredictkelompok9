/* Hotel page: pictures, cost of the stay and the four tabs. */
const trip = readTrip();
const wanted = new URLSearchParams(location.search).get('hotel');
const hotel = HOTELS.find(h => h.id === wanted) || HOTELS[0];
if (hotel.id !== wanted) location.replace('hotels.html' + tripQuery(trip)); // unknown hotel: back to the list
const TABS = ['about', 'rooms', 'features', 'reviews'];
let tab = TABS.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'about';

document.title = `${hotel.name} | StayPredict`;
$('#name').textContent = hotel.name;
const place = placeOf(hotel), versus = compare(hotel), guide = place.areas[areaName(hotel)];
$('#brief').textContent = `${briefOf(hotel)}. ${guide ? guide.about : ''}`;
$('#back').innerHTML = icon('back') + 'All hotels';

/* Gallery */
let shot = 0;
$('#drawn').hidden = hotel.photos.length > 0;
const count = pictureCount(hotel);
$('#next').innerHTML = icon('chevron');
$('#thumbs').innerHTML = Array.from({ length: count }, (_, i) => `<button type="button" data-shot="${i}" aria-label="Show picture: ${pictureName(hotel, i)}">${pictureHTML(hotel, i)}</button>`).join('');
function showShot(i, scroll = true) {
  shot = (i + count) % count;
  $('#stage').innerHTML = `<div role="img" aria-label="${escapeHTML(hotel.name)}: ${pictureName(hotel, shot)}">${pictureHTML(hotel, shot)}</div>`;
  const strip = $('#thumbs');
  [...strip.children].forEach((b, n) => b.setAttribute('aria-current', n === shot));
  if (scroll) strip.scrollTo({ left: strip.children[shot].offsetLeft - 7, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}
$('#thumbs').addEventListener('click', e => { const b = e.target.closest('[data-shot]'); if (b) showShot(+b.dataset.shot); });
$('#next').addEventListener('click', () => showShot(shot + 1));
showShot(0, false);

/* Price and stay */
let latest = 0;
const signed = c => (c > 0 ? '+' : '−') + Math.round(Math.abs(c) * 100) + '%';
let whyOpen = true, nightly = hotel.price;
async function drawStay() {
  const turn = ++latest;
  $('#dates-value').textContent = datesLabel(trip);
  $('#guests-value').textContent = `${guestsLabel(trip)}, ${plural(trip.rooms, 'room')}`;
  $('#back').href = 'hotels.html' + tripQuery(trip);
  $('#home-link').href = 'index.html' + tripQuery(trip);
  const result = await getPrices([hotel], trip);
  if (turn !== latest) return; // the dates changed again while waiting
  showPriceNote(result);
  const [perNight] = result.prices, c = costOfStay(perNight, trip);
  const extra = (name, percent, amount) => `<div><dt>${name}${percent === null ? '' : ` (${percent}%)`}</dt><dd>${amount === null ? 'Not included' : rupiah(amount)}</dd></div>`;
  $('#price').innerHTML = `<dl>
      <div><dt>${result.ai ? 'Predicted' : 'Estimated'} Room Rate × ${plural(c.nights, 'Night')}</dt><dd>${rupiah(c.stay)}</dd></div>
      <div><dt>Room Subtotal (${plural(trip.rooms, 'room')})</dt><dd>${rupiah(c.subtotal)}</dd></div>
      ${extra('Estimated taxes', TAX_PERCENT, c.tax)}
      ${extra('Service fee', SERVICE_PERCENT, c.service)}
      <div class="total"><dt>TOTAL <span>•</span> IDR</dt><dd>${rupiah(c.total)}</dd></div>
    </dl>
    <details ${whyOpen ? 'open' : ''}><summary>Why this price</summary>
      <ul>
        <li><span>Listed price per night</span><b>${rupiah(hotel.price)}</b></li>
        ${result.ai ? `<li><span>AI prediction compared with it</span><b>${signed(perNight / hotel.price - 1)}</b></li>`
          : '<li><span>Model unavailable; listed price shown</span></li>'}
      </ul>
      <ul class="compare">
        <li><span>Typical listed price ${escapeHTML(inArea(versus.where))}</span><b>${rupiah(versus.price)}</b></li>
        <li><span>Guest rating here</span><b>${hotel.rating === null ? 'None yet' : hotel.rating + '/10'}</b></li>
        <li><span>Average rating ${escapeHTML(inArea(versus.where))}</span><b>${versus.rating.toFixed(1)}/10</b></li>
      </ul>
    </details>`;
  $('#price details').addEventListener('toggle', e => { whyOpen = e.target.open; });
  $('#headline').innerHTML = `<strong>${rupiah(perNight)}</strong> ${result.ai ? 'predicted by AI' : 'estimated'} per night`;
  nightly = perNight;
  if (tab === 'rooms') {
    const hadFocus = document.activeElement?.name === 'rooms';
    drawTab();
    if (hadFocus) $('#tabpanel input:checked').focus({ preventScroll: true });
  }
}
$('#mini').innerHTML = `<div class="picture">${pictureHTML(hotel, 0)}</div>
  <div><h3>${escapeHTML(hotel.name)}</h3><p class="fine">${escapeHTML(briefOf(hotel))}</p>${starsHTML(hotel)}</div>`;

function save() { history.replaceState(null, '', 'hotel.html' + tripQuery(trip, { hotel: hotel.id }) + '#' + tab); }
function change(part) { Object.assign(trip, part); drawStay(); save(); }
dateRange($('#dates'), $('#dates-panel'), { get: () => trip, onChange: change, busy: iso => busyPeriod([place], iso) });
guestPicker($('#guests'), $('#guests-panel'), { get: () => trip, onChange: change });

/* Tabs */
const bar = (label, value, main) => `<li class="${main ? 'main' : ''}"><span>${escapeHTML(label)}</span><i><u style="width:${value * 10}%"></u></i><b>${value.toFixed(1)}</b></li>`;
const PANELS = {
  about: () => `
    <h3>Hotel Description</h3><p>${escapeHTML(aboutHotel(hotel, versus))}</p>
    <h3>Location &amp; Address</h3><p>${escapeHTML(fullAddress(hotel))}${guide ? `<br>${escapeHTML(guide.about)}` : ''}</p>
    ${guide ? `<h3>Popular places in and around ${escapeHTML(areaName(hotel))}</h3><ul class="nearby">${guide.nearby.map(n => `<li>${icon('pin')}${escapeHTML(n)}</li>`).join('')}</ul>` : ''}
    ${similarTo(hotel).length ? `<h3>Similar prices in the same area</h3><ul class="similar">${similarTo(hotel).map(h => `<li><a href="hotel.html${escapeHTML(tripQuery(trip, { hotel: h.id }))}"><b>${escapeHTML(h.name)}</b><span>${h.rating === null ? 'No rating yet' : h.rating + '/10'}</span><span>${rupiah(h.price)}</span></a></li>`).join('')}</ul><p class="fine">Dataset listed price per night</p>` : ''}
    ${hotel.link ? `<p class="fine source">Data source: <a class="link" href="${escapeHTML(hotel.link)}" target="_blank" rel="noopener">Traveloka</a></p>` : ''}`,
  rooms: () => `
    ${hotel.rooms.length ? `<h3>Room types</h3><ul class="features">${hotel.rooms.map(r => `<li>${icon('bed')}${escapeHTML(r)}</li>`).join('')}</ul>` : ''}
    <h3>${escapeHTML(stayType(hotel).label)}${bedroomsOf(hotel) ? `, ${plural(bedroomsOf(hotel), 'bedroom')}` : ''}</h3>
    <p>How many rooms do you need for ${guestsLabel(trip)}?</p>
    <fieldset class="rooms"><legend class="sr">Number of rooms</legend>${[...new Set([1, 2, 3, trip.rooms])].map(n => `
      <label class="room"><input type="radio" name="rooms" value="${n}" ${n === trip.rooms ? 'checked' : ''}>
        <span class="room-main"><b>${plural(n, 'room')}</b><span>${rupiah(nightly * n)} per night</span></span>
        <span class="room-price"><b>${rupiah(costOfStay(nightly, { ...trip, rooms: n }).total)}</b><span>${plural(nightsBetween(trip.in, trip.out), 'night')}</span></span></label>`).join('')}</fieldset>`,
  features: () => `<ul class="features">${featuresOf(hotel, versus).map(([i, f]) => `<li>${icon(i)}<span>${escapeHTML(f)}</span></li>`).join('')}</ul>
    ${hotel.features.length ? '' : '<p class="fine source">Based on the hotel’s name, price and rating. It may have more facilities than the ones listed here.</p>'}`,
  reviews: () => hotel.rating === null
    ? `<p>This hotel has no guest rating yet. The average ${escapeHTML(inArea(versus.where))} is ${versus.rating.toFixed(1)}/10.</p>`
    : `<div class="review-head"><strong>${hotel.rating}/10</strong><p>${escapeHTML(ratingWord(hotel))}<br>Guest rating</p></div>
    <h3>How guests rate this hotel</h3>
    <p>Rated higher than ${versus.beats}% of the rated hotels in ${escapeHTML(hotel.city)}.</p>
    <ul class="bars">${bar('This hotel', hotel.rating, true)}${versus.where === hotel.city ? '' : bar(`${versus.where} average`, versus.rating)}${bar(`${hotel.city} average`, versus.cityRating)}</ul>
    ${hotel.reviews.length ? `<h3>What guests say about this hotel</h3><ul class="reviews">${hotel.reviews.map(r => `<li><p>${escapeHTML(r)}</p></li>`).join('')}</ul>` : ''}`
};
function drawTab() {
  for (const t of TABS) {
    const b = $('#tab-' + t);
    b.setAttribute('aria-selected', t === tab);
    b.tabIndex = t === tab ? 0 : -1;
  }
  $('#tabpanel').setAttribute('aria-labelledby', 'tab-' + tab);
  $('#tabpanel').innerHTML = PANELS[tab]();
}
function openTab(name, focus) {
  tab = name; drawTab(); save();
  if (focus) $('#tab-' + name).focus();
}
$('#tabs').addEventListener('click', e => { const b = e.target.closest('[role=tab]'); if (b) openTab(b.id.slice(4)); });
$('#tabs').addEventListener('keydown', e => {
  const i = TABS.indexOf(tab), to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: TABS.length - 1 }[e.key];
  if (to === undefined) return;
  e.preventDefault();
  openTab(TABS[(to + TABS.length) % TABS.length], true);
});
$('#tabpanel').addEventListener('change', e => {
  if (e.target.name !== 'rooms') return;
  change({ rooms: Number(e.target.value) });
});
drawTab();
drawStay();
