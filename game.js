/* Comb Over: drawing, bees, taps, lives and saving. */
{
const $ = i => document.getElementById(i), cv = $('c'), g = cv.getContext('2d');
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const NAMES = { gold: 'Gold', poppy: 'Red', blue: 'Blue', leaf: 'Green', lilac: 'Lilac', cream: 'Cream', plum: 'Plum', sky: 'Sky blue', pink: 'Pink', soil: 'Brown' };
const LOOKS = { honey: 'Honey', dusk: 'Dusk', orchard: 'Orchard' }, INK = '#3a2412', WAX = '#c98a2b', FRAME = '#7a4a17', HOLE = '#2e1b0c', STRAP = ['#ffffff', '#c8f53c', '#12d6c0', '#ff7a1a', '#8a8f98'];
/* PACE: picture widths a bee flies per second. */
const MAX = 5, REST = 20 * 60e3, PACE = .38, FAST = 3.5, RUSH = 6, LAST = 200, KEY = 'comb-over-4', OLD = 'comb-over-3';
/* Saved as the picture number and the list of taps, so a reload rebuilds the same board. */
const DEAL = 3; /* goes up whenever the same picture is dealt differently, so saved taps never land on other hives */
const sv = { cells: N, deal: DEAL, n: 1, moves: [], done: [], look: 'honey', snd: true, mk: true, lives: MAX, at: 0, fast: 1, fastOn: false, help: false, stuck: false, base: 1, now: 1, mix: false, used: 0, wins: 0, streak: 0, pts: 0, best: {}, stars: {}, items: { swap: 1, hook: 0, queen: 0 } };
/* used: taps on this picture, undone ones too. wins: every third earns a life. best and stars: the top score and rating per picture. */
/* base: the difficulty chosen in the menu. now: the one this picture was dealt with. mix: next pictures come in any order. */
/* hung: the hive you see on each hook. seat: which of those hives each hook in the rules means. by: the hive whose bee is after a cell. */
let L, S, G = {}, bees = [], hung = [], seat = [], gone = [], by = [], puffs = [], petals = [], clock = 0, last = 0, over = null, glow = -1, pulse = [0, 0], shake = [-1, 0], dirty = true, toned = 0, ac;
const comb = document.createElement('canvas'), wings = [0, 1].map(() => document.createElement('canvas'));

/* Lives and fast flights are earned or waited for. Nothing is for sale. */
function rest() { while (sv.lives < MAX && Date.now() - sv.at >= REST) { sv.lives++; sv.at += REST; } }
function spend() { rest(); if (sv.lives === MAX) sv.at = Date.now(); sv.lives = Math.max(0, sv.lives - 1); sv.streak = 0; }
/* Power-ups are only used up by a win: undo or start again and they come back. */
function refund(ms) { for (const m of ms) if (kindOf(m)) sv.items[kindOf(m)]++; }
const wait = () => { const m = Math.max(0, REST - (Date.now() - sv.at)); return Math.floor(m / 6e4) + ':' + String(Math.floor(m / 1e3) % 60).padStart(2, '0'); };
const replayed = () => sv.done.includes(L.n);
/* data-* on the body is for the play tests: cells left, which hooks are taken, how it ended. */
const save = () => { Object.assign(document.body.dataset, { left: S.left, hung: hung.map(h => h ? 1 : 0).join('') }); try { localStorage.setItem(KEY, JSON.stringify(sv)); } catch {} };
const say = t => { $('say').textContent = t; };

function start(n, keep) {
  if (!keep) { sv.now = sv.base; sv.used = 0; refund(sv.moves); }
  L = level(n, sv.now);
  if (!keep) { sv.moves = []; sv.help = sv.stuck = false; if (n !== sv.n) sv.fastOn = false; }
  sv.n = n;
  try { S = replay(L, sv.moves); } catch { sv.moves = []; S = replay(L, []); }
  document.querySelectorAll('dialog[open]').forEach(x => x.close());
  $('taps').innerHTML = '';
  L.cols.forEach((_, i) => { const b = document.createElement('button'); b.id = 't' + i; b.onpointerdown = e => { if (e.button) return; e.preventDefault(); press(i); }; b.onclick = e => { if (!e.detail) press(i); }; $('taps').append(b); }); /* touch counts at once, so a sliding finger can't lose it; click is for keyboards */
  say(n === 1 && !keep ? 'Tap a hive to send its bees out' : L.name + ': ' + L.hooks + ' hooks');
  snap(); size(); save(); renew();
}

/* Newer versions: look for one on opening, on coming back and after a win. Reload only on a picture with no taps yet, so nothing is interrupted. */
const BUILD = document.querySelector('meta[name=build]')?.content; let newer = '', asked = 0;
async function check() {
  if (!BUILD || BUILD === 'dev' || document.hidden || Date.now() - asked < 60e3) return; asked = Date.now();
  try {
    /* 'reload' also refreshes the browser's own copy, so the reload below gets the new page and not the old one again. */
    const r = await fetch(location.href.split('#')[0], { cache: 'reload' }); if (!r.ok) return;
    const b = (await r.text()).match(/<meta name="build" content="(\w+)">/)?.[1]; newer = b && b !== BUILD ? b : ''; renew();
  } catch {} /* offline: try again next time */
}
function renew() {
  if (!newer || sv.moves.length || over || document.querySelector('dialog[open]')) return;
  try {
    /* Once per version, and only if the game is safely saved. */
    if (sessionStorage.getItem('comb-over-tried') === newer || JSON.parse(localStorage.getItem(KEY))?.n !== sv.n) return;
    sessionStorage.setItem('comb-over-tried', newer);
  } catch { return; }
  location.reload();
}
document.addEventListener('visibilitychange', check); addEventListener('pageshow', check); setInterval(check, 10 * 60e3);
/* Put the screen in step with the rules, with no bees in the air. */
function snap() {
  bees = []; puffs = []; petals = []; over = null; glow = -1; armed = ''; offered = -1; dirty = true; look4.k = -1; document.body.dataset.end = '';
  gone = Array.from(S.k, v => v < 0); by = Array(N).fill(null);
  seat = S.hooks.map(h => h && { k: h.k, cap: h.n, got: 0, todo: [], in: true, ready: 0 }); hung = seat.slice(); refresh();
}
function refresh() {
  rest();
  $('undo').disabled = !sv.moves.length;
  $('lv').innerHTML = `${L.n} · ${L.tag}<br>Move ${sv.used} of ${parOf(L)}`;
  $('items').textContent = 'Items ' + (sv.fast + sv.items.swap + sv.items.hook + sv.items.queen);
  $('lives').textContent = '♥ ' + sv.lives; $('lives').setAttribute('aria-label', sv.lives + ' lives');
  S.cols.forEach((c, i) => { const b = $('t' + i); b.disabled = !c.length; b.setAttribute('aria-label', c.length ? `Stack ${i + 1}: ${KEYS[c[0].k]} hive, ${c[0].n} cells` : `Stack ${i + 1}: empty`); });
}
function press(i) {
  if (!S.cols[i].length || over) return;
  if (armed === 'swap') {
    armed = ''; if (S.cols[i].length < 2) return say('That stack has only one hive');
    spendItem('swap', SWAP + i); tone(520, .07); return say('Swapped');
  }
  armed = '';
  /* A hook is free only once you can see it is: a hive keeps it until its last bee is home. */
  const empty = hung.flatMap((h, j) => h ? [] : [j]), tied = S.cols[i][0].l;
  if (!can(S, i) || empty.length < (tied ? 2 : 1)) {
    shake = [i, performance.now()]; if (tied) pulse = [tied, performance.now()]; tone(150, .1);
    return say(tied && mate(S, i) < 0 ? 'It is strapped to a hive further back' : tied ? 'A strapped pair needs two free hooks' : 'Every hook is full');
  }
  glow = -1; sv.moves.push(i); sv.used++; const log = [], came = []; tap(S, i, log);
  for (const e of log) if (e.t === 'enter') { const j = empty.shift(), h = { k: e.k, cap: e.n, got: 0, todo: [], in: false, ready: 0, ...stackPos(e.col) }; hung[j] = seat[e.h] = h; came.push(h); } else seat[e.h].todo.push(e.cell);
  say(rush() ? 'That wins it. Everyone home!' : came.every(h => h.todo.length) ? '' : 'Nothing in reach yet, so it waits'); tone(330, .08); refresh(); save();
}
/* The last hive is up and every cell has a bee to fetch it: the win is certain, so the rest runs by quickly. */
const rush = () => !S.left && !over;
function undo() { if (!sv.moves.length) return; refund([sv.moves.pop()]); S = replay(L, sv.moves); sv.stuck = false; snap(); say('One move back'); save(); }

/* Power-ups. Swap and Queen wait for a second tap to say which hive. */
let armed = '', offered = -1;
function spendItem(kind, m) { const log = []; sv.items[kind]--; sv.moves.push(m); sv.used++; glow = -1; act(S, m, log); refresh(); save(); return log; }
function useItem(kind) {
  $('bag').close(); if (over) return;
  if (kind === 'fast') { sv.fast--; sv.fastOn = true; refresh(); save(); return say('Fast flight on for this picture'); }
  if (kind === 'swap') { armed = 'swap'; return say('Tap the stack whose front two hives should trade places'); }
  if (kind === 'queen') { armed = 'queen'; return say('Tap a waiting hive on its hook'); }
  spendItem('hook', HOOK); hung.push(null); seat.push(null); relay(); tone(660, .07); say('One more hook for this picture');
}
/* The Queen fills one hive from anywhere. Her cells go at once; bees already out for that hive still finish their trips. */
function crown(j) {
  const h = hung[j], r = h?.in ? seat.indexOf(h) : -1; if (r < 0 || !S.hooks[r]) return say('That hive will fill by itself. Tap one that is waiting');
  armed = ''; for (const e of spendItem('queen', QUEEN + r)) if (e.t === 'take') { wipe(e.cell); h.cap--; const p = spotPos(e.cell); puffs.push({ ...p, k: h.k, t: 0, s: .3 }); } else seat[e.h].todo.push(e.cell);
  [523, 659, 880, 1046].forEach((n, i) => setTimeout(() => tone(n, .06), i * 80)); say('The Queen filled it'); if (h.got >= h.cap) leave(h); save();
}
function leave(h) { const j = hung.indexOf(h); hung[j] = null; puffs.push({ ...hookPos(j), k: h.k, t: 0 }); tone(1046, .06); }
function bag(stuck) {
  $('bt').textContent = stuck ? 'The hooks are blocked' : 'Items'; $('bp').textContent = stuck ? 'One of these could still save it. Close this and it costs a life.' : `Three wins in a row without losing a life earn a power-up, ten earn a Queen bee. Your streak is ${sv.streak}.`;
  $('kit').innerHTML = '';
  for (const [k, name, what, n, off] of [['swap', 'Swap', 'Trade the front two hives of a stack', sv.items.swap, !S.cols.some(c => c.length > 1)], ['hook', 'Spare hook', 'One more hook for this picture', sv.items.hook, S.hooks.length > 5], ['queen', 'Queen bee', 'Fills one waiting hive with cells from anywhere, even walled in', sv.items.queen, !S.hooks.some(h => h)], ['fast', 'Fast flight', 'Bees fly faster for this picture', sv.fast, sv.fastOn || stuck]]) {
    const b = document.createElement('button'); b.innerHTML = `<b>${name} × ${n}</b><br>${what}`; b.disabled = !n || off; b.onclick = () => useItem(k); $('kit').append(b);
  }
  $('bag').showModal();
}

/* iPhones only start sound when a finger lifts. */
addEventListener('pointerup', () => { if (sv.snd && ac && ac.state !== 'running') ac.resume().catch(() => {}); });
const NOTES = [392, 440, 523, 587, 659, 784, 880];
function tone(f, v = .05) {
  if (!sv.snd) return;
  try {
    ac ??= new AudioContext(); if (ac.state !== 'running') ac.resume();
    const o = ac.createOscillator(), a = ac.createGain(), t = ac.currentTime;
    o.type = 'triangle'; o.frequency.value = f; a.gain.setValueAtTime(v, t); a.gain.exponentialRampToValueAtTime(.0001, t + .22);
    o.connect(a).connect(ac.destination); o.start(t); o.stop(t + .24);
  } catch {}
}

/* A phone held sideways: which way it was turned, or none. The page is turned back by the same amount, so the game never seems to rotate. */
const side = matchMedia('(orientation:landscape) and (pointer:coarse) and (max-height:500px)'), root = document.documentElement;
function upright() {
  const a = window.orientation ?? screen.orientation?.angle ?? 90;
  if (side.matches) root.dataset.turn = a === 270 || a === -90 ? 'right' : 'left'; else delete root.dataset.turn;
}
side.addEventListener('change', upright); addEventListener('orientationchange', upright); screen.orientation?.addEventListener?.('change', upright); upright();
/* Where a touch lands on the canvas, whichever way the page is turned. */
function local(e) {
  const b = cv.getBoundingClientRect(), t = root.dataset.turn;
  return t === 'left' ? [b.bottom - e.clientY, e.clientX - b.left] : t === 'right' ? [e.clientY - b.top, b.right - e.clientX] : [e.clientX - b.left, e.clientY - b.top];
}

/* Sizes: the picture takes about 90% of the width so its cells can be counted; hives are about 13% of the width, four across. */
function size() {
  const dpr = Math.min(devicePixelRatio || 1, 3), W = cv.clientWidth, H = cv.clientHeight;
  cv.width = W * dpr; cv.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const pw = Math.min(W, 520), deep = Math.max(...L.cols.map(c => c.length)), pic = Math.min(pw * .84, H * .46), hk = Math.min(96, H * .14);
  const room = H - pic - hk - 46, row = Math.min(pw * .135, room / deep), spare = Math.max(0, room - row * deep), u = Math.min(pw * .9 / (NC + .5), (pic - 18) / ((NR - 1) * .866 + 1.16));
  const s = Math.min(pw * .13 / 54, row * 1.16 / 50), top = 6 + spare * .2;
  G = { W, H, pw, u, row, s, dpr, hk, px: W / 2 - u * MX, py: top + 9 + u * .58, hy: top + pic + 2, sy: top + pic + hk + 8 + spare * .15, cw: Math.min(pw * .2, s * 54 * 1.35), V: pw * PACE / 1000 };
  L.cols.forEach((_, i) => { const p = stackPos(i); Object.assign($('t' + i).style, { left: p.x - G.cw / 2 + 'px', top: G.sy - 2 + 'px', width: G.cw + 'px', height: row * deep + 4 + 'px' }); });
  wings.forEach(sprite); dirty = true;
}
const spotPos = i => ({ x: G.px + SPOTS[i].x * G.u, y: G.py + SPOTS[i].y * G.u * .866 });
const hookPos = h => ({ x: G.W / 2 + Math.min(G.pw * .185, 110, G.pw * .84 / Math.max(1, hung.length - 1)) * (h - (hung.length - 1) / 2), y: G.hy + G.hk * .58 });
const stackPos = i => ({ x: G.W / 2 + G.cw * (i - 1.5), y: G.sy + 26 * G.s });

/* A bee's trail: up from its hook, along the wax rim, then through opened cells to the nearest cell in want. */
function trail(j, h, want) {
  const p = hookPos(j); let from = N, best = 1e9;
  for (let i = N; i < SPOTS.length; i++) if (SPOTS[i].r === NR) { const e = Math.abs(spotPos(i).x - p.x); if (e < best) { best = e; from = i; } }
  /* Clear cells are the ones already gathered, plus those this hive's own bees ahead are about to take. */
  const way = trailTo(from, v => gone[v] || by[v] === h, want); if (!way) return null;
  return { ...lay(p, way), way, cell: way[0] };
}
/* The same trail in screen places. Laid again whenever the screen changes shape. */
function lay(p, way) {
  const pts = way.map(spotPos);
  pts.push({ x: p.x, y: p.y - 24 * G.s }); pts.reverse();
  const soft = pts.map((a, i) => i && i < pts.length - 1 ? { x: (pts[i - 1].x + a.x * 2 + pts[i + 1].x) / 4, y: (pts[i - 1].y + a.y * 2 + pts[i + 1].y) / 4 } : a);
  let len = 0; soft[0].d = 0;
  for (let i = 1; i < soft.length; i++) { len += Math.hypot(soft[i].x - soft[i - 1].x, soft[i].y - soft[i - 1].y); soft[i].d = len; }
  return { pts: soft, len };
}
function along(t, d) {
  let i = 1; while (i < t.pts.length - 1 && t.pts[i].d < d) i++;
  const a = t.pts[i - 1], b = t.pts[i], f = Math.max(0, Math.min(1, (d - a.d) / (b.d - a.d || 1)));
  return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, a: Math.atan2(b.y - a.y, b.x - a.x) };
}

