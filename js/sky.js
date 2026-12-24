// The map wears Mendez's real sky. The time of day follows the sun over Mendez (sunrise, day, hapon,
// sunset, night), and weather.js calls setSky() for rain, storms and fog.
// To preview, add ?sky= to the address: sunrise, day, hapon, sunset, night, rain, storm, fog,
// or a time with a weather, such as ?sky=night-rain.
(function () {
  const map = window.mendezMap, KEY = 'mendez.sky';
  if (!map) return;
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const forced = new URLSearchParams(location.search).get('sky');
  let on = true; try { on = localStorage.getItem(KEY) !== 'off'; } catch (e) { }
  const PHASES = ['sunrise', 'day', 'hapon', 'sunset', 'night'];
  const ask = (forced || '').split('-'), askPhase = ask.find(x => PHASES.includes(x)), askKind = ask.find(x => ['rain', 'storm', 'fog'].includes(x)) || '';

  // where the sun is over Mendez: height above the horizon and compass direction, in degrees.
  // Uses the real moment, so the visitor's own time zone does not matter.
  function sun(t = Date.now()) {
    const r = Math.PI / 180, d = t / 864e5 - 10957.5, g = (357.529 + .98560028 * d) * r;
    const lon = (280.459 + .98564736 * d + 1.915 * Math.sin(g) + .02 * Math.sin(2 * g)) * r, tilt = 23.439 * r;
    const ra = Math.atan2(Math.cos(tilt) * Math.sin(lon), Math.cos(lon)), dec = Math.asin(Math.sin(tilt) * Math.sin(lon));
    const h = (280.46062 + 360.98564737 * d + 120.9055) * r - ra, lat = 14.1285 * r;
    const alt = Math.asin(Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(h));
    const az = Math.atan2(-Math.sin(h), Math.tan(dec) * Math.cos(lat) - Math.sin(lat) * Math.cos(h));
    return { alt: alt / r, az: (az / r + 360) % 360, morning: Math.sin(h) < 0 };
  }
  function phaseAt(t) {
    const s = sun(t);
    if (s.alt < -6) return 'night';                       // after civil twilight
    if (s.morning) return s.alt < 10 ? 'sunrise' : 'day'; // until about 50 minutes after the sun comes up
    return s.alt < 5 ? 'sunset' : s.alt < 32 ? 'hapon' : 'day'; // hapon starts at about 3 PM
  }
  window.skyPhase = phaseAt;
  window.skyKind = () => now.kind;

  let now = { kind: '', phase: 'day' }, raf = 0, drops = [];

  // between the ground and the landmarks, so buildings and names stay bright
  const tint = document.createElement('div'), cv = document.createElement('canvas'), glow = document.createElement('div');
  tint.className = 'sky-tint'; cv.className = 'sky-rain'; glow.className = 'sky-sun';
  map.getCanvas().after(tint, glow, cv);
  const g = cv.getContext('2d');
  const size = () => { const c = map.getContainer(); cv.width = c.clientWidth; cv.height = c.clientHeight; };
  size(); map.on('resize', size);

  function rain(n) {
    cancelAnimationFrame(raf); raf = 0; g.clearRect(0, 0, cv.width, cv.height);
    if (!n || RM) return;
    if (window.mendezLite) n = Math.round(n * .6);
    drops = Array.from({ length: n }, () => ({ x: Math.random(), y: Math.random(), v: .55 + Math.random() * .5 }));
    let last = performance.now();
    const frame = t => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(.05, (t - last) / 1000); last = t;
      g.clearRect(0, 0, cv.width, cv.height);
      g.strokeStyle = now.phase !== 'night' ? 'rgba(74,140,190,.42)' : 'rgba(205,225,255,.5)'; g.lineWidth = 1.4; g.lineCap = 'round';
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

  // Each time of day repaints the ground and houses; day is the map's own colours.
  const PROP = { bg: 'background-color', river: 'line-color', 'road-shadow': 'line-color', 'minor-curb': 'line-color', 'major-curb': 'line-color', 'minor-fill': 'line-color', 'major-fill': 'line-color', buildings: 'fill-extrusion-color' };
  const LOOK = {
    sunrise: { bg: '#F3EBDD', 'town-top': '#F1EFD3', residential: '#FFF1E4', green: '#D6E5B8', park: '#D6E5B8', water: '#C9DDF0', river: '#A9CBE8', 'road-shadow': '#CDB2A8', 'minor-curb': '#FFF4EA', 'major-curb': '#FFF4EA', 'minor-fill': '#EADFE2', 'major-fill': '#DFD3DA', mask: '#FFF0EA', buildings: window.HOUSE_COLORS.sunrise },
    hapon: { bg: '#F0F2D6', 'town-top': '#EEF2D0', residential: '#FFF3D6', green: '#D3E3A8', park: '#D3E3A8', water: '#BCDDE8', river: '#98CBE0', 'road-shadow': '#C7AE86', 'minor-curb': '#FFF6E0', 'major-curb': '#FFF6E0', 'minor-fill': '#E9E2D2', 'major-fill': '#DED5C4', mask: '#FFF6DC', buildings: window.HOUSE_COLORS.hapon },
    sunset: { bg: '#F1DDD2', 'town-top': '#F2E0CC', residential: '#F8DFCF', green: '#DAD5AE', park: '#DAD5AE', water: '#C3BFE0', river: '#A9ACD8', 'road-shadow': '#B08C92', 'minor-curb': '#FBE6D8', 'major-curb': '#FBE6D8', 'minor-fill': '#DCC6CD', 'major-fill': '#CDB6C4', mask: '#F6D9CF', buildings: window.HOUSE_COLORS.sunset },
    night: { bg: '#AFC3DC', 'town-top': '#B4CFD6', residential: '#C6D0E6', green: '#98BFC4', park: '#98BFC4', water: '#86A9DA', river: '#7FA3D8', 'road-shadow': '#8C9DBF', 'minor-curb': '#CDD7EC', 'major-curb': '#D6DFF1', 'minor-fill': '#A9B7D4', 'major-fill': '#9EAED0', mask: '#B9C8E4', buildings: window.HOUSE_COLORS.night }
  };
  const DAY = {}; let worn = 'day';
  const paint = phase => {
    if (phase === worn) return;
    for (const id in LOOK.night) {
      if (!map.getLayer(id)) continue;
      const prop = PROP[id] || 'fill-color';
      if (!(id in DAY)) DAY[id] = map.getPaintProperty(id, prop);
      map.setPaintProperty(id, prop, phase === 'day' ? DAY[id] : LOOK[phase][id]);
    }
    worn = phase;
  };

  // the glow sits at the edge of the map where the sun really is, and stays there when the map turns
  const aim = () => {
    if (!glow.dataset.sky) return;
    const a = ((askPhase ? (askPhase === 'sunrise' ? 100 : 260) : sun().az) - map.getBearing()) * Math.PI / 180;
    glow.style.setProperty('--x', 50 + 55 * Math.sin(a) + '%'); glow.style.setProperty('--y', 50 - 55 * Math.cos(a) + '%');
  };
  map.on('rotate', aim);

  function draw() {
    const kind = on ? now.kind : '', phase = on ? now.phase : 'day', wet = kind === 'rain' || kind === 'storm';
    tint.dataset.sky = kind === 'fog' ? 'fog' : wet && phase !== 'night' ? 'grey' : '';
    glow.dataset.sky = !wet && kind !== 'fog' && phase !== 'day' && phase !== 'night' ? phase : ''; // no glow behind rain clouds
    map.getContainer().dataset.phase = phase;
    aim();
    const area = cv.width * cv.height / 1e6;
    rain(kind === 'storm' ? Math.round(150 * area) + 40 : kind === 'rain' ? Math.round(70 * area) + 20 : 0);
    if (map.getLayer('buildings')) paint(phase); else map.once('style.load', () => paint(on ? now.phase : 'day'));
  }
  const phase = () => askPhase || (forced ? 'day' : phaseAt());
  window.setSky = kind => { now = { kind: forced ? askKind : kind, phase: phase() }; draw(); };
  window.skyOn = v => { if (v === undefined) return on; on = v; try { localStorage.setItem(KEY, v ? 'on' : 'off'); } catch (e) { } draw(); };
  // works even if the weather can't load; checked again every minute and when the tab is reopened
  window.setSky('');
  const tick = () => { if (!document.hidden && phase() !== now.phase) window.setSky(now.kind); };
  setInterval(tick, 60000);
  document.addEventListener('visibilitychange', tick);
})();
