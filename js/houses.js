// The map tiles glue all buildings into one big shape. This splits them back into single houses
// so each one can have its own soft colour and slightly different height.
// It also plants trees on the empty land, away from roads, rivers and houses.
(function () {
  const map = window.mendezMap; if (!map) return;
  const seen = new Set(), list = [];
  let timer = 0;

  /* ---------- trees ---------- */
  const STEP = .00075, CELL = 1e4; // about 80 m between spots; taken ground is noted in 11 m squares
  const taken = new Set(), planted = new Set(), trees = [], tilesDone = new Set();
  const take = (x, y, r) => { const i = Math.round(x * CELL), j = Math.round(y * CELL); for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) taken.add(`${i + a},${j + b}`); };
  const rnd = (a, b, c) => { let n = 0; for (const v of [a, b, c]) { n = Math.imul(n + v + 0x9E3779B9 ^ n >>> 15, 0x85EBCA6B); n = Math.imul(n ^ n >>> 13, 0xC2B2AE35); n ^= n >>> 16; } return (n >>> 0) / 4294967296; };
  const within = (x, y, ring) => { let o = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [xi, yi] = ring[i], [xj, yj] = ring[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) o = !o; } return o; };
  const tileOf = (x, y) => { const n = 2 ** 14, r = y * Math.PI / 180; return `${Math.floor((x + 180) / 360 * n)},${Math.floor((1 - Math.asinh(Math.tan(r)) / Math.PI) / 2 * n)}`; };
  function plant() {
    const get = layer => map.querySourceFeatures('openmaptiles', { sourceLayer: layer }).filter(f => f.tile.z >= 14);
    const roads = get('transportation'), fresh = new Set(roads.map(f => `${f.tile.x},${f.tile.y}`).filter(k => !tilesDone.has(k)));
    if (!fresh.size) return;
    for (const f of [...roads, ...get('waterway')]) {
      if (!fresh.has(`${f.tile.x},${f.tile.y}`)) continue;
      const g = f.geometry, lines = g.type === 'LineString' ? [g.coordinates] : g.type === 'MultiLineString' ? g.coordinates : [];
      for (const l of lines) for (let i = 1; i < l.length; i++) {
        const [x0, y0] = l[i - 1], [x1, y1] = l[i], n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * CELL) || 1;
        for (let k = 0; k <= n; k++) take(x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n, 2);
      }
    }
    for (const l of window.LANDMARKS) take(l.lng, l.lat, 4);
    const green = get('landcover').flatMap(f => f.geometry.type === 'Polygon' ? [f.geometry.coordinates[0]] : f.geometry.type === 'MultiPolygon' ? f.geometry.coordinates.map(p => p[0]) : []);
    const before = trees.length;
    for (let i = Math.floor(120.866 / STEP); i < 120.928 / STEP; i++) for (let j = Math.floor(14.106 / STEP); j < 14.152 / STEP; j++) {
      const key = `${i},${j}`; if (planted.has(key)) continue;
      const x = (i + rnd(i, j, 1)) * STEP, y = (j + rnd(i, j, 2)) * STEP;
      if (!fresh.has(tileOf(x, y))) continue;
      planted.add(key);
      if (taken.has(`${Math.round(x * CELL)},${Math.round(y * CELL)}`) || !window.insideMendez([x, y])) continue;
      if (rnd(i, j, 3) > (green.some(r => within(x, y, r)) ? .75 : .3)) continue;
      trees.push({ type: 'Feature', properties: { k: rnd(i, j, 4) < .5 ? 0 : 1, s: +(.75 + rnd(i, j, 5) * .45).toFixed(2) }, geometry: { type: 'Point', coordinates: [x, y] } });
    }
    fresh.forEach(k => tilesDone.add(k));
    if (trees.length > before) map.getSource('orchard').setData({ type: 'FeatureCollection', features: trees });
  }

  const collect = () => {
    timer = 0;
    if (map.getZoom() < 14 || !map.getSource('houses')) return;
    const before = list.length;
    for (const f of map.querySourceFeatures('openmaptiles', { sourceLayer: 'building' })) {
      if (f.tile.z < 14) continue; // farther tiles hold whole blocks as one blob
      const g = f.geometry, polys = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];
      for (const p of polys) {
        const a = p[0][0], key = a[0].toFixed(5) + a[1].toFixed(5);
        if (seen.has(key)) continue;
        seen.add(key); take(a[0], a[1], 2);
        let n = 7; for (const ch of key) n = Math.imul(n ^ ch.charCodeAt(0), 16777619) >>> 0; n ^= n >>> 13; n = (n ^ n >>> 7) >>> 0; // well-mixed, so neighbours differ
        list.push({ type: 'Feature', properties: { c: n % 6, h: (f.properties.render_height || 5) * (.85 + n % 4 * .12) }, geometry: { type: 'Polygon', coordinates: p } });
      }
    }
    plant();
    if (list.length > before) map.getSource('houses').setData({ type: 'FeatureCollection', features: list });
  };
  const soon = () => { if (!timer) timer = setTimeout(collect, 150); };
  map.on('sourcedata', e => { if (e.tile && e.sourceId === 'openmaptiles') soon(); });
  map.on('moveend', e => { if (!e.parallax) soon(); });
  map.on('idle', soon);
})();
