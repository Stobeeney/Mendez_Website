// In-browser routing over the Mendez road network (data/roads.json, from OpenStreetMap).
// Which roads each vehicle uses is an ESTIMATE from road type, not official route data.
(function () {
  // Road classes in roads.json: 0 primary, 1 secondary, 2 tertiary, 3 unclassified,
  // 4 residential, 5 service, 6 track, 7 foot (footway/path/steps)
  const MODES = {
    tricycle: { label: 'Tricycle/Bukyo', roads: [0, 1, 2, 3, 4, 5, 6], speed: 330, color: '#5BA8DA' }, // ≈ 20 km/h
    jeep:     { label: 'Jeep',           roads: [0, 1, 2],             speed: 400, color: '#E8B93A' }  // ≈ 24 km/h
  };
  const WALK = 75; // m per minute ≈ 4.5 km/h

  let net = null, loading = null;

  const dist = (a, b) => {
    const k = Math.cos((a[1] + b[1]) / 2 * Math.PI / 180);
    const dx = (b[0] - a[0]) * 111320 * k, dy = (b[1] - a[1]) * 110540;
    return Math.hypot(dx, dy);
  };

  function build(raw) {
    const N = raw.nodes.length, adj = Array.from({ length: N }, () => []);
    const on = {}; for (const m in MODES) on[m] = new Uint8Array(N);
    // One-way streets: only the listed direction a→b is allowed for vehicles.
    const ow = new Set((raw.oneway || []).map(([a, b]) => a + ',' + b));
    const wrong = (a, b) => ow.has(b + ',' + a) && !ow.has(a + ',' + b) ? 1 : 0;
    for (const [c, ids, name] of raw.ways) {
      for (let i = 1; i < ids.length; i++) {
        const a = ids[i - 1], b = ids[i], w = dist(raw.nodes[a], raw.nodes[b]);
        adj[a].push(b, w, c, wrong(a, b)); adj[b].push(a, w, c, wrong(b, a));
      }
      for (const m in MODES) if (MODES[m].roads.includes(c)) for (const n of ids) on[m][n] = 1;
    }
    return { nodes: raw.nodes, adj, on };
  }

  window.loadRoads = () => loading || (loading = fetch('data/roads.json').then(r => { if (!r.ok) throw new Error('roads ' + r.status); return r.json(); }).then(raw => (net = build(raw))));

  const nearest = (p, test) => {
    let best = -1, bd = Infinity;
    for (let i = 0; i < net.nodes.length; i++) {
      if (test && !test(i)) continue;
      const d = dist(p, net.nodes[i]); if (d < bd) { bd = d; best = i; }
    }
    return [best, bd];
  };

  // Dijkstra with a binary heap. allowed: Set of road classes; stop(node) ends the search early.
  function dijkstra(src, allowed, stop, limit = Infinity) {
    const N = net.nodes.length, d = new Float64Array(N).fill(Infinity), prev = new Int32Array(N).fill(-1);
    const heap = [[0, src]]; d[src] = 0;
    const push = x => { heap.push(x); let i = heap.length - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
    while (heap.length) {
      const [du, u] = pop();
      if (du > d[u]) continue;
      if (stop && stop(u)) return { d, prev, hit: u };
      if (du > limit) break;
      const a = net.adj[u];
      for (let k = 0; k < a.length; k += 4) {
        if (allowed && (!allowed.has(a[k + 2]) || a[k + 3])) continue; // vehicles keep to one-way rules
        const v = a[k], nd = du + a[k + 1];
        if (nd < d[v]) { d[v] = nd; prev[v] = u; push([nd, v]); }
      }
    }
    return { d, prev, hit: -1 };
  }
  const path = (prev, end) => { const out = []; for (let n = end; n !== -1; n = prev[n]) out.push(net.nodes[n]); return out.reverse(); };

  // Plan a trip from home to a landmark for every vehicle, plus walking.
  window.planTrip = function (home, dest) {
    const [h, h0] = nearest(home), [t, t0] = nearest(dest);
    const walkAll = dijkstra(h, null, n => n === t);
    const walkOnly = walkAll.hit === t ? walkAll.d[t] + h0 + t0 : Infinity;
    const result = { walk: { meters: walkOnly, minutes: walkOnly / WALK, line: walkAll.hit === t ? [home, ...path(walkAll.prev, t), dest] : null }, modes: {} };

    for (const m in MODES) {
      const M = MODES[m], allowed = new Set(MODES[m].roads), on = net.on[m];
      // walk from home to the nearest road this vehicle uses, and from such a road to the landmark
      const a = dijkstra(h, null, n => on[n] === 1, 4000);
      const b = dijkstra(t, null, n => on[n] === 1, 4000);
      if (a.hit < 0 || b.hit < 0) { result.modes[m] = { ok: false, label: M.label, color: M.color }; continue; }
      const ride = dijkstra(a.hit, allowed, n => n === b.hit);
      if (ride.hit !== b.hit) { result.modes[m] = { ok: false, label: M.label, color: M.color }; continue; }
      const walk1 = h0 + a.d[a.hit], walk2 = t0 + b.d[b.hit], rideM = ride.d[b.hit], walkM = walk1 + walk2;
      const verdict = rideM < 50 ? 'walk' : walkM <= 150 ? 'door' : walkM <= 800 ? 'partial' : 'far';
      result.modes[m] = {
        ok: true, label: M.label, color: M.color, verdict,
        walkM, rideM, minutes: walkM / WALK + rideM / M.speed,
        lines: { walk1: [home, ...path(a.prev, a.hit)], ride: path(ride.prev, b.hit), walk2: [...path(b.prev, b.hit).reverse(), dest] }
      };
    }
    return result;
  };

  window.TRIP_MODES = MODES;

  // Point-in-polygon for the town boundary.
  window.insideMendez = ([x, y]) => {
    const r = window.MENDEZ_BOUNDARY.geometry.coordinates[0]; let o = false;
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
      const [xi, yi] = r[i], [xj, yj] = r[j];
      if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) o = !o;
    }
    return o;
  };
})();
