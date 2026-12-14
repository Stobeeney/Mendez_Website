(function () {
  const L = window.LANDMARKS, CATS = window.CATS;
  const byId = Object.fromEntries(L.map(l => [l.id, l]));
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const POBLACION = { center: [120.9052, 14.1287], zoom: 16.4, pitch: 52, bearing: -18 };
  const BOUNDS = [[120.8704, 14.1101], [120.9240, 14.1483]];

  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const catHTML = l => `<span class="cat"><i style="background:${CATS[l.cat].color}"></i>${esc(CATS[l.cat].label)} · ${esc(l.brgy)}</span>`;

  /* ---------- map ---------- */
  const map = new maplibregl.Map({
    container: 'map',
    style: buildCartoonStyle(window.MENDEZ_BOUNDARY),
    bounds: BOUNDS, fitBoundsOptions: { padding: { top: 24, bottom: 60, left: 24, right: 24 } },
    pitch: 30, bearing: -10,
    maxBounds: [[120.80, 14.05], [120.99, 14.21]],
    maxZoom: 19.5,
    attributionControl: { compact: true }
  });
  window.mendezMap = map; // handy for debugging in the console
  map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'bottom-left');
  map.scrollZoom.setWheelZoomRate(1 / 300);
  map.on('styleimagemissing', e => {
    if (e.id === 'tree' || e.id === 'tree-round') map.addImage(e.id, cartoonTree(e.id === 'tree' ? 'bushy' : 'round'), { pixelRatio: 2 });
  });
  map.on('style.load', () => map.setLight({ anchor: 'viewport', color: '#FFF8EE', intensity: .32, position: [1.3, 210, 35] }));

  /* loading + error state */
  const load = document.getElementById('load');
  document.getElementById('ldArt').innerHTML = renderSprite(byId.church).svg;
  let ready = false;
  const showTown = (ms = 0) => map.fitBounds(BOUNDS, { padding: { top: 24, bottom: 60, left: 24, right: 24 }, pitch: 30, bearing: -10, duration: RM ? 0 : ms });
  const reveal = () => {
    if (ready) return;
    ready = true;
    map.setMinZoom(map.getZoom() - .3); // never zoom out past the whole town
    load.classList.add('done');
    placeLabels();
  };
  // Show the map as soon as the first tiles arrive; 'load' waits for every tile.
  map.on('sourcedata', e => { if (e.tile && e.sourceId === 'openmaptiles') reveal(); });
  map.once('load', reveal);
  const fail = () => {
    if (ready) return;
    document.getElementById('ldMsg').textContent = 'The map could not load. Check your internet connection and try again.';
    document.getElementById('retry').hidden = false;
  };
  map.on('error', e => { if (!ready && /fetch|style|Failed|NetworkError/i.test(String(e?.error?.message || ''))) fail(); });
  setTimeout(fail, 25000);
  document.getElementById('retry').onclick = () => location.reload();

  /* ---------- sprite scale follows zoom ---------- */
  const wrap = document.getElementById('explore');
  const scale = () => {
    const z = map.getZoom();
    const s = Math.min(.95, Math.max(.16, .5 * Math.pow(1.45, z - 16)));
    wrap.style.setProperty('--s', s.toFixed(3));
    wrap.classList.toggle('far', z < 12);
    wrap.classList.toggle('mid', z < 15);
  };
  map.on('zoom', scale);

  /* ---------- markers ---------- */
  const markers = {};
  const sorted = [...L].sort((a, b) => b.lat - a.lat); // southern ones drawn in front
  sorted.forEach((l, i) => {
    const sp = renderSprite(l);
    const el = document.createElement('div');
    el.className = 'mk';
    el.dataset.id = l.id;
    el.tabIndex = 0;
    el.setAttribute('role', 'button');
    el.setAttribute('aria-label', l.name);
    el.style.zIndex = 10 + i;
    el.innerHTML = `<div class="lab"><i style="background:${CATS[l.cat].color}"></i>${esc(l.name)}</div><div class="spr" style="--w:${sp.w.toFixed(0)};animation-delay:-${(i * .7) % 4.5}s">${sp.svg}</div>`;
    markers[l.id] = new maplibregl.Marker({ element: el, anchor: 'bottom', offset: [0, 10] }).setLngLat([l.lng, l.lat]).addTo(map);
  });
  scale();
  const mkEl = id => markers[id].getElement();

  // Hide labels that collide; landmarks listed first in data.js win (barangay halls last).
  const front = [...L].sort((a, b) => (a.cat === 'brgy') - (b.cat === 'brgy'));
  function placeLabels() {
    const kept = [];
    for (const l of front) {
      const el = mkEl(l.id);
      el.classList.remove('hide-lab');
      if (el.classList.contains('dim')) continue;
      const r = el.querySelector('.lab').getBoundingClientRect();
      const hit = kept.some(k => r.left < k.right + 4 && r.right > k.left - 4 && r.top < k.bottom + 2 && r.bottom > k.top - 2);
      if (hit) el.classList.add('hide-lab'); else kept.push(r);
    }
  }
  map.on('moveend', e => { if (!e.parallax) placeLabels(); });
  map.on('zoomend', () => requestAnimationFrame(placeLabels));

  /* ---------- hover card ---------- */
  const card = document.getElementById('card');
  let openId = null;
  const clearOn = () => document.querySelectorAll('.mk.on').forEach(e => { if (e.dataset.id !== openId) { e.classList.remove('on'); e.style.zIndex = e.dataset.z || e.style.zIndex; } });
  const showCard = id => {
    const l = byId[id], el = mkEl(id);
    clearOn();
    el.classList.add('on');
    el.dataset.z = el.dataset.z || el.style.zIndex;
    el.style.zIndex = 999;
    if (openId) return;
    card.innerHTML = `<h3>${esc(l.name)}</h3>${catHTML(l)}<p>${esc(l.blurb)}</p><div class="go">Click to explore →</div>`;
    const r = el.querySelector('.spr').getBoundingClientRect(), w = wrap.getBoundingClientRect(), cw = card.offsetWidth, ch = card.offsetHeight;
    let x = r.right - w.left + 12; if (x + cw > w.width - 12) x = r.left - w.left - cw - 12;
    x = Math.max(12, Math.min(x, w.width - cw - 12));
    let y = r.top - w.top + r.height / 2 - ch / 2; y = Math.max(12, Math.min(y, w.height - ch - 12));
    card.style.left = x + 'px'; card.style.top = y + 'px';
    card.classList.add('show');
  };
  const hideCard = () => { card.classList.remove('show'); clearOn(); };
  map.on('movestart', e => { if (!e.parallax) card.classList.remove('show'); });

  /* ---------- panel ---------- */
  const panel = document.getElementById('panel');
  let filter = 'all', query = '';
  const visible = l => (filter === 'all' || l.cat === filter) && (!query || l.name.toLowerCase().includes(query));
  const fill = id => {
    const l = byId[id];
    const art = document.getElementById('pArt');
    art.classList.toggle('photo', !!l.photo);
    art.innerHTML = l.photo
      ? `<img src="${esc(l.photo.src)}" alt="Photo of ${esc(l.name)}" loading="eager" decoding="async"><span class="badge">${renderSprite(l).svg}</span>
         <a class="credit" href="${esc(l.photo.page)}" target="_blank" rel="noopener">Photo: ${esc(l.photo.credit)} · ${esc(l.photo.license)}</a>`
      : renderSprite(l).svg;
    // Own photos: drop images/<landmark id>.jpg in the folder and it shows here, no code change needed.
    if (!l.photo) {
      const img = new Image(), id = l.id;
      img.onload = () => {
        if (openId !== id) return;
        art.classList.add('photo');
        art.innerHTML = `<img src="${img.src}" alt="Photo of ${esc(l.name)}"><span class="badge">${renderSprite(l).svg}</span>`;
      };
      img.src = `images/${id}.jpg`;
    }
    document.getElementById('pBody').innerHTML = `<h2>${esc(l.name)}</h2>${catHTML(l)}
      <section class="trip" id="trip" aria-live="polite"></section>
      <p>${esc(l.body)}</p>
      <ul style="--c:${CATS[l.cat].color}">${l.tips.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
      <a class="dir" href="https://www.google.com/maps/dir/?api=1&destination=${l.lat},${l.lng}" target="_blank" rel="noopener">Open in Google Maps</a>
      <div class="meta">Location from OpenStreetMap. Description is sample text.</div>`;
    window.renderTrip?.(l);
  };
  const open = id => {
    const l = byId[id], el = mkEl(id);
    hideCard();
    openId = id;
    document.querySelectorAll('.mk.on').forEach(e => e.classList.remove('on'));
    el.classList.add('on'); el.style.zIndex = 999;
    el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
    const wide = wrap.clientWidth > 700;
    map.flyTo({ center: [l.lng, l.lat], zoom: Math.max(map.getZoom(), 17.2), pitch: 55, offset: wide ? [-180, 60] : [0, -90], duration: RM ? 0 : 1100, essential: true });
    setTimeout(() => {
      el.classList.remove('pop');
      fill(id);
      panel.classList.add('open'); panel.setAttribute('aria-hidden', 'false');
      document.getElementById('close').focus({ preventScroll: true });
    }, RM ? 0 : 420);
  };
  const close = () => {
    if (!openId) return;
    const id = openId; openId = null;
    panel.classList.remove('open'); panel.setAttribute('aria-hidden', 'true');
    window.clearTrip?.();
    clearOn();
    mkEl(id).focus({ preventScroll: true });
  };
  const step = d => { const vis = L.filter(visible); if (!vis.length) return; const i = vis.findIndex(l => l.id === openId); open(vis[(i + d + vis.length) % vis.length].id); };
  document.getElementById('close').onclick = close;
  document.getElementById('prev').onclick = () => step(-1);
  document.getElementById('next').onclick = () => step(1);
  addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  window.mendezApp = { map, open, close, wrap, isOpen: () => openId };

  /* marker events (delegated) */
  const mapEl = document.getElementById('map');
  const hit = e => e.target.closest?.('.mk')?.dataset.id;
  mapEl.addEventListener('mouseover', e => { const id = hit(e); if (id) showCard(id); });
  mapEl.addEventListener('mouseout', e => { const id = hit(e); if (id && !e.relatedTarget?.closest?.(`.mk[data-id="${id}"]`)) hideCard(); });
  mapEl.addEventListener('click', e => { const id = hit(e); if (id) { e.stopPropagation(); open(id); } });
  mapEl.addEventListener('focusin', e => { const id = hit(e); if (id) showCard(id); });
  mapEl.addEventListener('focusout', e => { if (hit(e)) hideCard(); });
  mapEl.addEventListener('keydown', e => { const id = hit(e); if (id && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); open(id); } });

  /* ---------- the town gently tilts toward the mouse, like looking around a diorama ---------- */
  if (!RM && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const MAXB = 7, MAXP = 5;           // degrees of bearing / pitch swing
    let tx = 0, ty = 0, cx = 0, cy = 0, raf = 0, busy = false;
    const tick = () => {
      raf = 0;
      if (busy || openId || window.mendezPause) { tx = ty = 0; }
      const nx = cx + (tx - cx) * .08, ny = cy + (ty - cy) * .08;
      const db = (nx - cx) * MAXB, dp = (ny - cy) * MAXP;
      cx = nx; cy = ny;
      if (!busy && (Math.abs(db) > .001 || Math.abs(dp) > .001)) {
        map.jumpTo({ bearing: map.getBearing() + db, pitch: Math.min(60, Math.max(0, map.getPitch() + dp)) }, { parallax: true });
      }
      if (Math.abs(tx - cx) > .002 || Math.abs(ty - cy) > .002) raf = requestAnimationFrame(tick);
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(tick); };
    mapEl.addEventListener('mousemove', e => {
      const r = mapEl.getBoundingClientRect();
      tx = ((e.clientX - r.left) / r.width - .5) * 2;   // -1 .. 1
      ty = ((e.clientY - r.top) / r.height - .5) * -2;  // look down when the mouse is low
      kick();
    });
    mapEl.addEventListener('mouseleave', () => { tx = ty = 0; kick(); });
    // jumpTo would cancel a drag in progress, so hold still while a button is down
    let down = false;
    mapEl.addEventListener('pointerdown', () => { down = true; busy = true; }, true);
    addEventListener('pointerup', () => { if (down) { down = false; setTimeout(() => { if (!map.isMoving()) busy = false; }, 150); } });
    // pause while the visitor drags, zooms or the camera flies somewhere
    map.on('movestart', e => { if (!e.parallax) busy = true; });
    map.on('moveend', e => { if (!e.parallax && !down) { busy = false; kick(); } });
  }

  /* ---------- view buttons ---------- */
  document.getElementById('town').onclick = () => { close(); showTown(1400); };
  document.getElementById('poblacion').onclick = () => { close(); map.flyTo({ ...POBLACION, duration: RM ? 0 : 1400 }); };

  /* ---------- filters + search ---------- */
  const chips = document.getElementById('chips');
  const used = [...new Set(L.map(l => l.cat))];
  chips.innerHTML = `<button id="f-all" data-f="all" aria-pressed="true">All</button>` +
    used.map(c => `<button id="f-${c}" data-f="${c}" aria-pressed="false"><i style="background:${CATS[c].color}"></i>${esc(CATS[c].label)}</button>`).join('');
  const apply = () => {
    for (const l of L) {
      const on = visible(l);
      mkEl(l.id).classList.toggle('dim', !on);
    }
    if (openId && !visible(byId[openId])) close();
    placeLabels();
  };
  chips.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    filter = b.dataset.f;
    for (const x of chips.children) x.setAttribute('aria-pressed', x === b);
    apply();
  };
  const q = document.getElementById('q');
  q.addEventListener('input', () => { query = q.value.trim().toLowerCase(); apply(); });
  q.addEventListener('keydown', e => { if (e.key === 'Enter') { const m = L.find(visible); if (m) { wrap.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'center' }); open(m.id); } } });

  /* ---------- landmark finder (searchable list) ---------- */
  const grid = document.getElementById('grid'), lq = document.getElementById('lq'), empty = document.getElementById('empty');
  const thumbs = {};
  const norm = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const hay = l => norm([l.name, l.brgy, CATS[l.cat].label].join(' '));
  const rows = list => list.map(l => `<button class="lr" data-go="${l.id}"><span class="th">${thumbs[l.id] ||= renderSprite(l).svg}</span><span class="tx"><b>${esc(l.name)}</b>${catHTML(l)}</span></button>`).join('');
  const renderList = () => {
    const words = norm(lq.value.trim()).split(/\s+/).filter(Boolean);
    const hits = words.length ? L.filter(l => words.every(w => hay(l).includes(w))) : L;
    const shown = words.length ? hits.slice(0, 12) : [];
    grid.innerHTML = rows(shown);
    empty.hidden = !words.length || hits.length > 0;
    if (!hits.length) empty.textContent = `No landmarks match “${lq.value.trim()}”. Try a barangay name, or a word like school or church.`;
    document.getElementById('lcount').textContent = words.length ? (hits.length > 12 ? `Top 12 of ${hits.length}` : `${hits.length} ${hits.length === 1 ? 'result' : 'results'}`) : '';
  };
  lq.addEventListener('input', renderList);
  renderList();
  grid.onclick = e => {
    const b = e.target.closest('[data-go]'); if (!b) return;
    wrap.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'center' });
    setTimeout(() => open(b.dataset.go), RM ? 0 : 450);
  };
})();
