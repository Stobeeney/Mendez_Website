(function () {
  const L = window.LANDMARKS, CATS = window.CATS;
  const byId = Object.fromEntries(L.map(l => [l.id, l]));
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Barangay centres, from the OpenStreetMap place labels in the map tiles.
  const BRGY_AT = {
    'Anuling Cerca I': [120.89195, 14.12751],
    'Anuling Cerca II': [120.88783, 14.1276],
    'Anuling Lejos I': [120.89434, 14.12033],
    'Anuling Lejos II': [120.89532, 14.11562],
    'Asis I': [120.90007, 14.13696],
    'Asis II': [120.90259, 14.13554],
    'Asis III': [120.9016, 14.13744],
    'Banayad': [120.9161, 14.13071],
    'Bukal': [120.91438, 14.12356],
    'Galicia I': [120.90557, 14.12809],
    'Galicia II': [120.9061, 14.12637],
    'Galicia III': [120.90929, 14.11978],
    'Miguel Mojica': [120.9098, 14.13134],
    'Palocpoc I': [120.87769, 14.1287],
    'Palocpoc II': [120.87562, 14.13371],
    'Panungyan I': [120.89584, 14.13388],
    'Panungyan II': [120.89531, 14.13729],
    'Poblacion I': [120.90603, 14.12924],
    'Poblacion II': [120.90565, 14.1303],
    'Poblacion III': [120.90564, 14.13187],
    'Poblacion IV': [120.90399, 14.13132],
    'Poblacion V': [120.90348, 14.13257],
    'Poblacion VI': [120.90497, 14.13354],
    'Poblacion VII': [120.9027, 14.13368]
  };
  const BOUNDS = [[120.8704, 14.1101], [120.9240, 14.1483]];

  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const catHTML = l => `<span class="cat">${esc(CATS[l.cat].label)} · ${esc(l.brgy)}</span>`;

  // room for the search bar and filters that float over the map
  const PAD = () => innerWidth > 700 ? { top: 76, bottom: 36, left: 24, right: 24 } : { top: 112, bottom: 40, left: 8, right: 8 };

  /* ---------- map ---------- */
  // Phones and tablets get a lighter map: same look, fewer pixels to draw and nothing redrawn while it sits still
  const LITE = window.mendezLite = innerWidth <= 700 || matchMedia('(pointer: coarse)').matches;
  document.documentElement.classList.toggle('lite', LITE);
  const map = new maplibregl.Map({
    ...(LITE && { pixelRatio: Math.min(devicePixelRatio || 1, 1.5), fadeDuration: 0 }),
    container: 'map',
    style: buildCartoonStyle(window.MENDEZ_BOUNDARY),
    bounds: BOUNDS, fitBoundsOptions: { padding: PAD() },
    pitch: 30, bearing: -10,
    maxBounds: [[120.76, 14.02], [121.03, 14.24]],
    maxZoom: 19.5,
    attributionControl: { compact: true }
  });
  // The map fills the screen below the header and filters
  const fitWrap = () => document.documentElement.style.setProperty('--top', Math.round(document.getElementById('explore').getBoundingClientRect().top + scrollY) + 'px');
  fitWrap(); addEventListener('resize', fitWrap); document.fonts && document.fonts.ready.then(fitWrap);
  window.mendezMap = map; // handy for debugging in the console
  // phones: the map credit folds into its (i) button at the first touch
  map.once('dragstart', () => { if (innerWidth <= 700) document.querySelector('.maplibregl-ctrl-attrib')?.classList.remove('maplibregl-compact-show'); });
  map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'bottom-left');
  map.scrollZoom.setWheelZoomRate(1 / 300);
  map.on('styleimagemissing', e => {
    if (e.id === 'tree' || e.id === 'tree-round') map.addImage(e.id, cartoonTree(e.id === 'tree' ? 'bushy' : 'round'), { pixelRatio: 2 });
  });
  map.on('style.load', () => map.setLight({ anchor: 'viewport', color: '#FFF8EE', intensity: .2, position: [1.3, 210, 35] }));

  /* loading + error state */
  const load = document.getElementById('load');
  document.getElementById('ldArt').innerHTML = renderSprite(byId.church).svg;
  let ready = false;
  let townView = null; // the exact opening view, so coming back to the whole town always looks the same
  const showTown = (ms = 0) => townView && townView.w === innerWidth ? map.flyTo({ ...townView, duration: RM ? 0 : ms, essential: true }) : map.fitBounds(BOUNDS, { padding: PAD(), pitch: 30, bearing: -10, duration: RM ? 0 : ms });
  const reveal = () => {
    if (ready) return;
    ready = true;
    townView = { center: map.getCenter(), zoom: map.getZoom(), pitch: map.getPitch(), bearing: map.getBearing(), w: innerWidth };
    map.setMinZoom(map.getZoom() - 1); // a little room to see the neighbouring towns
    load.classList.add('done');
    placeLabels();
    // opening: glide down to the town while the landmarks pop up, once per visit and never over a shared link
    let first = true; try { first = !sessionStorage.getItem('mendez.seen'); sessionStorage.setItem('mendez.seen', '1'); } catch (e) { }
    if (!RM && first && !location.hash) {
      map.jumpTo({ zoom: map.getZoom() - .8, pitch: 0, bearing: -38 });
      showTown(2600);
      sorted.forEach((l, i) => { const el = mkEl(l.id); el.style.setProperty('--d', .5 + i * .03 + 's'); el.classList.add('in'); });
      setTimeout(() => document.querySelectorAll('.mk.in').forEach(el => el.classList.remove('in')), 2700);
    }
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
    const s = Math.min(.65, Math.max(.11, .33 * Math.pow(1.45, z - 16))); // about a third smaller than before, so the town looks less crowded
    wrap.style.setProperty('--s', s.toFixed(LITE ? 2 : 3)); // coarser steps on phones, so sprites are not resized on every frame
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
    el.innerHTML = `<div class="lab">${esc(l.name)}</div><div class="spr" style="--w:${sp.w.toFixed(0)};animation-delay:-${(i * .7) % 4.5}s">${sp.svg}</div>`;
    markers[l.id] = new maplibregl.Marker({ element: el, anchor: 'bottom', offset: [0, 10] }).setLngLat([l.lng, l.lat]).addTo(map);
  });
  scale();
  const mkEl = id => markers[id].getElement();

  // Hide labels that collide; landmarks listed first in data.js win (barangay halls last).
  const front = [...L].sort((a, b) => (a.cat === 'brgy') - (b.cat === 'brgy'));
  function placeLabels() {
    const kept = [];
    // a name may not cover the middle of another landmark's building
    const mids = front.map(l => { const el = mkEl(l.id); if (el.classList.contains('dim') || el.classList.contains('out')) return null; const r = el.querySelector('.spr').getBoundingClientRect(); return { id: l.id, x: r.left + r.width / 2, y: r.top + r.height / 2 }; }).filter(Boolean);
    for (const l of front) {
      const el = mkEl(l.id);
      el.classList.remove('hide-lab');
      if (el.classList.contains('dim') || el.classList.contains('out')) continue;
      const r = el.querySelector('.lab').getBoundingClientRect();
      const hit = kept.some(k => r.left < k.right + 4 && r.right > k.left - 4 && r.top < k.bottom + 2 && r.bottom > k.top - 2);
      const covers = mids.some(m => m.id !== l.id && m.x > r.left && m.x < r.right && m.y > r.top - 2 && m.y < r.bottom + 2);
      if (hit || covers) el.classList.add('hide-lab'); else kept.push(r);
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
    if (openId || !matchMedia('(hover: hover)').matches) return; // the preview card is for mouse users; a tap opens the place
    card.innerHTML = `<h3>${esc(l.name)}</h3>${catHTML(l)}<p>${esc(l.blurb)}</p><div class="go">Click for details</div>`;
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
  const plain = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, '');
  const text = Object.fromEntries(L.map(l => [l.id, plain(`${l.name} ${l.brgy} ${CATS[l.cat].label}`)]));
  const matches = l => query.split(/\s+/).every(w => text[l.id].includes(w));
  const visible = l => (filter === 'all' || l.cat === filter) && (!query || matches(l));
  // every landmark has its own link, e.g. /#paradizoo
  const setHash = id => history.replaceState(null, '', id ? '#' + id : location.pathname + location.search);
  const share = async l => {
    const url = location.origin + location.pathname + '#' + l.id;
    if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ title: l.name, text: `${l.name}, Mendez, Cavite`, url }); } catch (e) { } return; }
    let ok = false;
    try { await navigator.clipboard.writeText(url); ok = true; } catch (e) { }
    if (!ok) { // older and in-app browsers
      const t = document.createElement('textarea'); t.value = url; t.style.cssText = 'position:fixed;opacity:0'; panel.append(t); t.select();
      try { ok = document.execCommand('copy'); } catch (e) { }
      t.remove();
    }
    window.mendezToast?.(ok ? 'Link copied. Paste it in a chat to share this place.' : `Copy this link: ${url}`);
  };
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
      <button class="more" id="pMore" aria-expanded="false">More details</button>
      <p>${esc(l.body)}</p>
      <ul style="--c:${CATS[l.cat].color}">${l.tips.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
      <div class="acts"><a class="dir" href="https://www.google.com/maps/dir/?api=1&destination=${l.lat},${l.lng}" target="_blank" rel="noopener">Open in Google Maps</a><button class="btn ghost" id="pShare">Share</button></div>
      <div class="meta">Location from OpenStreetMap. The description has not been checked by the town yet.</div>`;
    document.getElementById('pShare').onclick = () => share(l);
    window.renderTrip?.(l);
    // phones: the sheet starts small; "More details" opens the description, tips and photo credit
    panel.classList.remove('full');
    const more = document.getElementById('pMore');
    more.onclick = () => {
      const full = panel.classList.toggle('full');
      more.setAttribute('aria-expanded', full);
      more.textContent = full ? 'Less' : 'More details';
    };
  };
  const open = id => {
    const l = byId[id], el = mkEl(id);
    hideCard();
    openId = id; setHash(id);
    document.querySelectorAll('.mk.on').forEach(e => e.classList.remove('on'));
    el.classList.add('on'); el.style.zIndex = 999;
    el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
    const wide = wrap.clientWidth > 700;
    map.flyTo({ center: [l.lng, l.lat], zoom: Math.max(map.getZoom(), 17.2), pitch: 55, offset: wide ? [-180, 60] : [0, -40], duration: RM ? 0 : 1100, essential: true });
    setTimeout(() => {
      el.classList.remove('pop');
      if (openId !== id) return; // closed or moved on already
      fill(id);
      panel.classList.add('open'); wrap.classList.add('has-panel'); panel.inert = false; panel.setAttribute('aria-hidden', 'false');
      document.getElementById('close').focus({ preventScroll: true });
    }, RM ? 0 : 420);
  };
  const close = () => {
    if (!openId) return;
    const id = openId; openId = null; setHash('');
    panel.classList.remove('open'); wrap.classList.remove('has-panel'); panel.setAttribute('aria-hidden', 'true');
    window.clearTrip?.();
    clearOn();
    mkEl(id).focus({ preventScroll: true });
    panel.inert = true;
  };
  panel.inert = true;
  const step = d => { const vis = L.filter(visible); if (!vis.length) return; const i = vis.findIndex(l => l.id === openId); open(vis[(i + d + vis.length) % vis.length].id); };
  document.getElementById('close').onclick = close;
  document.getElementById('prev').onclick = () => step(-1);
  document.getElementById('next').onclick = () => step(1);
  addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  window.mendezApp = { map, brgyAt: BRGY_AT, open, close, wrap, isOpen: () => openId };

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
  const brgySel = document.getElementById('brgyGo');
  brgySel.innerHTML = '<option value="" hidden>Go to barangay</option><option value="town">Whole town</option>' + Object.keys(BRGY_AT).map(b => `<option>${esc(b)}</option>`).join('');
  brgySel.onchange = () => {
    const b = brgySel.value; if (!b) return;
    close();
    if (b === 'town') { showTown(1400); return; }
    // the Poblacion and nearby barangays are small, so fly in closer
    const small = /^(Poblacion|Asis|Galicia I+$|Miguel)/.test(b);
    map.flyTo({ center: BRGY_AT[b], zoom: small ? 17 : 16, pitch: 52, bearing: -18, duration: RM ? 0 : 1400 });
  };
  map.on('movestart', e => { if (e.originalEvent) brgySel.value = ''; });


  /* ---------- filters + search ---------- */
  const chips = document.getElementById('chips');
  const used = [...new Set(L.map(l => l.cat))];
  chips.innerHTML = `<button id="f-all" data-f="all" aria-pressed="true">All</button>` +
    used.map(c => `<button id="f-${c}" data-f="${c}" aria-pressed="false">${c === 'brgy' ? 'Barangay halls' : esc(CATS[c].label)}</button>`).join('');
  let applySeq = 0;
  const apply = () => {
    const my = ++applySeq, coming = [], going = [];
    for (const l of L) {
      const el = mkEl(l.id), on = visible(l), hidden = el.classList.contains('dim') || el.classList.contains('out');
      if (on && hidden) coming.push(el);
      else if (!on && !hidden) going.push(el);
    }
    for (const el of going) { el.classList.remove('in'); el.classList.add('out'); }
    // new markers pop up top to bottom, like a wave across the town
    coming.sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top);
    const step = Math.min(0.03, 0.4 / Math.max(1, coming.length));
    coming.forEach((el, i) => {
      el.classList.remove('dim', 'out', 'in');
      el.style.setProperty('--d', (going.length ? 0.12 : 0) + i * step + 's');
      void el.offsetWidth;
      el.classList.add('in');
    });
    if (openId && !visible(byId[openId])) close();
    placeLabels();
    setTimeout(() => {
      if (my !== applySeq) return;
      for (const el of going) { el.classList.remove('out'); el.classList.add('dim'); }
    }, 230);
    setTimeout(() => { if (my === applySeq) document.querySelectorAll('.mk.in').forEach(el => el.classList.remove('in')); }, 1200);
  };
  chips.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    filter = b.dataset.f;
    for (const x of chips.children) x.setAttribute('aria-pressed', x === b);
    apply();
  };
  const q = document.getElementById('q'), found = document.getElementById('found');
  let hits = [], at = -1;
  const showFound = on => { found.hidden = !on; q.setAttribute('aria-expanded', on); if (!on) { at = -1; q.removeAttribute('aria-activedescendant'); } };
  const mark = i => {
    at = i;
    [...found.querySelectorAll('[role=option]')].forEach((o, k) => { o.setAttribute('aria-selected', k === i); if (k === i) { o.scrollIntoView({ block: 'nearest' }); q.setAttribute('aria-activedescendant', o.id); } });
  };
  const search = () => {
    query = plain(q.value.trim());
    apply();
    if (!query) { showFound(false); return; }
    // names that start with the words come first
    hits = L.filter(visible).sort((a, b) => plain(b.name).startsWith(query) - plain(a.name).startsWith(query)).slice(0, 6);
    found.innerHTML = hits.length
      ? hits.map((l, i) => `<div role="option" id="hit-${i}" data-id="${l.id}" aria-selected="false">${renderSprite(l).svg}<span><b>${esc(l.name)}</b>${esc(CATS[l.cat].label)} · ${esc(l.brgy)}</span></div>`).join('')
      : `<p>No place found for “${esc(q.value.trim())}”${filter !== 'all' ? ` in ${esc(CATS[filter].label)}` : ''}.</p>`;
    showFound(true); at = -1;
  };
  const go = id => { q.value = ''; query = ''; showFound(false); apply(); q.blur(); open(id); };
  q.addEventListener('input', search);
  q.addEventListener('focus', () => { if (q.value.trim()) search(); });
  q.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { if (!found.hidden && hits.length) { e.preventDefault(); mark((at + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % hits.length); } }
    else if (e.key === 'Enter') { const m = hits[Math.max(at, 0)]; if (query && m) go(m.id); }
    else if (e.key === 'Escape' && !found.hidden) { e.stopPropagation(); showFound(false); }
  });
  found.addEventListener('pointerdown', e => e.preventDefault()); // keep focus in the box until the click lands
  found.addEventListener('click', e => { const o = e.target.closest('[role=option]'); if (o) go(o.dataset.id); });
  document.addEventListener('click', e => { if (!document.getElementById('search').contains(e.target)) showFound(false); });

  /* ---------- links to one landmark ---------- */
  const fromHash = () => { const id = decodeURIComponent(location.hash.slice(1)); if (Object.hasOwn(byId, id) && id !== openId) open(id); };
  addEventListener('hashchange', fromHash);
  // after account.js has loaded, so the route shows too
  addEventListener('load', () => setTimeout(fromHash, 300));
})();
