// In-browser routing over the Mendez road network (data/roads.json, from OpenStreetMap).
// Which roads each vehicle uses is an ESTIMATE from road type, not official route data.
(function () {
  // Road classes in roads.json: 0 primary, 1 secondary, 2 tertiary, 3 unclassified,
  // 4 residential, 5 service, 6 track, 7 foot (footway/path/steps)
  const MODES = {
    tricycle: { label: 'Tricycle/Bukyo', bit: 1, speed: 330, color: '#5BA8DA', uses: c => c <= 6 }, // ≈ 20 km/h
    // ≈ 24 km/h; jeeps keep to the highways (Mendez–Tagaytay, J. P. Rizal, Indang–Mendez)
    // and the Poblacion streets around the palengke, so not Anuling, Panungyan and other barangay roads
    jeep:     { label: 'Jeep',           bit: 2, speed: 400, color: '#E8B93A', uses: (c, nearMarket) => c === 0 || (c <= 2 && nearMarket) }
  };
  const POBLACION_M = 550; // jeep streets around the palengke
  const WALK = 75; // m per minute ≈ 4.5 km/h
  const TRANSFER_WALK = 250; // walk farther than this to or from the jeep road and a tricycle is suggested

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
    const mk = (window.LANDMARKS || []).find(l => l.id === 'market');
    for (const [c, ids, name] of raw.ways) {
      const near = !!mk && ids.every(n => dist(raw.nodes[n], [mk.lng, mk.lat]) <= POBLACION_M);
      let bits = 0; for (const m in MODES) if (MODES[m].uses(c, near)) bits |= MODES[m].bit;
      for (let i = 1; i < ids.length; i++) {
        const a = ids[i - 1], b = ids[i], w = dist(raw.nodes[a], raw.nodes[b]);
        adj[a].push(b, w, bits, wrong(a, b), wrong(b, a)); adj[b].push(a, w, bits, wrong(b, a), wrong(a, b));
      }
      for (const m in MODES) if (bits & MODES[m].bit) for (const n of ids) on[m][n] = 1;
    }
    // keep only the largest connected network for each vehicle, so a stray road piece is never a stop
    for (const m in MODES) {
      const bit = MODES[m].bit, comp = new Int32Array(N).fill(-1), size = [];
      for (let s = 0; s < N; s++) {
        if (!on[m][s] || comp[s] >= 0) continue;
        const id = size.length, st = [s]; comp[s] = id; let n = 0;
        while (st.length) { const u = st.pop(); n++; const a = adj[u]; for (let k = 0; k < a.length; k += 5) if (a[k + 2] & bit && comp[a[k]] < 0) { comp[a[k]] = id; st.push(a[k]); } }
        size.push(n);
      }
      const main = size.indexOf(Math.max(...size));
      for (let u = 0; u < N; u++) {
        if (comp[u] === main) continue;
        on[m][u] = 0; const a = adj[u]; for (let k = 0; k < a.length; k += 5) a[k + 2] &= ~bit;
      }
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

  // Dijkstra with a binary heap. allowed: a vehicle's bit (0 = walking, any road); stop(node) ends the search early.
  // back: search backwards (from the destination), so one-way rules are checked the other way round.
  function dijkstra(src, allowed, stop, limit = Infinity, back = false) {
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
      for (let k = 0; k < a.length; k += 5) {
        if (allowed && (!(a[k + 2] & allowed) || a[k + (back ? 4 : 3)])) continue; // vehicles keep to one-way rules
        const v = a[k], nd = du + a[k + 1];
        if (nd < d[v]) { d[v] = nd; prev[v] = u; push([nd, v]); }
      }
    }
    return { d, prev, hit: -1 };
  }
  const measureLine = line => line.reduce((s, p, i) => i ? s + dist(line[i - 1], p) : 0, 0);
  const path = (prev, end) => { const out = []; for (let n = end; n !== -1; n = prev[n]) out.push(net.nodes[n]); return out.reverse(); };

  // Plan a trip from home to a landmark for every vehicle, plus walking.
  // Search over (phase, node): 0 walk → 1 tricycle → 2 jeep → 3 tricycle → 4 walk.
  // Cost is minutes; each boarding adds BOARD minutes, so a short hop is walked instead.
  const BOARD = 3;
  // Tricycle/bukyo terminal where jeep riders change: the public market (palengke).
  const TERMINAL_M = 180;
  let term = null;
  const terminals = () => term || (term = (() => {
    const t = new Uint8Array(net.nodes.length), m = (window.LANDMARKS || []).find(l => l.id === 'market');
    if (m) net.nodes.forEach((n, i) => { if (dist(n, [m.lng, m.lat]) <= TERMINAL_M) t[i] = 1; });
    return t;
  })());
  function transfers(h, t, h0, t0) {
    const N = net.nodes.length, P = 5, d = new Float64Array(N * P).fill(Infinity), prev = new Int32Array(N * P).fill(-1);
    const tric = MODES.tricycle.bit, jeep = MODES.jeep.bit, onT = net.on.tricycle, onJ = net.on.jeep, isT = terminals();
    const speed = [WALK, MODES.tricycle.speed, MODES.jeep.speed, MODES.tricycle.speed, WALK];
    const roads = [0, tric, jeep, tric, 0];
    const heap = [];
    const push = (c, s) => { heap.push([c, s]); let i = heap.length - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
    const relax = (s, c, from) => { if (c < d[s]) { d[s] = c; prev[s] = from; push(c, s); } };
    relax(h, h0 / WALK, -1);
    const goal = 4 * N + t;
    while (heap.length) {
      const [c, s] = pop();
      if (c > d[s]) continue;
      if (s === goal) break;
      const ph = (s / N) | 0, u = s - ph * N;
      // change vehicle at this node
      if (ph === 0) { if (onT[u]) relax(N + u, c + BOARD, s); if (onJ[u]) relax(2 * N + u, c + BOARD, s); }
      if (ph === 1 && onJ[u]) relax(2 * N + u, c + BOARD, s);
      // off the jeep: walk from anywhere on its route, or take a tricycle/bukyo from the palengke terminal
      if (ph === 2) { if (onT[u] && isT[u]) relax(3 * N + u, c + BOARD, s); relax(4 * N + u, c, s); }
      if (ph === 3) relax(4 * N + u, c, s);
      // move along a road
      const a = net.adj[u], allowed = roads[ph];
      for (let k = 0; k < a.length; k += 5) {
        if (allowed && (!(a[k + 2] & allowed) || a[k + 3])) continue;
        relax(ph * N + a[k], c + a[k + 1] / speed[ph], s);
      }
    }
    if (!isFinite(d[goal])) return null;
    // rebuild the path and split it into one segment per phase
    const states = []; for (let s = goal; s !== -1; s = prev[s]) states.push(s);
    states.reverse();
    const segs = [];
    for (const s of states) {
      const ph = (s / N) | 0, n = s - ph * N, last = segs[segs.length - 1];
      if (last && last.phase === ph) last.nodes.push(n); else segs.push({ phase: ph, nodes: [n] });
    }
    // a segment that never moved (just a change of vehicle) is dropped
    return segs.filter(g => g.nodes.length > 1 || g.phase === 0 || g.phase === 4);
  }

  window.planTrip = function (home, dest) {
    const [h, h0] = nearest(home), [t, t0] = nearest(dest);
    const walkAll = dijkstra(h, null, n => n === t);
    const walkOnly = walkAll.hit === t ? walkAll.d[t] + h0 + t0 : Infinity;
    const result = { walk: { meters: walkOnly, minutes: walkOnly / WALK, line: walkAll.hit === t ? [home, ...path(walkAll.prev, t), dest] : null }, modes: {} };

    const walkLeg = line => ({ kind: 'walk', line, meters: measureLine(line) });
    const rideLeg = (m, line, meters) => ({ kind: 'ride', mode: m, color: MODES[m].color, line, meters });

    for (const m in MODES) {
      const M = MODES[m], allowed = M.bit, on = net.on[m];
      // walk from home to the nearest road this vehicle uses, and from such a road to the landmark
      const a = dijkstra(h, null, n => on[n] === 1, 4000);
      const b = dijkstra(t, null, n => on[n] === 1, 4000);
      if (a.hit < 0 || b.hit < 0) { result.modes[m] = { ok: false, label: M.label, color: M.color }; continue; }
      const ride = dijkstra(a.hit, allowed, n => n === b.hit);
      if (ride.hit !== b.hit) { result.modes[m] = { ok: false, label: M.label, color: M.color }; continue; }
      const walk1 = h0 + a.d[a.hit], walk2 = t0 + b.d[b.hit], rideM = ride.d[b.hit], walkM = walk1 + walk2;
      const verdict = rideM < 50 ? 'walk' : walkM <= 150 ? 'door' : walkM <= 800 ? 'partial' : 'far';
      result.modes[m] = {
        ok: true, label: M.label, color: M.color, verdict, rides: 1,
        walkM, rideM, minutes: walkM / WALK + rideM / M.speed,
        legs: [walkLeg([home, ...path(a.prev, a.hit)]), rideLeg(m, path(ride.prev, b.hit), rideM), walkLeg([...path(b.prev, b.hit).reverse(), dest])]
      };
    }

    // Jeep + tricycle: when the jeep road is far from home or from the landmark,
    // a tricycle/bukyo covers that part (2 or 3 rides).
    const J = result.modes.jeep;
    if (J && J.ok && J.verdict !== 'door' && J.verdict !== 'walk') {
      const c = transfers(h, t, h0, t0);
      if (c) {
        const legs = [];
        for (const seg of c) {
          const line = seg.nodes.map(n => net.nodes[n]);
          legs.push(seg.phase === 0 || seg.phase === 4 ? walkLeg(line) : rideLeg(seg.phase === 2 ? 'jeep' : 'tricycle', line, measureLine(line)));
        }
        legs[0].line.unshift(home); legs[legs.length - 1].line.push(dest);
        if (legs[0].kind !== 'walk') legs.unshift(walkLeg([home, net.nodes[h]]));
        if (legs[legs.length - 1].kind !== 'walk') legs.push(walkLeg([net.nodes[t], dest]));
        legs.forEach(l => { if (l.kind === 'walk') l.meters = measureLine(l.line); });
        const rides = legs.filter(l => l.kind === 'ride'), tri = rides.filter(l => l.mode === 'tricycle').length, jeep = rides.find(l => l.mode === 'jeep');
        if (tri && jeep && jeep.meters >= 400 && jeep.meters >= .2 * rides.reduce((s, l) => s + l.meters, 0)) { // the jeep is a real part of the trip
          const walkM = legs.filter(l => l.kind === 'walk').reduce((s, l) => s + l.meters, 0);
          result.modes.combo = {
            ok: true, combo: true, verdict: 'transfer', color: MODES.jeep.color,
            label: rides.map(l => l.mode === 'jeep' ? 'Jeep' : rides.length > 2 ? 'Tricycle' : 'Tricycle/Bukyo').join(' + '),
            rides: rides.length, walkM, rideM: rides.reduce((s, l) => s + l.meters, 0),
            minutes: walkM / WALK + rides.reduce((s, l) => s + l.meters / MODES[l.mode].speed, 0) + BOARD * (rides.length - 1),
            legs
          };
        }
      }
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