/* Drawing */
const light = k => ['cream', 'sky', 'gold', 'pink'].includes(KEYS[k]), colour = k => COL[KEYS[k]];
function hex(x, y, r, f, c = g) { c.beginPath(); for (let i = 0; i < 6; i++) { const a = Math.PI / 3 * i + Math.PI / 6; c.lineTo(x + r * Math.cos(a), y + r * Math.sin(a)); } c.closePath(); c.fillStyle = f; c.fill(); }
/* One mark per colour, on the hives and scattered through the comb. */
function mark(k, x, y, r, c = g) {
  c.strokeStyle = c.fillStyle = light(k) ? '#3a241277' : '#ffffff99'; c.lineWidth = Math.max(1.3, r * .3); c.beginPath();
  const lines = a => { for (const [x1, y1, x2, y2] of a) { c.moveTo(x + r * x1, y + r * y1); c.lineTo(x + r * x2, y + r * y2); } c.stroke(); };
  if (k === 0) { c.arc(x, y, r * .55, 0, 7); c.fill(); }
  else if (k === 1) lines([[-1, 0, 1, 0]]);
  else if (k === 2) { c.arc(x, y, r * .75, 0, 7); c.stroke(); }
  else if (k === 3) { c.moveTo(x, y - r); c.lineTo(x + r, y + r * .7); c.lineTo(x - r, y + r * .7); c.closePath(); c.fill(); }
  else if (k === 4) lines([[-.7, -.7, .7, .7], [.7, -.7, -.7, .7]]);
  else if (k === 5) lines([[0, -1, 0, 1]]);
  else if (k === 6) lines([[-1, 0, 1, 0], [0, -1, 0, 1]]);
  else if (k === 7) lines([[-1, .4, 0, -.5], [0, -.5, 1, .4]]);
  else if (k === 8) c.fillRect(x - r * .6, y - r * .6, r * 1.2, r * 1.2);
  else lines([[-1, -.45, 1, -.45], [-1, .45, 1, .45]]);
}
function hive(x, y, s, k, label, full) {
  const f = colour(k); g.save(); g.translate(x, y); g.scale(s, s); g.lineWidth = 2.4; g.strokeStyle = INK; g.lineJoin = 'round';
  const bands = [[-26, 15, 16], [-15, 22, 17], [-2, 27, 17], [11, 24, 14]];
  /* in Dusk each hive gets a pale edge so dark colours stand off the ground */
  if (sv.look === 'dusk') { g.fillStyle = '#fff6dc'; for (const [t, w, h] of bands) { g.beginPath(); g.roundRect(-w - 3.4, t - 3.4, w * 2 + 6.8, h + 6.8, 11); g.fill(); } }
  for (const [t, w, h] of bands) { g.beginPath(); g.roundRect(-w, t, w * 2, h, 8); g.fillStyle = f; g.fill(); g.stroke(); }
  g.beginPath(); g.ellipse(0, 19.5, 7, 4.5, 0, 0, 7); g.fillStyle = INK; g.fill();
  g.font = '800 23px "Baloo 2",ui-rounded,sans-serif'; g.textAlign = 'center'; g.lineWidth = 6; g.strokeStyle = f; g.strokeText(label, 0, 9); g.fillStyle = light(k) ? INK : '#fff'; g.fillText(label, 0, 9);
  if (sv.mk) mark(k, 0, -18.5, 4);
  if (full !== undefined) { g.fillStyle = INK; g.beginPath(); g.roundRect(-24, 28, 48, 8, 4); g.fill(); g.fillStyle = '#ffd34d'; g.beginPath(); g.roundRect(-22, 30, 44 * full, 4, 2); g.fill(); }
  g.restore();
}
/* A bee seen from above, facing right, in two wing positions. */
function sprite(c, pose) {
  const s = Math.max(.72, G.pw / 520), x = c.getContext('2d'); c.width = c.height = 30 * s * G.dpr; c.w = 30 * s; x.scale(s * G.dpr, s * G.dpr); x.translate(15, 15); x.strokeStyle = INK; x.lineWidth = 1.4;
  for (const z of [-1, 1]) { x.save(); x.rotate(z * (pose ? .25 : .75)); x.beginPath(); x.ellipse(-1, z * 6.5, 3.6, 6.2, 0, 0, 7); x.fillStyle = '#fffffff0'; x.fill(); x.lineWidth = .8; x.stroke(); x.restore(); }
  x.beginPath(); x.ellipse(-1.5, 0, 7.5, 4.8, 0, 0, 7); x.fillStyle = '#ffc928'; x.fill(); x.save(); x.clip(); x.fillStyle = INK; x.fillRect(-6, -6, 2.4, 12); x.fillRect(-1.8, -6, 2.4, 12); x.restore(); x.stroke();
  x.beginPath(); x.arc(6.3, 0, 3, 0, 7); x.fillStyle = INK; x.fill(); x.beginPath(); x.moveTo(8, -1); x.lineTo(11.5, -3.6); x.moveTo(8, 1); x.lineTo(11.5, 3.6); x.lineWidth = 1; x.stroke();
}
/* The comb is drawn once, then patched cell by cell. */
function layer() {
  dirty = false; comb.width = cv.width; comb.height = cv.height; const c = comb.getContext('2d'), u = G.u; c.scale(G.dpr, G.dpr);
  for (const [r, f] of [[1.75, FRAME], [1.5, WAX], [.66, FRAME]]) CELLS.forEach((v, i) => { if (v.edge || r < 1) { const p = spotPos(i); hex(p.x, p.y, u * r, f, c); } });
  CELLS.forEach((_, i) => { const p = spotPos(i); hex(p.x, p.y, u * .52, gone[i] ? HOLE : colour(L.k[i]), c); });
  if (sv.mk) CELLS.forEach((v, i) => { if (!gone[i] && v.r % 3 === 1 && (v.c + (v.r % 2 ? 2 : 0)) % 4 === 1 && !v.edge && v.in.every(w => L.k[w] === L.k[i] && !gone[w])) { const p = spotPos(i); mark(L.k[i], p.x, p.y, u * .28, c); } });
}
function wipe(i) { gone[i] = true; const c = comb.getContext('2d'), p = spotPos(i); hex(p.x, p.y, G.u * .6, FRAME, c); hex(p.x, p.y, G.u * .5, HOLE, c); }

