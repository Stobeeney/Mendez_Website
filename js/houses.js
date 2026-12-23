// The map tiles glue all buildings into one big shape. This splits them back into single houses
// so each one can have its own soft colour and slightly different height.
(function () {
  const map = window.mendezMap; if (!map) return;
  const seen = new Set(), list = [];
  let timer = 0;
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
        seen.add(key);
        let n = 7; for (const ch of key) n = Math.imul(n ^ ch.charCodeAt(0), 16777619) >>> 0; n ^= n >>> 13; n = (n ^ n >>> 7) >>> 0; // well-mixed, so neighbours differ
        list.push({ type: 'Feature', properties: { c: n % 6, h: (f.properties.render_height || 5) * (.85 + n % 4 * .12) }, geometry: { type: 'Polygon', coordinates: p } });
      }
    }
    if (list.length > before) map.getSource('houses').setData({ type: 'FeatureCollection', features: list });
  };
  const soon = () => { if (!timer) timer = setTimeout(collect, 150); };
  map.on('sourcedata', e => { if (e.tile && e.sourceId === 'openmaptiles') soon(); });
  map.on('moveend', e => { if (!e.parallax) soon(); });
  map.on('idle', soon);
})();
