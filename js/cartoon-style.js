// A cartoon, diorama-style MapLibre style for Mendez, built on OpenFreeMap vector tiles.
// The whole area is drawn; land outside Mendez is lightly faded; roads are chunky with curbs; buildings are pastel blocks.
(function () {
  // Houses take one of a few soft colours (property c, set in js/houses.js).
  const houses = cs => ['match', ['get', 'c'], 0, cs[0], 1, cs[1], 2, cs[2], 3, cs[3], 4, cs[4], cs[5]];
  window.HOUSE_COLORS = {
    day: houses(['#FFDCCB', '#D3EAF8', '#FFEDB8', '#D9EFD0', '#EEDDF3', '#FFF8EC']),
    sunrise: houses(['#FFD3C4', '#DFE3F6', '#FFE6B8', '#E3EBCB', '#F6D6E6', '#FFF1E6']),
    hapon: houses(['#FFD2B0', '#D8E6E4', '#FFE09A', '#DDE6B4', '#F2D8D6', '#FFF1D0']),
    sunset: houses(['#FFBFA0', '#D9CDE8', '#FFD291', '#DFD6B0', '#EFBFD0', '#FFE2C6']),
    night: houses(['#FFDDA6', '#FFE7B5', '#FFD384', '#FFE3AE', '#F2D8B6', '#FFEECB'])
  };
  const C = {
    outside: '#E6F4D8', veil: '#FFFFFF',
    grass: '#E6F4D8', grassDeep: '#CBE8B2', residential: '#FFF8EC',
    water: '#BFE3F5', waterLine: '#9FD3F0',
    soil: '#D9B98F', soilDark: '#C29E72', rim: '#9CCF7A', shadow: 'rgba(70,90,60,.12)',
    road: '#D3D9E0', roadMinor: '#E2E6EB', curb: '#FBF7F0', curbShadow: '#BFB3A1', dash: '#FFFFFF',
    path: '#E3CFAE',
    wall: '#FCEFD9', label: '#4E6B45', labelHalo: '#FFFFFF', roadLabel: '#7D858E'
  };

  // Ring orientation via shoelace: > 0 means counter-clockwise.
  const area = r => r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + (p[0] * q[1] - q[0] * p[1]); }, 0) / 2;

  const inRing = (x, y, r) => { let o = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) o = !o; } return o; };

  // Quads hanging south from every south-facing edge: the visible side of the slab.
  function sides(ring, d, dx = 0) {
    const ccw = area(ring) > 0, polys = [];
    for (let i = 0; i < ring.length - 1; i++) {
      const a = ring[i], b = ring[i + 1];
      const ex = b[0] - a[0], ey = b[1] - a[1];
      const ny = (ccw ? -ex : ex) / (Math.hypot(ex, ey) || 1); // outward unit normal, y component
      if (ny > -.25) continue;   // faces north or sideways: its side is hidden
      // skip strips that would hang over the town itself (jagged edges)
      if ([.25, .5, .75].some(t => inRing(a[0] + ex * t + dx * .5, a[1] + ey * t - d * .5, ring))) continue;
      polys.push([[a, b, [b[0] + dx, b[1] - d], [a[0] + dx, a[1] - d], a]]);
    }
    return { type: 'Feature', geometry: { type: 'MultiPolygon', coordinates: polys } };
  }

  const W = (z12, z15, z18) => ['interpolate', ['exponential', 1.6], ['zoom'], 12, z12, 15, z15, 18, z18];
  const MAJOR = ['match', ['get', 'class'], ['motorway', 'trunk', 'primary', 'secondary', 'tertiary'], true, false];
  const MINOR = ['match', ['get', 'class'], ['minor', 'service', 'track'], true, false];
  const LINE = ['match', ['geometry-type'], ['LineString', 'MultiLineString'], true, false];
  const POLY = ['match', ['geometry-type'], ['Polygon', 'MultiPolygon'], true, false];
  const src = { source: 'openmaptiles' };

  window.buildCartoonStyle = function (boundary) {
    const ring = boundary.geometry.coordinates[0];
    const round = { 'line-cap': 'round', 'line-join': 'round' };
    const road = (id, filter, width, color, extra = {}) => ({ id, type: 'line', ...src, 'source-layer': 'transportation', filter: ['all', LINE, filter], layout: round, paint: { 'line-color': color, 'line-width': width, ...extra } });

    return {
      version: 8,
      glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
      sources: {
        openmaptiles: { type: 'vector', url: 'https://tiles.openfreemap.org/planet', attribution: '<a href="https://openfreemap.org">OpenFreeMap</a> © <a href="https://www.openmaptiles.org/">OpenMapTiles</a> Data from <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' },
        town: { type: 'geojson', data: boundary },
        orchard: { type: 'geojson', data: { type: 'FeatureCollection', features: [] } },
        houses: { type: 'geojson', data: { type: 'FeatureCollection', features: [] } },
        mask: { type: 'geojson', data: { type: 'Feature', geometry: { type: 'Polygon', coordinates: [[[119, 13], [123, 13], [123, 15.5], [119, 15.5], [119, 13]], ring.slice().reverse()] } } }
      },
      layers: [
        { id: 'bg', type: 'background', paint: { 'background-color': C.outside } },

        // The town's ground
        { id: 'town-top', type: 'fill', source: 'town', paint: { 'fill-color': C.grass } },
        { id: 'residential', type: 'fill', ...src, 'source-layer': 'landuse', filter: ['all', POLY, ['match', ['get', 'class'], ['residential', 'suburb', 'neighbourhood', 'commercial', 'retail'], true, false]], paint: { 'fill-color': C.residential } },
        { id: 'green', type: 'fill', ...src, 'source-layer': 'landcover', filter: ['all', POLY, ['match', ['get', 'class'], ['wood', 'grass', 'farmland', 'scrub'], true, false]], paint: { 'fill-color': C.grassDeep } },
        { id: 'park', type: 'fill', ...src, 'source-layer': 'park', filter: POLY, paint: { 'fill-color': C.grassDeep } },
        { id: 'water', type: 'fill', ...src, 'source-layer': 'water', filter: POLY, paint: { 'fill-color': C.water, 'fill-outline-color': C.waterLine } },
        { id: 'river', type: 'line', ...src, 'source-layer': 'waterway', filter: LINE, layout: round, paint: { 'line-color': C.waterLine, 'line-width': W(1.2, 4, 14) } },
        { id: 'river-shine', type: 'line', ...src, 'source-layer': 'waterway', filter: LINE, minzoom: 14, layout: round, paint: { 'line-color': '#FFFFFF', 'line-opacity': .55, 'line-width': W(.2, 1, 3), 'line-offset': W(-.2, -.8, -3) } },

        // Roads: a dark curb shadow below, a pale curb, then asphalt and dashes
        road('road-shadow', ['any', MAJOR, MINOR], W(1.6, 8, 34), C.curbShadow, { 'line-translate': [0, 2.5], 'line-translate-anchor': 'viewport' }),
        road('minor-curb', MINOR, W(1.2, 6, 26), C.curb),
        road('major-curb', MAJOR, W(2.4, 10, 40), C.curb),
        road('minor-fill', MINOR, W(.6, 3.6, 18), C.roadMinor),
        road('major-fill', MAJOR, W(1.4, 6.8, 30), C.road),
        { ...road('major-dash', MAJOR, W(.3, 1, 3), C.dash, { 'line-dasharray': [2, 2.5] }), minzoom: 14, layout: { 'line-cap': 'butt', 'line-join': 'round' } },
        { ...road('path', ['match', ['get', 'class'], ['path', 'pedestrian'], true, false], W(.4, 1.6, 5), C.path, { 'line-dasharray': [1, 1.5] }), minzoom: 14 },

        // Cartoon trees along the edges of green areas
        { id: 'trees', type: 'symbol', ...src, 'source-layer': 'landcover', minzoom: 13.2, filter: ['all', POLY, ['match', ['get', 'class'], ['wood', 'scrub', 'grass', 'farmland'], true, false]],
          layout: { 'symbol-placement': 'line', 'symbol-spacing': 70, 'icon-image': ['match', ['get', 'class'], 'wood', 'tree', 'tree-round'], 'icon-size': ['interpolate', ['linear'], ['zoom'], 13.2, .32, 16, .6, 18, .95], 'icon-anchor': 'bottom', 'icon-pitch-alignment': 'viewport', 'icon-rotation-alignment': 'viewport', 'icon-allow-overlap': false, 'icon-padding': 0 } },
        { id: 'park-trees', type: 'symbol', ...src, 'source-layer': 'park', minzoom: 13.2, filter: POLY,
          layout: { 'symbol-placement': 'line', 'symbol-spacing': 60, 'icon-image': 'tree-round', 'icon-size': ['interpolate', ['linear'], ['zoom'], 13.2, .32, 16, .6, 18, .95], 'icon-anchor': 'bottom', 'icon-pitch-alignment': 'viewport', 'icon-rotation-alignment': 'viewport' } },

        // Trees scattered over fields and empty land (js/houses.js keeps them off roads and houses)
        { id: 'orchard', type: 'symbol', source: 'orchard', minzoom: 14,
          layout: { 'icon-image': ['match', ['get', 'k'], 0, 'tree', 'tree-round'], 'icon-size': ['interpolate', ['linear'], ['zoom'], 14, ['*', .24, ['get', 's']], 16, ['*', .5, ['get', 's']], 18, ['*', .95, ['get', 's']]], 'icon-anchor': 'bottom', 'icon-allow-overlap': true, 'icon-ignore-placement': true, 'symbol-z-order': 'viewport-y' },
          paint: { 'icon-opacity': ['interpolate', ['linear'], ['zoom'], 14, 0, 14.5, 1] } },

        // Pastel blocks for buildings
        { id: 'buildings-raw', type: 'fill', ...src, 'source-layer': 'building', minzoom: 14, paint: { 'fill-opacity': 0 } }, // keeps the shapes loaded for houses.js
        { id: 'buildings', type: 'fill-extrusion', source: 'houses', minzoom: 14,
          paint: {
            'fill-extrusion-color': window.HOUSE_COLORS.day,
            'fill-extrusion-height': ['*', 1.4, ['get', 'h']],
            'fill-extrusion-base': 0,
            'fill-extrusion-opacity': .95, 'fill-extrusion-vertical-gradient': true
          } },

        // Neighbouring towns stay visible, just a little faded
        { id: 'mask', type: 'fill', source: 'mask', paint: { 'fill-color': C.veil, 'fill-opacity': .38 } },
        { id: 'town-edge-glow', type: 'line', source: 'town', layout: round, paint: { 'line-color': '#FFFFFF', 'line-width': 7, 'line-opacity': .8 } },
        { id: 'town-edge', type: 'line', source: 'town', layout: round, paint: { 'line-color': '#7DB85C', 'line-width': 2.5, 'line-dasharray': [2, 1.6] } },

        // Labels
        { id: 'road-names', type: 'symbol', ...src, 'source-layer': 'transportation_name', minzoom: 15.2, filter: ['all', ['match', ['get', 'class'], ['primary', 'secondary', 'tertiary', 'minor'], true, false]],
          layout: { 'symbol-placement': 'line', 'text-field': ['coalesce', ['get', 'name:latin'], ['get', 'name']], 'text-font': ['Noto Sans Regular'], 'text-size': 11, 'text-letter-spacing': .02 },
          paint: { 'text-color': C.roadLabel, 'text-halo-color': C.labelHalo, 'text-halo-width': 1.6 } },
        { id: 'places-near', type: 'symbol', ...src, 'source-layer': 'place', filter: ['all', ['!', ['within', boundary]], ['match', ['get', 'class'], ['town', 'city', 'village', 'hamlet', 'suburb', 'neighbourhood', 'quarter', 'isolated_dwelling'], true, false]],
          layout: { 'text-field': ['coalesce', ['get', 'name:latin'], ['get', 'name']], 'text-font': ['Noto Sans Regular'], 'text-size': ['interpolate', ['linear'], ['zoom'], 13, 11, 16, 14], 'text-max-width': 8 },
          paint: { 'text-color': '#93A58C', 'text-halo-color': C.labelHalo, 'text-halo-width': 2.2, 'text-halo-blur': .5 } },
        { id: 'places', type: 'symbol', ...src, 'source-layer': 'place', filter: ['all', ['within', boundary], ['match', ['get', 'class'], ['town', 'city', 'village', 'hamlet', 'suburb', 'neighbourhood', 'quarter', 'isolated_dwelling'], true, false]],
          layout: { 'text-field': ['coalesce', ['get', 'name:latin'], ['get', 'name']], 'text-font': ['Noto Sans Bold'], 'text-size': ['interpolate', ['linear'], ['zoom'], 13, 11, 16, 14], 'text-max-width': 8 },
          paint: { 'text-color': C.label, 'text-halo-color': C.labelHalo, 'text-halo-width': 2.2, 'text-halo-blur': .5 } }
      ]
    };
  };

  // Cartoon tree icons drawn on a canvas (soft outline, rounded crowns, highlight).
  window.cartoonTree = function (kind) {
    const s = 2, w = 48, h = 64, c = document.createElement('canvas');
    c.width = w * s; c.height = h * s;
    const g = c.getContext('2d');
    g.scale(s, s); g.lineWidth = 1.6; g.lineJoin = 'round';
    const circle = (x, y, r, fill, stroke) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = fill; g.fill(); if (stroke) { g.strokeStyle = stroke; g.stroke(); } };
    g.fillStyle = 'rgba(60,80,40,.18)'; g.beginPath(); g.ellipse(27, 59, 15, 4.5, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#A8774E'; g.strokeStyle = '#86593A'; g.beginPath(); g.roundRect(21, 36, 6, 22, 2.5); g.fill(); g.stroke();
    if (kind === 'round') {
      circle(24, 24, 17, '#86C966', '#5E9E45');
      circle(18, 18, 6, '#A9DC8B');
    } else {
      circle(14, 31, 10, '#7CBF5E', '#5E9E45');
      circle(34, 31, 10, '#6DB152', '#5E9E45');
      circle(24, 20, 14, '#86C966', '#5E9E45');
      circle(19, 15, 5, '#A9DC8B');
    }
    return { width: c.width, height: c.height, data: g.getImageData(0, 0, c.width, c.height).data };
  };
})();
