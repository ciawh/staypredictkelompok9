/* Results page: every hotel that matches the search. */
const trip = readTrip();
const PER_PAGE = 20;
let shown = PER_PAGE;
$('#edit').href = $('#home-link').href = 'index.html' + tripQuery(trip);
$('#trip').textContent = `${trip.q || 'All locations'} · ${trip.rating ? `${trip.rating}+ hotel stars` : 'Any star rating'}`;
$('#title').textContent = 'Checking prices…';

const ORDER = {
  price: (a, b) => a.price - b.price,
  'price-high': (a, b) => b.price - a.price,
  score: (a, b) => (b.hotel.rating ?? -1) - (a.hotel.rating ?? -1)
};

async function start() {
  const inPlace = searchHotels(trip.q);
  const result = await getPrices(inPlace, trip);
  showPriceNote(result);
  const all = inPlace.map((hotel, i) => ({ hotel, price: result.prices[i] }));
  const found = all.filter(({ hotel }) => trip.rating === 0 || hotel.stars >= trip.rating);
  const priceLabel = result.ai ? 'AI prediction per night' : 'listed per night';

  function draw() {
    $('#list').innerHTML = [...found].sort(ORDER[$('#sort').value]).slice(0, shown).map(({ hotel: h, price }) => `
      <li><a class="hotel-row" href="hotel.html${escapeHTML(tripQuery(trip, { hotel: h.id }))}">
        <div class="picture">${pictureHTML(h, 0)}</div>
        <div class="hotel-text">
          <h2>${escapeHTML(h.name)}</h2>
          ${starsHTML(h)}
          <p class="place">${icon('building')}${escapeHTML(briefOf(h))}</p>
          ${h.rating === null ? '' : `<p class="score"><b>${h.rating}/10</b> ${escapeHTML(ratingWord(h))}</p>`}
        </div>
        <div class="hotel-price">
          <strong>${rupiah(price)}</strong><span>${priceLabel}</span>
          <span class="total">${rupiah(costOfStay(price, trip).total)} total</span>
          <span class="see">See details${icon('chevron')}</span>
        </div></a></li>`).join('');
    $('#more').hidden = shown >= found.length;
  }

  if (found.length) {
    $('#title').textContent = plural(found.length, 'hotel') + (trip.q ? ` in “${trip.q}”` : '');
    $('#sort').addEventListener('change', () => { shown = PER_PAGE; draw(); });
    $('#more').addEventListener('click', () => {
      const next = shown;
      shown += PER_PAGE;
      draw();
      $('#list').children[next].querySelector('a').focus({ preventScroll: true });
    });
    draw();
    return;
  }
  $('.sort').hidden = true;
  $('#title').textContent = inPlace.length ? 'No hotels match this star rating' : `No hotels for “${trip.q}” yet`;
  $('#list').outerHTML = `<div class="empty">${inPlace.length
    ? `<p>${plural(inPlace.length, 'hotel matches', 'hotels match')} the location, but none meet the selected minimum star rating.</p><a class="primary" href="hotels.html${escapeHTML(tripQuery({ ...trip, rating: 0 }))}">Show all ratings</a>`
    : `<p>We have hotels in ${escapeHTML(PLACES.map(p => `${p.city}, ${p.country}`).join('; '))} so far. Check the spelling or browse them all.</p><a class="primary" href="hotels.html${escapeHTML(tripQuery(trip, { q: '' }))}">Show all hotels</a>`}</div>`;
}
start();
