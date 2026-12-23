/* ------------------------------------------------------------------
   THE AI PREDICTION GOES HERE.

   Until it is connected, the site estimates prices with the simple rules
   further down and labels them "estimated". It does not call them AI.

   To connect it:
   1. Set AI_CONNECTED to true.
   2. Make predictPrices() return one price per night (a number, in
      rupiah) for each hotel, in the same order as the hotels it gets.

   hotels: [{ id, name, price, rating, area, city, country, ... }]
   trip:   { in: '2027-01-15', out: '2027-01-17', adults: 2, children: 0, rooms: 1 }

   Example with a model that runs on a server:

     const reply = await fetch('https://your-server/predict', {
       method: 'POST',
       headers: { 'Content-Type': 'application/json' },
       body: JSON.stringify({ hotels: hotels.map(h => h.id), trip })
     });
     return (await reply.json()).prices;

   Never put a secret API key in this file: everyone can read it on GitHub.
------------------------------------------------------------------- */
const AI_CONNECTED = true;
const selectedModel = () => localStorage.getItem('stay-model') || 'Random Forest';
let predictionDataPromise;
async function predictPrices(hotels, trip) {
  predictionDataPromise ||= fetch('/data/predictions.json')
    .then(reply => {
      if (!reply.ok) throw new Error('Prediction data unavailable');
      return reply.json();
    });
  const predictions = await predictionDataPromise;
  const model = selectedModel();
  if (!predictions[model]) throw new Error('Unknown prediction model');
  return hotels.map(hotel => predictions[model][String(hotel.id)]);
}
/* Taxes and service differ by country, and the dataset does not say whether
   its prices include them. Put percentages here (for example 10) to add them. */
const TAX_PERCENT = null;
const SERVICE_PERCENT = null;

/* Simple rules used until the AI is connected. These numbers are our
   assumptions, not results from data. Busy periods are in the data files. */
const WEEKEND_CHANGE = 0.18;     // Friday and Saturday nights
const LAST_MINUTE_CHANGE = 0.08; // check-in within 3 days
const EARLY_CHANGE = -0.06;      // check-in more than 45 days away

/* ---- The pages use what is below. No need to change it. ---- */
const isWeekend = iso => [5, 6].includes(parseISO(iso).getDay());
function leadChange(trip) {
  const days = nightsBetween(todayISO(), trip.in);
  return days <= 3 ? LAST_MINUTE_CHANGE : days > 45 ? EARLY_CHANGE : 0;
}
function nightsOf(trip) {
  const nights = [];
  for (let d = trip.in; d < trip.out; d = addDays(d, 1)) nights.push(d);
  return nights;
}
/* Average price per night over the stay, starting from the listed price. */
function estimatePrice(hotel, trip) {
  const nights = nightsOf(trip), place = [placeOf(hotel)];
  const factor = nights.reduce((sum, d) =>
    sum + (1 + (isWeekend(d) ? WEEKEND_CHANGE : 0)) * (1 + (busyPeriod(place, d)?.change || 0)), 0) / nights.length;
  return Math.round(hotel.price * factor * (1 + leadChange(trip)) / 1000) * 1000;
}
/* The same rules in words, for "Why this price". */
function reasonsFor(hotel, trip) {
  const nights = nightsOf(trip), reasons = [];
  const count = n => n === nights.length ? (n === 1 ? 'your night' : `all ${n} nights`) : `${n} of ${nights.length} nights`;
  const weekend = nights.filter(isWeekend).length;
  if (weekend) reasons.push({ label: `Weekend, ${count(weekend)}`, change: WEEKEND_CHANGE });
  for (const b of placeOf(hotel).busy) {
    const n = nights.filter(d => d >= b.from && d <= b.to).length;
    if (n) reasons.push({ label: `${b.name}, ${count(n)}`, change: b.change });
  }
  const lead = leadChange(trip);
  if (lead) reasons.push({ label: lead > 0 ? 'Check-in within 3 days' : 'More than 45 days ahead', change: lead });
  return reasons;
}

async function getPrices(hotels, trip) {
  if (AI_CONNECTED) {
    try {
      const prices = await predictPrices(hotels, trip);
      if (prices.length === hotels.length && prices.every(p => Number.isFinite(p) && p > 0)) return { prices, ai: true, failed: false };
      throw new Error('predictPrices() must return one number per hotel');
    } catch (error) { console.error('AI prediction failed:', error); }
  }
  return { prices: hotels.map(h => h.price), ai: false, failed: AI_CONNECTED };
}

function costOfStay(perNight, trip) {
  const nights = nightsBetween(trip.in, trip.out);
  const stay = perNight * nights, subtotal = stay * trip.rooms;
  const part = percent => percent === null ? null : Math.round(subtotal * percent / 100);
  const tax = part(TAX_PERCENT), service = part(SERVICE_PERCENT);
  return { nights, stay, subtotal, tax, service, total: subtotal + (tax || 0) + (service || 0) };
}

function showPriceNote({ ai, failed }) {
  $('#price-note').textContent = ai ? 'Nightly rates use the selected model; dates and guests are not model inputs. Final prices may differ.'
    : failed ? 'The AI prediction could not be reached, so these are dataset listed prices, not model predictions.'
    : 'AI prediction is coming soon. For now, prices are simple estimates based on listed prices.';
  if (HOTELS.some(h => !h.photos.length)) $('#price-note').textContent += ' Drawings are illustrations, not the real hotels.';
}

const modelPicker = document.createElement('label');
modelPicker.style.cssText='display:block;text-align:center;padding:12px';
modelPicker.innerHTML='Prediction model: <select aria-label="Prediction model"><option>Random Forest</option><option>XGBoost</option></select> <span id="model-metrics"></span>';
document.body.prepend(modelPicker);
modelPicker.querySelector('select').value=selectedModel();
modelPicker.querySelector('select').onchange=e=>{localStorage.setItem('stay-model',e.target.value);location.reload();};
fetch('/metrics.json').then(r=>r.json()).then(m=>{const v=m[selectedModel()];document.querySelector('#model-metrics').textContent=`Holdout R²: ${v.R2.toFixed(3)} | MAPE: ${v.MAPE.toFixed(2)}% | 100 − MAPE: ${v.Accuracy.toFixed(2)}%`;}).catch(()=>{});
