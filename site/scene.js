// Circuit breaker rules match ai-call-agent-resilience/src/circuit_breaker:
// open after 3 failures, close after 2 good trials. The 30s wait is cut to 5s here.
(() => {
  const FAILS = 3, TRIALS = 2, WAIT = 5000, GAP = 1000, LEG = 850;
  const $ = id => document.getElementById(id);
  const svg = $('scene'), rain = $('rain'), rc = rain.getContext('2d'), hero = document.querySelector('.hero');
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let W, H, L1, L2, cutPt, ground, pulses = [], drops = [];
  let state = 'closed', cut = false, fails = 0, wins = 0, openedAt = 0, last = 0, seen = '';
  const n = { ok: 0, bad: 0, saved: 0 };

  const sag = (a, b, d) => ({ a, b, c: { x: (a.x + b.x) / 2, y: Math.max(a.y, b.y) + d } });
  const at = (l, t) => { const u = 1 - t; return { x: u*u*l.a.x + 2*u*t*l.c.x + t*t*l.b.x, y: u*u*l.a.y + 2*u*t*l.c.y + t*t*l.b.y }; };
  const d = l => `M${l.a.x} ${l.a.y}Q${l.c.x} ${l.c.y} ${l.b.x} ${l.b.y}`;
  const pole = (x, y) => `<path d="M${x-4} ${y-14}h8V${ground+14}h-8zM${x-24} ${y-3}h48v6h-48z" fill="#4b5054"/>`;
  const cloud = (x, y, s) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 40c-22 0-26-26-4-28C2-8 34-10 42 6c14-10 34 0 30 16 20 0 20 18 4 18z" fill="#e6f0ee"/>`;

  function build() {
    W = svg.clientWidth; H = svg.clientHeight; svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    ground = H - 58; const top = Math.max(44, H * .2);
    const x1 = W * .08 + 12, x2 = W * .48, x3 = W * .84;
    L1 = sag({ x: x1, y: top }, { x: x2 - 17, y: top + 8 }, 34);
    L2 = sag({ x: x2 + 17, y: top + 8 }, { x: x3, y: top }, 34);
    cutPt = at(L2, .5);
    const drop = Math.min(ground - 12, cutPt.y + 70), hs = Math.min(1, W / 700 + .25);
    svg.innerHTML = cloud(W * .22, top - 34, .9) + cloud(W * .62, top + 38, 1.25) +
      `<path d="M0 ${ground-18}Q${W*.25} ${ground-52} ${W*.55} ${ground-14}T${W} ${ground-30}V${H}H0z" fill="#7fa36c"/>
      <path d="M0 ${ground+4}Q${W*.4} ${ground-14} ${W} ${ground+6}V${H}H0z" fill="#3f6b3d"/>
      <g transform="translate(${x3+8} ${ground+8}) scale(${hs})"><path d="M0 0v-46h64V0z" fill="#efe2bd"/><path d="M-9-44 32-80l41 36z" fill="#46586b"/><path id="door" d="M24 0v-30h17V0z" fill="#8a6239"/><path id="win" d="M47-34h11v11H47z" fill="#ffd257"/></g>` +
      pole(x1, top) + pole(x2, top + 8) + pole(x3, top) +
      `<g fill="none" stroke="#24272b" stroke-width="2.500"><path d="M0 ${top-6}Q${x1/2} ${top+6} ${x1} ${top}"/><path d="${d(L1)}"/>
      <path id="whole" d="${d(L2)}"/><g id="split"><path d="M${L2.a.x} ${L2.a.y}Q${L2.a.x+14} ${L2.a.y+46} ${L2.a.x+(cutPt.x-L2.a.x)*.35} ${drop}"/><path d="M${L2.b.x} ${L2.b.y}Q${L2.b.x-14} ${L2.b.y+46} ${L2.b.x-(cutPt.x-L2.a.x)*.35} ${drop}"/></g></g>
      <rect x="${x2-19}" y="${top-14}" width="38" height="46" fill="#24272b"/><path id="lever" d="M-3 0h6v-17h-6z" fill="#fff" transform="translate(${x2} ${top+10})"/><circle id="lamp" cx="${x2}" cy="${top+22}" r="5"/>
      <g text-anchor="middle"><text x="${Math.max(x1,42)}" y="${H-16}">Requests</text><text x="${x2}" y="${H-16}">Breaker</text><text x="${Math.min(x3+20,W-34)}" y="${H-16}">Service</text></g><g id="pulses"></g>`;
    const r = Math.min(devicePixelRatio || 1, 2); rain.width = W * r; rain.height = H * r; rc.setTransform(r, 0, 0, r, 0, 0);
    drops = Array.from({ length: Math.round(W / 11) }, () => ({ x: Math.random() * W, y: Math.random() * H, v: .5 + Math.random() * .4 }));
    seen = ''; paint(performance.now());
  }

  function paint(now) {
    const left = state === 'open' ? Math.max(0, Math.ceil((WAIT - (now - openedAt)) / 1000)) : 0;
    const key = [state, cut, fails, wins, left].join(); if (key === seen) return; seen = key;
    $('whole').style.display = cut ? 'none' : ''; $('split').style.display = cut ? '' : 'none';
    $('win').setAttribute('fill', cut ? '#46586b' : '#ffd257');
    $('lamp').setAttribute('fill', { closed: '#8fd175', open: '#f0785a', half: '#ffd257' }[state]);
    const lv = $('lever'); lv.setAttribute('transform', lv.getAttribute('transform').split(' rotate')[0] + ` rotate(${{ closed: 0, open: 80, half: 40 }[state]})`);
    hero.classList.toggle('storm', cut);
    $('cut').textContent = cut ? 'Repair the line' : 'Cut the line';
    const msg = state === 'open'
      ? `<b>Breaker open.</b> Callers get a fast answer instead of a long wait. ${cut ? 'It will test the line again shortly.' : 'The line is fixed; a test is coming.'}`
      : state === 'half' ? `<b>Testing.</b> A few requests go through. Two good ones close the breaker.`
      : cut ? `<b>Line cut.</b> Requests are failing. The third failure opens the breaker.`
      : `<b>Breaker closed.</b> Requests are reaching the service.`;
    if ($('status').innerHTML !== msg) $('status').innerHTML = msg;
  }
  const add = k => { $(k).textContent = ++n[k]; };
  function result(good, now) {
    add(good ? 'ok' : 'bad');
    if (state === 'open') return;
    if (good) { if (state === 'half') { if (++wins >= TRIALS) { state = 'closed'; fails = 0; } } else fails = 0; }
    else if (state === 'half' || ++fails >= FAILS) { state = 'open'; openedAt = now; fails = wins = 0; }
  }
  function step(p, now) {
    const t = Math.min(1, (now - p.t0) / p.ms);
    if (p.leg === 'in') { p.pos = at(L1, t); if (t === 1) {
      if (state === 'open' && now - openedAt >= WAIT) { state = 'half'; wins = 0; }
      if (state === 'open') { p.leg = 'back'; add('saved'); } else p.leg = 'out'; p.t0 = now; } }
    else if (p.leg === 'back') { p.pos = at(L1, 1 - t); if (t === 1) return false; }
    else if (p.leg === 'out') {
      if (cut && t >= .12) { p.leg = 'fall'; p.from = p.pos; p.t0 = now; p.ms = 500; result(false, now); }
      else { p.pos = at(L2, t); if (t === 1) { result(true, now); return false; } } }
    else { p.pos = { x: p.from.x + 12 * t, y: p.from.y + (ground - p.from.y) * t * t }; if (t === 1) return false; }
    return true;
  }
  function drawRain() {
    rc.clearRect(0, 0, W, H); if (!cut) return;
    rc.strokeStyle = 'rgba(255,255,255,.6)'; rc.lineWidth = 1.2; rc.beginPath();
    for (const r of drops) { r.y += r.v * 16; if (r.y > H) { r.y = -20; r.x = Math.random() * W; } rc.moveTo(r.x, r.y); rc.lineTo(r.x - 1, r.y + 16); } rc.stroke();
  }
  let on = true, wet = false;
  function frame(now) {
    if (on) {
      if (now - last > GAP) { last = now; pulses.push({ leg: 'in', t0: now, ms: LEG, pos: L1.a }); }
      pulses = pulses.filter(p => step(p, now)); paint(now);
      if (!still) {
        $('pulses').innerHTML = pulses.map(p => `<circle cx="${p.pos.x}" cy="${p.pos.y}" r="7" fill="${p.leg === 'fall' ? '#f0785a' : p.leg === 'back' ? '#fff' : '#ffd257'}" stroke="#24272b" stroke-width="2"/>`).join('');
        if (cut || wet) drawRain(); wet = cut;
      }
    }
    requestAnimationFrame(frame);
  }
  $('cut').addEventListener('click', () => { cut = !cut; paint(performance.now()); });
  new IntersectionObserver(e => { on = e[0].isIntersecting; pulses = []; }).observe(svg);
  new ResizeObserver(() => { if (svg.clientWidth !== W || svg.clientHeight !== H) { pulses = []; build(); } }).observe(svg);
  build(); requestAnimationFrame(frame);
})();
