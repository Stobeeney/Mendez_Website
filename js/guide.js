// A three-step guide for the first visit. It shows once; asking the chat for help brings it back.
(function () {
  const app = window.mendezApp; if (!app) return;
  const KEY = 'mendez.guide', touch = matchMedia('(pointer: coarse)').matches, tap = touch ? 'Tap' : 'Click';
  const art = id => window.renderSprite(window.LANDMARKS.find(l => l.id === id)).svg;
  const HAND = '<svg viewBox="0 0 64 52" aria-hidden="true"><path d="M8 14 24 8l16 6 16-6v30l-16 6-16-6-16 6Z" fill="#CFE8C4" stroke="#8DBB82" stroke-width="2" stroke-linejoin="round"/><path d="M24 8v30M40 14v30" stroke="#8DBB82" stroke-width="2"/><path d="M12 30q10-10 20-2t20-8" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/></svg>';
  const STEPS = [
    [HAND, 'Look around', touch ? 'Drag to move. Pinch with two fingers to zoom in.' : 'Drag to move. Scroll to zoom in.'],
    [art('church'), `${tap} a building`, 'See what it is and which ride goes there.'],
    [document.getElementById('askBtn')?.innerHTML || '', 'Or just ask', `${tap} the heart at the bottom right. Tagalog works too.`]
  ];
  const seen = () => { try { return localStorage.getItem(KEY); } catch (e) { return '1'; } };
  function guide() {
    if (document.querySelector('.guide')) return;
    try { localStorage.setItem(KEY, '1'); } catch (e) { }
    let i = 0;
    const el = document.createElement('section');
    el.className = 'guide'; el.setAttribute('aria-label', 'How to use the map');
    const done = () => { el.remove(); app.wrap.classList.remove('guiding'); };
    window.mendezGuideEnd = done;
    const draw = () => {
      const [pic, h, p] = STEPS[i], end = i === STEPS.length - 1;
      el.innerHTML = `<div class="g-art${end ? ' ask-pic' : ''}">${pic}</div><div class="g-tx" aria-live="polite"><h2>${h}</h2><p>${p}</p></div>
        <div class="g-row"><span class="g-n">${i + 1} of ${STEPS.length}</span>${end ? '' : '<button class="btn ghost" data-x>Skip</button>'}<button class="btn" data-n>${end ? 'Start' : 'Next'}</button></div>`;
      el.querySelector('[data-n]').onclick = () => { if (end) done(); else { i++; draw(); el.querySelector('[data-n]').focus({ preventScroll: true }); } };
      const x = el.querySelector('[data-x]'); if (x) x.onclick = done;
      app.wrap.classList.toggle('guiding', end); // the real button pulses on the last step
    };
    draw(); app.wrap.append(el);
  }
  window.mendezGuide = guide;
  // after the opening flight; never over a shared link, a sign-up or an open place
  if (!seen() && !location.hash) app.map.once('load', () => setTimeout(() => { if (!app.isOpen() && !document.querySelector('dialog[open]') && document.getElementById('ask').hidden && document.getElementById('pinbar').hidden) guide(); }, 2900));
})();