function step(now, dt) {
  clock += dt;
  const gap = Math.max(18, G.pw / 20) / G.V;
  hung.forEach((h, j) => {
    if (!h) return;
    if (!h.in) {
      const p = hookPos(j), k = 1 - Math.exp(-dt / 90); h.x += (p.x - h.x) * k; h.y += (p.y - h.y) * k;
      if (Math.hypot(h.x - p.x, h.y - p.y) < 3) { h.in = true; h.ready = clock; }
      return;
    }
    /* Evenly spaced on the trail at any speed, so fast flights keep the same line. */
    while (h.todo.length && h.ready <= clock) {
      /* The rules settle how many cells each hive gets. Which ones is open: any cell due to a hive of this colour will do, so nobody waits for a walled-in cell while another is in the open. */
      const mates = hung.filter(o => o && o.k === h.k), way = trail(j, h, new Set(mates.flatMap(o => o.todo)));
      if (!way) { h.ready = clock; break; }
      const cell = way.cell, from = mates.find(o => o.todo.includes(cell)); from.todo.splice(from.todo.indexOf(cell), 1); if (from !== h) from.todo.push(h.todo.shift());
      const late = Math.min(clock - h.ready, gap); h.ready = clock - late + gap; by[cell] = h;
      h.sent = clock; bees.push({ h, cell, k: h.k, way, d: late * G.V, home: false });
    }
  });
  for (const b of bees) {
    b.d += dt * G.V * (b.home ? -1 : 1);
    if (!b.home && b.d >= b.way.len) { b.home = true; b.d = 2 * b.way.len - b.d; wipe(b.cell); if (now - toned > 80) { toned = now; tone(NOTES[(CELLS[b.cell].r + CELLS[b.cell].c) % 7], .025); } }
    if (b.home && b.d <= 0) { b.done = true; if (++b.h.got >= b.h.cap) leave(b.h); }
  }
  bees = bees.filter(b => !b.done); puffs.forEach(p => p.t += dt / 450); puffs = puffs.filter(p => p.t < 1);
  if (bees.length || over || hung.some(h => h && (!h.in || h.todo.length))) return;
  if (!S.left) finish('win', false, won);
  else if (!legal(S).length) {
    /* Stuck, but a power-up might still save it: offer once before a life goes. */
    if (armed || $('bag').open) return;
    if (offered !== sv.moves.length && !sv.stuck && (sv.items.hook && S.hooks.length < 6 || sv.items.queen || sv.items.swap && free(S))) { offered = sv.moves.length; return bag(true); }
    const fresh = !sv.stuck && !replayed();
    if (!sv.stuck) { sv.stuck = sv.help = true; if (fresh) spend(); save(); refresh(); }
    finish('lose', fresh, () => { lost(); $('lose').showModal(); });
  }
}

