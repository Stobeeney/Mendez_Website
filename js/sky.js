// The map wears Mendez's real sky: rain when it rains, haze in fog, a soft blue evening with lit windows.
// weather.js calls setSky(). To preview: add ?sky=rain, ?sky=storm, ?sky=fog, ?sky=night or ?sky=night-rain to the address.
(function () {
  const map = window.mendezMap, KEY = 'mendez.sky';
  if (!map) return;
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const forced = new URLSearchParams(location.search).get('sky');
  let on = true; try { on = localStorage.getItem(KEY) !== 'off'; } catch (e) { }
  let now = { kind: '', day: true }, raf = 0, drops = [];

  // between the ground and the landmarks, so buildings and names stay bright
  const tint = document.createElement('div'), cv = document.createElement('canvas');
  tint.className = 'sky-tint'; cv.className = 'sky-rain';
  map.getCanvas().after(tint, cv);
  const g = cv.getContext('2d');
  const size = () => { const c = map.getContainer(); cv.width = c.clientWidth; cv.height = c.clientHeight; };
  size(); map.on('resize', size);

  function rain(n) {
    cancelAnimationFrame(raf); raf = 0; g.clearRect(0, 0, cv.width, cv.height);
    if (!n || RM) return;
    drops = Array.from({ length: n }, () => ({ x: Math.random(), y: Math.random(), v: .55 + Math.random() * .5 }));
    let last = performance.now();
    const frame = t => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(.05, (t - last) / 1000); last = t;
      g.clearRect(0, 0, cv.width, cv.height);
      g.strokeStyle = now.day ? 'rgba(74,140,190,.42)' : 'rgba(205,225,255,.5)'; g.lineWidth = 1.4; g.lineCap = 'round';
      g.beginPath();
      for (const d of drops) {
        d.y += d.v * dt; if (d.y > 1) { d.y = -.04; d.x = Math.random(); }
        const x = d.x * cv.width, y = d.y * cv.height, len = 9 + d.v * 9;
        g.moveTo(x, y); g.lineTo(x - len * .22, y + len);
      }
      g.stroke();
    };
    raf = requestAnimationFrame(frame);
  }

  // night repaints the ground in moonlit blues and lights the houses; day puts the original colours back
  const NIGHT = { bg: ['background-color', '#AFC3DC'], 'town-top': ['fill-color', '#B4CFD6'], residential: ['fill-color', '#C6D0E6'], green: ['fill-color', '#98BFC4'], park: ['fill-color', '#98BFC4'],
    water: ['fill-color', '#86A9DA'], river: ['line-color', '#7FA3D8'], 'road-shadow': ['line-color', '#8C9DBF'], 'minor-curb': ['line-color', '#CDD7EC'], 'major-curb': ['line-color', '#D6DFF1'],
    'minor-fill': ['line-color', '#A9B7D4'], 'major-fill': ['line-color', '#9EAED0'], mask: ['fill-color', '#B9C8E4'], buildings: ['fill-extrusion-color', window.HOUSE_COLORS.night] };
  const DAY = {}; let dark = false;
  const paint = night => {
    if (night === dark) return;
    for (const id in NIGHT) {
      const [prop, val] = NIGHT[id]; if (!map.getLayer(id)) continue;
      if (!(id in DAY)) DAY[id] = map.getPaintProperty(id, prop);
      map.setPaintProperty(id, prop, night ? val : DAY[id]);
    }
    dark = night;
  };

  function draw() {
    const { kind, day } = on ? now : { kind: '', day: true };
    tint.dataset.sky = kind === 'fog' ? 'fog' : day && (kind === 'rain' || kind === 'storm') ? 'grey' : '';
    const area = cv.width * cv.height / 1e6;
    rain(kind === 'storm' ? Math.round(150 * area) + 40 : kind === 'rain' ? Math.round(70 * area) + 20 : 0);
    if (map.getLayer('buildings')) paint(!day); else map.once('style.load', () => paint(on && !now.day));
  }
  window.setSky = (kind, day) => { now = forced ? { kind: forced.replace(/^night-?/, ''), day: !forced.startsWith('night') } : { kind, day }; draw(); };
  window.skyOn = v => { if (v === undefined) return on; on = v; try { localStorage.setItem(KEY, v ? 'on' : 'off'); } catch (e) { } draw(); };
  if (forced) window.setSky();
})();
