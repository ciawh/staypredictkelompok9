/* ------------------------------------------------------------------
   Works out useful facts about a hotel from the dataset itself:
   the kind of stay, what its name says about it, and how its price and
   rating compare with other hotels. Nothing here is invented.
------------------------------------------------------------------- */
const STAY_TYPES = [
  ['hostel', 'Hostel', /hostel|backpacker|bunkbed|bobopod/],
  ['apartment', 'Apartment', /apart|studio/],
  ['homestay', 'Homestay', /home ?stay/],
  ['guest house', 'Guest house', /guest ?house|\bwisma\b|losmen/],
  ['hotel', 'Hotel', /hotel|\baston\b|\bmelia\b|\bibis\b|hyatt|mercure|\bharris\b|swiss-bel|grand zuri|horison|ambarrukmo yogyakarta|by ambarrukmo|tjokro/],
  ['villa', 'Villa', /villa/],
  ['resort', 'Resort', /resort/],
  ['cottage', 'Cottage', /cottage|cabin|glamping|bungalow|joglo/],
  ['inn', 'Inn', /\binn\b/],
  ['residence', 'Residence', /residence|living|\bkost?\b|kostel|costel/],
  ['house stay', 'House stay', /\bhouse\b|\bhome\b|omah|griya|ndalem|rumah|roemah/]
];
function stayType(h) {
  const name = h.name.toLowerCase();
  const [key, label] = STAY_TYPES.find(t => t[2].test(name)) || ['place to stay', 'Place to stay'];
  return { key, label };
}
function bedroomsOf(h) {
  const m = h.name.match(/(\d)\s*-?\s*(?:bedrooms?|br)\b/i);
  return m ? Number(m[1]) : null;
}

const median = list => { const s = [...list].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const average = list => list.reduce((a, b) => a + b, 0) / list.length;
const areaName = h => h.area.split(',')[0].trim();

/* Compares with the same area, or the whole city when the area has few hotels. */
function compare(h) {
  const city = HOTELS.filter(x => x.city === h.city && x.country === h.country);
  const near = city.filter(x => areaName(x) === areaName(h));
  const group = near.length >= 5 ? near : city;
  const ratings = list => list.filter(x => x.rating !== null).map(x => x.rating);
  const cityRatings = ratings(city);
  return {
    where: group === near ? areaName(h) : h.city, count: group.length,
    price: median(group.map(x => x.price)), rating: average(ratings(group)), cityRating: average(cityRatings),
    beats: h.rating === null ? null : Math.round(100 * cityRatings.filter(r => r < h.rating).length / cityRatings.length)
  };
}
const percentApart = (value, base) => Math.round((value / base - 1) * 100);
function priceLevel(h, c) {
  const p = percentApart(h.price, c.price);
  return p <= -25 ? 'Low price for the area' : p >= 60 ? 'High price for the area' : 'Mid-range price for the area';
}
function aboutHotel(h, c) {
  if (h.about) return h.about;
  const type = stayType(h).key, p = percentApart(h.price, c.price);
  const article = /^[aeiou]/.test(type) ? 'An' : 'A';
  const place = `${article} ${type} ${inArea(h.area)}.`;
  const rated = h.rating === null ? ' It has no guest rating yet.' : ` Guests rate it ${h.rating} out of 10.`;
  const priced = Math.abs(p) <= 5 ? ` Its listed price is about the same as a typical stay ${inArea(c.where)}.`
    : ` Its listed price is ${Math.abs(p)}% ${p > 0 ? 'above' : 'below'} the typical price ${inArea(c.where)}.`;
  return place + rated + priced;
}
const inArea = name => (/^(Jalan|Street|Road)\b/.test(name) ? 'on ' : 'in ') + name;
const briefOf = h => `${stayType(h).label} ${inArea(h.area)}` + (bedroomsOf(h) ? `, ${plural(bedroomsOf(h), 'bedroom')}` : '');

/* Features the dataset supports. A Fasilitas column replaces the name-based ones. */
function featuresOf(h, c) {
  const name = h.name, list = [['building', stayType(h).label]];
  const beds = bedroomsOf(h);
  if (beds) list.push(['bed', plural(beds, 'bedroom')]);
  if (h.features.length) list.push(...h.features.map(f => ['check', f]));
  else {
    if (/private\s?(swimming\s|warm\s)?pool/i.test(name)) list.push(['pool', 'Private pool']);
    else if (/& pool/i.test(name)) list.push(['pool', 'Pool']);
    if (/\bspa\b/i.test(name)) list.push(['spa', 'Spa']);
    if (/conference|convention/i.test(name)) list.push(['meeting', 'Conference facilities']);
    if (/(&|and) (resto|brasserie|cafe|coffee)|garden resto|coffee shop|"coffee/i.test(name)) list.push(['breakfast', 'Restaurant or café']);
    if (/bed & (breakfast|brasserie)/i.test(name)) list.push(['bed', 'Bed and breakfast style']);
    if (/syariah|muslim/i.test(name)) list.push(['check', 'Sharia-friendly']);
    if (/heritage/i.test(name)) list.push(['star', 'Heritage style']);
    const near = name.match(/\bnear (?:the )?(.+?)(?: Mitra RedDoorz| RedPartner| formerly.*| \d+)?$/i);
    if (near) list.push(['pin', `Near ${near[1].replace(/[()]/g, '').replace(/ (Mitra RedDoorz|RedPartner|at) .*$| (Mitra RedDoorz|RedPartner)$/, '').replace(/( \d+)?((?<! of) Yogyakarta)?( \d+)?$/, '')}`]);
  }
  list.push(['pin', areaName(h)], ['coin', priceLevel(h, c)]);
  list.push(['calendar', `Listed at ${rupiah(h.price)} a night`]);
  list.push(['star', h.rating === null ? 'No guest rating yet' : `Rated ${h.rating}/10 by guests`]);
  if (h.rating !== null && h.rating > c.rating) list.push(['check', 'Rated above the area average']);
  if (h.price < c.price) list.push(['check', 'Cheaper than most stays in the area']);
  return list;
}

/* Hotels in the same area with the closest price. */
function similarTo(h, n = 3) {
  const same = HOTELS.filter(x => x !== h && x.city === h.city && areaName(x) === areaName(h));
  return same.sort((a, b) => Math.abs(Math.log(a.price / h.price)) - Math.abs(Math.log(b.price / h.price))).slice(0, n);
}