/* The two endings play on the board first, then the panel opens. heart: a life was just lost. */
const LONG = { win: 3600, lose: 1900 };
function finish(kind, heart, then) {
  const e = over = { kind, heart, at: performance.now(), done: false }; document.body.dataset.end = kind;
  if (kind === 'win') {
    [523, 659, 784, 1046, 784, 1046, 1318].forEach((n, i) => setTimeout(() => tone(n, .07), i * 130));
    petals = Array.from({ length: 46 }, () => ({ x: Math.random(), wait: Math.random() * 1700, r: 5 + Math.random() * 6, sway: Math.random() * 7, c: ['#f48fb4', '#fff3d2', '#a679dc', '#e2492f'][Math.random() * 4 | 0] }));
  } else [330, 277, 220].forEach((n, i) => setTimeout(() => tone(n, .08), i * 210));
  setTimeout(() => { if (over === e) { e.done = true; then(); } }, calm ? 200 : LONG[kind]);
}
/* Winning: the picture grows back from its middle, bees fly a lap of honour round it, and blossom falls. */
function cheer(t) {
  const { W, H, u } = G, cx = W / 2, cy = G.py + MY * u * .866, reach = t / 1500 * NC * .75;
  CELLS.forEach((c, i) => {
    const p = spotPos(i), late = reach - Math.hypot(c.x - MX, (c.y - MY) * .866); if (late < 0) return;
    const f = Math.min(1, late / 3.5); hex(p.x, p.y, u * .52 * (f < 1 ? f * (1.9 - .9 * f) : 1), colour(L.k[i]));
  });
  const rx = u * (NC / 2 + .9), ry = u * (NR * .433 + .9), im = wings[Math.floor(t / 55) % 2], w = im.w * 1.25;
  for (let i = 0; i < 20; i++) {
    const a = t / 620 - i * .17 - 2.4, go = Math.min(1, Math.max(0, (t - i * 45) / 300)); if (!go) continue;
    /* a rounded square lap, so the line hugs the frame */
    const at = q => { const c = Math.cos(q), s = Math.sin(q), m = (Math.abs(c) ** 5 + Math.abs(s) ** 5) ** -.2; return [cx + rx * c * m, cy + ry * s * m]; }, [x, y] = at(a), [x2, y2] = at(a + .02);
    g.save(); g.globalAlpha = go; g.translate(x, y); g.rotate(Math.atan2(y2 - y, x2 - x)); g.drawImage(im, -w / 2, -w / 2, w, w); g.restore();
  }
  for (const p of petals) { const d = (t - p.wait) / 2300; if (d > 0 && d < 1.1) blossom(p.x * W + Math.sin(d * 7 + p.sway) * 18, d * (H + 30) - 15, p.r, p.c, d * 5 + p.sway); }
}
function blossom(x, y, r, c, a) { g.fillStyle = c; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(x + r * .8 * Math.cos(a + i * 1.257), y + r * .8 * Math.sin(a + i * 1.257), r * .62, 0, 7); g.fill(); } g.fillStyle = '#ffd34d'; g.beginPath(); g.arc(x, y, r * .5, 0, 7); g.fill(); }
/* Losing: the board dims and, if a life went, a heart beats once, cracks and drops in two halves. */
function sulk(t, heart) {
  const { W, H } = G; g.fillStyle = `rgba(40,20,14,${Math.min(.38, t / 1600)})`; g.fillRect(0, 0, W, H);
  if (!heart) return;
  const crack = Math.max(0, (t - 800) / 900), beat = 1 + .16 * Math.sin(Math.min(1, t / 400) * Math.PI), size = Math.min(1, t / 220) * beat * G.pw / 230;
  for (const side of [-1, 1]) {
    g.save(); g.globalAlpha = Math.max(0, 1 - Math.max(0, crack - .55) * 2.2); g.translate(W / 2 + side * crack * 46, H * .36 + crack * crack * 190); g.rotate(side * crack * .75); g.scale(size, size);
    g.beginPath(); for (const [x, y] of [[0, -30], [5, -14], [-5, -2], [5, 10], [0, 40]]) g.lineTo(x, y); g.lineTo(side * 60, 40); g.lineTo(side * 60, -50); g.lineTo(0, -50); g.closePath(); g.clip();
    g.beginPath(); g.moveTo(0, 32); g.bezierCurveTo(-52, -2, -34, -44, 0, -18); g.bezierCurveTo(34, -44, 52, -2, 0, 32); g.fillStyle = '#e2492f'; g.fill(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke(); g.restore();
  }
}
function draw(now) {
  const { W, H, s } = G, cs = getComputedStyle(document.documentElement), v = n => cs.getPropertyValue(n).trim();
  g.clearRect(0, 0, W, H);
  g.fillStyle = v('--hill'); g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W + 20; x += 20) g.lineTo(x, G.sy - 8 + Math.sin(x / 90) * 6); g.lineTo(W, H); g.fill();
  if (dirty) layer(); g.drawImage(comb, 0, 0, W, H);
  /* counting: every cell of the chosen colour stays bright, the rest dims */
  if (look4.k >= 0 && now < look4.till) {
    dig();
    CELLS.forEach((c, i) => { if (gone[i]) return; const p = spotPos(i); if (L.k[i] !== look4.k) hex(p.x, p.y, G.u * .55, '#3a2412b8'); else if (reached(i)) { hex(p.x, p.y, G.u * .56, '#fff'); hex(p.x, p.y, G.u * .4, colour(L.k[i])); } });
  }
  /* the branch and its hooks */
  const sad = over?.kind === 'lose' && !calm ? now - over.at : 1e9, wob = sad < 900 ? Math.sin(sad / 38) * 7 * (1 - sad / 900) : 0;
  const by = G.hy + 8, half = G.pw * .47; g.lineCap = 'round'; g.strokeStyle = FRAME; g.lineWidth = 10; g.beginPath(); g.moveTo(W / 2 - half, by); g.quadraticCurveTo(W / 2, by + 8, W / 2 + half, by - 2); g.stroke();
  g.fillStyle = '#3f9150'; for (let i = 0; i < 7; i++) { g.beginPath(); g.ellipse(W / 2 - half + 16 + i * (half * 2 - 32) / 6, by - 6 + i % 2 * 13, 9, 4.5, i % 2 ? .5 : -.5, 0, 7); g.fill(); }
  for (let h = 0; h < hung.length; h++) {
    const p = hookPos(h); g.lineWidth = 3; g.strokeStyle = v('--ink'); g.beginPath(); g.moveTo(p.x, by + 5); g.lineTo(p.x, p.y - 26 * s); g.stroke();
    const on = hung[h];
    if (on?.in) {
      hive(p.x + wob, p.y, s, on.k, on.cap - on.got, on.got / on.cap);
      /* a hive with nothing in reach dozes on its hook */
      if (!on.todo.length && !bees.some(b => b.h === on)) { const z = calm ? .5 : now / 1400 % 1; g.globalAlpha = 1 - z * .7; g.fillStyle = v('--ink'); g.textAlign = 'center'; g.font = '800 15px "Baloo 2",sans-serif'; g.fillText('z', p.x + 21 * s + z * 5, p.y - 20 * s - z * 9); g.fillText('z', p.x + 28 * s + z * 6, p.y - 29 * s - z * 11); g.globalAlpha = 1; }
    } else { g.setLineDash([5, 5]); g.lineWidth = 2; g.beginPath(); g.roundRect(p.x - 25 * s, p.y - 26 * s, 50 * s, 52 * s, 16 * s); g.stroke(); g.setLineDash([]); }
  }
  /* waiting hives, front one ringed */
  S.cols.forEach((c, i) => {
    const p = stackPos(i);
    for (let j = c.length - 1; j >= 0; j--) {
      const x = p.x + (!j && shake[0] === i && now - shake[1] < 320 ? Math.sin((now - shake[1]) / 22) * 5 : 0), y = p.y + j * G.row;
      if (!j) { const on = glow === i; g.fillStyle = on ? '#fff' : '#fff6dc'; g.beginPath(); g.roundRect(x - 31 * s, y - 29 * s, 62 * s, 57 * s, 14 * s); g.fill(); if (on) { g.lineWidth = 4; g.strokeStyle = '#3f6fd8'; g.stroke(); } }
      hive(x, y, j ? s * .94 : s, c[j].k, c[j].n);
    }
  });
  /* Straps between tied hives. Each pair has a colour no hive uses: a ring round both, and a strap bolted to the facing sides. */
  const ends = {}; S.cols.forEach((c, i) => c.forEach((o, j) => { if (o.l) (ends[o.l] ??= []).push({ x: stackPos(i).x, y: stackPos(i).y + j * G.row, j }); }));
  Object.entries(ends).forEach(([l, [a, b]]) => {
    if (!b) return; const c = STRAP[(l - 1) % STRAP.length], lit = pulse[0] === +l && now - pulse[1] < 900 && (now - pulse[1]) % 300 < 170, f = lit ? '#fff' : c;
    for (const e of [a, b]) for (const [w, z] of [[7.5, INK], [4, f]]) { g.lineWidth = w * s; g.strokeStyle = z; g.beginPath(); g.roundRect(e.x - 31 * s, e.y - 13 * s, 62 * s, 40 * s, 13 * s); g.stroke(); }
    const ax = a.x + 31 * s, bx = b.x - 31 * s, ay = a.y + 7 * s, by = b.y + 7 * s, mx = (ax + bx) / 2;
    for (const [w, z] of [[14, INK], [9, f]]) { g.lineWidth = w * s; g.strokeStyle = z; g.lineCap = 'round'; g.beginPath(); g.moveTo(ax, ay); g.bezierCurveTo(mx, ay, mx, by, bx, by); g.stroke(); }
    for (const [x, y] of [[ax, ay], [bx, by]]) { g.fillStyle = INK; g.beginPath(); g.arc(x, y, 8 * s, 0, 7); g.fill(); g.fillStyle = f; g.beginPath(); g.arc(x, y, 5 * s, 0, 7); g.fill(); g.fillStyle = INK; g.beginPath(); g.arc(x, y, 2 * s, 0, 7); g.fill(); }
  });
  for (const h of hung) if (h && !h.in) hive(h.x, h.y, s, h.k, h.cap);
  /* bees: outbound keeps one side of the trail, homebound the other */
  const im = wings[calm ? 0 : Math.floor(now / 55) % 2], w = im.w;
  for (const b of bees) {
    const p = along(b.way, b.d), side = G.u * .42, turn = p.a + (b.home ? Math.PI : 0);
    g.save(); g.translate(p.x - Math.sin(turn) * side, p.y + Math.cos(turn) * side); g.rotate(turn);
    if (b.home) hex(w * .3, 0, Math.max(3.4, G.u * .55), colour(b.k));
    g.drawImage(im, -w / 2, -w / 2, w, w); g.restore();
  }
  for (const p of puffs) { g.globalAlpha = 1 - p.t; for (let i = 0; i < 6; i++) hex(p.x + Math.cos(i * 1.05) * 40 * p.t * (p.s || 1), p.y + Math.sin(i * 1.05) * 40 * p.t * (p.s || 1), 6 * (p.s ? .5 : 1), colour(p.k)); g.globalAlpha = 1; }
  if (over && !calm) { const t = Math.max(0, now - over.at); if (over.kind === 'win') cheer(t); else sulk(t, over.heart); }
}

