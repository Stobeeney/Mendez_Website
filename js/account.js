// Sign up (saved only on this device), home pin, and "how to get there" by tricycle/bukyo or jeep.
(function () {
  const { map, wrap, close: closePanel, isOpen } = window.mendezApp;
  const KEY = 'mendez.user.v1';
  const BRGYS = ['Anuling Cerca I', 'Anuling Cerca II', 'Anuling Lejos I', 'Anuling Lejos II', 'Asis I', 'Asis II', 'Asis III', 'Banayad', 'Bukal',
    'Galicia I', 'Galicia II', 'Galicia III', 'Miguel Mojica', 'Palocpoc I', 'Palocpoc II', 'Panungyan I', 'Panungyan II',
    'Poblacion I', 'Poblacion II', 'Poblacion III', 'Poblacion IV', 'Poblacion V', 'Poblacion VI', 'Poblacion VII'];
  const TOWN = [120.8972, 14.1292];
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $ = id => document.getElementById(id);

  const load = () => { try { const u = JSON.parse(localStorage.getItem(KEY)); return u && u.name && isFinite(u.lng) ? u : null; } catch (e) { return null; } };
  let user = load(), storageOK = true;
  const save = u => {
    user = u;
    try { localStorage.setItem(KEY, JSON.stringify(u)); storageOK = true; } catch (e) { storageOK = false; }
    renderAcct(); placeHome();
  };

  /* ---------- header account button + menu ---------- */
  const acct = $('acct');
  function renderAcct() {
    if (!user) { acct.innerHTML = `<button class="btn" id="signupBtn">Sign up</button>`; $('signupBtn').onclick = () => openForm(); return; }
    const first = user.name.trim().split(/\s+/)[0];
    acct.innerHTML = `<button class="who" id="whoBtn" aria-haspopup="menu" aria-expanded="false" aria-label="Your account, ${esc(first)}"><span class="av" aria-hidden="true">${esc(first[0] || '?').toUpperCase()}</span><span class="hi">Hi, ${esc(first)}</span></button>
      <div class="menu" id="acctMenu" role="menu" hidden>
        <p class="me"><b>${esc(user.name)}</b>${esc([user.street, user.brgy].filter(Boolean).join(', '))}</p>
        <button role="menuitem" id="mPin">Move my home pin</button>
        <button role="menuitem" id="mEdit">Edit my details</button>
        <button role="menuitem" id="mOut">Sign out</button>
      </div>`;
    const btn = $('whoBtn'), menu = $('acctMenu');
    const toggle = show => { menu.hidden = !show; btn.setAttribute('aria-expanded', show); if (show) menu.querySelector('button').focus(); };
    btn.onclick = () => toggle(menu.hidden);
    menu.onkeydown = e => { if (e.key === 'Escape') { toggle(false); btn.focus(); } };
    document.addEventListener('click', e => { if (!acct.contains(e.target)) toggle(false); });
    $('mPin').onclick = () => { toggle(false); startPin({ ...user }); };
    $('mEdit').onclick = () => { toggle(false); openForm(user); };
    $('mOut').onclick = () => {
      toggle(false);
      try { localStorage.removeItem(KEY); } catch (e) { }
      user = null; renderAcct(); placeHome(); window.clearTrip();
      if (isOpen()) window.renderTrip(window.LANDMARKS.find(l => l.id === isOpen()));
    };
  }

  /* ---------- sign-up form ---------- */
  const dlg = $('signup'), form = $('signupForm');
  $('fBrgy').innerHTML = `<option value="">Choose your barangay</option>` + BRGYS.map(b => `<option>${b}</option>`).join('');
  function openForm(u) {
    form.reset(); $('fErr').hidden = true;
    $('fTitle').textContent = u ? 'Edit my details' : 'Sign up';
    $('fGo').textContent = u ? 'Save' : 'Next: set my home pin';
    if (u) { $('fName').value = u.name; $('fBrgy').value = u.brgy; $('fStreet').value = u.street || ''; }
    dlg.dataset.edit = u ? '1' : '';
    dlg.showModal();
    $('fName').focus();
  }
  $('fCancel').onclick = () => dlg.close();
  form.addEventListener('submit', e => {
    e.preventDefault();
    const name = $('fName').value.trim(), brgy = $('fBrgy').value, street = $('fStreet').value.trim();
    const err = !name ? ['Please enter your name.', 'fName'] : !brgy ? ['Please choose your barangay.', 'fBrgy'] : null;
    if (err) { $('fErr').textContent = err[0]; $('fErr').hidden = false; $(err[1]).focus(); return; }
    dlg.close();
    if (dlg.dataset.edit) save({ ...user, name, brgy, street });
    else startPin({ name, brgy, street });
  });

  /* ---------- home pin ---------- */
  const homeEl = (draggable) => {
    const el = document.createElement('div');
    el.className = 'home' + (draggable ? ' drag' : '');
    const sp = renderSprite({ sprite: 'home' });
    el.innerHTML = `<div class="lab">${draggable ? 'Drag me to your house' : 'Your home'}</div><div class="spr" style="--w:${sp.w.toFixed(0)}">${sp.svg}</div>`;
    return el;
  };
  let home = null;
  function placeHome() {
    home?.remove(); home = null;
    if (user) home = new maplibregl.Marker({ element: homeEl(false), anchor: 'bottom', offset: [0, 8] }).setLngLat([user.lng, user.lat]).addTo(map);
  }

  const bar = $('pinbar');
  let draft = null, pin = null;
  const brgyCenter = name => window.mendezApp.brgyAt[name];
  function startPin(d) {
    draft = d;
    closePanel(); dlg.open && dlg.close();
    window.mendezPause = true;
    wrap.classList.add('pinning');
    wrap.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'center' });
    const start = isFinite(d.lng) ? [d.lng, d.lat] : (brgyCenter(d.brgy) || TOWN);
    home?.remove();
    pin?.remove();
    pin = new maplibregl.Marker({ element: homeEl(true), anchor: 'bottom', offset: [0, 8], draggable: true }).setLngLat(start).addTo(map);
    pin.on('dragend', checkPin);
    map.flyTo({ center: start, zoom: Math.max(map.getZoom(), 16.3), pitch: 45, duration: RM ? 0 : 1000 });
    $('pinMsg').textContent = `Drag the house, or tap the map where you live in ${d.brgy}.`;
    bar.hidden = false; checkPin();
    $('pinSave').focus({ preventScroll: true });
  }
  const onMapClick = e => { if (pin) { pin.setLngLat(e.lngLat); checkPin(); } };
  map.on('click', onMapClick);
  function checkPin() {
    const p = pin.getLngLat(), ok = window.insideMendez([p.lng, p.lat]);
    $('pinErr').hidden = ok;
    $('pinSave').disabled = !ok;
    return ok;
  }
  function endPin() {
    pin?.remove(); pin = null; draft = null;
    bar.hidden = true; wrap.classList.remove('pinning'); window.mendezPause = false;
  }
  $('pinSave').onclick = () => {
    if (!checkPin()) return;
    const p = pin.getLngLat(), d = draft;
    endPin();
    save({ ...d, lng: +p.lng.toFixed(6), lat: +p.lat.toFixed(6), created: d.created || new Date().toISOString() });
    toast(storageOK ? `Welcome, ${d.name.split(/\s+/)[0]}! Tap any landmark to see how to get there.` : 'Saved for now, but this browser blocks storage, so it will be gone when you close the page.');
  };
  $('pinCancel').onclick = () => { endPin(); placeHome(); };

  /* ---------- toast ---------- */
  let tt;
  function toast(msg) { const t = $('toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('show'), 5000); }

  window.mendezToast = toast;

  /* ---------- how to get there ---------- */
  const ICON = {
    tricycle: '<svg viewBox="0 0 40 26" aria-hidden="true"><path d="M3 18V8a3 3 0 0 1 3-3h12v13Z" fill="#9FD3F0" stroke="#5BA8DA" stroke-width="1.6" stroke-linejoin="round"/><path d="M6 8h9v5H6Z" fill="#EAF6FC"/><path d="M18 17h9l5-6h3" fill="none" stroke="#5B6470" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M22 11h6" stroke="#5B6470" stroke-width="2.2" stroke-linecap="round"/><circle cx="9" cy="20" r="3.4" fill="#3B3F45"/><circle cx="33" cy="20" r="3.4" fill="#3B3F45"/></svg>',
    jeep: '<svg viewBox="0 0 40 26" aria-hidden="true"><path d="M2 18V8a2 2 0 0 1 2-2h26l4 5h3a2 2 0 0 1 2 2v5Z" fill="#F4F1EA" stroke="#8C949C" stroke-width="1.5" stroke-linejoin="round"/><path d="M2 13h37" stroke="#EE6B6B" stroke-width="2"/><path d="M2 15.5h37" stroke="#FFD24D" stroke-width="1.6"/><path d="M5 8h4v3H5Zm6 0h4v3h-4Zm6 0h4v3h-4Zm6 0h4v3h-4Z" fill="#9FD3F0"/><path d="M1 6h31" stroke="#5B8FD6" stroke-width="2.4" stroke-linecap="round"/><circle cx="9" cy="20" r="3.4" fill="#3B3F45"/><circle cx="31" cy="20" r="3.4" fill="#3B3F45"/></svg>'
  };
  window.VEHICLE_ICON = { tricycle: ICON.tricycle, jeep: ICON.jeep };
  const inner = svg => svg.replace(/^<svg[^>]*>|<\/svg>$/g, '');
  ICON.combo = `<svg viewBox="0 0 40 26" aria-hidden="true"><svg x="0" y="0" width="26" height="17" viewBox="0 0 40 26">${inner(ICON.jeep)}</svg><svg x="14" y="9" width="26" height="17" viewBox="0 0 40 26">${inner(ICON.tricycle)}</svg></svg>`;
  const km = m => m < 1000 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(1)} km`;
  const mins = x => x < 1.5 ? '1 min' : `${Math.round(x)} min`;
  const RANK = { door: 0, transfer: 1, partial: 2, far: 3, walk: 4 };
  const NAME = { tricycle: 'tricycle/bukyo', jeep: 'jeep' };
  // one line under the vehicle's name
  const sub = m => {
    if (m.combo) {
      const r = m.legs.filter(l => l.kind === 'ride').map((l, i, a) => l.mode === 'jeep' && a[i + 1] ? 'jeep to the palengke' : NAME[l.mode]);
      return `${m.rides} rides: ${r.slice(0, -1).join(', ')}, then ${r[r.length - 1]}`;
    }
    if (m.verdict === 'walk') return 'So close that walking is easier';
    if (m.verdict === 'door') return `${km(m.rideM)}, door to door`;
    return `${km(m.rideM)} ride, but ${km(m.walkM)} of walking`;
  };
  // the picked route, one step per leg; walks of a few metres are left out
  const FOOT = '<svg viewBox="0 0 40 26" aria-hidden="true"><g transform="translate(11 0) scale(.8)"><circle cx="12" cy="5" r="4" fill="#E9B48C" stroke="#C98E64"/><rect x="7.5" y="10" width="9" height="10" rx="4" fill="#EE6B7E" stroke="#C94F62"/><path d="M10 20l-2 9M14 20l3 9" stroke="#5B7FA6" stroke-width="3" stroke-linecap="round"/></g></svg>';
  const steps = (m, l, tl) => { // tl: in Tagalog, for the chat
    const legs = m.legs.filter(x => x.kind === 'ride' || x.meters >= 30);
    return legs.map((x, i) => {
      const next = legs[i + 1];
      const t = x.kind === 'walk'
        ? (next ? (tl ? `Maglakad papunta sa dinadaanan ng ${NAME[next.mode]}` : `Walk to where the ${NAME[next.mode]} passes`) : `${tl ? 'Maglakad papuntang' : 'Walk to'} ${esc(l.name)}`)
        : tl ? (x.mode === 'jeep' ? (next?.kind === 'ride' ? 'Sumakay ng jeep, bumaba sa palengke' : 'Sumakay ng jeep') : next?.mode === 'jeep' ? 'Mag-tricycle/bukyo papunta sa ruta ng jeep' : 'Mag-tricycle/bukyo')
        : x.mode === 'jeep' ? (next?.kind === 'ride' ? 'Ride a jeep and get off at the palengke' : 'Ride a jeep')
          : next?.mode === 'jeep' ? 'Take a tricycle/bukyo to the jeep route' : 'Take a tricycle/bukyo';
      return `<li>${x.kind === 'walk' ? FOOT : ICON[x.mode]}<span>${t}</span><small>${km(x.meters)}</small></li>`;
    }).join('');
  };
  let trip = null, tripTo = null;

  /* ---------- start from the phone's location (kept only until the page closes) ---------- */
  let here = null, hereName = '', hereMk = null; // hereName: a barangay or place picked in the chat; empty for the phone's own location
  function setHere(p, name = '') {
    here = p; hereName = name; hereMk?.remove(); hereMk = null;
    if (!p) return;
    const el = document.createElement('div');
    el.className = 'home here';
    el.innerHTML = `<div class="lab">${name ? esc(name) : 'You are here'}</div><div class="who-here">${PERSON}</div>`;
    hereMk = new maplibregl.Marker({ element: el, anchor: 'bottom' }).setLngLat(p).addTo(map);
  }
  function locate(l, btn) {
    const label = btn.textContent;
    const say = msg => { btn.disabled = false; btn.textContent = label; toast(msg); };
    btn.disabled = true; btn.textContent = 'Finding you…';
    findMe().then(p => { setHere(p); if (isOpen() === l.id) window.renderTrip(l); }, e => say(`${e.message} You can pin your home instead.`));
  }
  const findMe = () => new Promise((ok, no) => {
    const bad = (m, why) => no(Object.assign(new Error(m), { why })); // why: lets the chat say it in Tagalog
    if (!navigator.geolocation || !window.isSecureContext) return bad('This browser can’t share your location here.', 'no');
    navigator.geolocation.getCurrentPosition(g => {
      const p = [g.coords.longitude, g.coords.latitude];
      if (window.insideMendez(p)) ok(p); else bad('You are outside Mendez right now, and routes only start inside the town.', 'out');
    }, e => bad(e.code === 1 ? 'Location is turned off for this site. Allow it in your browser first.' : 'Your location could not be found.', e.code === 1 ? 1 : 2),
    { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 });
  });

  // which ways to show, and the best one
  function rank(trip) {
    // a jeep with a long walk is hidden when the jeep + tricycle option covers that walk
    const ms = Object.entries(trip.modes).filter(([k, m]) => !(k === 'jeep' && trip.modes.combo && m.verdict === 'far'));
    const ranked = ms.filter(([, m]) => m.ok && m.verdict !== 'walk').sort((a, b) => RANK[a[1].verdict] - RANK[b[1].verdict] || a[1].minutes - b[1].minutes);
    let best = ranked[0]?.[0];
    // a long tricycle trip is a costly special hire, so jeep + tricycle wins if it is not much slower
    const T = trip.modes.tricycle, C = trip.modes.combo;
    if (best === 'tricycle' && C && T.rideM > 3000 && C.minutes <= T.minutes + 6) best = 'combo';
    return { ms, best };
  }
  // used by the chat (js/chat.js)
  window.mendezTrip = {
    km, mins, steps, find: findMe, setStart: setHere,
    home: () => user && [user.lng, user.lat],
    start: () => here ? { p: here, kind: 'here', name: hereName } : user ? { p: [user.lng, user.lat], kind: 'home' } : null,
    plan: async (from, l) => { await window.loadRoads(); const trip = window.planTrip(from, [l.lng, l.lat]); return { trip, best: rank(trip).best }; }
  };

  window.renderTrip = async (l) => {
    const box = $('trip'); if (!box) return;
    const from = here || (user && [user.lng, user.lat]);
    if (!from) {
      box.innerHTML = `<h3>How to get here</h3><p class="hint">See if a tricycle/bukyo or a jeep can take you, starting from where you are or from your home.</p>
        <div class="acts"><button class="btn" id="tripHere">Use my location</button><button class="btn ghost" id="tripSign">Pin my home</button></div>`;
      $('tripHere').onclick = e => locate(l, e.currentTarget);
      $('tripSign').onclick = () => openForm();
      return;
    }
    const title = `<h3>From ${here ? (hereName ? esc(hereName) : 'where you are') : 'your home'}</h3>`;
    box.innerHTML = `${title}<p class="hint">Finding routes…</p>`;
    try { await window.loadRoads(); }
    catch (e) { box.innerHTML = `${title}<p class="hint">The road data could not load. Check your connection and reopen this landmark.</p>`; return; }
    if (isOpen() !== l.id) return; // visitor moved on while loading
    trip = window.planTrip(from, [l.lng, l.lat]); tripTo = l;
    const { ms, best } = rank(trip);
    box.innerHTML = `${title}
      <div class="modes" role="radiogroup" aria-label="Choose how to travel">${ms.map(([k, m]) => {
        if (!m.ok) return `<div class="mode off">${ICON[k]}<span class="mt"><b>${m.label}</b><small>No route reaches here</small></span></div>`;
        return `<button class="mode" role="radio" aria-checked="${k === best}" data-m="${k}">${ICON[k]}<span class="mt"><b>${m.label}</b><small>${sub(m)}</small></span><span class="tm"><strong>${mins(m.minutes)}</strong>${k === best ? '<em>Best</em>' : ''}</span></button>`;
      }).join('')}</div>
      <ol class="steps" id="steps"></ol>
      <p class="hint">Walking all the way: ${isFinite(trip.walk.meters) ? `${km(trip.walk.meters)}, about ${mins(trip.walk.minutes)}` : 'no footpath found'}.</p>
      <p class="fine">Times and routes are estimates from OpenStreetMap roads, not official routes.</p>
      <button class="link" id="tripSwap">${here ? (user ? 'Start from my home instead' : (hereName ? 'Clear starting point' : 'Clear my location')) : 'Start from my location instead'}</button>`;
    $('tripSwap').onclick = e => { if (here) { setHere(null); window.clearTrip(); window.renderTrip(l); } else { const b = e.currentTarget; locate(l, b); } };
    box.querySelectorAll('.mode[data-m]').forEach(b => b.onclick = () => pick(b.dataset.m, true));
    // phones: the vehicles sit side by side; swiping to one picks it
    const row = box.querySelector('.modes');
    let swipeT;
    row.addEventListener('scroll', () => {
      clearTimeout(swipeT);
      swipeT = setTimeout(() => {
        if (row.scrollWidth <= row.clientWidth + 2) return;
        const x = row.getBoundingClientRect().left;
        const card = [...row.children].reduce((a, c) => Math.abs(c.getBoundingClientRect().left - x) < Math.abs(a.getBoundingClientRect().left - x) ? c : a);
        if (card.dataset.m && card.getAttribute('aria-checked') !== 'true') pick(card.dataset.m, true);
      }, 140);
    }, { passive: true });
    if (best) pick(best, false);
  };

  function pick(m, fit) {
    document.querySelectorAll('#trip .mode[data-m]').forEach(b => {
      b.setAttribute('aria-checked', b.dataset.m === m);
      if (b.dataset.m === m && fit) b.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'nearest', inline: 'start' });
      else if (b.dataset.m === m) b.parentElement.scrollLeft = b.offsetLeft - b.parentElement.offsetLeft; // show the picked card on phones
    });
    const t = trip.modes[m]; if (!t?.ok) return;
    $('steps').innerHTML = steps(t, tripTo);
    const f = l => ({ type: 'Feature', properties: { kind: l.kind, color: l.color || '#555' }, geometry: { type: 'LineString', coordinates: l.line } });
    draw({ type: 'FeatureCollection', features: t.legs.filter(l => l.line.length > 1).map(f) });
    animate(t);
    const all = t.legs.flatMap(l => l.line);
    const b = all.reduce((b, p) => [[Math.min(b[0][0], p[0]), Math.min(b[0][1], p[1])], [Math.max(b[1][0], p[0]), Math.max(b[1][1], p[1])]], [[180, 90], [-180, -90]]);
    const wide = wrap.clientWidth > 700;
    const go = () => map.fitBounds(b, { padding: wide ? { top: 110, bottom: 50, left: 60, right: 430 } : { top: 120, bottom: document.getElementById('panel').offsetHeight + 24, left: 72, right: 48 }, pitch: 40, maxZoom: 17, duration: RM ? 0 : 900 });
    if (fit || !map.isMoving()) go(); else map.once('moveend', go);
  }

  function draw(data) {
    if (!map.getSource('trip')) {
      map.addSource('trip', { type: 'geojson', data });
      map.addLayer({ id: 'trip-walk', type: 'line', source: 'trip', filter: ['==', ['get', 'kind'], 'walk'], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#4A4A4A', 'line-width': 3, 'line-dasharray': [.2, 1.8] } }, 'mask');
      map.addLayer({ id: 'trip-casing', type: 'line', source: 'trip', filter: ['==', ['get', 'kind'], 'ride'], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#FFFFFF', 'line-width': 11 } }, 'mask');
      map.addLayer({ id: 'trip-ride', type: 'line', source: 'trip', filter: ['==', ['get', 'kind'], 'ride'], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': ['get', 'color'], 'line-width': 6 } }, 'mask');
    } else map.getSource('trip').setData(data);
  }
  window.clearTrip = () => {
    trip = null; stopAnim();
    const empty = { type: 'FeatureCollection', features: [] };
    if (map.getSource('trip')) map.getSource('trip').setData(empty);
    if (map.getSource('trip-arrows')) map.getSource('trip-arrows').setData(empty);
  };

  /* ---------- trip animation: arrows flowing to the landmark, the vehicle driving there ---------- */
  const PERSON = '<svg viewBox="0 0 24 32" aria-hidden="true"><circle cx="12" cy="6" r="4.6" fill="#E9B48C" stroke="#C98E64"/><path d="M7.4 6a4.6 4.6 0 0 1 9.2 0q-4.6-2.6-9.2 0" fill="#4A3426"/><rect x="7" y="11" width="10" height="11" rx="4" fill="#EE6B7E" stroke="#C94F62"/><path class="legs" d="M10 21l-2 9M14 21l2 9" stroke="#5B7FA6" stroke-width="3" stroke-linecap="round"/></svg>';
  const rad = Math.PI / 180;
  const meters = (a, b) => { const k = Math.cos((a[1] + b[1]) / 2 * rad); return Math.hypot((b[0] - a[0]) * 111320 * k, (b[1] - a[1]) * 110540); };
  const bearing = (a, b) => { const y = Math.sin((b[0] - a[0]) * rad) * Math.cos(b[1] * rad), x = Math.cos(a[1] * rad) * Math.sin(b[1] * rad) - Math.sin(a[1] * rad) * Math.cos(b[1] * rad) * Math.cos((b[0] - a[0]) * rad); return (Math.atan2(y, x) / rad + 360) % 360; };
  // a line with cumulative distances, and a point-at-distance lookup
  const measure = line => { const c = [0]; for (let i = 1; i < line.length; i++) c.push(c[i - 1] + meters(line[i - 1], line[i])); return { line, c, len: c[c.length - 1] }; };
  const at = (g, d) => {
    const { line, c } = g; if (line.length < 2) return { p: line[0], b: 0 };
    d = Math.max(0, Math.min(d, g.len));
    let i = 1; while (i < c.length - 1 && c[i] < d) i++;
    const seg = c[i] - c[i - 1] || 1, f = (d - c[i - 1]) / seg, a = line[i - 1], b = line[i];
    return { p: [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f], b: bearing(a, b) };
  };

  // arrow icon: a white chevron with a soft outline, pointing north (rotated per point)
  const arrowImg = () => {
    const s = 2, w = 22, c = document.createElement('canvas'); c.width = c.height = w * s;
    const g = c.getContext('2d'); g.scale(s, s); g.lineJoin = 'round'; g.lineCap = 'round';
    g.beginPath(); g.moveTo(5, 15); g.lineTo(11, 7); g.lineTo(17, 15);
    g.strokeStyle = 'rgba(0,0,0,.28)'; g.lineWidth = 6; g.stroke();
    g.strokeStyle = '#FFFFFF'; g.lineWidth = 3.4; g.stroke();
    return { width: c.width, height: c.height, data: g.getImageData(0, 0, c.width, c.height).data };
  };

  let raf = 0, runner = null;
  function stopAnim() { cancelAnimationFrame(raf); raf = 0; runner?.remove(); runner = null; }

  function animate(t) {
    stopAnim();
    if (!map.hasImage('trip-arrow')) map.addImage('trip-arrow', arrowImg(), { pixelRatio: 2 });
    if (!map.getSource('trip-arrows')) {
      map.addSource('trip-arrows', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.addLayer({ id: 'trip-arrows', type: 'symbol', source: 'trip-arrows', layout: { 'icon-image': 'trip-arrow', 'icon-size': .8, 'icon-rotate': ['get', 'b'], 'icon-rotation-alignment': 'map', 'icon-pitch-alignment': 'map', 'icon-allow-overlap': true, 'icon-ignore-placement': true } }, 'mask');
    }
    const legs = t.legs.filter(l => l.line.length).map(l => ({ ...l, g: measure(l.line) }));
    const rides = legs.filter(l => l.kind === 'ride');
    const src = map.getSource('trip-arrows');

    const arrowsAt = phase => {
      const z = map.getZoom(), mpp = 40075016.686 * Math.cos(legs[0].line[0][1] * rad) / (512 * 2 ** z);
      const gap = 46 * mpp, feats = [];
      for (const r of rides) for (let d = (phase % 1) * gap; d < r.g.len; d += gap) { const q = at(r.g, d); feats.push({ type: 'Feature', properties: { b: q.b }, geometry: { type: 'Point', coordinates: q.p } }); }
      src.setData({ type: 'FeatureCollection', features: feats });
    };
    if (RM) { arrowsAt(.5); return; }

    // the traveller walks and rides each leg in turn, pauses at the landmark, then starts over
    const el = document.createElement('div');
    el.className = 'runner';
    el.innerHTML = `<div class="rv walk">${PERSON}</div><div class="rv ride"></div>`;
    const rideBox = el.querySelector('.ride');
    runner = new maplibregl.Marker({ element: el, anchor: 'bottom', pitchAlignment: 'viewport' }).setLngLat(legs[0].line[0]).addTo(map);
    // walking is drawn slower than riding; longer rides get more time
    const rideSec = Math.min(18, Math.max(8, rides.reduce((s, r) => s + r.g.len, 0) / 280));
    const totalRide = rides.reduce((s, r) => s + r.g.len, 0) || 1;
    legs.forEach(l => { l.sec = l.kind === 'walk' ? Math.min(5, 1.2 + l.g.len / 60) : Math.max(3, rideSec * l.g.len / totalRide); });
    const hold = 2, total = legs.reduce((s, l) => s + l.sec, 0) + hold;
    const start = performance.now();
    let face = 1, shown = '';
    const frame = now => {
      let s = ((now - start) / 1000) % total;
      arrowsAt((now - start) / 2000);
      let leg = legs[legs.length - 1], d = leg.g.len, arrived = true;
      for (const l of legs) {
        if (s < l.sec) { const u = s / l.sec; leg = l; d = (l.kind === 'ride' ? (u < .5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2) : u) * l.g.len; arrived = false; break; }
        s -= l.sec;
      }
      const riding = !arrived && leg.kind === 'ride';
      if (riding && shown !== leg.mode) { rideBox.innerHTML = ICON[leg.mode]; shown = leg.mode; }
      const q = at(leg.g, d), ahead = at(leg.g, d + 3);
      runner.setLngLat(q.p);
      const a = map.project(q.p), b = map.project(ahead.p);
      if (Math.abs(b.x - a.x) > .3) face = b.x < a.x ? -1 : 1;
      el.classList.toggle('riding', riding);
      el.classList.toggle('arrived', arrived);
      el.style.setProperty('--face', face);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
  }

  renderAcct();
  placeHome();
})();
