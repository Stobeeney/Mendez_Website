// Holiday looks for the map, going by the date in Mendez:
//   December 1 to 26: Paskong Pinoy, with parols, strings of lights and a garland under the header.
//   December 27 to January 6: Bagong Taon, with torotot, gold stars, banderitas and fireworks.
// To preview at any time of year add ?pasko=1 or ?newyear=1 to the address; ?pasko=0 hides both.
(function () {
  const ask = new URLSearchParams(location.search), forced = ask.get('pasko') ?? ask.get('newyear'), KEY = 'mendez.pasko';
  const [mo, day, yr] = new Date().toLocaleDateString('en-US', { timeZone: 'Asia/Manila', year: 'numeric', month: 'numeric', day: 'numeric' }).split('/').map(Number);
  const NY = ask.get('newyear') === '1' || (forced === null && ((mo === 12 && day >= 27) || mo === 1)), YEAR = mo === 1 ? yr : yr + 1;
  const season = forced ? forced !== '0' : mo === 12 || (mo === 1 && day <= 6);
  if (!season) return;
  let on = true; try { on = localStorage.getItem(KEY) !== 'off'; } catch (e) { }
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches, root = document.documentElement;
  const LITE = window.mendezLite; // phones: fewer bulbs, and they stay lit instead of taking turns
  const BULBS = NY ? ['#FFC93C', '#FFE9A8', '#FF7E8A', '#7CC4F5'] : ['#FF6B6B', '#FFC93C', '#4FC98A', '#5AB4F0'];

  /* ---------- pictures ---------- */
  const star = (R, r) => Array.from({ length: 10 }, (_, i) => { const a = Math.PI * (i / 5 - .5), q = i % 2 ? r : R; return `${(20 + q * Math.cos(a)).toFixed(1)},${(20 + q * Math.sin(a)).toFixed(1)}`; }).join(' ');
  const KULAY = [['#EE4B55', '#FFD65C', '#C4323D'], ['#3FB37F', '#FFE08A', '#2A8C60'], ['#F08A2C', '#FFF0B8', '#C96A14'], ['#D9528A', '#FFD9A0', '#B03A6C']];
  // a star lantern with a ring, a lighter heart and two tails
  const parol = ([a, b, c]) => `<g stroke-linejoin="round" stroke-linecap="round"><g stroke="${c}" stroke-width="1.6" fill="${b}"><path d="M11 33l-3 13 3-2 2 3 3-12Z"/><path d="M29 33l3 13-3-2-2 3-3-12Z"/></g>
    <circle cx="20" cy="20" r="17.5" fill="none" stroke="${b}" stroke-width="3"/><polygon points="${star(19.4, 9.6)}" fill="${a}" stroke="${c}" stroke-width="1"/><polygon points="${star(8, 3.8)}" fill="${b}"/></g>`;
  // New Year: a torotot (paper horn) and a gold star with streamers
  const torotot = ([a, b, c]) => `<g stroke-linejoin="round" stroke-linecap="round"><path d="M9 37 25 5 38 15Z" fill="${a}" stroke="${c}" stroke-width="1.4"/><path d="M14.2 26.6 19 28.9 24 25.4 18.8 17.400Z" fill="${b}"/><path d="M22 11 30.6 20.5 34.3 17.7 24.5 6Z" fill="${b}"/><ellipse cx="31.5" cy="10" rx="8.2" ry="3.6" transform="rotate(37.6 31.5 10)" fill="${c}"/><path d="M9 37l-3 5" stroke="${c}" stroke-width="3.4"/><path d="M12 33q9 1 8 8t6 7M12 33q4 4 1 9t2 8" fill="none" stroke="${b}" stroke-width="2"/></g>`;
  const gold = ([a, b, c]) => `<g stroke-linejoin="round" stroke-linecap="round"><path d="M15 30q-5 5-2 10t-3 9M25 30q5 5 2 10t3 9" fill="none" stroke="${b}" stroke-width="2.4"/><polygon points="${star(18, 8.5)}" fill="${a}" stroke="${c}" stroke-width="1.6"/><path d="M20 9.5 22.4 16.4" stroke="#fff" stroke-width="2" opacity=".8"/></g>`;
  const SAYA = [['#EE4B55', '#FFD65C', '#C4323D'], ['#FFD04A', '#EE6B78', '#D59B22'], ['#3E8FD8', '#FFE08A', '#2A6CAB'], ['#FFD04A', '#5AAEE8', '#D59B22']];
  const nyPost = k => `<svg viewBox="0 0 40 92" aria-hidden="true"><path d="M20 24V90" stroke="#B98A55" stroke-width="3" stroke-linecap="round"/>${(k % 2 ? gold : torotot)(SAYA[k % 4])}</svg>`;
  // the new year on a stand, for the municipal hall
  const sign = `<svg viewBox="0 0 84 92" aria-hidden="true"><path d="M20 58V90M64 58V90" stroke="#B98A55" stroke-width="4" stroke-linecap="round"/><rect x="3" y="30" width="78" height="33" rx="8" fill="#fff" stroke="#E2B53C" stroke-width="3"/>
    <text x="42" y="55.5" text-anchor="middle" font-family="Outfit,Figtree,sans-serif" font-weight="700" font-size="25.5" letter-spacing=".5">${[...String(YEAR)].map((n, i) => `<tspan fill="${['#EE4B55', '#E09A1B', '#2E9E6B', '#3E8FD8'][i]}">${n}</tspan>`).join('')}</text>
    <g transform="translate(25 0) scale(.85)"><polygon points="${star(18, 8.5)}" fill="#FFD04A" stroke="#D59B22" stroke-width="1.8"/></g></svg>`;
  // the same lantern on a bamboo post
  const post = k => NY ? nyPost(k) : `<svg viewBox="0 0 40 92" aria-hidden="true"><path d="M20 38V90" stroke="#B98A55" stroke-width="3" stroke-linecap="round"/>${parol(KULAY[k % KULAY.length])}</svg>`;
  const tree = `<svg viewBox="0 0 60 92" aria-hidden="true"><rect x="26" y="76" width="8" height="13" rx="2" fill="#A8774E"/><g fill="#4FA868" stroke="#37864E" stroke-width="1.6" stroke-linejoin="round"><path d="M30 44 54 78H6Z"/><path d="M30 28 49 58H11Z"/><path d="M30 14 43 38H17Z"/></g>
    <g fill="none" stroke="#FFE08A" stroke-width="1.8" stroke-linecap="round"><path d="M20 36q10 6 21-1M15 55q15 8 31-1M11 74q19 7 39-1"/></g>
    <g>${[[23, 37, 0], [37, 36, 3], [19, 57, 1], [31, 59, 0], [42, 56, 2], [15, 75, 3], [27, 77, 2], [39, 76, 1], [47, 74, 0]].map(([x, y, k]) => `<circle cx="${x}" cy="${y}" r="2.6" fill="${BULBS[k]}"/>`).join('')}</g>
    <g transform="translate(16 -1) scale(.7)"><polygon points="${star(15, 6.4)}" fill="#FFD65C" stroke="#D9A62E" stroke-width="1.6"/></g></svg>`;

  /* ---------- garland under the header (both pages) ---------- */
  const header = document.querySelector('header');
  const drop = (x, y, k) => `<g class="b b${k % 3}"><path d="M${x} ${y - 1}v3" stroke="#5E7F62" stroke-width="2"/><path d="M${x - 2.8} ${y + 4}a2.8 2.8 0 0 1 5.6 0c0 2.6-1.4 4.4-2.8 5.6-1.4-1.2-2.8-3-2.8-5.6Z" fill="${BULBS[k % 4]}"/></g>`;
  const FLAGS = ['#EE6B78', '#FFD04A', '#5AAEE8', '#5CC296'];
  const flag = (x, y, k) => `<path d="M${x - 8} ${(y - .6).toFixed(1)}h16l-8 12.500Z" fill="${FLAGS[k % 4]}"/>`; // banderitas
  const loopSvg = `<svg width="100%" height="20" aria-hidden="true"><defs><pattern id="garland" width="192" height="20" patternUnits="userSpaceOnUse"><path d="M0 1Q48 13 96 1T192 1" fill="none" stroke="none"/><path d="M0 0Q48 12 96 0Q144 12 192 0" fill="none" stroke="#5E7F62" stroke-width="1.4"/>${[[12, 2.6], [36, 5.6], [60, 5.6], [84, 2.6], [108, 2.6], [132, 5.6], [156, 5.6], [180, 2.6]].map(([x, y], i) => NY ? flag(x, y, i) : drop(x, y, i)).join('')}</pattern></defs><rect width="100%" height="20" fill="url(#garland)"/></svg>`;
  const garland = document.createElement('div');
  garland.className = 'garland'; garland.innerHTML = loopSvg;
  header.append(garland);

  /* ---------- a parol beside every landmark; a tree at the municipal hall ---------- */
  const L = window.LANDMARKS || [], map = window.mendezMap;
  L.forEach((l, i) => {
    const spr = document.querySelector(`.mk[data-id="${l.id}"] .spr`); if (!spr) return;
    const d = document.createElement('div');
    d.className = 'pasko-deco' + (l.id === 'hall' ? NY ? ' tree year' : ' tree' : '');
    d.innerHTML = l.id === 'hall' ? NY ? sign : tree : post(i);
    spr.append(d);
  });

  /* ---------- lights and parols along the roads ---------- */
  const LAYERS = ['pasko-wire', 'pasko-glow', 'pasko-far-glow', 'pasko-bulbs', 'pasko-parol'];
  const photo = svg => new Promise((ok, no) => { const i = new Image(80, 184); i.onload = () => ok(i); i.onerror = no; i.src = 'data:image/svg+xml,' + encodeURIComponent(svg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="184"')); });
  async function road() {
    // every barangay: all the through roads in town, plus the small streets around each barangay's center
    const raw = await fetch('data/roads.json').then(r => r.json()), bulbs = [], wires = [], parols = [];
    const kx = 111320 * Math.cos(14.13 * Math.PI / 180), ky = 110540, brgys = Object.entries(window.mendezApp.brgyAt);
    const apart = (a, b) => Math.hypot((a[0] - b[0]) * kx, (a[1] - b[1]) * ky), dots = [];
    // Anuling, Palocpoc and Panungyan are spread out, so all of their streets are lit, not only the center
    const lit = at => {
      let name = '', best = Infinity;
      for (const [b, c] of brgys) { const d = apart(c, at); if (d < best) { best = d; name = b; } }
      return best < 200 || /^(Anuling|Palocpoc|Panungyan)/.test(name);
    };
    const light = (at, far) => bulbs.push({ type: 'Feature', properties: { c: BULBS[bulbs.length % 4], g: bulbs.length % 3, ...(far && { far: 1 }) }, geometry: { type: 'Point', coordinates: at } });
    for (const [cls, ids] of [...raw.ways].sort((a, b) => a[0] - b[0])) { // big roads first, so they get the parols
      if (cls > 4) continue; // no service roads, tracks or footpaths
      for (let q = 1; q < ids.length; q++) {
        const a = raw.nodes[ids[q - 1]], b = raw.nodes[ids[q]], mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        if (!window.insideMendez(mid) || (cls === 4 && !lit(mid))) continue;
        const dx = (b[0] - a[0]) * kx, dy = (b[1] - a[1]) * ky, len = Math.hypot(dx, dy); if (len < 2) continue;
        const nx = -dy / len, ny = dx / len, n = Math.max(1, Math.round(len / (LITE ? 24 : 14)));
        for (const s of [-7, 7]) {
          const p = t => [a[0] + dx / kx * t + nx * s / kx, a[1] + dy / ky * t + ny * s / ky];
          wires.push({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: [p(0), p(1)] } });
          for (let i = 0; i < n; i++) light(p((i + .5) / n));
        }
        // long segments get several checks, so straight country roads are not skipped
        for (let t = 0, m = Math.ceil(len / 60); t < m; t++) {
          const f = (t + .5) / m, at = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f], s = parols.length % 2 ? 9 : -9;
          if (!dots.some(d => apart(d, at) < 90)) { dots.push(at); light(at, true); }
          if (!parols.some(d => apart(d.geometry.coordinates, at) < 110)) parols.push({ type: 'Feature', properties: { i: 'parol' + parols.length % KULAY.length }, geometry: { type: 'Point', coordinates: [at[0] + nx * s / kx, at[1] + ny * s / ky] } });
        }
      }
    }
    for (let k = 0; k < KULAY.length; k++) map.addImage('parol' + k, await photo(post(k)), { pixelRatio: 3 });
    const fc = f => ({ type: 'geojson', data: { type: 'FeatureCollection', features: f } });
    map.addSource('pasko-lights', fc(bulbs)); map.addSource('pasko-wires', fc(wires)); map.addSource('pasko-parols', fc(parols));
    const under = 'places-near', lift = ['interpolate', ['linear'], ['zoom'], 14.6, ['literal', [0, 0]], 18, ['literal', [0, -16]]];
    const size = k => ['interpolate', ['exponential', 1.5], ['zoom'], 14.6, 1.3 * k, 16, 2.4 * k, 18, 4.6 * k];
    const near = ['!', ['has', 'far']];
    map.addLayer({ id: 'pasko-wire', type: 'line', source: 'pasko-wires', minzoom: 15, paint: { 'line-color': '#5E7F62', 'line-width': 1, 'line-opacity': .5, 'line-translate': lift } }, under);
    map.addLayer({ id: 'pasko-glow', type: 'circle', source: 'pasko-lights', minzoom: 14.6, filter: near, paint: { 'circle-color': ['get', 'c'], 'circle-radius': size(LITE ? 3 : 4), 'circle-blur': 1, 'circle-opacity': .15, 'circle-translate': lift } }, under);
    // from afar the lights blend into a soft golden glow along the roads, with no separate dots
    map.addLayer({ id: 'pasko-far-glow', type: 'circle', source: 'pasko-lights', maxzoom: 14.6, filter: ['has', 'far'], paint: { 'circle-color': '#FFD067', 'circle-radius': ['interpolate', ['exponential', 2], ['zoom'], 12, 5, 14.6, 26], 'circle-blur': 1, 'circle-opacity': .2 } }, under);
    map.addLayer({ id: 'pasko-bulbs', type: 'circle', source: 'pasko-lights', minzoom: 14.6, filter: near, paint: { 'circle-color': ['get', 'c'], 'circle-radius': size(1), 'circle-opacity': .5, 'circle-translate': lift } }, under);
    map.addLayer({ id: 'pasko-parol', type: 'symbol', source: 'pasko-parols', minzoom: 15, layout: { 'icon-image': ['get', 'i'], 'icon-anchor': 'bottom', 'icon-allow-overlap': true, 'icon-ignore-placement': true, 'icon-size': ['interpolate', ['linear'], ['zoom'], 15, .62, 16.5, .95, 18, 1.8] } }, under);
    show();
    if (RM) return;
    // the lights take turns; they shine more after dark
    let turn = 0, wasDark;
    setInterval(() => {
      if (!on || document.hidden || map.getZoom() < 12) return;
      const dark = ['night', 'sunset'].includes(map.getContainer().dataset.phase);
      if (LITE) {
        if (dark === wasDark) return; // set once, then again only when day turns to night
        wasDark = dark;
        map.setPaintProperty('pasko-bulbs', 'circle-opacity', .5);
        map.setPaintProperty('pasko-glow', 'circle-opacity', dark ? .28 : .11);
        map.setPaintProperty('pasko-far-glow', 'circle-opacity', dark ? .4 : .2);
        return;
      }
      turn = (turn + 1) % 3;
      const by = (hi, lo) => ['match', ['get', 'g'], turn, hi, lo];
      map.setPaintProperty('pasko-bulbs', 'circle-opacity', by(.6, .35));
      map.setPaintProperty('pasko-glow', 'circle-opacity', by(dark ? .4 : .18, dark ? .18 : .07));
      map.setPaintProperty('pasko-far-glow', 'circle-opacity', dark ? .4 : .2);
    }, 800);
  }

  function show() {
    root.classList.toggle('pasko', on);
    if (map) for (const id of LAYERS) if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', on ? 'visible' : 'none');
    dispatchEvent(new Event('resize')); // the garland changes the header's height a little
  }
  window.paskoName = NY ? 'New Year lights' : 'Christmas lights'; // for the switch in js/weather.js
  window.paskoOn = v => { if (v === undefined) return on; on = v; try { localStorage.setItem(KEY, v ? 'on' : 'off'); } catch (e) { } show(); };
  root.classList.toggle('pasko', on);
  if (!map) return;

  const start = () => road().catch(() => { });
  if (map.loaded()) start(); else map.once('load', start);
  const boom = NY && !RM ? fireworks() : () => { };
  if (NY && !RM) { // a button that sets off fireworks
    const b = document.createElement('button'), ray = Array.from({ length: 8 }, (_, i) => `<path d="M16 11V4.5" transform="rotate(${i * 45} 16 16)" stroke="${['#EE4B55', '#F5B21E', '#3E9BEA', '#2FB380'][i % 4]}"/>`).join('');
    b.type = 'button'; b.className = 'boom-btn'; b.id = 'boomBtn'; b.title = 'Light fireworks'; b.setAttribute('aria-label', 'Light fireworks');
    b.innerHTML = `<svg width="28" height="28" viewBox="0 0 32 32" fill="none" stroke-width="3" stroke-linecap="round" aria-hidden="true">${ray}</svg>`;
    b.onclick = () => boom(LITE ? 4 : 6, true);
    window.mendezApp.wrap.append(b);
  }

  // one greeting per visit, after the opening
  const left = 32 - day; // days until January 1
  const hi = NY ? mo === 12 && day < 31 ? `${left} araw na lang, ${YEAR} na!` : mo === 12 && day === 31 ? `Mamayang hatinggabi, ${YEAR} na!` : 'Manigong Bagong Taon, Mendez!'
    : (mo === 12 && day >= 16) || forced ? 'Maligayang Pasko, Mendez!' : '';
  let said = false; try { said = !!sessionStorage.getItem('mendez.greeted'); sessionStorage.setItem('mendez.greeted', '1'); } catch (e) { }
  if (hi && on && !said) map.once('load', () => setTimeout(() => { if (!window.mendezApp.isOpen() && !document.querySelector('.guide, .asking')) window.mendezToast?.(hi); }, 3000));
  // when the clock strikes twelve in Mendez on New Year's Eve
  if (NY && mo === 12 && day === 31) setTimeout(() => { if (on) { window.mendezToast?.('Manigong Bagong Taon, Mendez!'); boom(12, true); } }, 864e5 - (Date.now() + 288e5) % 864e5);

  /* ---------- fireworks over the town ---------- */
  // Drawn on their own canvas, only while one is in the air, so the map is never redrawn for them.
  function fireworks() {
    const cv = document.createElement('canvas'), g = cv.getContext('2d'), wrap = window.mendezApp.wrap, at = Object.values(window.mendezApp.brgyAt);
    cv.className = 'life'; map.getCanvasContainer().after(cv);
    const TINTS = [['#FF5D6C', '#FFB3A8'], ['#F5B21E', '#FFE48A'], ['#3E9BEA', '#A9DBFF'], ['#C65BD0', '#F3B5EE'], ['#2FB380', '#A8EBCB']];
    let live = [], raf = 0;
    const calm = () => !on || document.hidden || map.isMoving() || window.mendezApp.isOpen() || wrap.matches('.asking,.pinning') || document.querySelector('dialog[open]');
    function launch() {
      if (live.length >= (LITE ? 8 : 16)) return; // many quick taps must not slow the phone down
      const w = cv.clientWidth, h = cv.clientHeight, seen = at.map(c => map.project(c)).filter(p => p.x > 40 && p.x < w - 40 && p.y > 170 && p.y < h - 30);
      const p = seen.length ? seen[Math.random() * seen.length | 0] : { x: w * (.2 + .6 * Math.random()), y: h * .75 };
      const n = LITE ? 16 : 26, R = (LITE ? 58 : 92) * (.8 + Math.random() * .5);
      live.push({ x: p.x, y: p.y, up: 110 + Math.random() * 70, c: TINTS[Math.random() * TINTS.length | 0], t0: performance.now(), R, rays: Array.from({ length: n }, (_, i) => [(i + Math.random() * .4) / n * 6.283, i % 2 ? 1 : .62]) });
      if (!raf) { const d = LITE ? 1 : Math.min(devicePixelRatio || 1, 1.5); cv.width = w * d; cv.height = h * d; g.setTransform(d, 0, 0, d, 0, 0); raf = requestAnimationFrame(draw); }
    }
    function draw(now) {
      g.clearRect(0, 0, cv.clientWidth, cv.clientHeight); g.lineCap = 'round';
      live = live.filter(f => now - f.t0 < 2100);
      for (const f of live) {
        const t = Math.max(0, now - f.t0), top = f.y - f.up;
        if (t < 600) { // going up, with a short tail
          const k = 1 - (1 - t / 600) ** 2, y = f.y - f.up * k;
          g.globalAlpha = .9; g.strokeStyle = f.c[0]; g.lineWidth = 2.5; g.beginPath(); g.moveTo(f.x, y); g.lineTo(f.x, Math.min(f.y, y + 18 * (1 - t / 600) + 4)); g.stroke();
          continue;
        }
        const k = (t - 600) / 1500, far = 1 - (1 - k) ** 3, tail = Math.max(0, far - .32 * (1 - k)), fall = 26 * k * k;
        g.globalAlpha = k < .5 ? 1 : 2 - 2 * k; g.lineWidth = 3.6 - 2 * k;
        f.rays.forEach(([a, q], i) => { const X = Math.cos(a) * f.R * q, Y = Math.sin(a) * f.R * q; g.strokeStyle = f.c[i % 2]; g.beginPath(); g.moveTo(f.x + X * tail, top + Y * tail + fall); g.lineTo(f.x + X * far, top + Y * far + fall); g.stroke(); });
      }
      g.globalAlpha = 1;
      raf = live.length ? requestAnimationFrame(draw) : 0;
    }
    map.on('movestart', () => { live = []; });
    // asked: the button was tapped, so the first one goes up at once
    const show = (n, asked) => { for (let i = 0; i < n; i++) setTimeout(() => { if (asked ? on && !document.hidden : !calm()) launch(); }, i * (asked ? 230 : 420)); };
    (function next() { // more of them after dark
      const dark = ['night', 'sunset'].includes(map.getContainer().dataset.phase);
      setTimeout(() => { if (!calm()) show(dark && !LITE ? 2 : 1); next(); }, (dark ? 3200 : 8000) * (LITE ? 1.5 : 1) * (.7 + Math.random() * .6));
    })();
    map.once('load', () => setTimeout(() => show(3), 3200)); // with the greeting
    return show;
  }
})();
