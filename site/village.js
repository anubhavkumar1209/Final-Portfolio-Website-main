// Breaker rules match ai-call-agent-resilience/src/circuit_breaker:
// open after 3 failures, close after 2 good trials. Its 30s wait is cut to 5s here.
(() => {
  const FAILS = 3, TRIALS = 2, WAIT = 5000, GAP = 900, LEG = 800, TAU = Math.PI * 2;
  const $ = id => document.getElementById(id), still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const cv = $('scene'), g = cv.getContext('2d'), base = document.createElement('canvas');
  let W, H, R, foot, L1, L2, x1, x2, x3, top, lamps = [], drops = [], stars = [], pulses = [], mood = 0, flash = 0;
  let state = 'closed', cut = false, fails = 0, wins = 0, openedAt = 0, last = 0, dark = 0, seen = '';
  const n = { ok: 0, bad: 0, saved: 0 };
  const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
  const sag = (a, b, d) => ({ a, b, c: { x: (a.x + b.x) / 2, y: Math.max(a.y, b.y) + d } });
  const at = (l, t) => { const u = 1 - t; return { x: u*u*l.a.x + 2*u*t*l.c.x + t*t*l.b.x, y: u*u*l.a.y + 2*u*t*l.c.y + t*t*l.b.y }; };

  function ridge(c, y, amp, seed, col, bottom, w) {
    const r = rng(seed), p = [r() * 9, r() * 9, r() * 9]; c.fillStyle = col; c.beginPath(); c.moveTo(0, bottom);
    for (let x = 0; x <= w + 6; x += 6) c.lineTo(x, y + amp * (Math.sin(x / 210 + p[0]) + .5 * Math.sin(x / 83 + p[1]) + .22 * Math.sin(x / 31 + p[2])));
    c.lineTo(w, bottom); c.fill();
  }
  // Toddy palm: tall bare trunk, round fan crown.
  function palm(c, x, y, h, col, seed) {
    const r = rng(seed), lean = (r() - .5) * h * .14; c.strokeStyle = c.fillStyle = col; c.lineCap = 'round'; c.lineWidth = Math.max(1.5, h * .035);
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + lean * .2, y - h * .5, x + lean, y - h); c.stroke();
    for (let i = 0; i < 17; i++) { const a = -Math.PI * 1.17 + i * Math.PI * 1.34 / 16, l = h * (.2 + r() * .06), ex = x + lean + Math.cos(a) * l, ey = y - h + Math.sin(a) * l;
      c.beginPath(); c.moveTo(x + lean, y - h); c.lineTo(ex - Math.sin(a) * h * .025, ey + Math.cos(a) * h * .025); c.lineTo(ex + Math.sin(a) * h * .025, ey - Math.cos(a) * h * .025); c.fill(); }
  }
  function tree(c, x, y, s, col, seed) { const r = rng(seed); c.fillStyle = col; c.fillRect(x - s * .05, y - s * .5, s * .1, s * .5);
    for (let i = 0; i < 9; i++) { c.beginPath(); c.arc(x + (r() - .5) * s * .8, y - s * (.5 + r() * .4), s * (.16 + r() * .12), 0, TAU); c.fill(); } }
  function house(c, x, y, w, h, wall, roof, flat, far, r) {
    c.fillStyle = wall; c.fillRect(x, y - h, w, h + 3);
    c.fillStyle = roof; if (flat) { c.fillRect(x - 2, y - h - 4, w + 4, 5); if (w > 34) { c.fillRect(x + w * .62, y - h - 13, w * .2, 10); } }
    else { c.beginPath(); c.moveTo(x - w * .1, y - h + 1); c.lineTo(x + w * .2, y - h - h * .42); c.lineTo(x + w * .8, y - h - h * .42); c.lineTo(x + w * 1.1, y - h + 1); c.fill(); }
    const k = Math.max(1, Math.round(w / (far ? 9 : 20))), rowsN = h > 40 && !far ? 2 : 1, ww = far ? 2.6 : Math.min(9, w * .16), wh = far ? 3 : ww * 1.25;
    for (let j = 0; j < rowsN; j++) for (let i = 0; i < k; i++) if (r() > .2) lamps.push({ x: x + w * (i + .5) / k - ww / 2, y: y - h + h * (j + .28) / rowsN - (rowsN > 1 ? 1 : 0), w: ww, h: wh, far, on: 1, d: r() * 700, warm: r() });
  }

  function build() {
    const box = cv.getBoundingClientRect(); W = box.width; H = box.height; R = Math.min(devicePixelRatio || 1, 2);
    cv.width = base.width = W * R; cv.height = base.height = H * R; g.setTransform(R, 0, 0, R, 0, 0);
    const c = base.getContext('2d'), r = rng(77); c.setTransform(R, 0, 0, R, 0, 0); lamps = [];
    const introEnd = document.querySelector('.intro').offsetTop + document.querySelector('.intro').offsetHeight;
    foot = $('panel').offsetTop - 14; const space = foot - introEnd, hz = foot - Math.min(64, space * .24), small = W < 700;
    const s = c.createLinearGradient(0, 0, 0, hz);
    [[0, '#141b3a'], [.38, '#26305c'], [.62, '#574c7c'], [.8, '#a8667c'], [.92, '#e3977a'], [1, '#f7c987']].forEach(q => s.addColorStop(...q));
    c.fillStyle = s; c.fillRect(0, 0, W, hz + 4);
    stars = Array.from({ length: Math.round(W / 9) }, () => ({ x: r() * W, y: r() * hz * .55, s: .5 + r() * 1.1, p: r() * TAU }));
    // low cloud bars catching the last light
    for (let i = 0; i < 9; i++) { const y = hz - space * (.12 + r() * .55), w = W * (.12 + r() * .25), x = r() * W; const q = c.createLinearGradient(0, y - 6, 0, y + 7); q.addColorStop(0, 'rgba(70,58,104,.55)'); q.addColorStop(1, 'rgba(250,176,132,.5)'); c.fillStyle = q; c.beginPath(); c.ellipse(x, y, w, 3 + r() * 6, 0, 0, TAU); c.fill(); }
    const sun = c.createRadialGradient(W * .28, hz, 0, W * .28, hz, Math.max(W * .34, 220)); sun.addColorStop(0, 'rgba(255,226,160,.85)'); sun.addColorStop(.3, 'rgba(255,190,130,.35)'); sun.addColorStop(1, 'rgba(255,170,120,0)'); c.fillStyle = sun; c.fillRect(0, 0, W, hz + 4);
    ridge(c, hz - space * .13, 9, 11, '#8d6283', hz + 8, W); ridge(c, hz - space * .06, 6, 23, '#5f4a74', hz + 8, W);
    x1 = W * (small ? .13 : .1); x2 = W * (small ? .41 : .44); x3 = W * (small ? .7 : .72); top = Math.max(introEnd + 26, foot - Math.min(space * .82, 330));
    // far village
    for (let x = x2 + 14; x < W; ) { const w = 14 + r() * 20, h = 9 + r() * 12; house(c, x, hz + 3, w, h, '#40365f', '#332b50', r() > .5, true, r); x += w + r() * 9; }
    for (let i = 0; i < W / 85; i++) palm(c, r() * W, hz + 3, 30 + r() * 38, '#3c3259', 100 + i * 7);
    for (let i = 0; i < W / 60; i++) tree(c, r() * W, hz + 4, 14 + r() * 15, '#3c3259', 300 + i * 13);
    // wet paddies: strips of sky between dark banks
    c.fillStyle = '#1d2342'; c.fillRect(0, hz + 2, W, H - hz);
    const wtr = c.createLinearGradient(0, hz, 0, foot + 30); wtr.addColorStop(0, '#e9a27c'); wtr.addColorStop(.5, '#85597c'); wtr.addColorStop(1, '#313762');
    c.fillStyle = wtr; c.fillRect(0, hz + 5, W, foot + 24 - hz); c.strokeStyle = c.fillStyle = '#1d2342';
    for (let k = 0, y = hz + 9; y < foot + 22; k++) { const nx = y + 5 + k * 5; ridge(c, y, 1 + k * .25, 500 + k * 31, '#1d2342', y, W); c.lineWidth = 1 + k * .7; c.beginPath(); for (let x = 0; x <= W + 8; x += 8) c.lineTo(x, y + Math.sin(x / 90 + k * 2) * (1 + k * .3)); c.stroke();
      for (let x = r() * 160; x < W; x += 150 + r() * 240 + k * 30) { const lean = (x - W * .4) * .05; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + lean * .3, (y + nx) / 2, x + lean, nx); c.stroke(); }
      for (let x = r() * 60; k > 0 && x < W; x += 26 + r() * 90) { c.beginPath(); for (let b = -2; b < 3; b++) { c.moveTo(x, y + 1); c.lineTo(x + b * (1.2 + k * .5), y - 3 - k * 1.6 + Math.abs(b)); } c.lineWidth = 1; c.stroke(); } y = nx; }
    const fade = c.createLinearGradient(0, foot - 18, 0, foot + 26); fade.addColorStop(0, 'rgba(20,25,49,0)'); fade.addColorStop(1, '#141931'); c.fillStyle = fade; c.fillRect(0, foot - 18, W, 50); c.fillStyle = '#141931'; c.fillRect(0, foot + 30, W, H);
    // near village on a raised bank
    const sc = small ? .62 : 1, vy = foot - 12, vx = x3 - 26 * sc; c.fillStyle = '#141931'; c.beginPath(); c.moveTo(vx - 70, foot + 12); c.quadraticCurveTo(vx, vy - 3, vx + 60, vy - 4); c.lineTo(W, vy - 7); c.lineTo(W, foot + 32); c.lineTo(vx - 70, foot + 32); c.fill();
    palm(c, W * .97, vy, 150 * sc, '#1b2140', 5); palm(c, x3 + 92 * sc, vy, 118 * sc, '#1b2140', 9);
    for (let x = x3 + 14, i = 0; x < W; i++) { const w = (44 + r() * 34) * sc, h = (30 + r() * 30) * sc; house(c, x, vy, w, h, ['#2b2f55', '#343058', '#262c50'][i % 3], '#1a1f3c', i % 2 === 0, false, r); x += w + 7 + r() * 13; }
    if (!small) { palm(c, W * .035, foot + 4, 170, '#171d39', 41); palm(c, W * .065, foot + 6, 120, '#171d39', 43); }
    for (const x of [x1, x2, x3]) { c.fillStyle = '#10152b'; c.fillRect(x - 3.500, top - 14, 7, foot - top + 26); c.fillRect(x - 26, top - 3, 52, 5); c.fillRect(x - 17, top + 13, 34, 4); for (const q of [-23, 19]) c.fillRect(x + q, top - 9, 4, 7); }
    L1 = sag({ x: x1, y: top }, { x: x2 - 18, y: top + 4 }, 38); L2 = sag({ x: x2 + 18, y: top + 4 }, { x: x3, y: top }, 32);
    drops = Array.from({ length: Math.round(W / 5) }, () => ({ x: r() * W * 1.1, y: r() * H, v: .8 + r() * .7 })); seen = ''; paint(performance.now()); frameDraw(performance.now(), 16);
  }

  function paint(now) {
    const key = [state, cut].join(); if (key === seen) return; seen = key;
    $('cut').textContent = cut ? 'Restore the power' : 'Cut the power'; $('cut').classList.toggle('fix', cut);
    $('status').innerHTML = state === 'open' ? `<b>The breaker is open.</b> New requests get a fast answer instead of a long wait.${cut ? '' : ' A test comes next.'}`
      : state === 'half' ? '<b>Testing the line.</b> Two good requests close the breaker.'
      : cut ? '<b>The line is down.</b> Three failures will open the breaker.'
      : '<b>All good.</b> This line follows the rules of a circuit breaker I wrote. Try breaking it.';
  }
  const add = k => { $(k).textContent = ++n[k]; };
  function result(good, now) {
    add(good ? 'ok' : 'bad'); if (!good && !dark) dark = now; if (state === 'open') return;
    if (good) { if (state === 'half') { if (++wins >= TRIALS) { state = 'closed'; fails = 0; dark = 0; for (const l of lamps) l.t = now + l.d + (l.x - x3) * 1.5; } } else { fails = 0; dark = 0; } }
    else if (state === 'half' || ++fails >= FAILS) { state = 'open'; openedAt = now; fails = wins = 0; }
  }
  function step(p, now) {
    const t = Math.min(1, (now - p.t0) / p.ms);
    if (p.leg === 'in') { p.pos = at(L1, t); if (t === 1) { if (state === 'open' && now - openedAt >= WAIT) { state = 'half'; wins = 0; } if (state === 'open') { p.leg = 'back'; add('saved'); } else p.leg = 'out'; p.t0 = now; } }
    else if (p.leg === 'back') { p.pos = at(L1, 1 - t); if (t === 1) return false; }
    else if (p.leg === 'out') { if (cut && t >= .1) { p.leg = 'fall'; p.from = p.pos; p.t0 = now; p.ms = 600; result(false, now); } else { p.pos = at(L2, t); if (t === 1) { result(true, now); return false; } } }
    else { p.pos = { x: p.from.x + 16 * t, y: p.from.y + (foot - p.from.y) * t * t }; if (t === 1) return false; }
    return true;
  }
  const line = l => { g.beginPath(); g.moveTo(l.a.x, l.a.y); g.quadraticCurveTo(l.c.x, l.c.y, l.b.x, l.b.y); g.stroke(); };
  function glow(x, y, r, col, a) { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${col},${a})`); q.addColorStop(1, `rgba(${col},0)`); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }

  function frameDraw(now, dt) {
    const k = still ? 1 : Math.min(1, dt / 450); mood += ((cut || dark ? 1 : 0) - mood) * k; flash *= .9;
    g.drawImage(base, 0, 0, W, H);
    if (mood > .01) { g.fillStyle = `rgba(13,18,38,${.66 * mood})`; g.fillRect(0, 0, W, H); }
    for (const s of stars) { g.globalAlpha = (1 - mood) * (.55 + .35 * Math.sin((still ? 0 : now / 900) + s.p)); g.fillStyle = '#fff'; g.fillRect(s.x, s.y, s.s, s.s); } g.globalAlpha = 1;
    if (flash > .02) { g.fillStyle = `rgba(190,205,240,${flash * .22})`; g.fillRect(0, 0, W, H); }
    for (const l of lamps) {
      const want = dark ? (now - dark > l.d ? 0 : 1) : (l.t && now < l.t ? 0 : 1); l.on += (want - l.on) * (still ? 1 : Math.min(1, dt / 90));
      if (l.on > .02) { const col = l.warm > .3 ? '255,205,110' : '255,232,178'; if (!l.far) { glow(l.x + l.w / 2, l.y + l.h / 2, 26, col, .34 * l.on); g.fillStyle = `rgba(${col},${.13 * l.on})`; g.fillRect(l.x, foot - 2, l.w, 22); } g.fillStyle = `rgba(${col},${l.on})`; g.fillRect(l.x, l.y, l.w, l.h); }
      else if (!l.far) { g.fillStyle = '#10152b'; g.fillRect(l.x, l.y, l.w, l.h); }
    }
    g.strokeStyle = '#0c1024'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(0, top + 5); g.quadraticCurveTo(x1 / 2, top + 14, x1, top); g.stroke(); line(L1);
    if (!cut) { line(L2); g.beginPath(); g.moveTo(x3, top); g.quadraticCurveTo((x3 + W) / 2, top + 34, W, top + 8); g.stroke(); }
    else { const dx = (x3 - x2) * .16, yy = Math.min(foot - 18, top + (foot - top) * .72), sw = still ? 0 : Math.sin(now / 500) * 4; g.beginPath(); g.moveTo(L2.a.x, L2.a.y); g.quadraticCurveTo(L2.a.x + dx, L2.a.y + 24, L2.a.x + dx + sw, yy); g.moveTo(L2.b.x, L2.b.y); g.quadraticCurveTo(L2.b.x - dx, L2.b.y + 24, L2.b.x - dx - sw, yy); g.stroke(); if (!still && Math.random() < .12) glow(L2.a.x + dx + sw, yy, 26, '255,214,120', .9);
      g.beginPath(); g.moveTo(x3, top); g.quadraticCurveTo((x3 + W) / 2, top + 34, W, top + 8); g.stroke(); }
    // breaker
    const bc = { closed: '143,224,150', open: '255,112,88', half: '255,208,100' }[state]; g.fillStyle = '#0c1024'; g.fillRect(x2 - 19, top - 16, 38, 52); g.strokeStyle = `rgba(${bc},.9)`; g.lineWidth = 2; g.strokeRect(x2 - 19, top - 16, 38, 52);
    g.save(); g.translate(x2, top + 11); g.rotate({ closed: 0, open: 1.15, half: .6 }[state]); g.fillStyle = '#eef1fb'; g.fillRect(-3, -19, 6, 20); g.restore(); glow(x2, top + 24, 26, bc, .7); g.fillStyle = `rgb(${bc})`; g.beginPath(); g.arc(x2, top + 24, 4.5, 0, TAU); g.fill();
    if (!still) for (const p of pulses) { const c = p.leg === 'fall' ? '255,112,88' : p.leg === 'back' ? '200,214,255' : '255,214,120'; glow(p.pos.x, p.pos.y, 30, c, .75); g.fillStyle = `rgb(${c})`; g.beginPath(); g.arc(p.pos.x, p.pos.y, 5, 0, TAU); g.fill(); }
    if (!still && mood > .05) { g.strokeStyle = `rgba(196,210,240,${.42 * mood})`; g.lineWidth = 1; g.beginPath(); for (const d of drops) { d.y += d.v * dt; d.x -= d.v * dt * .16; if (d.y > H) { d.y = -20; d.x = Math.random() * W * 1.15; } g.moveTo(d.x, d.y); g.lineTo(d.x - 3, d.y + 17); } g.stroke(); }
    g.font = '600 15px Anek,sans-serif'; g.textAlign = 'center'; g.fillStyle = '#e8ebf7'; const ly = foot + 21; g.fillText('Requests', Math.max(x1, 38), ly); g.fillText('Breaker', x2, ly); g.fillText('Service', Math.min(x3 + 30, W - 36), ly);
  }
  let on = true, prev = 0;
  function frame(now) { const dt = Math.min(50, now - prev); prev = now; if (on) { if (now - last > GAP) { last = now; pulses.push({ leg: 'in', t0: now, ms: LEG, pos: L1.a }); } pulses = pulses.filter(p => step(p, now)); paint(now); frameDraw(now, dt); } requestAnimationFrame(frame); }
  $('cut').addEventListener('click', () => { cut = !cut; if (cut) flash = 1; else if (state === 'closed') dark = 0; paint(performance.now()); });
  new IntersectionObserver(e => { on = e[0].isIntersecting; pulses = []; }).observe(cv);
  const fit = () => { pulses = []; build(); };
  new ResizeObserver(() => { const b = cv.getBoundingClientRect(); if (b.width !== W || b.height !== H) fit(); }).observe(cv);

  // Dawn over the same fields, behind the contact section.
  const dv = $('dawn'), dawn = () => { const b = dv.getBoundingClientRect(), w = b.width, h = b.height, q = Math.min(devicePixelRatio || 1, 2), c = dv.getContext('2d'); dv.width = w * q; dv.height = h * q; c.setTransform(q, 0, 0, q, 0, 0);
    const s = c.createLinearGradient(0, 0, 0, h); [[0, '#cfe3ea'], [.6, '#f3dcc0'], [1, '#f6bf86']].forEach(z => s.addColorStop(...z)); c.fillStyle = s; c.fillRect(0, 0, w, h); const hz = h - 74, u = c.createRadialGradient(w * .74, hz, 0, w * .74, hz, 260); u.addColorStop(0, 'rgba(255,246,214,1)'); u.addColorStop(.13, 'rgba(255,240,196,.95)'); u.addColorStop(.16, 'rgba(255,226,160,.5)'); u.addColorStop(1, 'rgba(255,214,150,0)'); c.fillStyle = u; c.fillRect(0, 0, w, h);
    ridge(c, hz - 6, 8, 11, '#a9b9a6', h, w); ridge(c, hz + 14, 6, 23, '#7f9b80', h, w); for (let i = 0; i < w / 110; i++) palm(c, (i + .4) * 110 + (i % 3) * 22, hz + 26, 38 + (i * 37 % 30), '#58785f', 60 + i * 9); ridge(c, hz + 34, 5, 47, '#41644c', h, w); };
  new ResizeObserver(dawn).observe(dv);
  fit(); dawn(); document.fonts.ready.then(fit); requestAnimationFrame(frame);
})();