/* Tap the picture to count a colour: how many cells are left, and how many a bee could reach now (ringed). */
let look4 = { k: -1, till: 0 };
/* A hole the Queen made inside the picture is not a way in until bees have dug through to it. */
let inside = new Set();
function dig() { const seen = new Set(), line = CELLS.flatMap((c, i) => c.edge && gone[i] ? [i] : []); for (const i of line) if (!seen.has(i)) { seen.add(i); for (const v of CELLS[i].in) if (gone[v]) line.push(v); } inside = seen; }
const reached = i => CELLS[i].edge || CELLS[i].in.some(v => inside.has(v));
cv.addEventListener('pointerdown', e => {
  if (over) return; const [x, y] = local(e);
  if (armed === 'queen') { const j = hung.findIndex((h, j) => { const p = hookPos(j); return h && Math.hypot(p.x - x, p.y - y) < 36 * G.s + 8; }); if (j >= 0) return crown(j); armed = ''; return say('Queen bee put away'); }
  let hit = -1, best = G.u * .8;
  CELLS.forEach((_, i) => { const p = spotPos(i), d = Math.hypot(p.x - x, p.y - y); if (d < best) { best = d; hit = i; } });
  if (hit < 0 || gone[hit] || look4.k === L.k[hit] && performance.now() < look4.till) { look4 = { k: -1, till: 0 }; return; }
  dig(); const k = L.k[hit], all = CELLS.map((_, i) => i).filter(i => L.k[i] === k && !gone[i]);
  look4 = { k, till: performance.now() + 5000 }; say(`${NAMES[KEYS[k]]}: ${all.length} left, ${all.filter(reached).length} within reach now`);
});
function frame(now) { requestAnimationFrame(frame); const dt = Math.min(50, now - last) * (rush() ? RUSH : sv.fastOn ? FAST : 1); last = now; step(now, dt); draw(now); }

