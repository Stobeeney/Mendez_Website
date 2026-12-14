// Events and announcements shown on events.html.
// To post one, add an object to the list, for example:
//   { title: 'Mendez Town Fiesta', date: '2027-08-28', time: '8:00 AM', place: 'St. Augustine Parish',
//     body: 'Mass, parade and program at the plaza.' }
// date is YYYY-MM-DD. time, place and body are optional. Past events move to "Past" by themselves.
window.MENDEZ_EVENTS = [];

(function () {
  const box = document.getElementById('events');
  if (!box) return;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const day = d => new Date(d + 'T00:00:00');
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const list = [...window.MENDEZ_EVENTS].filter(e => e.title && e.date).sort((a, b) => a.date.localeCompare(b.date));
  const soon = list.filter(e => day(e.date) >= today), past = list.filter(e => day(e.date) < today).reverse();

  const card = e => {
    const d = day(e.date);
    const when = [d.toLocaleDateString('en-PH', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }), e.time].filter(Boolean).join(' · ');
    return `<article class="ev-card">
      <div class="ev-date" aria-hidden="true"><span>${d.toLocaleDateString('en-PH', { month: 'short' })}</span><b>${d.getDate()}</b></div>
      <div class="ev-tx"><h3>${esc(e.title)}</h3><p class="ev-when">${esc(when)}${e.place ? `<br>${esc(e.place)}` : ''}</p>${e.body ? `<p>${esc(e.body)}</p>` : ''}</div>
    </article>`;
  };

  if (!soon.length && !past.length) {
    box.innerHTML = `<div class="ev-empty">
      <svg viewBox="0 0 120 110" width="150" aria-hidden="true">
        <ellipse cx="60" cy="100" rx="40" ry="6" fill="#EEF2EA"/>
        <rect x="22" y="22" width="76" height="72" rx="14" fill="#fff" stroke="#E2E6EA" stroke-width="2"/>
        <path d="M22 36a14 14 0 0 1 14-14h48a14 14 0 0 1 14 14v8H22Z" fill="#FFB27A"/>
        <rect x="38" y="14" width="7" height="18" rx="3.5" fill="#E08F57"/><rect x="75" y="14" width="7" height="18" rx="3.5" fill="#E08F57"/>
        <g fill="#E9EDF1"><rect x="34" y="54" width="12" height="10" rx="3"/><rect x="54" y="54" width="12" height="10" rx="3"/><rect x="74" y="54" width="12" height="10" rx="3"/><rect x="34" y="72" width="12" height="10" rx="3"/><rect x="54" y="72" width="12" height="10" rx="3"/></g>
        <path d="M80 70c0-4 3-7 6.5-7 2.3 0 4.2 1.3 5.2 3.2 1-1.9 2.9-3.2 5.2-3.2 3.5 0 6.5 3 6.5 7 0 8.5-11.7 15-11.7 15S80 78.5 80 70Z" fill="#E3262E" transform="translate(-6 2) scale(.9)"/>
      </svg>
      <h2>No events yet</h2>
      <p>This site is still being built. Town events and announcements will show up here.</p>
      <a class="btn" href="index.html">Explore the map</a>
    </div>`;
    return;
  }
  box.innerHTML = (soon.length ? `<h2 class="ev-h">Coming up</h2>${soon.map(card).join('')}` : `<p class="ev-none">No upcoming events right now.</p>`)
    + (past.length ? `<h2 class="ev-h">Past</h2><div class="ev-past">${past.map(card).join('')}</div>` : '');
})();
