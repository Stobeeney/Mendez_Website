// Real Google Street View of Mendez, shown with Google's own embedded viewer.
// Each spot: landmark id, latitude, longitude of the road in front, and the way to look (degrees).
const SPOTS = [
  ["market", 14.126194, 120.907639, 166],
  ["church", 14.130429, 120.904718, 249],
  ["school", 14.129035, 120.906582, 158],
  ["hall", 14.12978, 120.90497, 85],
  ["sports", 14.144677, 120.903687, 269],
  ["yokis", 14.124068, 120.880572, 338],
  ["asis1", 14.136994, 120.900055, 90],
  ["anuling", 14.127542, 120.891924, 68],
  ["lejos", 14.120351, 120.894337, 75],
  ["pob6", 14.134746, 120.904449, 342],
  ["mnnhs", 14.12868, 120.907169, 74],
  ["aure", 14.128063, 120.907401, 74],
  ["ceasnhs", 14.137192, 120.899917, 238],
  ["galiciaes", 14.118654, 120.907821, 258],
  ["palocpocnhs", 14.129181, 120.876848, 243],
  ["anulinges", 14.128406, 120.891509, 242],
  ["panungyanes", 14.135859, 120.895175, 223],
  ["stjames", 14.1282, 120.90552, 318],
  ["asischapel", 14.135908, 120.902427, 68],
  ["sda", 14.139509, 120.901861, 9],
  ["pcac", 14.132587, 120.896137, 256],
  ["inc", 14.120538, 120.90834, 171],
  ["fire", 14.131053, 120.904471, 70],
  ["police", 14.12058, 120.909744, 347],
  ["rhu", 14.129641, 120.905583, 270],
  ["asis2", 14.13554, 120.902554, 243],
  ["violy", 14.134911, 120.902903, 248],
  ["library", 14.130802, 120.904711, 341],
  ["palokpoklib", 14.132479, 120.876113, 236],
  ["sas", 14.13055, 120.90467, 280],
  ["gahitan", 14.134765, 120.904511, 342],
  ["asises", 14.136797, 120.900472, 0],
  ["palocpoces", 14.128271, 120.879111, 162],
  ["anulingihs", 14.114433, 120.895551, 71],
  ["mca", 14.140031, 120.901536, 209],
  ["tma", 14.126729, 120.906015, 225],
  ["gukje", 14.126757, 120.90197, 354],
  ["montessori", 14.124727, 120.905774, 342],
  ["stpeter", 14.122836, 120.914609, 270],
  ["mbc", 14.139855, 120.901381, 180],
  ["asis3court", 14.130523, 120.905262, 250],
  ["add", 14.133072, 120.903099, 342],
  ["cocanuling", 14.120821, 120.89421, 72]
];
const NONE = ["hospital", "paradizoo", "conf"]; // Google has no Street View here (checked December 2026)
const $ = id => document.getElementById(id), view = $('view'), pick = $('pick'), byId = new Map(window.LANDMARKS.map(l => [l.id, l])), spots = new Map(SPOTS.map(s => [s[0], s]));

for (const [key, cat] of Object.entries(window.CATS)) {
  const g = document.createElement('optgroup'); g.label = cat.label;
  for (const l of window.LANDMARKS.filter(l => l.cat === key)) { const o = new Option(l.name + (NONE.includes(l.id) ? ' (no Street View)' : ''), l.id); o.disabled = !spots.has(l.id); g.append(o); }
  if (g.children.length) pick.append(g);
}

let map, pin, at;
const mark = (lat, lng) => { at = [lng, lat]; pin?.setLngLat(at); if (map && !map.getBounds().contains(at)) map.easeTo({ center: at }); };
function show(lat, lng, h) {
  mark(lat, lng); map?.easeTo({ center: at });
  $('wait').hidden = false;
  const f = view.cloneNode(); // a new frame, so the Back button leaves the page instead of stepping through places
  f.src = `https://www.google.com/maps?layer=c&cbll=${lat},${lng}&cbp=12,${h ?? ''},0,0,0&output=svembed`;
  f.onload = () => { $('wait').hidden = true; f.focus(); };
  document.querySelector('#stage iframe').replaceWith(f);
}
function go(id) { const s = spots.get(id); if (!s) return; pick.value = id; history.replaceState(null, '', '#' + id); show(s[1], s[2], s[3]); }
pick.onchange = () => go(pick.value);

const load = (tag, props) => new Promise((ok, no) => document.head.append(Object.assign(document.createElement(tag), props, { onload: ok, onerror: no })));
let started;
$('mapBtn').onclick = async () => {
  const open = document.body.classList.toggle('mapped'); $('mapBtn').setAttribute('aria-expanded', open);
  if (!open) return; if (map) return map.resize(); if (started) return; started = true;
  const lib = 'https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl';
  try { await Promise.all([load('link', { rel: 'stylesheet', href: lib + '.css' }), load('script', { src: lib + '.js' })]); } catch { started = false; $('mapNote').textContent = 'The map did not load. Check your internet, then open it again.'; return; }
  map = new maplibregl.Map({ container: 'map', style: buildCartoonStyle(window.MENDEZ_BOUNDARY), center: at, zoom: 16, maxBounds: [[120.76, 14.02], [121.03, 14.24]], attributionControl: { compact: true } });
  pin = new maplibregl.Marker({ color: '#E0252F' }).setLngLat(at).addTo(map);
  map.on('click', e => { pick.value = ''; history.replaceState(null, '', location.pathname); show(+e.lngLat.lat.toFixed(6), +e.lngLat.lng.toFixed(6)); });
};
addEventListener('hashchange', () => go(location.hash.slice(1)));

go(spots.has(location.hash.slice(1)) ? location.hash.slice(1) : 'hall');
