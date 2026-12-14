// Cartoon isometric landmark sprites, drawn as SVG strings.
// Each sprite stands on its own small grass tile, like a diorama piece.
(function () {
  const TW = 60, TH = 30;
  const P = (x, y, z = 0) => [(x - y) * TW / 2, (x + y) * TH / 2 - z];
  const f1 = n => Math.round(n * 10) / 10;
  const pts = a => a.map(p => P(...p).map(f1).join(',')).join(' ');
  const shade = (h, a) => {
    if (h[0] !== '#') return h;
    const n = parseInt(h.slice(1), 16);
    return '#' + [n >> 16, n >> 8 & 255, n & 255]
      .map(v => a < 0 ? v * (1 + a) : v + (255 - v) * a)
      .map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
  };
  const poly = (a, f, s, w = 1.4) => `<polygon points="${pts(a)}" fill="${f}" stroke="${s === undefined ? shade(f, -.22) : s}" stroke-width="${w}" stroke-linejoin="round"/>`;
  const box = (x, y, w, d, h, c, z = 0) => {
    const t = z + h, o = typeof c === 'string' ? { t: c, l: shade(c, -.07), r: shade(c, -.18) } : c;
    return poly([[x, y + d, z], [x + w, y + d, z], [x + w, y + d, t], [x, y + d, t]], o.l, o.s)
      + poly([[x + w, y, z], [x + w, y + d, z], [x + w, y + d, t], [x + w, y, t]], o.r, o.s)
      + poly([[x, y, t], [x + w, y, t], [x + w, y + d, t], [x, y + d, t]], o.t, o.s);
  };
  const onL = (yf, a, f, s) => poly(a.map(([x, z]) => [x, yf, z]), f, s);
  const onR = (xf, a, f, s) => poly(a.map(([y, z]) => [xf, y, z]), f, s);
  const rq = (u, z, w, h) => [[u, z], [u + w, z], [u + w, z + h], [u, z + h]];
  const winL = (x, yf, z, w = .3, h = 13, g = '#A9D8F2') => onL(yf, rq(x, z, w, h), '#FFFFFF', '#CFC6B8') + onL(yf, rq(x + .05, z + 2, w - .1, h - 4), g, 'none');
  const winR = (xf, y, z, w = .3, h = 13, g = '#8CC3E3') => onR(xf, rq(y, z, w, h), '#F4F1EC', '#C4BBAD') + onR(xf, rq(y + .05, z + 2, w - .1, h - 4), g, 'none');
  const arch = (u, z, w, h) => { const a = [[u, z], [u + w, z]]; for (let i = 0; i <= 8; i++) { const t = i / 8 * Math.PI; a.push([u + w / 2 + w / 2 * Math.cos(t), z + h + w / 2 * TW * .5 * Math.sin(t)]); } return a; };
  const gable = (x, y, w, d, h, rh, c, wall, o = .16) => { x -= o; y -= o; w += 2 * o; d += 2 * o; const m = y + d / 2, t = h + rh;
    return poly([[x, y, h], [x + w, y, h], [x + w, m, t], [x, m, t]], shade(c, -.12)) + poly([[x + w, y, h], [x + w, y + d, h], [x + w, m, t]], shade(wall, -.18)) + poly([[x, y + d, h], [x + w, y + d, h], [x + w, m, t], [x, m, t]], c) + poly([[x, y + d, h], [x + w, y + d, h], [x + w, y + d, h - 3], [x, y + d, h - 3]], shade(c, -.25)); };
  const gableY = (x, y, w, d, h, rh, c, wall, o = .16) => { x -= o; y -= o; w += 2 * o; d += 2 * o; const m = x + w / 2, t = h + rh;
    return poly([[x, y, h], [x, y + d, h], [m, y + d, t], [m, y, t]], shade(c, -.12)) + poly([[x, y + d, h], [x + w, y + d, h], [m, y + d, t]], shade(wall, -.06)) + poly([[x + w, y, h], [x + w, y + d, h], [m, y + d, t], [m, y, t]], shade(c, -.1)); };
  const hip = (x, y, w, d, h, rh, c, o = .14) => { x -= o; y -= o; w += 2 * o; d += 2 * o; const a = [x + w / 2, y + d / 2, h + rh];
    return poly([[x, y + d, h], [x + w, y + d, h], a], c) + poly([[x + w, y, h], [x + w, y + d, h], a], shade(c, -.14)); };
  const shadow = (x, y, w, d) => `<polygon points="${pts([[x + .15, y - .05, 0], [x + w + .45, y - .05, 0], [x + w + .45, y + d + .1, 0], [x + .15, y + d + .1, 0]])}" fill="rgba(40,60,30,.14)"/>`;
  const sign = (x, yf, z, txt, bg, fg, w) => { const [ex, ey] = P(x + w / 2, yf, z + 5);
    return onL(yf, rq(x, z, w, 10), bg, shade(bg, -.25)) + `<text transform="matrix(.894,.447,0,1,${f1(ex)},${f1(ey)})" text-anchor="middle" dy="2.6" font-family="Figtree,sans-serif" font-weight="700" font-size="7" fill="${fg}">${txt}</text>`; };
  const tile = (x, y, w, d) => box(x, y, w, d, 7, { t: '#BFE3A0', l: '#A6D386', r: '#8EBF70' }, -7);
  const tree = (x, y, s = 1) => { const [a, b] = P(x, y); const r = 11 * s;
    return `<g><ellipse cx="${f1(a + 5)}" cy="${f1(b)}" rx="${f1(r * 1.1)}" ry="${f1(r * .45)}" fill="rgba(40,60,30,.15)"/><rect x="${f1(a - 2.5 * s)}" y="${f1(b - 16 * s)}" width="${f1(5 * s)}" height="${f1(16 * s)}" rx="2" fill="#A8774E" stroke="#8A5E3B"/><circle cx="${f1(a - r * .6)}" cy="${f1(b - 20 * s)}" r="${f1(r * .8)}" fill="#7CBF5E" stroke="#5E9E45" stroke-width="1.3"/><circle cx="${f1(a + r * .6)}" cy="${f1(b - 19 * s)}" r="${f1(r * .8)}" fill="#6DB152" stroke="#5E9E45" stroke-width="1.3"/><circle cx="${f1(a)}" cy="${f1(b - 28 * s)}" r="${f1(r)}" fill="#86C966" stroke="#5E9E45" stroke-width="1.3"/><circle cx="${f1(a - r * .35)}" cy="${f1(b - 31 * s)}" r="${f1(r * .38)}" fill="#A9DC8B"/></g>`; };
  const flag = (x, y) => { const [a, b] = P(x, y);
    return `<line x1="${f1(a)}" y1="${f1(b)}" x2="${f1(a)}" y2="${f1(b - 62)}" stroke="#9AA2AA" stroke-width="2.2" stroke-linecap="round"/><circle cx="${f1(a)}" cy="${f1(b - 63)}" r="2.2" fill="#FFD97A"/><g class="wave"><path d="M${f1(a + 1)} ${f1(b - 60)}h22v7h-22z" fill="#5B8FD6"/><path d="M${f1(a + 1)} ${f1(b - 53)}h22v7h-22z" fill="#EE6B6B"/><path d="M${f1(a + 1)} ${f1(b - 60)}l10 7-10 7z" fill="#FFFFFF"/><circle cx="${f1(a + 4.3)}" cy="${f1(b - 53)}" r="1.6" fill="#FFD24D"/></g>`; };
  const sheep = (x, y) => { const [a, b] = P(x, y);
    return `<g class="bob"><ellipse cx="${f1(a)}" cy="${f1(b - 6)}" rx="7" ry="5" fill="#FFFFFF" stroke="#CFC8BC"/><circle cx="${f1(a + 6)}" cy="${f1(b - 8)}" r="3" fill="#5A4A42"/><path d="M${f1(a - 4)} ${f1(b - 2)}v3M${f1(a + 3)} ${f1(b - 2)}v3" stroke="#5A4A42" stroke-width="1.6" stroke-linecap="round"/></g>`; };

  const S = {};
  // St. Augustine Parish: red-brick facade, white trim, twin bell towers with red domes (as in the 2025 photo)
  S.church = () => { const x = 0, y = 0, w = 2, d = 2.6, h = 46, brick = '#D9735A', trim = '#FFF8F0', dome = '#C9614A';
    let s = tile(-.8, -.4, 3.6, 3.8) + shadow(x - .3, y, w + .6, d + .5) + box(x, y, w, d, h, brick) + gableY(x, y, w, d, h, 24, '#B95A45', brick);
    s += onL(y + d, rq(x + .1, h - 7, w - .2, 3), trim, 'none');
    s += onL(y + d, arch(x + .66, 0, .68, 18), '#5E4636', '#4A372A') + onL(y + d, arch(x + .74, 0, .52, 14), '#7A5A44', 'none');
    s += onL(y + d, arch(x + .42, 22, .2, 6), '#8FC1E0', trim) + onL(y + d, arch(x + 1.38, 22, .2, 6), '#8FC1E0', trim);
    s += winR(x + w, y + .5, 18, .3, 14, '#8FC1E0') + winR(x + w, y + 1.3, 18, .3, 14, '#8FC1E0');
    const [ra, rb] = P(x + w / 2, y + d, h + 9);
    s += `<circle cx="${f1(ra)}" cy="${f1(rb)}" r="5.5" fill="#6FA3C9" stroke="${trim}" stroke-width="2.2"/>`;
    const [ga, gb] = P(x + w / 2, y + d, h + 26);
    s += `<path d="M${f1(ga)} ${f1(gb)}v-14M${f1(ga - 5)} ${f1(gb - 9)}h10" stroke="${trim}" stroke-width="2.6" stroke-linecap="round"/>`;
    const tower = tx => { const ty = y + d - .72, tw = .72, th = 82;
      let t = box(tx, ty, tw, tw, th, brick);
      t += onL(ty + tw, rq(tx, 0, .08, th), trim, 'none') + onL(ty + tw, rq(tx + tw - .08, 0, .08, th), trim, 'none');
      t += onL(ty + tw, arch(tx + .23, 54, .26, 11), '#4E3A2E', trim) + onR(tx + tw, arch(ty + .23, 54, .26, 11), '#3E2E24', trim);
      t += box(tx - .04, ty - .04, tw + .08, tw + .08, 4, trim, th);
      const [a, b] = P(tx + tw / 2, ty + tw / 2, th + 5), r = 15;
      t += `<path d="M${f1(a - r)} ${f1(b)}a${r} ${r * .95} 0 0 1 ${2 * r} 0z" fill="${dome}" stroke="#A84D3A" stroke-width="1.4"/><ellipse cx="${f1(a - 5)}" cy="${f1(b - 8)}" rx="4" ry="2.6" fill="#E58A72"/>`;
      t += `<path d="M${f1(a)} ${f1(b - r)}v-15M${f1(a - 5)} ${f1(b - r - 10)}h10" stroke="#EDE7DC" stroke-width="2.6" stroke-linecap="round"/>`;
      return t; };
    s += tower(x - .42) + tower(x + w - .3);
    return s + tree(-.6, 2.9, .75); };
  S.hall = () => { const x = 0, y = 0, w = 3.6, d = 2.2, h = 52, wall = '#FAF8F3';
    let s = tile(-.5, -.4, 4.6, 3.8) + shadow(x, y, w, d) + box(x, y, w, d, h, wall);
    for (const r of [8, 30]) for (const u of [.2, .65, 2.6, 3.05]) s += winL(u, y + d, r, .3, 14);
    for (const r of [8, 30]) for (const v of [.3, 1.3]) s += winR(x + w, v, r, .34, 14);
    s += box(x - .04, y - .04, w + .08, d + .08, 6, { t: '#FFD97A', l: '#F5C95E', r: '#E8B84A' }, h);
    s += poly([[x + .2, y + .2, h + 6.2], [x + w - .2, y + .2, h + 6.2], [x + w - .2, y + d - .2, h + 6.2], [x + .2, y + d - .2, h + 6.2]], '#8EC9EE', '#6FB2DD');
    const px = 1.15, pw = 1.3;
    s += box(px, y + d, pw, .45, 44, '#FFFFFF') + onL(y + d + .45, arch(px + .42, 0, .46, 18), '#7FB6DE', '#5C98C4');
    for (const u of [px + .06, px + pw - .16]) s += onL(y + d + .45, rq(u, 0, .1, 44), '#F1EEE8', '#D8D2C6');
    s += gableY(px, y + d, pw, .45, 44, 16, '#8EC9EE', '#FFFFFF', .08) + sign(px + .05, y + d + .46, 28, 'MUNICIPYO', '#FFFFFF', '#3E6E99', 1.2);
    return s + flag(-.2, 3.1); };
  S.market = () => { const x = 0, y = 0, w = 3.3, d = 1.8, h = 34, wall = '#FFE6A6', roof = '#F59A6A';
    let s = tile(-.4, -.4, 4.1, 3.3) + shadow(x, y, w, d) + box(x, y, w, d, h, wall) + winR(x + w, y + .5, 10, .5, 14);
    for (let i = 0; i < 5; i++) s += onL(y + d, rq(x + .2 + i * .62, 0, .42, 20), '#8C6A4E', '#6D5039');
    s += gable(x, y, w, d, h, 20, roof, wall);
    const n = 11, sw = (w + .1) / n, z1 = 26, z2 = 16, yo = y + d + .5;
    for (let i = 0; i < n; i++) { const u = x - .05 + i * sw; s += poly([[u, y + d, z1], [u + sw, y + d, z1], [u + sw, yo, z2], [u, yo, z2]], i % 2 ? '#FFF6E0' : '#F59A6A', i % 2 ? '#E6D5AE' : '#D97C4A', 1); }
    for (let i = 0; i < n; i++) { const u = x - .05 + i * sw; s += poly([[u, yo, z2], [u + sw, yo, z2], [u + sw, yo, z2 - 4], [u, yo, z2 - 4]], i % 2 ? '#F0E4C6' : '#E5834F', 'none'); }
    [['#EE7B5B', .3], ['#9BCF6A', 1.3], ['#FFCB52', 2.4]].forEach(([c, u]) => { s += box(u, y + d + .15, .4, .3, 6, '#C98B55') + box(u + .05, y + d + .18, .3, .22, 3, c, 6); });
    return s + sign(x + 1.15, y + d, h - 6, 'PALENGKE', '#FFFFFF', '#B65A2E', 1.05); };
  S.school = (l = {}) => { const x = 0, y = 0, w = 3.8, d = 1.4, h = 36, wall = l.wall || '#FFF1C7', roof = l.roof || '#F28B72';
    let s = tile(-.5, -.4, 4.7, 3.2) + shadow(x, y, w, d) + box(x, y, w, d, h, wall);
    for (let i = 0; i < 6; i++) s += winL(x + .22 + i * .6, y + d, 12, .34, 14);
    s += onL(y + d, rq(x + 1.75, 0, .32, 16), '#A6714E', '#87563A') + winR(x + w, y + .5, 12, .4, 14) + gable(x, y, w, d, h, 20, roof, wall) + sign(x + 1.35, y + d, h - 8, l.sign || 'CENTRAL SCHOOL', '#FFFFFF', '#B2503A', 1.15);
    return s + flag(.1, 2.4); };
  S.hospital = () => { const x = 0, y = 0, w = 2.4, d = 1.7, h = 56, wall = '#FFFFFF';
    let s = tile(-.4, -.4, 3.4, 2.9) + shadow(x, y, w, d) + box(x, y, w, d, h, wall);
    for (const r of [8, 26]) for (const u of [.15, .55, 1.6, 2]) s += winL(u, y + d, r, .28, 12);
    for (const r of [8, 26, 42]) for (const v of [.3, 1]) s += winR(x + w, v, r, .3, 11);
    s += box(x - .05, y - .05, w + .1, d + .1, 6, { t: '#9ADBC5', l: '#86CBB3', r: '#72B9A0' }, h);
    s += onL(y + d, rq(x + .95, 0, .5, 20), '#9ADBC5', '#6FB59D') + box(x + .85, y + d, .7, .4, 3, '#9ADBC5', 20);
    const c = x + 1.2, z = 38; s += onL(y + d, rq(c - .07, z, .14, 13), '#EE6B6B', 'none') + onL(y + d, rq(c - .2, z + 4.5, .4, 4), '#EE6B6B', 'none');
    return s + tree(2.75, 2.05, .7); };
  S.barn = () => { const x = 0, y = 0, w = 1.6, d = 1.9, h = 30, wall = '#F28B72', roof = '#B9594A';
    let s = tile(-.5, -.5, 3.8, 3.3) + shadow(x, y, w, d) + box(x, y, w, d, h, wall) + gableY(x, y, w, d, h, 26, roof, wall);
    s += onL(y + d, rq(x + .45, 0, .7, 22), '#FFF6EA', '#D9C9B4') + onL(y + d, rq(x + .5, 2, .6, 18), '#E0735C', 'none');
    const [a1, b1] = P(x + .5, y + d, 2), [a2, b2] = P(x + 1.1, y + d, 20), [a3, b3] = P(x + .5, y + d, 20), [a4, b4] = P(x + 1.1, y + d, 2);
    s += `<path d="M${f1(a1)} ${f1(b1)}L${f1(a2)} ${f1(b2)}M${f1(a3)} ${f1(b3)}L${f1(a4)} ${f1(b4)}" stroke="#FFF6EA" stroke-width="2"/>`;
    s += winR(x + w, y + .7, 32, .4, 10, '#FFE3A8');
    for (let i = 0; i < 7; i++) { const [a, b] = P(-.4 + i * .55, 2.75); s += `<rect x="${f1(a - 1.5)}" y="${f1(b - 10)}" width="3" height="10" rx="1" fill="#E7D3B3" stroke="#BFA582"/>`; }
    const [fa, fb] = P(-.4, 2.75, 7), [fc, fd] = P(2.9, 2.75, 7); s += `<line x1="${f1(fa)}" y1="${f1(fb)}" x2="${f1(fc)}" y2="${f1(fd)}" stroke="#D9C2A0" stroke-width="2"/>`;
    return s + sheep(2.2, .8) + sheep(2.6, 1.6) + sheep(2.1, 2.1); };
  S.farm = () => { const x = 0, y = 0, w = 1.3, d = 1.1, h = 26, wall = '#FFF6E6', roof = '#7BBDE8';
    let s = tile(-.4, -.4, 3.6, 3.1);
    for (let i = 0; i < 4; i++) { s += poly([[1.6, .1 + i * .55, 0], [2.9, .1 + i * .55, 0], [2.9, .4 + i * .55, 0], [1.6, .4 + i * .55, 0]], '#B98A62', '#9C7150');
      for (let j = 0; j < 4; j++) { const [a, b] = P(1.75 + j * .33, .25 + i * .55, 2); s += `<circle cx="${f1(a)}" cy="${f1(b - 2)}" r="3.4" fill="#86C966" stroke="#5E9E45"/>`; } }
    s += shadow(x, y, w, d) + box(x, y, w, d, h, wall) + winL(x + .15, y + d, 8, .28, 11) + onL(y + d, rq(x + .7, 0, .3, 15), '#A6714E', '#87563A') + winR(x + w, y + .35, 8, .3, 11) + gable(x, y, w, d, h, 18, roof, wall);
    return s + tree(.2, 2.3, .85); };
  S.court = () => { const x = 0, y = 0, w = 3, d = 2.1, h = 40;
    let s = tile(-.4, -.4, 3.8, 2.9) + box(x, y, w, d, 2, { t: '#F7C873', l: '#E8B65E', r: '#D9A44C' });
    s += poly([[x + .25, y + .2, 2.2], [x + w - .25, y + .2, 2.2], [x + w - .25, y + d - .2, 2.2], [x + .25, y + d - .2, 2.2]], 'none', '#FFFFFF') + poly([[x + w / 2, y + .2, 2.2], [x + w / 2, y + d - .2, 2.2]], 'none', '#FFFFFF');
    for (const [px, py] of [[0, 0], [w, 0], [0, d], [w, d]]) { const [a, b] = P(px, py, 0), [c, e] = P(px, py, h); s += `<line x1="${f1(a)}" y1="${f1(b)}" x2="${f1(c)}" y2="${f1(e)}" stroke="#8FA0B0" stroke-width="3" stroke-linecap="round"/>`; }
    const n = 8;
    for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, z0 = h + 16 * Math.sin(t0 * Math.PI), z1 = h + 16 * Math.sin(t1 * Math.PI), y0 = -.15 + t0 * (d + .3), y1 = -.15 + t1 * (d + .3);
      s += poly([[-.15, y0, z0], [w + .15, y0, z0], [w + .15, y1, z1], [-.15, y1, z1]], i % 2 ? '#8EC9EE' : '#9FD3F0', '#6FB2DD', 1); }
    const [ba, bb] = P(.35, d / 2, 14); s += `<circle class="bob" cx="${f1(ba + 30)}" cy="${f1(bb)}" r="5" fill="#F59A6A" stroke="#D97C4A"/>`;
    return s; };
  S.brgy = (l) => { const x = 0, y = 0, w = 1.3, d = 1.1, h = 26, wall = l.wall || '#FFE9A8', roof = l.roof || '#7BBDE8';
    let s = tile(-.4, -.4, 2.3, 2.2) + shadow(x, y, w, d) + box(x, y, w, d, h, wall);
    s += onL(y + d, rq(x + .5, 0, .32, 16), '#8E6A50', '#6D5039') + winL(x + .12, y + d, 8, .28, 11) + winR(x + w, y + .4, 8, .32, 11) + hip(x, y, w, d, h, 22, roof) + sign(x + .2, y + d, 18, 'BRGY HALL', '#FFFFFF', '#555', .9);
    return s + tree(1.7, 1.5, .6); };

  S.fire = () => { const x = 0, y = 0, w = 2, d = 1.5, h = 34, wall = '#F28B72';
    let s = tile(-.4, -.4, 2.9, 2.6) + shadow(x, y, w + .6, d) + box(x, y, w, d, h, wall);
    for (const u of [.15, 1.05]) s += onL(y + d, rq(u, 0, .75, 22), '#FFF3E6', '#D9C2A6') + onL(y + d, rq(u + .05, 2, .65, 18), '#E9E2D6', 'none');
    s += box(x - .05, y - .05, w + .1, d + .1, 5, '#FFFFFF', h) + winR(x + w, y + .4, 12, .5, 12);
    s += box(x + w - .1, y, .6, .6, 58, '#FBEFE6') + hip(x + w - .1, y, .6, .6, 58, 14, '#E86F5C');
    const [a, b] = P(x + w + .2, y + .3, 76); s += `<circle class="bob" cx="${f1(a)}" cy="${f1(b)}" r="3.2" fill="#FFD24D" stroke="#C99A2E"/>`;
    return s + sign(x + .35, y + d, h - 9, 'FIRE STATION', '#FFFFFF', '#C2412E', 1.3); };
  S.police = () => { const x = 0, y = 0, w = 2.2, d = 1.5, h = 38, wall = '#DCEBFA';
    let s = tile(-.4, -.4, 3.1, 2.6) + shadow(x, y, w, d) + box(x, y, w, d, h, wall);
    for (const u of [.15, .6, 1.5]) s += winL(u, y + d, 12, .3, 13);
    s += onL(y + d, rq(x + 1, 0, .36, 18), '#5B8FD6', '#3E6E99') + winR(x + w, y + .4, 12, .4, 13);
    s += box(x - .05, y - .05, w + .1, d + .1, 6, { t: '#5B8FD6', l: '#4F81C6', r: '#4373B5' }, h);
    return s + sign(x + .45, y + d, h - 10, 'POLICE', '#FFFFFF', '#2F5D99', 1) + flag(-.25, 1.9); };
  S.chapel = (l) => { const x = 0, y = 0, w = 1.2, d = 1.7, h = 30, wall = l.wall || '#FFF6E8', roof = l.roof || '#7BBDE8';
    let s = tile(-.4, -.4, 2.1, 2.6) + shadow(x, y, w, d) + box(x, y, w, d, h, wall) + gableY(x, y, w, d, h, 22, roof, wall);
    s += onL(y + d, arch(x + .42, 0, .36, 12), '#A6714E', '#87563A') + winR(x + w, y + .5, 12, .26, 12, '#F2C27A');
    const [a, b] = P(x + w / 2, y + d, h + 32);
    return s + `<path d="M${f1(a)} ${f1(b)}v-14M${f1(a - 5)} ${f1(b - 9)}h10" stroke="${shade(roof, -.2)}" stroke-width="3" stroke-linecap="round"/>`; };
  S.inc = () => { const x = 0, y = 0, w = 1.6, d = 2.4, h = 40, wall = '#FFFFFF', roof = '#E8E4F2';
    let s = tile(-.5, -.4, 2.9, 3.4) + shadow(x, y, w, d) + box(x, y, w, d, h, wall) + gableY(x, y, w, d, h, 26, roof, wall);
    for (const v of [.3, .9, 1.5]) s += onR(x + w, arch(y + v, 10, .24, 18), '#B9D7EE', '#8FB6D6');
    s += onL(y + d, arch(x + .55, 0, .5, 18), '#8FB6D6', '#6F98BB');
    const tw = .5, tx = x + w + .02, ty = y + d - .55;
    s += box(tx, ty, tw, tw, 78, wall);
    const ap = [tx + tw / 2, ty + tw / 2, 132];
    s += poly([[tx, ty + tw, 78], [tx + tw, ty + tw, 78], ap], '#F4F1FA') + poly([[tx + tw, ty, 78], [tx + tw, ty + tw, 78], ap], '#DCD6EA');
    return s; };
  S.library = (l = {}) => { const x = 0, y = 0, w = 2.2, d = 1.4, h = 32, wall = l.wall || '#E9F3EC', roof = l.roof || '#7CC08A';
    let s = tile(-.4, -.4, 3, 2.4) + shadow(x, y, w, d) + box(x, y, w, d, h, wall);
    for (const u of [.15, 1.55]) s += winL(u, y + d, 10, .45, 14);
    s += onL(y + d, rq(x + .85, 0, .5, 20), '#A6714E', '#87563A') + winR(x + w, y + .45, 10, .5, 14);
    s += box(x - .05, y - .05, w + .1, d + .1, 5, { t: roof, l: shade(roof, -.08), r: shade(roof, -.16) }, h);
    const [a, b] = P(x + w / 2, y + d / 2, h + 5);
    s += `<path d="M${f1(a - 14)} ${f1(b - 3)}q7-6 14 0q7-6 14 0v12q-7-6-14 0q-7-6-14 0z" fill="#FFFFFF" stroke="${shade(roof, -.3)}" stroke-width="1.4"/><path d="M${f1(a)} ${f1(b - 3)}v12" stroke="${shade(roof, -.3)}" stroke-width="1.2"/>`;
    return s + sign(x + .3, y + d, h - 9, l.sign || 'LIBRARY', '#FFFFFF', shade(roof, -.35), 1.1) + tree(-.2, 1.9, .6); };
  S.clinic = (l = {}) => { const x = 0, y = 0, w = 1.6, d = 1.3, h = 30, wall = '#FFFFFF', roof = l.roof || '#9ADBC5';
    let s = tile(-.4, -.4, 2.4, 2.2) + shadow(x, y, w, d) + box(x, y, w, d, h, wall) + hip(x, y, w, d, h, 16, roof);
    s += onL(y + d, rq(x + .2, 0, .4, 17), '#BFE3F2', '#8FB6D6') + winL(x + .9, y + d, 10, .4, 12) + winR(x + w, y + .4, 10, .5, 12);
    const [a, b] = P(x + w, y + d / 2, h - 10);
    return s + `<circle cx="${f1(a + 2)}" cy="${f1(b)}" r="7" fill="#FFFFFF" stroke="#E86F6F" stroke-width="1.4"/><path d="M${f1(a + 2)} ${f1(b - 4.5)}v9M${f1(a - 2.5)} ${f1(b)}h9" stroke="#E86F6F" stroke-width="2.6"/>` + tree(-.2, 1.6, .55); };
  S.home = () => { const x = 0, y = 0, w = 1.2, d = 1, h = 24, wall = '#FFE1E6', roof = '#F28B9B';
    let s = tile(-.35, -.35, 1.9, 1.75) + shadow(x, y, w, d) + box(x, y, w, d, h, wall);
    s += onL(y + d, rq(x + .45, 0, .3, 15), '#A6714E', '#87563A') + winL(x + .1, y + d, 8, .26, 10, '#FFF3B0') + winR(x + w, y + .35, 8, .3, 10, '#FFF3B0') + gable(x, y, w, d, h, 18, roof, wall);
    const [a, b] = P(x + w / 2, y + d / 2, h + 32);
    s += `<path class="bob" d="M${f1(a)} ${f1(b + 6)}c-7-5-10-8-10-12a5 5 0 0 1 10-2a5 5 0 0 1 10 2c0 4-3 7-10 12z" fill="#EE6B7E" stroke="#C94F62" stroke-width="1.2"/>`;
    return s; };

  // Returns a standalone <svg> sized to its drawing. Size scale is consistent across sprites.
  const measure = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  measure.setAttribute('style', 'position:absolute;width:0;height:0;overflow:hidden;visibility:hidden');
  window.renderSprite = (l) => {
    if (!measure.isConnected) document.body.appendChild(measure);
    const inner = S[l.sprite](l);
    measure.innerHTML = `<g>${inner}</g>`;
    const b = measure.firstChild.getBBox(), p = 4;
    return { svg: `<svg viewBox="${f1(b.x - p)} ${f1(b.y - p)} ${f1(b.width + 2 * p)} ${f1(b.height + 2 * p)}" width="${f1(b.width + 2 * p)}" height="${f1(b.height + 2 * p)}" aria-hidden="true">${inner}</svg>`, w: b.width + 2 * p, h: b.height + 2 * p };
  };
})();
