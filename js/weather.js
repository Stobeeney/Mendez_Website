// Weather for Mendez only, from Open-Meteo (free, no key). Point: Poblacion, Mendez, Cavite.
(function () {
  const AT = { lat: 14.1285, lng: 120.9055 };
  const URL = 'https://api.open-meteo.com/v1/forecast?latitude=' + AT.lat + '&longitude=' + AT.lng +
    '&current=temperature_2m,apparent_temperature,weather_code,is_day,relative_humidity_2m,wind_speed_10m,precipitation' +
    '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Asia%2FManila&forecast_days=4';

  // WMO weather codes → [label, icon]
  const kind = c =>
    c === 0 ? ['Clear', 'sun'] : c <= 2 ? ['Partly cloudy', 'part'] : c === 3 ? ['Cloudy', 'cloud'] :
    c <= 48 ? ['Foggy', 'fog'] : c <= 57 ? ['Drizzle', 'rain'] : c <= 67 ? ['Rain', 'rain'] :
    c <= 77 ? ['Rain', 'rain'] : c <= 82 ? ['Rain showers', 'rain'] : ['Thunderstorm', 'storm'];

  const cloud = '<path d="M8 19h9.5a4 4 0 0 0 .6-7.95A5.5 5.5 0 0 0 7.6 10 4.5 4.5 0 0 0 8 19Z" fill="#fff" stroke="#9AA7B4" stroke-width="1.6" stroke-linejoin="round"/>';
  const ICON = {
    sun: '<circle cx="12" cy="12" r="5" fill="#FFD97A" stroke="#E8B93A" stroke-width="1.6"/><g stroke="#E8B93A" stroke-width="1.8" stroke-linecap="round"><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/></g>',
    moon: '<path d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5Z" fill="#FFE9A8" stroke="#D9B65A" stroke-width="1.6" stroke-linejoin="round"/>',
    part: '<circle cx="9" cy="8.5" r="4" fill="#FFD97A" stroke="#E8B93A" stroke-width="1.6"/>' + cloud,
    partn: '<path d="M13 9.5A4.5 4.5 0 0 1 7 4a4.5 4.5 0 1 0 6 5.5Z" fill="#FFE9A8" stroke="#D9B65A" stroke-width="1.4"/>' + cloud,
    cloud,
    fog: cloud + '<g stroke="#9AA7B4" stroke-width="1.6" stroke-linecap="round"><path d="M5 21.5h10M9 23h9"/></g>',
    rain: '<g transform="translate(0 -2)">' + cloud + '</g><g stroke="#5BA8DA" stroke-width="1.8" stroke-linecap="round"><path d="M9 19.5l-1 2.5M13 19.5l-1 2.5M17 19.5l-1 2.5"/></g>',
    storm: '<g transform="translate(0 -2)">' + cloud + '</g><path d="M13 17l-2.5 3.5h3L12 24" fill="none" stroke="#E8B93A" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>'
  };
  const svg = (k, s = 22) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`;
  const day = (iso, i) => i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : new Date(iso + 'T12:00:00+08:00').toLocaleDateString('en-PH', { weekday: 'short', timeZone: 'Asia/Manila' });
  const r = Math.round;

  const wrap = document.getElementById('explore');
  if (!wrap) return;
  const box = document.createElement('div');
  box.className = 'wx'; box.hidden = true;
  box.innerHTML = '<button class="wx-btn" id="wxBtn" aria-expanded="false" aria-controls="wxPop"></button><div class="wx-pop" id="wxPop" hidden></div>';
  wrap.appendChild(box);
  const btn = box.querySelector('#wxBtn'), pop = box.querySelector('#wxPop');

  const toggle = open => { pop.hidden = !open; btn.setAttribute('aria-expanded', open); };
  btn.addEventListener('click', e => { e.stopPropagation(); toggle(pop.hidden); });
  document.addEventListener('click', e => { if (!box.contains(e.target)) toggle(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !pop.hidden) { toggle(false); btn.focus(); } });

  const switches = () => `<label class="wx-sw"><input type="checkbox" id="skySw" role="switch">Show weather and time of day</label>${window.paskoOn ? '<label class="wx-sw"><input type="checkbox" id="paskoSw" role="switch">Show ' + window.paskoName + '</label>' : ''}`;
  const wire = () => {
    const sw = pop.querySelector('#skySw'), ps = pop.querySelector('#paskoSw');
    sw.checked = window.skyOn(); sw.onchange = () => window.skyOn(sw.checked);
    if (ps) { ps.checked = window.paskoOn(); ps.onchange = () => window.paskoOn(ps.checked); }
  };

  // No forecast yet or the service is down: keep the button, so the switches can still be reached
  function noForecast() {
    btn.innerHTML = `${svg('part')}<span>Weather</span>`;
    btn.setAttribute('aria-label', 'Weather and map settings');
    pop.innerHTML = `<p class="wx-meta">The forecast can’t be loaded right now. It will show here once it’s back.</p>${switches()}`;
    wire();
    box.hidden = false;
  }

  function render(d) {
    const c = d.current, [label, ic] = kind(c.weather_code);
    const icon = !c.is_day && ic === 'sun' ? 'moon' : !c.is_day && ic === 'part' ? 'partn' : ic;
    btn.innerHTML = `${svg(icon)}<b>${r(c.temperature_2m)}°</b><span>${label}</span>`;
    btn.setAttribute('aria-label', `Weather in Mendez: ${r(c.temperature_2m)} degrees, ${label}. Show forecast`);
    const days = d.daily.time.map((t, i) => {
      const [l, k] = kind(d.daily.weather_code[i]);
      return `<li><span class="d">${day(t, i)}</span>${svg(k, 20)}<span class="l">${l}</span><span class="p" title="Chance of rain">${d.daily.precipitation_probability_max[i] ?? 0}%</span><span class="t"><b>${r(d.daily.temperature_2m_max[i])}°</b> ${r(d.daily.temperature_2m_min[i])}°</span></li>`;
    }).join('');
    const time = new Date(c.time + ':00+08:00').toLocaleTimeString('en-PH', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Manila' });
    pop.innerHTML = `<div class="wx-now">${svg(icon, 44)}<div><b>${r(c.temperature_2m)}°C</b><span>${label} in Mendez</span></div></div>
      <p class="wx-meta">Feels like ${r(c.apparent_temperature)}° · Humidity ${c.relative_humidity_2m}% · Wind ${r(c.wind_speed_10m)} km/h</p>
      <ul>${days}</ul>
      ${switches()}
      <p class="wx-src">Updated ${time} · Forecast by <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a></p>`;
    wire();
    window.mendezWeather = { now: { temp: r(c.temperature_2m), label }, days: d.daily.time.map((_, i) => ({ min: r(d.daily.temperature_2m_min[i]), max: r(d.daily.temperature_2m_max[i]), rain: d.daily.precipitation_probability_max[i] ?? 0 })) }; // for the chat
    window.setSky?.(ic);
    box.hidden = false;
  }

  let loaded = false, last = 0;
  const get = () => {
    last = Date.now();
    const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 12000);
    return fetch(URL, { signal: stop.signal }).then(res => { if (!res.ok) throw new Error(res.status); return res.json(); })
      .then(d => { render(d); loaded = true; }).catch(() => { if (!loaded && box.hidden) noForecast(); }).finally(() => clearTimeout(timer));
  };
  get();
  // every 15 minutes, or every minute until the first forecast arrives
  setInterval(() => { if (!document.hidden && Date.now() - last >= (loaded ? 15 : 1) * 60000 - 500) get(); }, 60000);
})();