/* Panels */
function mini(c, k) { const x = c.getContext('2d'), u = c.width / (NC + 1.4); CELLS.forEach((v, i) => hex(u * (.95 + v.x), u * (3 + v.y * .866), u * .6, colour(k[i]), x)); }
function lost() {
  rest(); const free = replayed(), out = !free && !sv.lives;
  $('lp').textContent = free ? 'This is a replay, so it cost no life.' : out ? `That was your last life. The next one arrives in ${wait()}, or win a finished picture again to earn one.` : `That cost a life. You have ${sv.lives} left.`;
  $('lundo').disabled = $('lagain').disabled = out; $('lalbum').hidden = !out || !sv.done.length;
}
const WORTH = { Gentle: 100, Steady: 200, Tricky: 300, Wicked: 500 };
function won() {
  check();
  if (S.left) return;
  /* Three stars for no wasted taps, two for up to four. A hint caps it at two. */
  const again = replayed(), par = parOf(L), stars = Math.min(sv.help ? 2 : 3, sv.used <= par ? 3 : sv.used <= par + 4 ? 2 : 1), got = [], took = sv.used;
  if (!again) { sv.done.push(L.n); sv.streak++; } sv.wins++;
  const pts = WORTH[L.tag] * stars + (again ? 0 : 20 * Math.min(10, sv.streak)), gain = Math.max(0, pts - (sv.best[L.n] || 0)), bonus = !again && sv.streak % 10 === 0 ? 1000 : 0;
  sv.best[L.n] = Math.max(pts, sv.best[L.n] || 0); sv.stars[L.n] = Math.max(stars, sv.stars[L.n] || 0); sv.pts += gain + bonus;
  if (!again && stars === 3) { sv.fast++; got.push('a fast flight'); }
  if (bonus) { sv.items.queen++; got.push(`a Queen bee and ${bonus} bonus points for ${sv.streak} in a row`); }
  else if (!again && sv.streak % 3 === 0) { const k = sv.streak % 2 ? 'swap' : 'hook'; sv.items[k]++; got.push(`a ${k === 'swap' ? 'Swap' : 'Spare hook'} for ${sv.streak} in a row`); }
  if (sv.wins % 3 === 0 && sv.lives < MAX) { sv.lives++; got.push('a life for your third win'); }
  sv.n = nextUp(); sv.moves = []; sv.used = 0; sv.fastOn = sv.help = false; save(); $('lives').textContent = '♥ ' + sv.lives;
  mini($('winpic'), L.k); $('wt').textContent = L.name; $('stars').textContent = '★★★'.slice(0, stars) + '☆☆☆'.slice(stars); $('stars').setAttribute('aria-label', stars + ' of 3 stars');
  $('wp').textContent = `${L.tag} picture ${L.n}: ${took} moves, best possible ${par}. ${gain + bonus ? '+' + (gain + bonus).toLocaleString('en-US') + ' points' : 'No new points'}, ${sv.pts.toLocaleString('en-US')} in all. Streak ${sv.streak}.`;
  $('wg').textContent = got.length ? 'You earned ' + got.join(', and ') + '.' : '';
  $('win').showModal();
}
function nextUp() {
  if (sv.mix) { const left = Array.from({ length: LAST }, (_, i) => i + 1).filter(n => n !== L.n && !sv.done.includes(n)); if (left.length) return left[Math.random() * left.length | 0]; }
  let n = L.n + 1; while (sv.done.includes(n)) n++; return n;
}
function menu() {
  rest(); $('looks').innerHTML = '';
  for (const k in LOOKS) { const b = document.createElement('button'); b.textContent = LOOKS[k]; b.setAttribute('aria-pressed', sv.look === k); b.onclick = () => { sv.look = k; look(); save(); menu(); }; $('looks').append(b); }
  $('snd').textContent = 'Sound ' + (sv.snd ? 'on' : 'off'); $('mk').textContent = 'Colour marks ' + (sv.mk ? 'on' : 'off');
  $('bases').innerHTML = ''; BASES.forEach((v, i) => { const b = document.createElement('button'); b.textContent = v.name; b.setAttribute('aria-pressed', sv.base === i); b.onclick = () => { sv.base = i; if (sv.moves.length || over) save(); else start(L.n); menu(); }; $('bases').append(b); });
  $('later').textContent = sv.base === sv.now ? '' : `This picture stays ${BASES[sv.now].name}. Restart it, or go on to the next, to change.`;
  $('tally').textContent = `${sv.pts.toLocaleString('en-US')} points · streak ${sv.streak} · ${sv.done.length} finished · next life in ${3 - sv.wins % 3} win${sv.wins % 3 === 2 ? '' : 's'}`;
  $('mix').textContent = 'Next pictures: ' + (sv.mix ? 'random mix' : 'in order'); $('num').value = L.n;
  $('skip').textContent = sv.mix ? 'Give me another one' : 'Skip to the next picture'; $('skip').disabled = !sv.lives;
  $('album').innerHTML = ''; $('al').hidden = !sv.done.length;
  for (const n of sv.done.slice(-24)) { const b = document.createElement('button'), c = document.createElement('canvas'); c.width = c.height = 170; mini(c, paint(n)); b.append(c, n + ' ' + '★★★'.slice(0, sv.stars[n] || 0)); b.onclick = () => start(n); $('album').append(b); }
  if (!$('opts').open) $('opts').showModal();
}
const look = () => { document.documentElement.dataset.look = sv.look; };

