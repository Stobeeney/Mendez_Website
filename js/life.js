// Small signs of life on the map: jeeps and tricycles on the real roads, and clouds drifting over the town.
// They are drawn on their own thin canvas above the map, so the map itself is not redrawn when they move.
// Vehicles follow the same rules as the routes: one-way streets, and jeeps only on their own roads.
(function () {
  const map = window.mendezMap, ICON = window.VEHICLE_ICON;
  if (!map || !ICON || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const phone = innerWidth <= 700, STREET = 14.6; // vehicles show from this zoom

  /* ---------- pictures ---------- */
  const PAINT = [['#9FD3F0', '#5BA8DA'], ['#F6A6A0', '#D9685F'], ['#FFD97A', '#D9A62E'], ['#A8D5A2', '#5E9E45']];
  const picture = (svg, flip) => new Promise((ok, no) => {
    const i = new Image(120, 78);
    i.onload = () => {
      const c = document.createElement('canvas'); c.width = 120; c.height = 78; const g = c.getContext('2d');
      if (flip) { g.translate(120, 0); g.scale(-1, 1); }
      g.drawImage(i, 0, 0, 120, 78); ok(c);
    };
    i.onerror = no;
    i.src = 'data:image/svg+xml,' + encodeURIComponent(svg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="78"'));
  });
  const PUFFS = [[70, 74, 34], [112, 58, 44], [158, 70, 36], [190, 82, 24], [44, 86, 22]];
  const cloud = shade => {
    const c = document.createElement('canvas'); c.width = 240; c.height = 130; const g = c.getContext('2d');
    const puffs = (dy, col) => { g.fillStyle = col; g.beginPath(); for (const [x, y, r] of PUFFS) { g.moveTo(x + r, y + dy); g.arc(x, y + dy, r, 0, 7); } g.fill(); g.beginPath(); g.roundRect(30, 74 + dy, 180, 32, 16); g.fill(); };
    if (shade) { g.filter = 'blur(9px)'; puffs(0, '#33506B'); }
    else { puffs(0, '#DCE8F2'); g.globalCompositeOperation = 'source-atop'; puffs(-9, '#FFFFFF'); }
    return c;
  };

  /* ---------- clouds: more of them when the sky is cloudy ---------- */
  const W = 120.845, E = 120.95, S = 14.095, N = 14.165;
  const clouds = Array.from({ length: 7 }, (_, i) => ({ x: W + (E - W) * ((i * .381 + .06) % 1), y: S + (N - S) * ((i * .618 + .12) % 1), s: .75 + (i * .37 % .5), v: 2.2e-5 + (i % 3) * .7e-5 }));
  const cloudCount = () => { const k = window.skyKind?.(); return k === 'cloud' || k === 'rain' || k === 'storm' ? 7 : k === 'sun' || k === 'moon' ? 2 : 4; };

  /* ---------- vehicles ---------- */
  let net = null, cars = [];
  const JEEP = 2, TRI = 1;
  const next = (from, at, bit) => {
    const a = net.adj[at], go = [];
    for (let k = 0; k < a.length; k += 5) if (a[k + 2] & bit && !a[k + 3] && a[k] !== from) go.push(k);
    if (!go.length) { for (let k = 0; k < a.length; k += 5) if (a[k + 2] & bit && !a[k + 3]) go.push(k); }
    if (!go.length) return null;
    const k = go[Math.random() * go.length | 0];
    return { a: at, b: a[k], len: Math.max(1, a[k + 1]), d: 0 };
  };
  const spawn = (car, view) => {
    const on = net.on[car.jeep ? 'jeep' : 'tricycle'];
    for (let i = 0; i < 400; i++) {
      const n = Math.random() * net.nodes.length | 0;
      if (!on[n] || !view.contains(net.nodes[n]) || !window.insideMendez(net.nodes[n])) continue;
      const leg = next(-1, n, car.jeep ? JEEP : TRI);
      if (leg) { car.leg = leg; return true; }
    }
    car.leg = null; return false;
  };
  const roomy = b => { const s = b.getSouthWest(), n = b.getNorthEast(), x = (n.lng - s.lng) * .15, y = (n.lat - s.lat) * .15; return new maplibregl.LngLatBounds([s.lng - x, s.lat - y], [n.lng + x, n.lat + y]); };

  function drive(dt) {
    const view = roomy(map.getBounds()), out = [];
    for (const c of cars) {
      if (!c.leg || !view.contains(net.nodes[c.leg.a])) { if (!spawn(c, view)) continue; }
      c.leg.d += c.speed * dt;
      let guard = 0;
      while (c.leg && c.leg.d >= c.leg.len && guard++ < 20) { const over = c.leg.d - c.leg.len; c.leg = next(c.leg.a, c.leg.b, c.jeep ? JEEP : TRI); if (c.leg) c.leg.d = over; }
      if (!c.leg) continue;
      const p = net.nodes[c.leg.a], q = net.nodes[c.leg.b], f = Math.min(1, c.leg.d / c.leg.len);
      const at = [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f];
      const dx = map.project(q).x - map.project(p).x; if (Math.abs(dx) > 1) c.left = dx < 0;
      out.push({ at, pic: c.pic + (c.left ? '-l' : ''), k: c.jeep ? 1.25 : 1 });
    }
    onRoad = out;
  }

  /* ---------- drawing ---------- */
  const cv = document.createElement('canvas'), g = cv.getContext('2d'), pics = {};
  cv.className = 'life';
  map.getCanvas().after(cv);
  let onRoad = [], overhead = [], dirty = false, W2 = 0, H2 = 0;
  const fit = () => { const c = map.getContainer(), r = Math.min(devicePixelRatio || 1, 2); W2 = c.clientWidth; H2 = c.clientHeight; cv.width = W2 * r; cv.height = H2 * r; g.setTransform(r, 0, 0, r, 0, 0); };
  fit(); map.on('resize', fit);
  const between = (z, a, b) => Math.min(1, Math.max(0, (z - a) / (b - a)));
  function draw() {
    if (!dirty && !onRoad.length && !overhead.length) return;
    g.clearRect(0, 0, W2, H2); dirty = false;
    const z = map.getZoom(), put = (img, x, y, w, h) => { if (x > -w && x < W2 + w && y > -h && y < H2 + h) { g.drawImage(img, x - w / 2, y - h / 2, w, h); dirty = true; } };
    const clear = 1 - between(z, 14, 15.2); // clear the view when close to the streets
    const big = .55 + 1.85 * between(1.6 ** (z - 12), 1, 1.6 ** 4);
    const sky = clear ? overhead.map(c => ({ p: map.project([c.x, c.y]), w: 120 * big * c.s, h: 65 * big * c.s })) : [];
    g.globalAlpha = .09 * clear; for (const c of sky) put(pics.shade, c.p.x, c.p.y, c.w, c.h);
    g.globalAlpha = 1;
    const size = .38 + .62 * between(z, STREET, 18);
    for (const c of onRoad) { const img = pics[c.pic]; if (!img) continue; const p = map.project(c.at), h = 26 * size * c.k; put(img, p.x, p.y - h / 2, 40 * size * c.k, h); }
    g.globalAlpha = .92 * clear; for (const c of sky) put(pics.cloud, c.p.x - 26, c.p.y - 58, c.w, c.h);
    g.globalAlpha = 1;
  }

  async function start() {
    pics.cloud = cloud(false); pics.shade = cloud(true);
    const jobs = PAINT.flatMap(([a, b], i) => [false, true].map(async f => { pics[`tri${i}${f ? '-l' : ''}`] = await picture(ICON.tricycle.replaceAll('#9FD3F0', a).replaceAll('#5BA8DA', b), f); }));
    jobs.push(...[false, true].map(async f => { pics[`jeep${f ? '-l' : ''}`] = await picture(ICON.jeep, f); }));
    await Promise.all(jobs);
    map.on('render', draw); // stay in step with the map while it moves

    let last = 0, asked = false;
    const loop = t => {
      requestAnimationFrame(loop);
      if (t - last < 40 || document.hidden) return; // 25 steps a second is enough
      const dt = Math.min(.2, (t - last) / 1000); last = t;
      const z = map.getZoom();
      if (z < 15.2) {
        for (const c of clouds) { c.x += c.v * dt; if (c.x > E) c.x = W; }
        overhead = window.skyOn?.() === false ? [] : clouds.slice(0, cloudCount());
      } else overhead = [];
      // the roads are fetched only once someone zooms in; traffic steps aside while a route is shown
      const busy = document.querySelector('.runner') || window.mendezPause;
      if (z >= STREET && !busy) {
        if (!asked) {
          asked = true;
          window.loadRoads().then(n => { net = n; cars = Array.from({ length: phone ? 12 : 22 }, (_, i) => ({ jeep: i % 4 === 0, pic: i % 4 === 0 ? 'jeep' : 'tri' + i % PAINT.length, speed: 13 + i % 5 * 1.6, left: false })); }).catch(() => { });
        }
        if (net) drive(dt);
      } else onRoad = [];
      if (!map.isMoving()) draw();
    };
    requestAnimationFrame(loop);
    window.mendezLife = () => ({ cars: onRoad, clouds: overhead });
  }
  if (map.loaded()) start(); else map.once('load', start);
})();
