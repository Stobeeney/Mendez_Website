// "Ask" helper: answers questions about places, rides and the weather in Mendez, in English or Tagalog.
// No AI service: everything is matched here in the browser against data.js, the road network and the forecast,
// so questions never leave the phone. When it doesn't know something, it says so.
(function () {
  const app = window.mendezApp, T = window.mendezTrip, L = window.LANDMARKS, CATS = window.CATS;
  if (!app || !T) return;
  const { wrap, brgyAt } = app, COARSE = matchMedia('(pointer: coarse)').matches;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const byId = Object.fromEntries(L.map(l => [l.id, l]));
  const meters = (a, b) => Math.hypot((a[0] - b[0]) * 107950, (a[1] - b[1]) * 110540);
  const at = l => [l.lng, l.lat];

  /* ---------- understanding the question ---------- */
  const plain = t => ` ${t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’'`]/g, '').replace(/[^a-z0-9]+/g, ' ').trim()} `;
  // Tagalog and everyday words, turned into the words used on the map
  const SAME = [
    [/ (palengke|palenke|pamilihan|talipapa|wet market) /g, ' market '],
    [/ (munisipyo|munisipiyo|city ?hall|town ?hall|kapitolyo) /g, ' municipal hall '],
    [/ (simbahan|simbahang|parokya|churches) /g, ' church '], [/ (katoliko|catholic) /g, ' augustine parish '], [/ (kapilya|bisita) /g, ' chapel '],
    [/ (ospital|hospitals|pagamutan) /g, ' hospital '], [/ (klinika|clinics) /g, ' clinic '], [/ (health center|center ng kalusugan|botika ng bayan) /g, ' rural health unit '],
    [/ (paanakan|lying in|manganak) /g, ' maternity '],
    [/ (eskwela|eskwelahan|iskul|paaralan|schools) /g, ' school '], [/ (elementarya) /g, ' elementary '],
    [/ (pulis|presinto|police) /g, ' police '], [/ (bumbero|fire ?station) /g, ' fire station '], [/ (aklatan) /g, ' library '],
    [/ (brgy|baranggay|bgy) /g, ' barangay '], [/ (pasyalan|galaan|tourist spots?|attractions?|gala|mapapasyalan) /g, ' attraction '],
    [/ (iglesia|inc) /g, ' iglesia '], [/ palokpok /g, ' palocpoc '], [/ pob /g, ' poblacion ']
  ];
  const CAT_WORD = { church: 'faith', school: 'learn', hospital: 'health', clinic: 'health', attraction: 'fun', market: 'trade' };
  const STOP = new Set(('mendez cavite the a an of in at on is are there any what whats which where wheres how do does i me my we can could you to go get going from for near nearest closest around here please show find list all tell about ride way route and or place places it its want need by with ' +
    'ang ng nang sa mga ba po opo ako ko kami kayo tayo saan san nasaan nasan paano pano papaano pumunta punta papunta papuntang pupunta makapunta makakapunta makarating patungo patungong hanggang mula galing sakay sakyan sasakyan masasakyan sasakay may meron mayroon ano anong alin aling malapit pinakamalapit dito doon dun rito yung iyong lang na pa si kay taga nasa gusto ' +
    'pwede puwede kung kapag lahat bang tricycle trike bukyo jeep jeepney commute barangay hall station unit ride magkano pamasahe fare open bukas sarado oras schedule akin amin atin iyo inyo us you your somewhere something kaya pala nga din rin daw raw naman mag').split(' '));
  const FAMILIES = [...new Set(Object.keys(brgyAt).map(b => b.replace(/ [IVX]+$/, '')))].sort((a, b) => b.length - a.length);
  const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];

  // Finds a barangay in the text. Returns the exact one, or every one that fits ("Asis" → I, II, III).
  function findBrgy(t) {
    for (const f of [...FAMILIES, 'Anuling']) {
      const m = t.match(new RegExp(` ${plain(f).trim()}(?: (\\d|i{1,3}|iv|vi{0,2}))?(?= )`));
      if (!m) continue;
      const rest = t.replace(m[0], ' ');
      const n = m[1] ? (/\d/.test(m[1]) ? ROMAN[+m[1]] : m[1].toUpperCase()) : '';
      const list = Object.keys(brgyAt).filter(b => n && f !== 'Anuling' ? b === `${f} ${n}` : b === f || b.startsWith(f + ' '));
      if (list.length) return { family: f, list, rest };
    }
    return null;
  }
  const near1 = (a, b) => { // same word, a beginning of it, or one letter off
    if (a === b || (a.length >= 4 && b.startsWith(a))) return true;
    if (a.length < 5 || Math.abs(a.length - b.length) > 1) return false;
    let i = 0, j = a.length - 1, k = b.length - 1;
    while (i < a.length && a[i] === b[i]) i++;
    while (j >= i && k >= i && a[j] === b[k]) { j--; k--; }
    return j - i < 1 && k - i < 1;
  };
  const words = Object.fromEntries(L.map(l => [l.id, [...plain(l.name).trim().split(' '), l.id]])) // the id covers short names such as TMA or RHU;

  // → { places, brgy, cat } for one piece of a question
  function understand(raw) {
    let t = plain(raw);
    for (const [re, w] of SAME) t = t.replace(re, w).replace(re, w);
    if (/ municipal hall /.test(t)) return { places: [byId.hall], named: true };
    if (/ market /.test(t)) return { places: [byId.market], named: true };
    const b = findBrgy(t), rest = b ? b.rest : t;
    const inBrgy = l => !b || l.brgy === b.family || l.brgy.startsWith(b.family + ' ') || (b.family.startsWith(l.brgy + ' ')) || (b.family === 'Miguel Mojica' && meters(at(l), brgyAt[b.family]) < 500);
    if (/ barangay hall /.test(rest)) {
      let halls = L.filter(l => l.cat === 'brgy' && inBrgy(l));
      if (b?.list.length === 1) halls = halls.filter(l => { const x = findBrgy(plain(l.brgy)); return x && x.list.length === 1 && x.list[0] === b.list[0]; });
      return { places: halls, brgy: b, cat: 'brgy' };
    }
    const tok = rest.trim().split(' ').filter(w => w && (!STOP.has(w) || (w === 'station' && / (fire|police) /.test(rest))));
    const cat = tok.map(w => CAT_WORD[w]).find(Boolean), name = tok.filter(w => !CAT_WORD[w] && w !== 'station');
    let places = [];
    if (name.length) {
      const score = L.map(l => [l, name.filter(w => words[l.id].some(x => near1(w, x))).length]).filter(([, n]) => n && n >= name.length / 2);
      const top = Math.max(0, ...score.map(([, n]) => n));
      places = score.filter(([, n]) => n === top).map(([l]) => l);
      const both = places.filter(l => inBrgy(l) && (!cat || l.cat === cat || words[l.id].some(w => tok.includes(w) && CAT_WORD[w])));
      if (both.length) places = both; else if (b) places = places.filter(inBrgy);
    } else if (cat) places = L.filter(l => l.cat === cat && inBrgy(l));
    return { places, brgy: b, cat, named: name.length > 0 };
  }
  const MAIN = { faith: 'church', health: 'hospital' }; // what people usually mean by "the church" or "the hospital"
  const has = (t, re) => re.test(t);
  // The reply follows the language of the question: whichever has more words in it wins.
  const TA = new Set('sino kailan bakit paano pano papaano saan san nasaan nasan ang ng sa mga ba po ako ko akin amin ka mo papunta papuntang pupunta punta pumunta puntahan malapit pinakamalapit uulan ulan umuulan magkano pamasahe ano anong alin may meron mayroon wala galing mula salamat kumusta kamusta bukas ngayon mamaya sakay sakyan sasakyan sasakay yung naman lang din rin pwede pwedeng puwede puwedeng maganda magandang mamasyal pasyalan gumala gaano kalamig malamig kainit mainit maginaw panahon payong bagyo doon dun roon dito yan iyan ito palengke simbahan munisipyo ospital eskwela eskwelahan paaralan aklatan bumbero pulis sunog tulong oras sarado misa piyesta hanggang bahay gusto kong'.split(' '));
  const EN = new Set('the a an how where what which when is are am was do does did can could should will would to from near nearest nearby closest around in on at of for it me my i you your we get go going take ride there here show find tell need want weather rain raining cold hot warm cool today tomorrow tonight now school schools church churches market hospital clinic library police fire station hall town farm places place visit see eat fare much many open close closed hours events event help thanks thank hi hello hey good morning afternoon evening directions route'.split(' '));
  const NAMES = new Set(L.map(l => plain(l.name).trim())); // "San ..." or "Ang Dating Daan" is a name, not a language
  function language(q) { // true Tagalog, false English, null when it is only a name
    let t = plain(q); for (const n of NAMES) t = t.replace(` ${n} `, ' ');
    const w = t.trim().split(' '), ta = w.filter(x => TA.has(x)).length, en = w.filter(x => EN.has(x)).length;
    return ta || en ? ta === en ? ta > 0 && !/^(how|where|what|which|is|will|can|do|i) /.test(t.trim() + ' ') : ta > en : null;
  }

  /* ---------- the window ---------- */
  const HEART = '<svg width="30" height="30" viewBox="0 0 32 32" aria-hidden="true"><path d="M8 4h16a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5h-8l-6.4 5.2c-.6.5-1.6.1-1.6-.8V24a5 5 0 0 1-5-5V9a5 5 0 0 1 5-5Z" fill="#fff"/><path d="M16 20.4s-6.2-3.5-6.2-7.4c0-2 1.5-3.4 3.3-3.4 1.2 0 2.3.7 2.9 1.7.6-1 1.7-1.7 2.9-1.7 1.8 0 3.3 1.4 3.3 3.4 0 3.9-6.2 7.4-6.2 7.4Z" fill="#E3262E"/></svg>';
  const btn = document.createElement('button');
  btn.className = 'ask-btn'; btn.id = 'askBtn'; btn.setAttribute('aria-label', 'Ask about Mendez'); btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-controls', 'ask'); btn.innerHTML = HEART;
  const box = document.createElement('section');
  box.className = 'ask'; box.id = 'ask'; box.hidden = true; box.setAttribute('aria-label', 'Ask about Mendez');
  box.innerHTML = `<div class="ask-top"><b>Ask about Mendez</b><button class="ask-x" aria-label="Close"><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></button></div>
    <div class="ask-log" role="log" aria-live="polite" tabindex="0" aria-label="Answers"></div>
    <form class="ask-in"><input type="text" maxlength="160" autocomplete="off" enterkeyhint="send" aria-label="Your question" placeholder="Saan ang palengke?"><button class="ask-go" aria-label="Send"><svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button></form>`;
  wrap.append(btn, box);
  const log = box.querySelector('.ask-log'), input = box.querySelector('input');
  let tl = false, acts = [], waiting = null; // waiting: a question that still needs a starting point or a destination
  const say = (en, ta) => tl ? ta : en;

  const CAT_TL = { civic: 'Opisina', faith: 'Simbahan', trade: 'Palengke', learn: 'Paaralan', health: 'Kalusugan', fun: 'Pasyalan', brgy: 'Barangay hall' };
  const cat = c => tl ? CAT_TL[c] : CATS[c].label;
  const SKY_TL = { Clear: 'maaliwalas', 'Partly cloudy': 'medyo maulap', Cloudy: 'maulap', Foggy: 'mahamog', Drizzle: 'umaambon', Rain: 'umuulan', 'Rain showers': 'umuulan', Thunderstorm: 'may kulog at kidlat' };
  const sky = x => tl ? SKY_TL[x] || x.toLowerCase() : x.toLowerCase();
  const HERE_TL = { 1: 'Naka-off ang location para sa site na ito. I-allow muna sa browser mo.', 2: 'Hindi mahanap ang location mo.', out: 'Nasa labas ka ng Mendez ngayon, at sa loob lang ng bayan nagsisimula ang mga ruta.', no: 'Hindi maibigay ng browser na ito ang location mo.' };
  const act = f => acts.push(f) - 1;
  const chip = (label, f) => `<button type="button" class="ask-chip" data-a="${act(f)}">${esc(label)}</button>`;
  const ask = (label, q = label) => chip(label, () => send(q));
  const row = (l, note = '') => `<button type="button" class="ask-place" data-a="${act(() => show(l))}">${window.renderSprite(l).svg}<span><b>${esc(l.name)}</b>${esc(note || `${cat(l.cat)} · ${l.brgy}`)}</span></button>`;
  const rows = (ls, note) => `<div class="ask-places">${ls.map(l => row(l, note?.(l))).join('')}</div>`;
  const chips = (...c) => `<div class="ask-chips">${c.join('')}</div>`;
  function put(html, mine) {
    log.querySelectorAll('.ask-chips').forEach(c => c.remove()); // old suggestions would only repeat
    const d = document.createElement('div');
    d.className = mine ? 'ask-me' : 'ask-it'; d.innerHTML = html; log.append(d);
    log.scrollTop = mine ? log.scrollHeight : Math.max(0, d.offsetTop - log.offsetTop - 40); // long answers are read from their start
    return d;
  }
  const starters = () => chips(ask(say('How do I get to the market?', 'Paano pumunta sa palengke?')), ask(say('Schools in Anuling', 'Mga school sa Anuling')), ask(say('Will it rain tomorrow?', 'Uulan ba bukas?')), ask(say('What’s near me?', 'Ano ang malapit sa akin?')));
  const show = l => { if (!l.id) return fly(l.name); toggle(false); app.open(l.id); }; // a barangay has no page of its own, so fly there

  function toggle(open) {
    if (open === !box.hidden) return;
    box.hidden = !open; btn.setAttribute('aria-expanded', open); wrap.classList.toggle('asking', open);
    if (!open) { input.blur(); btn.focus({ preventScroll: true }); return; }
    app.close();
    document.getElementById('toast')?.classList.remove('show'); window.mendezGuideEnd?.();
    if (!log.children.length) put(`<p>Hi! Ask me about places, rides and the weather in Mendez. Puwede ring Tagalog.</p>${starters()}`);
    if (!COARSE) input.focus({ preventScroll: true }); // on a phone the keyboard waits until the box is tapped
  }
  btn.onclick = () => toggle(true);
  box.querySelector('.ask-x').onclick = () => toggle(false);
  box.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); toggle(false); } });
  box.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) acts[+b.dataset.a](b); });
  box.querySelector('form').onsubmit = e => { e.preventDefault(); const q = input.value.trim(); if (q) { input.value = ''; send(q); } };
  // keep the box above the phone's keyboard
  const vv = window.visualViewport, lift = () => box.style.setProperty('--kb', Math.max(0, Math.round(innerHeight - vv.height - vv.offsetTop)) + 'px');
  if (vv) { vv.addEventListener('resize', lift); vv.addEventListener('scroll', lift); }

  /* ---------- answers ---------- */
  const startName = s => s.kind === 'home' ? say('your home', 'bahay mo') : s.name || say('where you are', 'kinaroroonan mo');

  async function route(l, s) {
    waiting = null;
    s = s || T.start();
    if (!s) return askStart({ to: l });
    if (meters(s.p, at(l)) < 40) { put(`<p>${say(`You’re already at ${esc(l.name)}.`, `Nasa ${esc(l.name)} ka na.`)}</p>${l.id ? rows([l]) : ''}`); return; }
    const d = put(`<p>${say('Looking at the roads…', 'Tinitingnan ang mga kalsada…')}</p>`);
    let r;
    try { r = await T.plan(s.p, l); }
    catch (e) { d.innerHTML = `<p>${say('The road map couldn’t load. Check your connection and ask again.', 'Hindi ma-load ang mga kalsada. I-check ang internet mo at magtanong ulit.')}</p>`; return; }
    const from = `<p>${say(`From ${esc(startName(s))} to <b>${esc(l.name)}</b>:`, `Mula ${s.kind === 'here' && s.name ? '' : 'sa '}${esc(startName(s))} papuntang <b>${esc(l.name)}</b>:`)}</p>`;
    const onMap = chip(say('Show on map', 'Ipakita sa map'), () => { if (s.kind !== 'home') T.setStart(s.p, s.name); else T.setStart(null); show(l); });
    const other = chip(say('Change start', 'Ibahin ang simula'), () => askStart({ to: l }));
    if (!r.best) {
      const w = r.trip.walk, ok = isFinite(w.meters);
      d.innerHTML = `${from}<p>${ok ? say(`It’s close enough to walk: ${T.km(w.meters)}, about ${T.mins(w.minutes)}.`, `Malapit lang, puwedeng lakarin: ${T.km(w.meters)}, mga ${T.mins(w.minutes)}.`) : say('I couldn’t find a route on the map.', 'Wala akong makitang ruta sa map.')}</p>${chips(ok ? onMap : '', other)}`;
    } else {
      const m = r.trip.modes[r.best];
      d.innerHTML = `${from}<p class="ask-ride"><b>${esc(m.label)}</b><span>${T.mins(m.minutes)}</span></p><ol class="steps">${T.steps(m, l, tl)}</ol><p class="ask-fine">${say('This is an estimate, not an official route.', 'Tantiya lang ito, hindi opisyal na ruta.')}</p>${chips(onMap, other)}`;
    }
    log.scrollTop = d.offsetTop - log.offsetTop - 40;
  }

  // Where from? Home, the phone's location, or a barangay typed or picked
  function askStart(w) {
    waiting = w;
    const go = s => finish(s, w);
    const c = [chip(say('Use my location', 'Gamitin ang location ko'), async () => {
      const d = put(`<p>${say('Finding you…', 'Hinahanap ka…')}</p>`);
      try { const p = await T.find(); d.remove(); go({ p, kind: 'here', name: '' }); }
      catch (e) { d.innerHTML = `<p>${esc(say(e.message, HERE_TL[e.why] || HERE_TL[2]))} ${say('You can also type your barangay.', 'Puwede mo ring i-type ang barangay mo.')}</p>`; }
    })];
    if (T.home()) c.unshift(chip(say('From my home', 'Mula sa bahay ko'), () => go({ p: T.home(), kind: 'home' })));
    for (const b of ['Poblacion I', 'Asis I', 'Bukal']) c.push(chip(b, () => go({ p: brgyAt[b], kind: 'here', name: b })));
    put(`<p>${say('Where will you start? You can also type your barangay.', 'Saan ka manggagaling? Puwede mo ring i-type ang barangay mo.')}</p>${chips(...c)}`);
  }
  function finish(s, w) {
    waiting = null;
    if (w?.to) route(w.to, s); else if (w?.near) nearby(w.near, s); else if (!w) put(`<p>${say('Where do you want to go?', 'Saan mo gustong pumunta?')}</p>${starters()}`);
  }
  const pickBrgy = (list, f) => { waiting = { brgy: list, f }; put(`<p>${say('Which one?', 'Alin dito?')}</p>${chips(...list.map(b => chip(b, () => { waiting = null; f(b); })))}`); };

  function nearby(q, s) {
    s = s || T.start();
    if (!s) return askStart({ near: q });
    const ls = (q.places?.length ? q.places : L.filter(l => l.cat !== 'brgy')).map(l => [l, meters(s.p, at(l))]).sort((a, b) => a[1] - b[1]).slice(0, 4);
    const dist = Object.fromEntries(ls.map(([l, d]) => [l.id, T.km(d)]));
    put(`<p>${say(`Closest to ${esc(startName(s))}, in a straight line:`, `Pinakamalapit sa ${esc(startName(s))}, kung diretso ang sukat:`)}</p>${rows(ls.map(x => x[0]), l => `${dist[l.id]} · ${cat(l.cat)}`)}${chips(ask(say(`How do I get to ${ls[0][0].name}?`, `Paano pumunta sa ${ls[0][0].name}?`)), chip(say('Change start', 'Ibahin ang simula'), () => askStart({ near: q })))}`);
  }

  function weather(t) {
    const w = window.mendezWeather;
    if (!w) return put(`<p>${say('The forecast isn’t loading right now. Try again in a few minutes.', 'Hindi ma-load ang forecast ngayon. Subukan ulit mamaya.')}</p>`);
    const i = has(t, / (bukas|tomorrow|tom) /) ? 1 : 0, d = w.days[i];
    const now = i ? '' : say(`It’s ${w.now.temp}° and ${sky(w.now.label)} in Mendez now. `, `${w.now.temp}° ngayon sa Mendez, ${sky(w.now.label)}. `);
    if (has(t, / (mainit|malamig|kalamig|kainit|maginaw|cold|hot|warm|cool|temperature) /) && !has(t, / (ulan|uulan|rain) /)) { // asked about the temperature only
      const feel = d.min <= 21 ? say(' A light jacket helps early in the morning and at night.', ' Mabuting may jacket sa madaling-araw at gabi.') : '';
      return put(`<p>${i ? say(`Tomorrow will be ${d.min}° to ${d.max}° in Mendez.`, `Bukas, ${d.min}° hanggang ${d.max}° sa Mendez.`) : say(`It’s ${w.now.temp}° in Mendez now. Today goes from ${d.min}° to ${d.max}°.`, `${w.now.temp}° ngayon sa Mendez. Ngayong araw: ${d.min}° hanggang ${d.max}°.`)}${feel}</p>${chips(ask(say('Will it rain tomorrow?', 'Uulan ba bukas?')))}`);
    }
    const wet = d.rain >= 60 ? say('Bring an umbrella.', 'Magdala ng payong.') : d.rain >= 30 ? say('It might rain, so an umbrella could help.', 'Baka umulan, kaya mabuting may payong.') : say('Rain is unlikely.', 'Malamang hindi uulan.');
    put(`<p>${now}${i ? say('Tomorrow', 'Bukas') : say('Today', 'Ngayong araw')}: ${d.min}° ${say('to', 'hanggang')} ${d.max}°, ${d.rain}% ${say('chance of rain', 'ang tsansa ng ulan')}. ${wet}</p>${i ? '' : chips(ask(say('Will it rain tomorrow?', 'Uulan ba bukas?')))}`);
  }

  const place = l => put(`<p>${say(esc(l.blurb), `Nasa ${esc(l.brgy)} ang <b>${esc(l.name)}</b>.`)}</p>${rows([l])}${chips(ask(say('How do I get there?', 'Paano pumunta roon?'), say(`How do I get to ${l.name}?`, `Paano pumunta sa ${l.name}?`)))}`);
  const list = (ls, title) => put(`<p>${title}</p>${rows(ls.slice(0, 8))}${ls.length > 8 ? `<p class="ask-fine">${say(`And ${ls.length - 8} more. Add a barangay to narrow it down.`, `May ${ls.length - 8} pa. Lagyan ng barangay para mas kaunti.`)}</p>` : ''}`);
  const lost = () => put(`<p>${say('I don’t know that one yet. I can help with places, rides and the weather in Mendez.', 'Hindi ko pa alam iyan. Makakatulong ako sa mga lugar, sakay at weather sa Mendez.')}</p>${starters()}`);
  let last = null; // the place talked about last, for "paano pumunta doon?"

  function answer(q) {
    const t = plain(q), w = waiting; waiting = null; // a question left open is used once, then forgotten
    if (has(t, / (hotline|emergency|sunog|ambulansya|ambulance|saklolo|aksidente|accident|911) /) || (has(t, / (number|contact|tawagan|telepono) /) && has(t, / (pulis|police|bumbero|fire|munisipyo|hospital|ospital) /))) {
      return put(`<p>${say('In an emergency, call <a href="tel:911">911</a>, the national hotline.', 'Kung emergency, tumawag sa <a href="tel:911">911</a>, ang national hotline.')} ${say('I don’t have confirmed local numbers yet.', 'Wala pa akong kumpirmadong local numbers.')}</p>${rows([byId.fire, byId.police, byId.hospital])}`);
    }
    if (has(t, / (weather|ulan|uulan|umuulan|rain|raining|rainy|panahon|forecast|mainit|malamig|gaano kalamig|gaano kainit|kalamig|kainit|maginaw|cold|hot|warm|cool|temperature|bagyo|umbrella|payong) /)) return weather(t);

    // "mula Bukal papuntang palengke", "from Asis 1 to the church"
    const cut = t.match(/^(.*?) (?:mula|galing|from|taga)( .*?)(?: (?:papunta|papuntang|pupunta|patungo|patungong|hanggang|punta|pumunta|to|going)( .*))?$/);
    const A = cut ? understand(cut[2]) : null;
    let U = cut ? understand(cut[3]?.trim() ? cut[3] : cut[1]) : understand(q);
    let S = null;
    if (A) {
      if (A.places.length === 1 && !(A.brgy && !A.named)) S = { p: at(A.places[0]), kind: 'here', name: A.places[0].name };
      else if (A.brgy?.list.length === 1) S = { p: brgyAt[A.brgy.list[0]], kind: 'here', name: A.brgy.list[0] };
    }
    const there = has(t, / (there|doon|dun|roon|yan|iyan) /);
    if (there && !U.places.length && last) U = { places: [last] };
    const wantsNear = has(t, / (malapit|pinakamalapit|near|nearest|closest|nearby|around) /);
    const wantsRide = cut || has(t, / (paano|pano|papaano|how|pumunta|punta|papunta|papuntang|pupunta|makarating|makapunta|sakay|sakyan|sasakyan|masasakyan|sasakay|ride|route|commute|directions?|get to|go to) /);

    if (has(t, / (magkano|pamasahe|fare|fares|how much|bayad) /)) {
      return put(`<p>${say('I don’t have confirmed fares yet, so it’s best to ask the driver before you ride.', 'Wala pa akong kumpirmadong pamasahe, kaya magtanong muna sa driver bago sumakay.')}</p>${U.places.length === 1 ? chips(ask(say(`How do I get to ${U.places[0].name}?`, `Paano pumunta sa ${U.places[0].name}?`))) : ''}`);
    }
    if (has(t, / (oras|hours|open|opening|sarado|closed|schedule|misa|mass|masses) /) || (has(t, / bukas /) && U.places.length)) {
      return put(`<p>${say('I don’t have opening hours or schedules yet. It’s best to ask the place directly.', 'Wala pa akong oras o schedule ng mga lugar. Mas mabuting magtanong mismo roon.')}</p>${U.places.length && U.places.length < 5 ? rows(U.places) : ''}`);
    }
    if (has(t, / (event|events|fiesta|piyesta|paliga|okasyon|announcement|announcements) /)) return put(`<p>${say('There are no events posted yet. They will show up on the <a href="events.html">Events page</a>.', 'Wala pang naka-post na events. Lalabas ang mga iyon sa <a href="events.html">Events page</a>.')}</p>`);
    if (has(t, / (gamitin|gumamit|how does this work|how to use|how do i use|use this|help|tulong) /) && !U.places.length) { toggle(false); return window.mendezGuide?.(); }

    // "where can I go?", "saan magandang mamasyal"
    if (!cut && !U.places.length && !U.brgy && has(t, / (where (to|can i|can we|should i|should we|do i|could i) (go|visit)|(places|place|spots) to (go|visit|see)|what to (see|do|visit)|tourist spots?|saan (ba |po )?(pwede|pwedeng|puwede|puwedeng|maganda|magandang|masayang?) (ba |po |na )?(pumunta|puntahan|mamasyal|pasyalan|gumala|magpunta)|mamasyal|gumala) /))
      return put(`<p>${say('Some places to visit in Mendez:', 'Mga puwedeng puntahan sa Mendez:')}</p>${rows([byId.paradizoo, byId.yokis, byId.church])}`);

    // answering "where will you start?" or "which one?"
    if (w && !cut && !wantsNear && !wantsRide) {
      const b = U.brgy, one = b?.list.length === 1 && !U.named ? b.list[0] : null;
      if (w.brgy) { if (one && w.brgy.includes(one)) return w.f(one); }
      else if (w.places) { if (U.places.length === 1 && w.places.includes(U.places[0])) return w.f(U.places[0]); }
      else if (U.places.length === 1 && (U.named || !b)) return finish({ p: at(U.places[0]), kind: 'here', name: U.places[0].name }, w);
      else if (b && !U.cat && !U.named) return one ? finish({ p: brgyAt[one], kind: 'here', name: one }, w) : pickBrgy(b.list, x => finish({ p: brgyAt[x], kind: 'here', name: x }, w));
    }
    if (wantsNear) {
      // "malapit sa Asis 2": near a barangay; otherwise near the visitor
      if (U.brgy && !U.named) { const go = x => nearby({ places: U.cat ? L.filter(l => l.cat === U.cat) : null }, { p: brgyAt[x], kind: 'here', name: x }); return U.brgy.list.length === 1 ? go(U.brgy.list[0]) : pickBrgy(U.brgy.list, go); }
      if (U.named && U.places.length === 1) { const c = U.places[0]; return nearby({ places: L.filter(l => l !== c && l.cat !== 'brgy') }, { p: at(c), kind: 'here', name: c.name }); }
      if (!U.named || U.places.length) return nearby(U);
    }
    if (wantsRide) {
      let l = U.places.length === 1 ? U.places[0] : !U.named && !U.brgy && MAIN[U.cat] ? byId[MAIN[U.cat]] : null;
      const start = A?.brgy && !S ? A.brgy.list : null;
      if (l) { last = l; return start ? pickBrgy(start, b => route(l, { p: brgyAt[b], kind: 'here', name: b })) : route(l, S); }
      if (U.places.length > 1) {
        const from = S, f = x => { last = x; route(x, from); }; // keep "from ..." while they choose
        waiting = { places: U.places, f };
        return put(`<p>${say('Which one do you mean?', 'Alin sa mga ito?')}${U.places.length > 8 ? ` ${say('You can also type the name.', 'Puwede mo ring i-type ang pangalan.')}` : ''}</p>${chips(...U.places.slice(0, 8).map(x => chip(x.name, () => { waiting = null; f(x); })))}`);
      }
      if (U.brgy) { // a barangay itself can be the destination
        const real = L.filter(x => x.cat === 'brgy' && U.brgy.list.some(b => { const y = findBrgy(plain(x.brgy)); return y?.list.length === 1 && y.list[0] === b; }));
        if (U.brgy.list.length === 1) return real.length === 1 ? (last = real[0], route(real[0], S)) : toBrgy(U.brgy.list[0], S);
        return pickBrgy(U.brgy.list, b => toBrgy(b, S));
      }
      if (!U.named) return put(`<p>${say('Where do you want to go?', 'Saan mo gustong pumunta?')}</p>${chips(...['market', 'hall', 'church', 'hospital', 'paradizoo'].map(id => chip(byId[id].name, () => { last = byId[id]; route(byId[id], S); })))}`);
      return lost();
    }
    if (U.places.length === 1) { last = U.places[0]; return place(last); }
    if (U.places.length) {
      last = !U.brgy && !U.named && MAIN[U.cat] ? byId[MAIN[U.cat]] : null;
      const what = U.cat && !U.named ? (U.cat === 'brgy' ? say('Barangay halls', 'Mga barangay hall') : say(CATS[U.cat].label, `Mga ${CAT_TL[U.cat].toLowerCase()}`)) : say('Places I found', 'Mga nakita ko');
      return list(U.places, `${esc(what)}${U.brgy ? ` ${say('in', 'sa')} ${esc(U.brgy.list.length === 1 && U.cat === 'brgy' ? U.brgy.list[0] : U.brgy.family)}` : ''}:`);
    }
    if (U.brgy && !U.named) {
      const ls = L.filter(l => l.brgy === U.brgy.family || l.brgy.startsWith(U.brgy.family + ' '));
      if (U.cat) return put(`<p>${say(`None on the map yet in ${esc(U.brgy.family)}.`, `Wala pa sa map sa ${esc(U.brgy.family)}.`)}</p>`);
      const c = U.brgy.list.map(b => chip(say(`Show ${b}`, `Ipakita ang ${b}`), () => fly(b)));
      return put(`<p>${ls.length ? say(`On the map in ${esc(U.brgy.family)}:`, `Nasa map sa ${esc(U.brgy.family)}:`) : say(`${esc(U.brgy.family)} is on the map, but it has no landmarks yet.`, `Nasa map ang ${esc(U.brgy.family)}, pero wala pang landmark.`)}</p>${ls.length ? rows(ls.slice(0, 8)) : ''}${c.length <= 4 ? chips(...c) : ''}`);
    }
    if (has(t, / (salamat|thank|thanks|ty|tnx) /)) return put(`<p>${say('You’re welcome!', 'Walang anuman!')}</p>`);
    if (has(t, /^ (hi|hello|hey|kumusta|kamusta|good|magandang|yo|oy) /)) return put(`<p>${say('Hi! Where do you want to go?', 'Hello! Saan mo gustong pumunta?')}</p>${starters()}`);
    lost();
  }
  function fly(b) { toggle(false); const s = document.getElementById('brgyGo'); s.value = b; s.onchange(); }
  const toBrgy = (b, s) => route({ name: b, lng: brgyAt[b][0], lat: brgyAt[b][1] }, s);
  function send(q) {
    const lang = language(q); if (lang !== null) tl = lang; // only a name: keep the language of the conversation
    put(`<p>${esc(q)}</p>`, true);
    answer(q);
  }
  window.mendezAsk = q => { toggle(true); if (q) send(q); };
})();