$('undo').onclick = undo; $('again').onclick = $('lagain').onclick = () => start(L.n);
$('lundo').onclick = () => { $('lose').close(); undo(); }; $('lalbum').onclick = () => { $('lose').close(); menu(); };
$('lose').addEventListener('cancel', e => { e.preventDefault(); if (!$('lundo').disabled) $('lundo').click(); });
$('opts').addEventListener('close', () => { if (over?.done && S.left && !$('lose').open) { lost(); $('lose').showModal(); } });
$('win').addEventListener('cancel', e => { e.preventDefault(); $('next').click(); });
$('next').onclick = () => start(sv.n === L.n ? nextUp() : sv.n);
$('skip').onclick = () => { rest(); if (sv.lives) start(nextUp()); };
$('jump').onsubmit = e => {
  e.preventDefault(); rest(); const n = Math.min(9999, Math.max(1, Math.round(+$('num').value) || 1));
  if (!sv.lives && !sv.done.includes(n)) return $('later').textContent = `No lives left. The next one arrives in ${wait()}, or play a finished picture to earn one.`;
  start(n);
};
$('mix').onclick = () => { sv.mix = !sv.mix; save(); menu(); };
$('menu').onclick = menu; $('shut').onclick = () => $('opts').close();
$('snd').onclick = () => { sv.snd = !sv.snd; save(); menu(); }; $('mk').onclick = () => { sv.mk = !sv.mk; dirty = true; save(); menu(); };
$('items').onclick = () => { if (!over) bag(false); }; $('bshut').onclick = () => $('bag').close();
$('hint').onclick = () => {
  if (over) return;
  if (rush()) return say('Already won');
  /* Not a guess: every way to play on has been looked through. */
  const dead = new Set(), way = solve(S, dead); sv.help = true; save();
  if (way) { glow = way[0]; return say('Tap the outlined hive'); }
  if (dead.size >= MOST) return say('Too many ways to check. Undo a few moves and ask again');
  let back = 1; while (back < sv.moves.length && !solve(replay(L, sv.moves.slice(0, -back)))) back++;
  say(`No way to win from here. Undo ${back} move${back > 1 ? 's' : ''}`);
};
addEventListener('keydown', e => { if (document.querySelector('dialog[open]') || e.metaKey || e.ctrlKey || e.altKey) return; const n = +e.key; if (n >= 1 && n <= L.cols.length) press(n - 1); else if (e.key === 'u') undo(); else if (e.key === 'h') $('hint').click(); });
setInterval(() => { const a = sv.lives; rest(); if (sv.lives !== a) { refresh(); save(); } if ($('lose').open) lost(); }, 1000);
/* The screen changed shape, or a hook was added: bees in the air keep going from the same point of their trail. */
function relay() { for (const b of bees) { const f = b.d / b.way.len; Object.assign(b.way, lay(hookPos(hung.indexOf(b.h)), b.way.way)); b.d = f * b.way.len; } puffs = []; }
const resized = new ResizeObserver(() => { if (L) { size(); relay(); } }); resized.observe(document.querySelector('main'));

function boot(hot) {
  let o = hot; if (!o?.n) try {
    o = JSON.parse(localStorage.getItem(KEY));
    /* The boards changed size, so an older save keeps its album, lives and fast flights but starts its picture again. */
    if (!o && (o = JSON.parse(localStorage.getItem(OLD)))) Object.assign(o, { moves: [], stuck: false, help: false });
  } catch {}
  if (o && (o.cells !== N || o.deal !== DEAL)) for (const m of o.moves || []) if (kindOf(m) && o.items) o.items[kindOf(m)]++;
  if (o && (o.cells !== N || o.deal !== DEAL)) Object.assign(o, { used: 0, moves: [], stuck: false, help: false });
  if (o) Object.assign(sv, o, { cells: N, deal: DEAL }); look(); start(sv.n, true); requestAnimationFrame(t => { last = t; frame(t); });
}
boot();
}
