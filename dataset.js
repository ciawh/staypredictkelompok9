/* ------------------------------------------------------------------
   Reads the hotel datasets in /data.

   Columns used:  ID, Nama Hotel, Harga, Rating Angka, Predikat, Wilayah, Link
   Optional:      Foto, Deskripsi, Tipe Kamar, Fasilitas, Ulasan
                  (separate several values in one cell with | )
   Harga is the price per night in rupiah.
------------------------------------------------------------------- */
const HOTELS = [], PLACES = [], AREAS = [];

function parseCSV(text) {
  const rows = [[]];
  let cell = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { rows.at(-1).push(cell); cell = ''; }
    else if (c === '\n') { rows.at(-1).push(cell); cell = ''; rows.push([]); }
    else if (c !== '\r') cell += c;
  }
  rows.at(-1).push(cell);
  const [head, ...body] = rows.filter(r => r.some(v => v.trim()));
  return body.map(r => Object.fromEntries(head.map((name, i) => [name.trim(), (r[i] || '').trim()])));
}

function addHotels({ city, country, alsoCalled = [], busy = [], areas = {} }, csv) {
  const list = value => (value || '').split('|').map(v => v.trim()).filter(Boolean);
  const hotels = parseCSV(csv).filter(r => r['Nama Hotel'] && Number(r['Harga']) > 0).map(r => ({
    id: r['ID'], stars: Number(r['Bintang Hotel']), name: r['Nama Hotel'], price: Number(r['Harga']),
    rating: r['Rating Angka'] ? Number(r['Rating Angka']) : null, ratingWord: r['Predikat'] || '',
    area: r['Wilayah'] || city, city, country, alsoCalled,
    link: /^https:\/\//.test(r['Link']) ? r['Link'] : '',
    photos: list(r['Foto']), about: r['Deskripsi'] || '',
    rooms: list(r['Tipe Kamar']), features: list(r['Fasilitas']), reviews: list(r['Ulasan'])
  }));
  HOTELS.push(...hotels);
  PLACES.push({ city, country, alsoCalled, busy, areas, count: hotels.length });
  const counts = {};
  for (const h of hotels) { const a = h.area.split(',')[0]; if (a !== city) counts[a] = (counts[a] || 0) + 1; }
  AREAS.push(...Object.entries(counts).map(([name, count]) => ({ name, count })));
  AREAS.sort((a, b) => b.count - a.count);
}

const placeOf = h => PLACES.find(p => p.city === h.city && p.country === h.country);
const busyPeriod = (places, iso) => places.flatMap(p => p.busy).find(b => iso >= b.from && iso <= b.to);

/* "Seturan, Depok" becomes "Seturan, Depok, Yogyakarta, Indonesia" */
const fullAddress = h => [...new Set([...h.area.split(',').map(s => s.trim()), h.city, h.country])].join(', ');

/* Every word typed must appear somewhere in the hotel's name or location. */
function searchHotels(text) {
  const words = text.toLowerCase().split(/[\s,]+/).filter(Boolean);
  return HOTELS.filter(h => {
    const all = [h.name, fullAddress(h), ...h.alsoCalled].join(' ').toLowerCase();
    return words.every(w => all.includes(w));
  });
}
