/* Pop-up panels used on the home page and in the hotel sidebar. */
let openPanel = null;
function closePanel(refocus) {
  if (!openPanel) return;
  const { button, panel, onClose } = openPanel;
  openPanel = null;
  panel.hidden = true;
  button.setAttribute('aria-expanded', 'false');
  if (refocus) button.focus();
  onClose && onClose();
}
function attachPanel(button, panel, { onOpen, onClose } = {}) {
  button.setAttribute('aria-expanded', 'false');
  button.setAttribute('aria-controls', panel.id);
  button.addEventListener('click', () => {
    const wasOpen = openPanel && openPanel.panel === panel;
    closePanel();
    if (wasOpen) return;
    onOpen && onOpen();
    panel.hidden = false;
    button.setAttribute('aria-expanded', 'true');
    openPanel = { button, panel, onClose };
    const first = panel.querySelector('[data-focus]') || panel.querySelector('button:not(:disabled)');
    first && first.focus({ preventScroll: true });
    panel.scrollIntoView({ block: 'nearest' });
  });
}
document.addEventListener('keydown', e => { if (e.key === 'Escape') closePanel(true); });
document.addEventListener('pointerdown', e => {
  if (openPanel && !openPanel.panel.contains(e.target) && !openPanel.button.contains(e.target)) closePanel();
});

/* Date range calendar. onChange gets {in, out} once both days are chosen. */
function dateRange(button, panel, { get, onChange, busy = () => null }) {
  let start, end, month;
  const first = iso => iso.slice(0, 8) + '01';
  const shift = (iso, n) => { const d = parseISO(first(iso)); d.setMonth(d.getMonth() + n); return toISO(d); };

  function monthHTML(m) {
    const d = parseISO(m), days = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    let cells = '<span></span>'.repeat((d.getDay() + 6) % 7);
    for (let i = 1; i <= days; i++) {
      const iso = m.slice(0, 8) + pad(i), season = busy(iso);
      const picking = start && !end;
      const off = iso < todayISO() || (picking && nightsBetween(start, iso) > MAX_NIGHTS);
      const cls = [iso === start && 'start', iso === end && 'end', start && end && iso > start && iso < end && 'between', season && 'busy'].filter(Boolean).join(' ');
      const label = parseISO(iso).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) + (season ? `, higher demand: ${season.name}` : '');
      cells += `<button type="button" data-day="${iso}" class="${cls}" aria-label="${label}" aria-pressed="${iso === start || iso === end}" ${off ? 'disabled' : ''}>${i}</button>`;
    }
    return `<div class="month"><p class="month-name">${d.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</p>
      <div class="days week" aria-hidden="true">${['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map(x => `<span>${x}</span>`).join('')}</div>
      <div class="days">${cells}</div></div>`;
  }
  function draw(focusDay) {
    panel.innerHTML = `
      <div class="cal-nav">
        <button type="button" class="round" data-go="-1" aria-label="Previous month" ${month <= first(todayISO()) ? 'disabled' : ''}>${icon('chevron', 'flip')}</button>
        <p aria-live="polite">${start && !end ? 'Now choose your check-out day' : 'Choose your check-in day'}</p>
        <button type="button" class="round" data-go="1" aria-label="Next month">${icon('chevron')}</button>
      </div>
      <div class="months">${monthHTML(month)}${monthHTML(shift(month, 1))}</div>
      <p class="cal-key"><i></i> Higher demand, higher prices</p>`;
    const target = focusDay && panel.querySelector(`[data-day="${focusDay}"]`);
    target && target.focus({ preventScroll: true });
  }
  attachPanel(button, panel, {
    onOpen() {
      ({ in: start, out: end } = get());
      month = first(start);
      draw();
      panel.querySelector(`[data-day="${start}"]`).dataset.focus = '';
    }
  });
  panel.addEventListener('click', e => {
    const go = e.target.closest('[data-go]'), day = e.target.closest('[data-day]');
    if (go) {
      month = shift(month, +go.dataset.go);
      draw();
      const again = panel.querySelector(`[data-go="${go.dataset.go}"]`);
      (again.disabled ? panel.querySelector('[data-go="1"]') : again).focus();
    }
    if (!day) return;
    const iso = day.dataset.day;
    if (!start || end || iso <= start) { start = iso; end = null; draw(iso); return; }
    end = iso;
    onChange({ in: start, out: end });
    closePanel(true);
  });
  panel.addEventListener('mouseover', e => { // preview the range while choosing
    const day = e.target.closest('[data-day]');
    if (!day || !start || end) return;
    panel.querySelectorAll('[data-day]').forEach(b =>
      b.classList.toggle('between', b.dataset.day > start && b.dataset.day <= day.dataset.day && !b.disabled));
  });
  panel.addEventListener('keydown', e => { // arrow keys move by day and week
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
    const day = e.target.closest('[data-day]');
    if (!step || !day) return;
    e.preventDefault();
    const next = addDays(day.dataset.day, step);
    if (next < todayISO()) return;
    const last = shift(month, matchMedia('(max-width: 640px)').matches || panel.classList.contains('single') ? 1 : 2);
    if (next < month) { month = shift(month, -1); draw(next); }
    else if (next >= last) { month = shift(month, 1); draw(next); }
    else { const b = panel.querySelector(`[data-day="${next}"]`); b && b.focus(); }
  });
}

/* Guests and rooms counter. */
function guestPicker(button, panel, { get, onChange }) {
  const rows = [['adults', 'Adults', 1, 12], ['children', 'Children', 0, 8], ['rooms', 'Rooms', 1, 6]];
  function draw() {
    const t = get();
    panel.innerHTML = rows.map(([key, label, low, high]) => `
      <div class="counter"><span>${label}</span>
        <button type="button" class="round" data-key="${key}" data-by="-1" aria-label="Fewer ${label.toLowerCase()}" ${t[key] <= low ? 'disabled' : ''}>${icon('minus')}</button>
        <output aria-live="polite">${t[key]}</output>
        <button type="button" class="round" data-key="${key}" data-by="1" aria-label="More ${label.toLowerCase()}" ${t[key] >= high ? 'disabled' : ''}>${icon('plus')}</button>
      </div>`).join('') + '<button type="button" class="done">Done</button>';
  }
  attachPanel(button, panel, { onOpen: draw });
  panel.addEventListener('click', e => {
    if (e.target.closest('.done')) return closePanel(true);
    const b = e.target.closest('[data-key]');
    if (!b) return;
    const { key, by } = b.dataset;
    onChange({ [key]: get()[key] + +by });
    draw();
    const same = panel.querySelector(`[data-key="${key}"][data-by="${by}"]`);
    (same.disabled ? panel.querySelector(`[data-key="${key}"]:not(:disabled)`) : same).focus();
  });
}
