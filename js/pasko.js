// Paskong Pinoy: parols, strings of lights along the roads of every barangay and a garland under the header.
// Shows by itself from December 1 to January 6 (Three Kings), going by the date in Mendez.
// To preview at any time of year add ?pasko=1 to the address; ?pasko=0 hides it.
(function () {
  const forced = new URLSearchParams(location.search).get('pasko'), KEY = 'mendez.pasko';
  const [mo, day] = new Date().toLocaleDateString('en-US', { timeZone: 'Asia/Manila', month: 'numeric', day: 'numeric' }).split('/').map(Number);
  const season = forced ? forced !== '0' : mo === 12 || (mo === 1 && day <= 6);
  if (!season) return;
  let on = true; try { on = localStorage.getItem(KEY) !== 'off'; } catch (e) { }
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches, root = document.documentElement;
  const LITE = window.mendezLite; // phones: fewer bulbs, and they stay lit instead of taking turns
  const BULBS = ['#FF6B6B', '#FFC93C', '#4FC98A', '#5AB4F0'];

  /* ---------- pictures ---------- */
  const star = (R, r) => Array.from({ length: 10 }, (_, i) => { const a = Math.PI * (i / 5 - .5), q = i % 2 ? r : R; return `${(20 + q * Math.cos(a)).toFixed(1)},${(20 + q * Math.sin(a)).toFixed(1)}`; }).join(' ');
  const KULAY = [['#EE4B55', '#FFD65C', '#C4323D'], ['#3FB37F', '#FFE08A', '#2A8C60'], ['#F08A2C', '#FFF0B8', '#C96A14'], ['#D9528A', '#FFD9A0', '#B03A6C']];
  // a star lantern with a ring, a lighter heart and two tails
  const parol = ([a, b, c]) => `<g stroke-linejoin="round" stroke-linecap="round"><g stroke="${c}" stroke-width="1.6" fill="${b}"><path d="M11 33l-3 13 3-2 2 3 3-12Z"/><path d="M29 33l3 13-3-2-2 3-3-12Z"/></g>
    <circle cx="20" cy="20" r="17.5" fill="none" stroke="${b}" stroke-width="3"/><polygon points="${star(19.4, 9.6)}" fill="${a}" stroke="${c}" stroke-width="1"/><polygon points="${star(8, 3.8)}" fill="${b}"/></g>`;
  // the same lantern on a bamboo post
  const post = k => `<svg viewBox="0 0 40 92" aria-hidden="true"><path d="M20 38V90" stroke="#B98A55" stroke-width="3" stroke-linecap="round"/>${parol(KULAY[k % KULAY.length])}</svg>`;
  const tree = `<svg viewBox="0 0 60 92" aria-hidden="true"><rect x="26" y="76" width="8" height="13" rx="2" fill="#A8774E"/><g fill="#4FA868" stroke="#37864E" stroke-width="1.6" stroke-linejoin="round"><path d="M30 44 54 78H6Z"/><path d="M30 28 49 58H11Z"/><path d="M30 14 43 38H17Z"/></g>
    <g fill="none" stroke="#FFE08A" stroke-width="1.8" stroke-linecap="round"><path d="M20 36q10 6 21-1M15 55q15 8 31-1M11 74q19 7 39-1"/></g>
    <g>${[[23, 37, 0], [37, 36, 3], [19, 57, 1], [31, 59, 0], [42, 56, 2], [15, 75, 3], [27, 77, 2], [39, 76, 1], [47, 74, 0]].map(([x, y, k]) => `<circle cx="${x}" cy="${y}" r="2.6" fill="${BULBS[k]}"/>`).join('')}</g>
    <g transform="translate(16 -1) scale(.7)"><polygon points="${star(15, 6.4)}" fill="#FFD65C" stroke="#D9A62E" stroke-width="1.6"/></g></svg>`;

  /* ---------- garland under the header (both pages) ---------- */
  const header = document.querySelector('header');
  const drop = (x, y, k) => `<g class="b b${k % 3}"><path d="M${x} ${y - 1}v3" stroke="#5E7F62" stroke-width="2"/><path d="M${x - 2.8} ${y + 4}a2.8 2.8 0 0 1 5.6 0c0 2.6-1.4 4.4-2.8 5.6-1.4-1.2-2.8-3-2.8-5.6Z" fill="${BULBS[k % 4]}"/></g>`;
  const loopSvg = `<svg width="100%" height="20" aria-hidden="true"><defs><pattern id="garland" width="192" height="20" patternUnits="userSpaceOnUse"><path d="M0 1Q48 13 96 1T192 1" fill="none" stroke="none"/><path d="M0 0Q48 12 96 0Q144 12 192 0" fill="none" stroke="#5E7F62" stroke-width="1.4"/>${[[12, 2.6], [36, 5.6], [60, 5.6], [84, 2.6], [108, 2.6], [132, 5.6], [156, 5.6], [180, 2.6]].map(([x, y], i) => drop(x, y, i)).join('')}</pattern></defs><rect width="100%" height="20" fill="url(#garland)"/></svg>`;
  const garland = document.createElement('div');
  garland.className = 'garland'; garland.innerHTML = loopSvg;
  header.append(garland);

  /* ---------- a parol beside every landmark; a tree at the municipal hall ---------- */
  const L = window.LANDMARKS || [], map = window.mendezMap;
  L.forEach((l, i) => {
    const spr = document.querySelector(`.mk[data-id="${l.id}"] .spr`); if (!spr) return;
    const d = document.createElement('div');
    d.className = 'pasko-deco' + (l.id === 'hall' ? ' tree' : '');
    d.innerHTML = l.id === 'hall' ? tree : post(i);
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
  window.paskoOn = v => { if (v === undefined) return on; on = v; try { localStorage.setItem(KEY, v ? 'on' : 'off'); } catch (e) { } show(); };
  root.classList.toggle('pasko', on);
  if (!map) return;

  const start = () => road().catch(() => { });
  if (map.loaded()) start(); else map.once('load', start);
  // one greeting per visit, after the opening
  const hi = mo === 12 && day >= 16 && day <= 26 ? 'Maligayang Pasko, Mendez!' : (mo === 12 && day >= 30) || (mo === 1 && day <= 2) ? 'Manigong Bagong Taon, Mendez!' : forced ? 'Maligayang Pasko, Mendez!' : '';
  let said = false; try { said = !!sessionStorage.getItem('mendez.greeted'); sessionStorage.setItem('mendez.greeted', '1'); } catch (e) { }
  if (hi && on && !said) map.once('load', () => setTimeout(() => { if (!window.mendezApp.isOpen() && !document.querySelector('.guide, .asking')) window.mendezToast?.(hi); }, 3000));
})();
