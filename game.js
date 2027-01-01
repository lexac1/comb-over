/* Comb Over: drawing, bees, taps, lives and saving. */
{
const $ = i => document.getElementById(i), cv = $('c'), g = cv.getContext('2d');
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const NAMES = { gold: 'Yellow', red: 'Red', blue: 'Blue', green: 'Green', violet: 'Violet', white: 'White', navy: 'Navy', cyan: 'Bright blue', magenta: 'Hot pink', orange: 'Orange', black: 'Black', grey: 'Grey', crimson: 'Dark red', peach: 'Peach', lemon: 'Lemon', lime: 'Lime', forest: 'Dark green', mint: 'Mint', sky: 'Sky blue', lilac: 'Lilac', pink: 'Pink', silver: 'Silver' };
const LOOKS = { honey: 'Cream', orchard: 'Peach', dusk: 'Sky' }, INK = '#3a2016', LEAF = '#12cf5a', LEAF2 = '#009a3a';
/* PACE: picture widths a bee flies per second. */
const MAX = 5, REST = 20 * 60e3, PACE = .45, FAST = 3.5, RUSH = 6, LAST = Math.max(200, DRAWN.length), KEY = 'comb-over-4', OLD = 'comb-over-3';
/* Saved as the picture number and the list of taps, so a reload rebuilds the same board. */
const DEAL = 14; /* goes up whenever the same picture is dealt differently, so saved taps never land on other hives */
const sv = { deal: DEAL, n: 1, moves: [], done: [], look: 'honey', snd: true, met: false, endless: true, lives: MAX, at: 0, fast: 1, fastOn: false, help: false, stuck: false, base: 1, now: 1, mix: false, used: 0, wins: 0, streak: 0, coins: 100, stars: {}, at_: {}, items: { swap: 1, hook: 1, clear: 1 } };
/* endless: unlimited lives, on while the game is being play-tested. For a release set it to false here. met: has seen a mystery hive explained. used: taps on this level, undone ones too. wins: every third earns a life. stars: the best rating per level. at_: the difficulty each was won at, so the album shows the same picture. */
/* base: the difficulty chosen in the menu. now: the one this picture was dealt with. mix: next pictures come in any order. */
/* hung: the hive you see on each hook. seat: which of those hives each hook in the rules means. by: the hive whose bee is after a cell. */
let L, S, G = {}, bees = [], hung = [], seat = [], gone = [], by = [], puffs = [], petals = [], clock = 0, last = 0, over = null, glow = -1, pulse = [0, 0], shake = [-1, 0], dirty = true, toned = 0, ac;
const comb = document.createElement('canvas'), rimc = document.createElement('canvas'); let swarm = {};
let V = {}; /* the look's colours, read from the page's styles */

/* Lives are earned or waited for. */
function rest() { if (sv.endless) sv.lives = MAX; while (sv.lives < MAX && Date.now() - sv.at >= REST) { sv.lives++; sv.at += REST; } }
const hearts = () => sv.endless ? '∞' : '' + sv.lives;
function spend() { rest(); sv.streak = 0; if (sv.endless) return; if (sv.lives === MAX) sv.at = Date.now(); sv.lives = Math.max(0, sv.lives - 1); }
/* Power-ups are only used up by a win: undo or start again and they come back. */
function refund(ms) { for (const m of ms) if (kindOf(m)) sv.items[kindOf(m)]++; }
const wait = () => { const m = Math.max(0, REST - (Date.now() - sv.at)); return Math.floor(m / 6e4) + ':' + String(Math.floor(m / 1e3) % 60).padStart(2, '0'); };
const replayed = () => sv.done.includes(L.n);
/* data-* on the body is for the play tests: cells left, which hooks are taken, how it ended. */
const save = () => { Object.assign(document.body.dataset, { left: S.left, hung: hung.map(h => h ? 1 : 0).join('') }); try { localStorage.setItem(KEY, JSON.stringify(sv)); } catch {} };
/* A message drops in over the picture and leaves by itself. Asked to choose a hive, it stays until you do. k: dress it in that colour. */
let quiet = 0;
const say = (t, k) => { const e = $('say'); e.textContent = t; e.style.cssText = k === undefined ? '' : `background:${ART.face(k)};color:${ART.ink(k)};box-shadow:0 4px 0 ${ART.lip(k)}`; e.classList.toggle('up', !!t); clearTimeout(quiet); if (t && !armed) quiet = setTimeout(() => e.classList.remove('up'), 2600 + t.length * 30); };

/* known: the mystery hives that have been at the front. Once seen, a hive keeps its colour, even if it is swapped back or the move is undone. */
let known = new Set();
const see = s => s.cols.forEach(c => c[0]?.q && known.add(c[0].q)), hidden = (o, j) => j > 0 && o.q && !known.has(o.q);
let L0 = '';
function start(n, keep) {
  if (!keep) { sv.now = sv.base; sv.used = 0; refund(sv.moves); }
  L = veil(level(n, sv.now));
  if (!keep) { sv.moves = []; sv.help = sv.stuck = false; if (n !== sv.n) sv.fastOn = false; }
  const other = !L0 || L0 !== n + '/' + sv.now; L0 = n + '/' + sv.now; sv.n = n; known = new Set();
  try { S = replay(L, sv.moves, see); } catch { sv.moves = []; known = new Set(); S = replay(L, [], see); }
  document.querySelectorAll('dialog[open]').forEach(x => x.close());
  $('taps').innerHTML = '';
  L.cols.forEach((_, i) => { const b = document.createElement('button'); b.id = 't' + i; b.onpointerdown = e => { if (e.button) return; e.preventDefault(); press(i); }; b.onclick = e => { if (!e.detail) press(i); }; $('taps').append(b); }); /* touch counts at once, so a sliding finger can't lose it; click is for keyboards */
  say(n === 1 && !keep ? 'Tap a hive to send its bees out' : `${L.name}: ${L.tag}, ${L.hooks} hooks`);
  if (!sv.met && L.cols.flat().some(o => o.q)) { sv.met = true; say('Grey hives show their colour at the front'); }
  snap(); size(); if (other && !sv.moves.length && !calm) { layer(bare, true); pour = performance.now(); } save(); renew();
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
  bees = []; puffs = []; petals = []; pops = []; offs = []; hopped = []; flips = []; ripple = null; pour = 0; over = null; glow = -1; armed = ''; offered = -1; dirty = true; look4.k = -1; document.body.dataset.end = '';
  gone = Array.from(S.k, v => v < 0); leftOf = KEYS.map((_, k) => L.k.reduce((t, v, i) => t + (v === k && !gone[i]), 0)); by = Array(N).fill(null);
  seat = S.hooks.map(h => h && { k: h.k, cap: h.n, got: 0, todo: [], in: true, ready: 0 }); hung = seat.slice(); refresh();
}
const bump = e => { e.classList.remove('pop'); void e.getBoundingClientRect(); e.classList.add('pop'); };
function refresh() {
  rest(); S.cols.forEach((c, i) => { if (c[0]?.q && !known.has(c[0].q)) { flips[i] = c[0].q; setTimeout(() => tone(740, .05), 220); } }); see(S);
  $('undo').disabled = !sv.moves.length;
  const par = parOf(L), all = L.cols.flat().length, up = all - S.cols.flat().length;
  $('ln').innerHTML = '<span class="w">Level </span>' + L.n; if ($('cs').textContent !== sv.coins.toLocaleString('en-US')) { if ($('cs').textContent) bump($('wallet').firstElementChild); $('cs').textContent = sv.coins.toLocaleString('en-US'); } $('mv').textContent = sv.used + '/' + par; $('bar').style.width = up ? `max(24px,${100 * up / all}%)` : 0; $('track').classList.toggle('over', sv.used > par); $('lv').setAttribute('aria-label', `Level ${L.n}, ${L.tag}. ${sv.used} moves, best possible ${par}`);
  for (const k in KIT) { const b = $('k-' + k), n = have(k), c = b.querySelector('.count'), t = n ? '' + n : '+'; if (c.textContent !== t) { if (c.textContent) bump(c); c.textContent = t; } c.classList.toggle('more', !n); b.classList.toggle('none', !n && !(k === 'fast' && sv.fastOn)); b.setAttribute('aria-pressed', armed === k || k === 'fast' && sv.fastOn); b.setAttribute('aria-label', n ? `${KIT[k].name}: ${n} left` : `${KIT[k].name}: none left. Buy one`); }
  if ($('ls').textContent !== hearts()) { if ($('ls').textContent) bump($('lives').firstElementChild); $('ls').textContent = hearts(); } $('purse').setAttribute('aria-label', `${sv.endless ? 'Unlimited' : sv.lives} lives, ${sv.coins} coins. Open the store`);
  S.cols.forEach((c, i) => { const b = $('t' + i); b.disabled = !c.length; b.setAttribute('aria-label', c.length ? `Stack ${i + 1}: ${KEYS[c[0].k]} hive, ${c[0].n} cells` : `Stack ${i + 1}: empty`); });
}
function press(i) {
  if (!S.cols[i].length || over) return; pour = 0;
  if (armed === 'clear') return clearOut(S.cols[i][0].k);
  /* A hook is free only once you can see it is: a hive keeps it until its last bee is home. */
  const empty = hung.flatMap((h, j) => h ? [] : [j]), tied = S.cols[i][0].l;
  if (!can(S, i) || empty.length < (tied ? 2 : 1)) {
    shake = [i, performance.now()]; if (tied) pulse = [tied, performance.now()]; tone(150, .1);
    return say(tied && mate(S, i) < 0 ? 'Its pair is further back. Both must be at the front' : tied ? 'A tied pair needs two free hooks' : 'Every hook is full');
  }
  glow = -1; sv.moves.push(i); sv.used++; const log = [], came = []; tap(S, i, log);
  for (const e of log) if (e.t === 'enter') { const j = empty.shift(), h = { k: e.k, cap: e.n, got: 0, todo: [], in: false, ready: 0, fly: 0, col: e.col }; hopped[e.col] = last; hung[j] = seat[e.h] = h; came.push(h); } else seat[e.h].todo.push(e.cell);
  say(rush() ? 'That wins it. Everyone home!' : came.every(h => h.todo.length) ? '' : 'Nothing in reach yet, so it waits'); tone(330, .08); refresh(); save();
}
/* The last hive is up and every cell has a bee to fetch it: the win is certain, so the rest runs by quickly. */
const rush = () => !S.left && !over;
function undo() { if (!sv.moves.length) return; refund([sv.moves.pop()]); S = replay(L, sv.moves); sv.stuck = false; snap(); say('One move back'); save(); }

/* Power-ups. Clear colour waits for a second tap to say which. */
let armed = '', offered = -1;
function spendItem(kind, m) { const log = []; const was = tapsIn(S.cols); sv.items[kind]--; sv.moves.push(m); glow = -1; act(S, m, log); sv.used += 1 + was - tapsIn(S.cols); /* hives it removed count as taps, so stars stay fair */ refresh(); save(); return log; }
/* What each power-up is called, how it looks and what it costs. Coins are only won. pay() is the one door coins go through. */
const KIT = {
  hook: { name: 'Extra hook', what: 'One more hook for this level', icon: 'hook l', f: '#ff7f00', price: 90 },
  clear: { name: 'Clear colour', what: 'Takes one colour out: its cells and its hives', icon: 'clear', f: '#a23bff', price: 160 },
  swap: { name: 'Swap row', what: 'The front hives trade places with the ones behind', icon: 'swap l', f: '#0a4bff', price: 70 },
  fast: { name: 'Fast flight', what: 'Bees fly faster for this level', icon: 'bolt', f: '#f5141d', price: 40 }
};
const have = k => k === 'fast' ? sv.fast : sv.items[k], give = (k, n = 1) => { if (k === 'fast') sv.fast += n; else sv.items[k] += n; };
function pay(n) { sv.coins = Math.max(0, sv.coins + n); }
/* Could this one help right now? */
const useful = k => k === 'hook' ? S.hooks.length < 6 : k === 'clear' ? S.left > 0 : k === 'swap' ? free(S) > 0 && traded(S.cols) !== S.cols : false;
/* Why this one would do nothing right now, or ''. */
const blocked = k => k === 'hook' && S.hooks.length > 5 ? 'Six hooks is the most' : k === 'swap' && traded(S.cols) === S.cols ? S.cols.some(c => c.length > 1) ? 'The linked hives are in the way. Try after the next hive' : 'No stack has a second hive' : '';
/* The one place coins turn into a power-up. */
function buy(k) { if (sv.coins < KIT[k].price) return false; pay(-KIT[k].price); give(k); [784, 1046].forEach((f, i) => setTimeout(() => tone(f, .06), i * 80)); refresh(); save(); return true; }
function useItem(kind) {
  $('bag').close(); $('one').close(); if (over || rush()) return; pour = 0;
  if (armed) { const was = armed; armed = ''; refresh(); if (was === kind) return say('Put away'); }
  if (kind === 'fast' && sv.fastOn) return say('Bees are already flying fast');
  if (!have(kind)) return offer(kind);
  if (blocked(kind)) return say(blocked(kind));
  if (kind === 'fast') { sv.fast--; sv.fastOn = true; refresh(); save(); return say('Fast flight on for this level'); }
  if (kind === 'clear') { armed = 'clear'; refresh(); return say('Tap the colour to clear: a cell or a hive'); }
  if (kind === 'swap') {
    const was = S.cols;
    spendItem('swap', ROW); S.cols.forEach((c, i) => { if (c !== was[i]) hopped[i] = last; }); tone(520, .07); setTimeout(() => tone(660, .06), 90); return say('Front row swapped');
  }
  spendItem('hook', HOOK); hung.push(null); seat.push(null); relay(); tone(660, .07); say('One more hook for this level');
}
/* One colour goes at once. Bees already out for it still finish their trips. */
function clearOut(k) {
  armed = ''; if (!S.k.includes(k)) { refresh(); return say('Bees are already fetching the last of that colour'); }
  const was = S.cols, off = []; S.hooks.forEach((h, r) => { if (h?.k === k) { seat[r].cap -= h.n; off.push(seat[r]); } });
  was.forEach((c, i) => { c.forEach((o, j) => { if (o.k === k && j < ROWS) puffs.push({ x: stackPos(i).x, y: rowPos(j), k, t: 0 }); }); if (c[0]?.k === k) hopped[i] = last; });
  for (const e of spendItem('clear', CLEAR + k)) if (e.t === 'take') { wipe(e.cell); puffs.push({ ...spotPos(e.cell), k, t: 0, s: .3 }); } else seat[e.h].todo.push(e.cell);
  [523, 659, 880, 1046].forEach((n, i) => setTimeout(() => tone(n, .06), i * 80)); say(rush() ? 'That wins it. Everyone home!' : NAMES[KEYS[k]] + ' cleared'); for (const h of off) if (h.got >= h.cap) leave(h); save();
}
function leave(h) { const j = hung.indexOf(h); hung[j] = null; offs.push({ j, k: h.k, t: last }); tone(1046, .06); setTimeout(() => tone(1318, .05), 90); }
/* An icon from the page's set. 'l' after the name: drawn as a line. */
const pic = n => { const [i, l] = n.split(' '); return `<svg class="i ${l || ''}" aria-hidden="true"><use href="#i-${i}"/></svg>`; };
/* The store. When every hook is blocked the same panel offers a way out: use one you have, or buy it. */
function shop(stuck) {
  $('bt').textContent = stuck ? 'The hooks are blocked' : 'Store'; $('bp').textContent = stuck ? 'One of these could still save it.' + (sv.endless ? '' : ' Close this and it costs a life.') : 'Every win pays coins. Harder levels pay more.';
  $('bc').textContent = sv.coins.toLocaleString('en-US'); $('bshut').textContent = stuck ? 'Give up' : 'Close'; $('kit').innerHTML = '';
  for (const k in KIT) {
    const v = KIT[k], n = have(k), use = stuck && n > 0; if (stuck && !useful(k)) continue;
    const row = document.createElement('div'), b = document.createElement('button'); row.className = 'item';
    row.innerHTML = `<span class="disc" style="background:${v.f}">${pic(v.icon)}</span><span><b>${v.name}</b>${v.what}. You have ${n}.</span>`;
    b.className = 'buy'; b.innerHTML = use ? 'Use' : pic('coin') + v.price; b.disabled = !use && sv.coins < v.price; b.setAttribute('aria-label', use ? 'Use ' + v.name : `Buy ${v.name} for ${v.price} coins`);
    b.onclick = () => { if (use) return useItem(k); if (buy(k)) shop(stuck); };
    row.append(b); $('kit').append(row);
  }
  if (!$('bag').open) $('bag').showModal();
}
/* One power-up on its own, when you tap a key you have none left of: what it does, shown moving, and one button to buy it and use it. */
function offer(k) {
  const v = KIT[k], short = v.price - sv.coins, no = blocked(k), b = $('obuy'), d = $('one'); d.style.setProperty('--f', v.f); d.style.setProperty('--d', ART.dark(v.f, .36));
  $('ocoins').textContent = sv.coins.toLocaleString('en-US'); $('oicon').innerHTML = pic(v.icon); $('ot').textContent = v.name; $('op').textContent = v.what + '.';
  $('on').textContent = short > 0 ? `You need ${short} more coin${short > 1 ? 's' : ''}. Every win pays some.` : no ? no + '.' : '';
  b.disabled = short > 0; b.innerHTML = `<span>${short > 0 ? 'Costs' : no ? 'Buy for later' : 'Buy and use'}</span><span class="cost">${pic('coin')}${v.price}</span>`; b.setAttribute('aria-label', short > 0 ? `${v.name} costs ${v.price} coins` : `${no ? 'Buy for later' : 'Buy and use'}: ${v.name}, ${v.price} coins`);
  b.onclick = () => { const later = blocked(k); if (!buy(k)) return; if (!later) return useItem(k); d.close(); say(v.name + ' saved for later'); };
  if (!d.open) d.showModal(); demo(k);
}
/* The moving picture on that screen, made from the game's own pieces on a 300 by 150 stage, with space below it for the tile. t: ms since it began. */
const SHOW = {
  hook(x, t) {
    const p = t % 3600, go = ART.smooth(ART.ramp(p, 600, 950)) - ART.smooth(ART.ramp(p, 3350, 3600)), at = i => 150 + (i - 1 - go * .5) * (72 - go * 8), w = 216 + go * 48;
    ART.box(x, 150 - w / 2, 27, w, 12, 6, V.boardlip); ART.box(x, 150 - w / 2, 22, w, 12, 6, V.board);
    for (let i = 0; i < 4; i++) {
      const z = i < 3 ? 1 : ART.back(ART.ramp(p, 750, 1100)) * (p > 3350 ? 1 - ART.ramp(p, 3350, 3500) : 1); if (z <= 0) continue;
      const X = at(i), q = ART.smooth(ART.ramp(p, 1350, 1850)); x.lineCap = 'round'; x.lineWidth = 5; x.strokeStyle = i < 3 ? V.boardlip : KIT.hook.f; x.beginPath(); x.moveTo(X, 34); x.lineTo(X, 34 + 20 * z); x.stroke();
      if (i < 3) ART.hive(x, X, 82, 1, KEYS.indexOf(['red', 'blue', 'gold'][i]), [12, 30, 8][i]); else { ART.box(x, X - 25 * z, 82 - 22 * z, 50 * z, 46 * z, 19 * z, V.slot); if (q) ART.hive(x, X, 190 - 108 * q - Math.sin(q * Math.PI) * 14, z, KEYS.indexOf('green'), 24, { squash: q < 1 ? 0 : .2 * Math.max(0, 1 - (p - 1850) / 220) }); }
    }
  },
  clear(x, t) {
    const p = t % 3600, MAP = ['rrgbbb', 'rggrbb', 'ggrrgb', 'grrggr', 'rrgrrr'], r = 14;
    MAP.forEach((row, j) => [...row].forEach((c, i) => {
      const X = 34 + i * r * 1.732 + (j % 2) * r * .866, Y = 30 + j * r * 1.5, off = 800 + (i + j) * 55, out = c === 'r' ? ART.ramp(p, off, off + 260) : 0, home = ART.back(ART.ramp(p, 3150 + (i + j) * 25, 3350 + (i + j) * 25)), z = p > 3150 && c === 'r' ? home : out < .4 ? 1 + out * .5 : Math.max(0, 1.2 - (out - .4) * 2);
      if (z > 0) ART.cell(x, X, Y, r * z, KEYS.indexOf({ r: 'red', g: 'gold', b: 'blue' }[c]), out && p < 3150 ? .4 : 0);
    }));
    [['blue', 14], ['red', 21], ['gold', 9], ['red', 16]].forEach(([k, n], i) => { const red = k === 'red', z = !red ? 1 : p > 3150 ? ART.back(ART.ramp(p, 3200, 3450)) : 1 - ART.smooth(ART.ramp(p, 1150 + i * 60, 1400 + i * 60)); if (z > 0) ART.hive(x, 215 + (i % 2) * 52, 45 + (i >> 1) * 62, .84 * z, KEYS.indexOf(k), n); });
  },
  swap(x, t) {
    const p = t % 3200, one = ART.ramp(p, 700, 1250), two = ART.ramp(p, 2300, 2850), q = ART.smooth(one) - ART.smooth(two), lift = Math.sin((one < 1 ? one : two) * Math.PI);
    [[['red', 12], ['blue', 30], ['gold', 8]], [['green', 24], ['violet', 17], ['orange', 40]]].forEach((row, j) => row.forEach(([k, n], i) => {
      const f = j ? 1 - q : q; ART.hive(x, 78 + i * 72 + (j ? 1 : -1) * lift * 17, 42 + f * 67, .98, KEYS.indexOf(k), n, { wait: f > .5, turn: (j ? 1 : -1) * lift * .12 });
    }));
  },
  fast(x, t) {
    for (const [y, v, k] of [[45, 1, 'blue'], [108, FAST, 'red']]) {
      const K = KEYS.indexOf(k), q = t * v / 1500 % 2, home = q > 1, e = home ? 2 - q : q, X = 66 + e * 160; ART.hive(x, 36, y, .8, K, '');
      for (let i = 0; i < 3; i++) if (!(i === 0 && home)) ART.cell(x, 246 + i * 19, y, 11, K);
      if (v > 1) for (const [d, l] of [[-6, 20], [1, 30], [8, 20]]) { const s = home ? 1 : -1, a = X + s * 19, z = Math.max(58, Math.min(236, a + s * l)); x.lineCap = 'round'; x.lineWidth = 3; x.strokeStyle = KIT.fast.f; if (s * (z - a) > 2) { x.beginPath(); x.moveTo(a, y + d); x.lineTo(z, y + d); x.stroke(); } }
      if (home) ART.cell(x, X, y + 9, 8, K); x.save(); x.translate(X, y - 1); x.scale(home ? -1.75 : 1.75, 1.75); ART.bee(x, calm ? .4 : .5 + .5 * Math.sin(t / 16), V.edge, K); x.restore();
    }
  }
};
const STILL = { hook: 2500, clear: 1100, swap: 950, fast: 900 };
function demo(k) {
  const c = $('odemo'), x = c.getContext('2d'), t0 = performance.now(), mine = demo.n = (demo.n || 0) + 1, z = c.width / 300;
  const go = now => { if (!$('one').open || demo.n !== mine) return; x.setTransform(z, 0, 0, z, 0, 0); x.clearRect(0, 0, 300, 180); SHOW[k](x, calm ? STILL[k] : Math.max(0, now - t0)); if (!calm) requestAnimationFrame(go); }; go(t0);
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

/* Sizes: the picture's plate takes about 92% of the width; hives are a grid, four across and ROWS down; everything shrinks together on a short screen. */
function size() {
  const dpr = Math.min(devicePixelRatio || 1, 3), W = cv.clientWidth, H = cv.clientHeight;
  cv.width = W * dpr; cv.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const pw = Math.min(W, 520), F = pw * .028, need = 176 + (ROWS - 1) * 62;
  /* The hives never shrink below .62: on a very short screen the picture gives way first. */
  const u = Math.min(pw * .92 / wide(), H * .475 / (tall() + .5), (H - 2 * F - 6 - need * .62) / tall()), plate = tall() * u;
  const over_ = plate + 2 * F + 6, s = Math.min(pw / 390, Math.max(.5, (H - over_) / need)), spare = Math.max(0, H - over_ - need * s), top = 3 + F + spare * .15, bar = top + plate + F + 3 + 5 * s + spare * .15, hy = bar + 49 * s, tray = hy + 36 * s + spare * .15;
  G = { W, H, pw, u, s, dpr, F, top, plate, bar, hy, tray, row: Math.min(72 * s, (H - tray - 86 * s) / (ROWS - 1)), px: W / 2 - u * MX, py: top + plate / 2 - MY * u * .866, sy: tray + 36 * s, cw: Math.min(pw * .215, 106 * s), r: u * .577, V: pw * PACE / 1000 * NC / 27 }; /* smaller cells mean more of them, so bees fly faster and closer together: a level takes about as long at any size */
  L.cols.forEach((_, i) => { const p = stackPos(i); Object.assign($('t' + i).style, { left: p.x - G.cw / 2 + 'px', top: G.sy - 34 * s + 'px', width: G.cw + 'px', height: 68 * s + G.row * (ROWS - 1) + 'px' }); });
  swarm = {}; dirty = true;
}
const spotPos = i => ({ x: G.px + SPOTS[i].x * G.u, y: G.py + SPOTS[i].y * G.u * .866 });
const hookGap = () => Math.min(G.pw * .215, G.pw * .9 / Math.max(1, hung.length)), hookSize = () => Math.min(G.s, hookGap() / 60);
const hookPos = h => ({ x: G.W / 2 + hookGap() * (h - (hung.length - 1) / 2), y: G.hy });
const stackPos = i => ({ x: G.W / 2 + G.cw * (i - 1.5), y: G.sy }), rowPos = j => G.sy + j * G.row;

/* A bee's trail: up from its hook, along the rim, then through opened cells to the nearest cell in want. */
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

/* Drawing. Everything that only decorates is timed by `last`, the moment of the frame, so it never holds up the game. */
const { ramp, back, smooth } = ART;
let pops = [], offs = [], ripple = null, pour = 0, hopped = [], flips = [], leftOf = [];
/* Bees in one hive's colour, one sprite per wing position, drawn the first time they are wanted. */
const POSES = 3, beesOf = k => swarm[k] ??= Array.from({ length: POSES }, (_, pose) => { const s = Math.max(.92, G.u / 12.6), c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = 30 * s * G.dpr; c.w = 30 * s; x.scale(s * G.dpr, s * G.dpr); x.translate(15, 15); ART.bee(x, pose / (POSES - 1), V.edge, k); return c; });
/* The picture sits behind a rounded frame: first the board, then the cells, then the frame over their outer halves, so the edge is a straight line. x, y, w, h are the opening. */
const hole = (c, x, y, w, h, F) => c.roundRect(x, y, w, h, F);
function plate(c, x, y, w, h, F) { c.beginPath(); hole(c, x - 1, y - 1, w + 2, h + 2, F); c.fillStyle = V.board; c.fill(); }
/* A thick band with a solid lower edge and a pale line inside it. */
function rim(c, x, y, w, h, F) {
  const ro = (d, r, f, down = 0) => { c.beginPath(); c.roundRect(x - d, y - d + down, w + 2 * d, h + 2 * d, r); hole(c, x, y, w, h, F); c.fillStyle = f; c.fill('evenodd'); };
  ro(F, F * 2.5, V.frameline, F * .42); ro(F, F * 2.5, V.frame); ro(F * .42, F * 1.5, V.framelit); ro(F * .14, F * 1.14, V.frameline);
}
/* The comb is drawn once, then patched cell by cell. bare: the same board with every cell empty. An emptied cell is the board's own colour, so nothing is left behind. */
function layer(c0 = comb, all = false) {
  if (!all) dirty = false; c0.width = cv.width; c0.height = cv.height; const c = c0.getContext('2d'), { W, u, r, top } = G; c.scale(G.dpr, G.dpr);
  const at = [W / 2 - u * wide() / 2, top, u * wide(), G.plate, G.F]; plate(c, ...at);
  if (all) return;
  CELLS.forEach((_, i) => { if (!gone[i]) { const p = spotPos(i); ART.cell(c, p.x, p.y, r, L.k[i]); } });
  rimc.width = cv.width; rimc.height = cv.height; const e = rimc.getContext('2d'); e.scale(G.dpr, G.dpr); rim(e, ...at);
}
const bare = document.createElement('canvas');
/* A cell leaves the comb: the last of its colour sends a ripple through the rest. */
function wipe(i) {
  gone[i] = true; const c = comb.getContext('2d'), p = spotPos(i), k = L.k[i]; ART.hex(c, p.x, p.y + G.r * .03, G.r * 1.12, V.board);
  for (const v of CELLS[i].in) if (!gone[v]) { const o = spotPos(v); ART.cell(c, o.x, o.y, G.r, L.k[v]); } /* the wipe goes a little wide to leave no edge, so the neighbours are put back */
  if (pops.length < 30) pops.push({ i, t: last });
  if (!--leftOf[k] && !rush() && gone.includes(false)) { ripple = { i, t: last }; say(NAMES[KEYS[k]] + ' cleared', k); [659, 880, 1175].forEach((n, j) => setTimeout(() => tone(n, .05), j * 90)); }
}

function step(now, dt) {
  clock += dt;
  const gap = Math.max(21, G.pw / 17) * 27 / NC / G.V;
  hung.forEach((h, j) => {
    if (!h) return;
    if (!h.in) { h.fly += dt / 430; if (h.fly >= 1) { h.in = true; h.ready = clock; h.land = now; tone(220, .05); } return; }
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
    if (b.home && b.d <= 0) { b.done = true; b.h.fed = now; if (++b.h.got >= b.h.cap) leave(b.h); }
  }
  bees = bees.filter(b => !b.done); puffs.forEach(p => p.t += dt / 450); puffs = puffs.filter(p => p.t < 1);
  if (bees.length || over || hung.some(h => h && (!h.in || h.todo.length))) return;
  if (!S.left) finish('win', false, won);
  else if (!legal(S).length) {
    /* Stuck, but a power-up might still save it: offer once before a life goes. */
    if (armed || $('bag').open || $('one').open) return;
    if (offered !== sv.moves.length && !sv.stuck && Object.keys(KIT).some(k => useful(k) && (have(k) || sv.coins >= KIT[k].price))) { offered = sv.moves.length; return shop(true); }
    const fresh = !sv.stuck && !replayed();
    if (!sv.stuck) { sv.stuck = sv.help = true; if (fresh) spend(); save(); refresh(); }
    finish('lose', fresh && !sv.endless, () => { lost(); $('lose').showModal(); });
  }
}

/* The two endings play on the board first, then the panel opens. heart: a life was just lost. */
const LONG = { win: 2300, lose: 1900 };
function finish(kind, heart, then) {
  const e = over = { kind, heart, at: performance.now(), done: false }; document.body.dataset.end = kind; $('one').close(); $('bag').close();
  if (kind === 'win') {
    [523, 659, 784, 1046, 784, 1046, 1318].forEach((n, i) => setTimeout(() => tone(n, .07), i * 130));
    petals = Array.from({ length: 34 }, (_, i) => ({ x: Math.random(), wait: 300 + Math.random() * 2600, r: 6 + Math.random() * 7, sway: Math.random() * 7, c: ['#ff33a6', '#ffffff', '#a23bff', '#f5141d'][i % 4] }));
  } else [330, 277, 220].forEach((n, i) => setTimeout(() => tone(n, .08), i * 210));
  setTimeout(() => { if (over === e) { e.done = true; e.shown = performance.now(); then(); } }, calm ? 200 : LONG[kind]);
}
/* Winning: the picture grows back from its middle and the bees fly a lap of honour round it. */
function cheer(t) {
  const { W, u } = G, cx = W / 2, cy = G.top + G.plate / 2, reach = t / 1100 * NC * .75;
  CELLS.forEach((c, i) => { const late = reach - Math.hypot(c.x - MX, (c.y - MY) * .866); if (late > 0 && L.k[i] >= 0) { const p = spotPos(i); ART.cell(g, p.x, p.y, G.r * back(late / 4, 2.4), L.k[i]); } });
  g.drawImage(rimc, 0, 0, W, G.H);
  const rx = u * wide() / 2 + G.F * .4, ry = u * tall() / 2 + G.F * .4, all = L.hues ??= [...new Set(L.k)];
  for (let i = 0; i < 20; i++) {
    const im = beesOf(all[i % all.length])[Math.floor(t / 45) % POSES], w = im.w * 1.12, a = t / 620 - i * .17 - 2.4, go = Math.min(1, Math.max(0, (t - i * 40) / 300)); if (!go) continue;
    /* a rounded square lap, so the line hugs the frame */
    const at = q => { const c = Math.cos(q), s = Math.sin(q), m = (Math.abs(c) ** 5 + Math.abs(s) ** 5) ** -.2; return [cx + rx * c * m, cy + ry * s * m]; }, [x, y] = at(a), [x2, y2] = at(a + .02);
    g.save(); g.globalAlpha = go; g.translate(x, y); g.rotate(Math.atan2(y2 - y, x2 - x)); g.drawImage(im, -w / 2, -w / 2, w, w); g.restore();
  }
}
/* Blossom falls over the win panel, on a canvas of its own. */
function shower(t, on = 'fx') {
  const c = $(on), W = c.clientWidth, H = c.clientHeight, z = Math.min(2, devicePixelRatio || 1); if (c.width !== Math.round(W * z)) { c.width = W * z; c.height = H * z; }
  const x = c.getContext('2d'); x.setTransform(z, 0, 0, z, 0, 0); x.clearRect(0, 0, W, H);
  for (const p of petals) { const d = (t - p.wait) / 2600; if (d <= 0 || d >= 1) continue; const px = p.x * W + Math.sin(d * 7 + p.sway) * 20, py = d * (H + 40) - 20, a = d * 5 + p.sway; for (let i = 0; i < 5; i++) ART.oval(x, px + p.r * .8 * Math.cos(a + i * 1.257), py + p.r * .8 * Math.sin(a + i * 1.257), p.r * .62, p.r * .62, p.c); ART.oval(x, px, py, p.r * .5, p.r * .5, '#ffab17'); }
}
/* Losing: the board dims and, if a life went, a heart beats once, cracks and drops in two halves. */
function sulk(t, heart) {
  const { W, H } = G; g.fillStyle = `rgba(43,18,38,${Math.min(.45, t / 1500)})`; g.fillRect(0, 0, W, H);
  if (!heart) return;
  const crack = Math.max(0, (t - 800) / 900), beat = 1 + .16 * Math.sin(Math.min(1, t / 400) * Math.PI), z = back(t / 260) * beat * G.pw / 78;
  for (const side of [-1, 1]) {
    g.save(); g.globalAlpha = Math.max(0, 1 - Math.max(0, crack - .55) * 2.2); g.translate(W / 2 + side * crack * 46, H * .36 + crack * crack * 190); g.rotate(side * crack * .75); g.scale(z, z); g.translate(-12, -12);
    g.beginPath(); for (const [x, y] of [[12, 0], [13.2, 8], [10.8, 11.5], [13.2, 15], [12, 26]]) g.lineTo(x, y); g.lineTo(12 + side * 16, 26); g.lineTo(12 + side * 16, 0); g.closePath(); g.clip();
    g.translate(0, 1.4); g.fillStyle = '#990a10'; g.fill(ART.HEART); g.translate(0, -1.4); g.fillStyle = '#f5141d'; g.fill(ART.HEART); g.restore();
  }
}
/* The links between tied hives: a dotted line in the pair's colour through the gaps, so it never crosses a hive or a number, and the pair's badge on both. When the other hive is below the last row the line points down and a small badge waits by that stack's count. */
/* A line with rounded turns, as points about a pixel apart. */
function walk(c, r) {
  const P = [c[0]]; for (let i = 1; i < c.length; i++) {
    const a = c[i - 1], b = c[i], n = c[i + 1], A = P.at(-1), D = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, N = n && Math.hypot(n[0] - b[0], n[1] - b[1]) || 1, q = n ? Math.min(r, D / 2, N / 2) : 0, e = [b[0] - (b[0] - a[0]) / D * q, b[1] - (b[1] - a[1]) / D * q], m = Math.ceil(Math.hypot(e[0] - A[0], e[1] - A[1]));
    for (let t = 1; t <= m; t++) P.push([A[0] + (e[0] - A[0]) * t / m, A[1] + (e[1] - A[1]) * t / m]);
    if (q) { const f = [b[0] + (n[0] - b[0]) / N * q, b[1] + (n[1] - b[1]) / N * q]; for (let t = .1; t < 1.05; t += .1) P.push([0, 1].map(d => (1 - t) ** 2 * e[d] + 2 * t * (1 - t) * b[d] + t * t * f[d])); }
  }
  return P;
}
/* ties: { a, b, n, lit }, a to the left of b, each end { i: stack, j: row, x, y, off: below the last row }. */
function links(ties) {
  const { s, cw, row } = G, used = {}, lanes = {}, shafts = {}, badges = [], put = (k, t, p, q) => (shafts[k] ??= []).push({ t, lo: Math.min(p, q), hi: Math.max(p, q) });
  const draw = (P, t) => { for (const [w, c] of [[10, t.lit ? '#ffffff' : INK], [6, ART.tint(t.n)]]) { g.lineWidth = w * s; g.strokeStyle = c; g.beginPath(); P.forEach(([x, y]) => g.lineTo(x, y)); g.stroke(); } let d = 0, next = 4.5 * s; for (let i = 1; i < P.length; i++) { d += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); if (d >= next) { ART.oval(g, ...P[i], 1.5 * s, 1.5 * s, '#fff'); next += 9 * s; } } };
  /* Links that go up or down the same gap get a side each. */
  for (const t of ties) { const { a, b } = t; if (a.off || b.off) { const v = a.off ? b : a; put(a.off ? v.i - 1 : v.i, t, v.j, v.j + .5); continue; } const r = Math.max(a.j, b.j) - .5; if (b.i - a.i === 1) put(a.i, t, a.j, b.j); else { put(a.i, t, a.j, r); put(b.i - 1, t, b.j, r); } }
  const shift = (k, t) => { const all = shafts[k], me = all.find(v => v.t === t), left = v => (v.t.a.i === k && !v.t.a.off ? 0 : 10) + all.indexOf(v) * .1, hit = all.filter(v => v !== me && v.lo <= me.hi && v.hi >= me.lo); return hit.length ? (hit.some(v => left(v) < left(me)) ? 5.5 : -5.5) * s : 0; };
  g.lineCap = g.lineJoin = 'round';
  for (const t of ties) {
    const { a, b, n, lit } = t, out = 27 * s, up = -6 * s;
    if (a.off || b.off) {
      const v = a.off ? b : a, w = a.off ? a : b, d = a.off ? -1 : 1, x = v.x + d * out, y = v.y + up, gx = v.x + d * cw / 2 + shift(a.off ? v.i - 1 : v.i, t), m = used[w.i] = (used[w.i] || 0) + 1;
      draw(walk([[x, y], [gx, y], [gx, v.y + 27 * s]], 8 * s), t); badges.push([x, y, 10 * s, n, lit], [w.x + (m % 2 ? 1 : -1) * (23 + 17 * (m - 1 >> 1)) * s, rowPos(ROWS - 1) + 39 * s, 7 * s, n, lit]); continue;
    }
    const A = [a.x + out, a.y + up], Z = [b.x - out, b.y + up]; let c;
    if (b.i - a.i === 1) { const m = (A[0] + Z[0]) / 2 + shift(a.i, t); c = a.j === b.j ? [A, [m, A[1] + 9 * s], Z] : [A, [m, A[1]], [m, Z[1]], Z]; }
    else { const lo = Math.max(a.j, b.j), k = lanes[lo] = (lanes[lo] || 0) + 1, y = rowPos(lo) - (lo ? row / 2 - s : 33 * s) + (k > 1 ? 4 * s : 0), p = a.x + cw / 2 + shift(a.i, t), q = b.x - cw / 2 + shift(b.i - 1, t); c = [A, [p, A[1]], [p, y], [q, y], [q, Z[1]], Z]; }
    draw(walk(c, 9 * s), t); badges.push([...A, 10 * s, n, lit], [...Z, 10 * s, n, lit]);
  }
  for (const v of badges) ART.badge(g, ...v);
}
const wobble = (t, k = 7, w = 22) => t < 0 || t > 1 ? 0 : Math.exp(-t * k) * Math.cos(t * w);
function draw(now) {
  const { W, H, s, u, r } = G; g.clearRect(0, 0, W, H);
  ART.box(g, 0, G.tray, W, H, W > 620 ? 0 : 34 * s, V.trayveil);
  if (dirty) layer();
  /* A new picture pours in from the top, bottom rows first. */
  const pt = pour ? now - pour : 1e9; if (pour && pt > 1500) pour = 0;
  if (pour) {
    g.drawImage(bare, 0, 0, W, H); g.save(); g.beginPath(); g.rect(0, 0, W, G.top + G.plate); g.clip();
    CELLS.forEach((c, i) => { const v = (pt - 120 - (NR - c.y) * 30 - (i * 7919 % 13) * 14) / 280; if (v <= 0 || L.k[i] < 0) return; const b = v >= 1 ? 1 : v < .72 ? (v / .72) ** 2 : 1 - Math.sin((v - .72) / .28 * Math.PI) * .13, p = spotPos(i); ART.cell(g, p.x, p.y - (1 - b) * u * 11, r, L.k[i]); }); g.restore();
  } else g.drawImage(comb, 0, 0, W, H);
  /* counting: every cell of the chosen colour stays bright, the rest dims */
  if (look4.k >= 0 && now < look4.till) {
    dig();
    CELLS.forEach((c, i) => { if (gone[i]) return; const p = spotPos(i); if (L.k[i] !== look4.k) ART.hex(g, p.x, p.y, r * 1.05, V.board + 'c4'); else if (reached(i)) { ART.hex(g, p.x, p.y, r, '#fff'); ART.hex(g, p.x, p.y, r * .7, ART.face(L.k[i])); } });
  }
  /* a colour is finished: a wave of light runs out from its last cell */
  if (ripple) {
    const w = (now - ripple.t) / 34, o = SPOTS[ripple.i]; if (w > 40 || calm) ripple = null;
    else CELLS.forEach((c, i) => { if (gone[i]) return; const q = 1 - Math.abs(w - Math.hypot(c.x - o.x, (c.y - o.y) * .866) - 2) / 3.2; if (q > 0) { const p = spotPos(i); ART.hex(g, p.x, p.y, r, V.board); ART.cell(g, p.x, p.y - q * u * .5, r * (1 + q * .2), L.k[i], q * .55); } });
  }
  /* a cell just lifted out: it shrinks into the bee's arms, a ring opens, and its neighbours shiver */
  pops = pops.filter(p => now - p.t < 380 && !calm);
  for (const { i, t } of pops) {
    const q = (now - t) / 380, p = spotPos(i), k = L.k[i], w = Math.sin(q * 16) * (1 - q) * u * .13;
    for (const v of CELLS[i].in) if (!gone[v]) { const o = spotPos(v), a = Math.atan2(o.y - p.y, o.x - p.x); ART.hex(g, o.x, o.y, r * .97, V.board); ART.cell(g, o.x + Math.cos(a) * w, o.y + Math.sin(a) * w, r, L.k[v]); }
    if (q < .4) ART.cell(g, p.x, p.y - Math.sin(q / .4 * Math.PI) * u * .35, r * (q < .14 ? 1 + q * 1.6 : 1.22 - (q - .14) * 3), k);
    g.globalAlpha = 1 - q; ART.ring(g, p.x, p.y, r * (1 + q * 1.1), ART.pale(ART.face(k), .5), 1.7); g.globalAlpha = 1;
  }
  g.drawImage(rimc, 0, 0, W, H);
  /* the beam and its hooks */
  const sad = over?.kind === 'lose' && !calm ? now - over.at : 1e9, wob = sad < 900 ? Math.sin(sad / 38) * 7 * (1 - sad / 900) : 0, bw = Math.min(G.pw * .9, Math.max(G.pw * .7, hookGap() * hung.length + 20)), hs = hookSize();
  ART.box(g, W / 2 - bw / 2, G.bar + 5 * s, bw, 12 * s, 6 * s, V.boardlip); ART.box(g, W / 2 - bw / 2, G.bar, bw, 12 * s, 6 * s, V.board);
  /* leaves along the beam, clear of the hooks */
  for (let i = 0; i <= hung.length; i++) { const x = W / 2 + (i - hung.length / 2) * hookGap(), e = i === 0 ? 1 : i === hung.length ? -1 : 0, o = Math.max(W / 2 - bw / 2 + 8 * s, Math.min(W / 2 + bw / 2 - 8 * s, x)); for (const [d, a, l] of [[-5, -2.5, 15], [4, -.55, 17], [-1, 1.9 - e * .3, 13]]) ART.leaf(g, o + d * s, G.bar + (a > 0 ? 9 : 3) * s, l * s, a + (calm ? 0 : Math.sin(now / 900 + i + d) * .06), a > 0 ? LEAF2 : LEAF); }
  const swing = h => h?.land && !calm ? Math.sin((now - h.land) / 90) * Math.exp(-(now - h.land) / 380) : 0;
  hung.forEach((h, j) => { const p = hookPos(j), d = swing(h) * 3 * s; g.lineCap = 'round'; g.lineWidth = 5 * s; g.strokeStyle = V.boardlip; g.beginPath(); g.moveTo(p.x, G.bar + 9 * s); g.quadraticCurveTo(p.x, G.bar + 16 * s, p.x + d, p.y - 25 * hs); g.stroke(); if (!h || !h.in) ART.box(g, p.x - 25 * hs, p.y - 22 * hs, 50 * hs, 46 * hs, 19 * hs, V.slot); });
  hung.forEach((on, j) => {
    if (!on?.in) return; const p = hookPos(j), l = on.land ? (now - on.land) / 1000 : 9, f = on.fed ? (now - on.fed) / 160 : 9;
    ART.hive(g, p.x + wob, p.y, hs, on.k, on.cap - on.got, { turn: swing(on) * .1, squash: calm ? 0 : .28 * wobble(l) + (f < 1 ? .05 * Math.sin(f * Math.PI) : 0) });
    /* a hive with nothing in reach dozes on its hook */
    if (!on.todo.length && !bees.some(b => b.h === on)) for (const z of calm ? [.4] : [0, .5]) { const q = calm ? z : (now / 1700 + z) % 1; g.globalAlpha = Math.sin(q * Math.PI); ART.word(g, 'z', p.x + 25 * hs + q * 6, p.y - 20 * hs - q * 15 * s, (11 + q * 7) * s, V.ink); g.globalAlpha = 1; }
  });
  /* waiting hives: a grid of ROWS, faded behind the front one. The stack hops up one by one when its front hive goes; the last row grows in from the ones below. */
  const place = (i, j) => { const t = hopped[i] && !calm ? now - hopped[i] : 1e9, v = back(ramp(t, 40 + j * 65, 320 + j * 65), 2.2); return { x: stackPos(i).x + (!j && shake[0] === i && now - shake[1] < 320 ? Math.sin((now - shake[1]) / 22) * 5 : 0), y: rowPos(j) + (rowPos(j + 1) - rowPos(j)) * (1 - v), z: j === ROWS - 1 ? Math.max(0, v) : 1, v: ramp(t, 40, 400) }; };
  /* Every pair in the level keeps its own badge from start to end. */
  const pairs = L.pairs ??= [...new Set(L.cols.flat().map(o => o.l).filter(Boolean))], ends = {}; if (!pour) S.cols.forEach((c, i) => c.forEach((o, j) => { if (o.l) (ends[o.l] ??= []).push({ i, j, off: j >= ROWS, ...(j < ROWS ? place(i, j) : { x: stackPos(i).x, y: 0 }) }); }));
  const ties = Object.entries(ends).filter(e => e[1].length > 1 && !e[1].every(o => o.off)).map(([l, [a, b]]) => ({ a, b, n: pairs.indexOf(+l), lit: pulse[0] === +l && now - pulse[1] < 900 && (now - pulse[1]) % 300 < 170 }));
  S.cols.forEach((c, i) => {
    const more = c.length - ROWS; if (more > 0 && !pour) ART.word(g, '+' + more, stackPos(i).x, rowPos(ROWS - 1) + 39 * s, 15 * s, V.ink);
    for (let j = Math.min(ROWS, c.length) - 1; j >= 0; j--) {
      const p = place(i, j), z = pour ? back((pt - 300 - i * 70 - j * 55) / 260) : 1; if (z <= .02) continue;
      if (!j && glow === i) { const q = calm ? 0 : Math.sin(now / 180) * 2; g.beginPath(); g.roundRect(p.x - 35 * s - q, p.y - 36 * s - q, 70 * s + q * 2, 72 * s + q * 2, 22 * s); g.fillStyle = V.card; g.fill(); g.lineWidth = 4; g.strokeStyle = V.pick; g.stroke(); }
      /* a mystery hive reaching the front turns round once: night side away, colour side to you */
      const turn = !j && c[j].q && p.v < 1 && flips[i] === c[j].q ? p.v : 1;
      ART.hive(g, p.x, p.y, s * .92 * p.z * z, c[j].k, c[j].n, { wait: j > 0, hide: hidden(c[j], j) || turn < .5, thin: turn < 1 ? 1 - Math.max(.06, Math.abs(Math.cos(turn * Math.PI))) : 0 });
    }
  });
  links(ties);
  /* bees: outbound keeps one side of the trail, homebound the other */
  for (const b of bees) {
    const im = beesOf(b.k)[calm ? 0 : Math.floor(now / 45 + b.cell) % POSES], w = im.w, p = along(b.way, b.d), side = u * .42, turn = p.a + (b.home ? Math.PI : 0);
    g.save(); g.translate(p.x - Math.sin(turn) * side, p.y + Math.cos(turn) * side); g.rotate(turn);
    if (b.home) { ART.hex(g, w * .39, 0, u * .5, ART.lip(b.k)); ART.hex(g, w * .39, -u * .06, u * .45, ART.face(b.k)); }
    g.drawImage(im, -w / 2, -w / 2, w, w); g.restore();
  }
  for (const p of puffs) { g.globalAlpha = 1 - p.t; for (let i = 0; i < 6; i++) ART.hex(g, p.x + Math.cos(i * 1.05) * 40 * p.t * (p.s || 1), p.y + Math.sin(i * 1.05) * 40 * p.t * (p.s || 1), 6 * (p.s ? .5 : 1), ART.face(p.k)); g.globalAlpha = 1; }
  if (over?.kind === 'win' && !calm) cheer(Math.max(0, now - over.at));
  /* a tapped hive jumps to its hook */
  hung.forEach((h, j) => {
    if (!h || h.in) return; const a = stackPos(h.col), b = hookPos(j), at = v => { const q = smooth(ramp(v, .14, 1)); return [a.x + (b.x - a.x) * q, a.y + (b.y - a.y) * q - Math.sin(q * Math.PI) * 58 * s]; }, v = h.fly, up = ramp(v, .14, 1);
    if (!calm) for (let i = 1; i < 5; i++) { const [x, y] = at(v - i * .09); g.globalAlpha = up && .6 - i * .12; ART.oval(g, x, y, (20 - i * 3) * s, (20 - i * 3) * s, V.card); } g.globalAlpha = 1;
    const [x, y] = at(v); ART.hive(g, x, y, s * .92 + (hs - s * .92) * up, h.k, h.cap, { turn: .22 * Math.sin(up * Math.PI) * Math.sign(b.x - a.x || 1), squash: up ? -.1 * Math.sin(up * Math.PI) : .22 * Math.sin(v / .14 * Math.PI / 2) });
  });
  /* a full hive gets its tick, opens its wings and flies off */
  offs = offs.filter(o => now - o.t < 950 && !calm);
  for (const o of offs) {
    const t = now - o.t, p = hookPos(Math.min(o.j, hung.length - 1)), up = ramp(t, 260, 950), y = p.y - up * up * (p.y + 70), x = p.x + Math.sin(up * 7) * 13 * s;
    for (const [c, n, d] of [[ART.face(o.k), 10, 56], [V.card, 7, 38]]) { const q = ramp(t, 240, 800); if (q > 0 && q < 1) for (let i = 0; i < n; i++) { const a = i * 6.283 / n + d, e = d * s * (1 - (1 - q) ** 3) * (.8 + i % 3 * .1); g.globalAlpha = 1 - q * q; ART.hex(g, p.x + Math.cos(a) * e, p.y + Math.sin(a) * e + q * q * 14, 4.500 * s * (1 - q * .5), c); } g.globalAlpha = 1; }
    ART.wings(g, x, y, hs, back(ramp(t, 90, 280)), Math.sin(now / 17)); ART.hive(g, x, y, hs, o.k, '✓', { squash: up ? -.08 : .14 * Math.sin(ramp(t, 120, 260) * Math.PI) });
  }
  if (over && !calm) { const t = Math.max(0, now - over.at); if (over.kind === 'lose') sulk(t, over.heart); else if ($('win').open && !$('prize').open) shower(now - over.shown); }
  if ($('prize').open && !calm) shower(now - shown4, 'fx2');
}

/* Tap the picture to count a colour: how many cells are left, and how many a bee could reach now (ringed). */
let look4 = { k: -1, till: 0 };
/* A hole a power-up made inside the picture is not a way in until bees have dug through to it. */
let inside = new Set();
function dig() { const seen = new Set(), line = CELLS.flatMap((c, i) => c.edge && gone[i] ? [i] : []); for (const i of line) if (!seen.has(i)) { seen.add(i); for (const v of CELLS[i].in) if (gone[v]) line.push(v); } inside = seen; }
const reached = i => CELLS[i].edge || CELLS[i].in.some(v => inside.has(v));
cv.addEventListener('pointerdown', e => {
  if (over) return; const [x, y] = local(e);
  if (armed === 'clear') { const j = hung.findIndex((h, j) => { const p = hookPos(j); return h && Math.hypot(p.x - x, p.y - y) < 32 * hookSize() + 8; }); if (j >= 0) return clearOut(hung[j].k); }
  let hit = -1, best = G.u * .8;
  CELLS.forEach((_, i) => { const p = spotPos(i), d = Math.hypot(p.x - x, p.y - y); if (d < best) { best = d; hit = i; } });
  if (armed === 'clear') { if (hit >= 0 && !gone[hit]) return clearOut(L.k[hit]); armed = ''; refresh(); return say('Put away'); }
  if (hit < 0 || gone[hit] || L.k[hit] < 0 || look4.k === L.k[hit] && performance.now() < look4.till) { look4 = { k: -1, till: 0 }; return; }
  dig(); const k = L.k[hit], all = CELLS.map((_, i) => i).filter(i => L.k[i] === k && !gone[i]);
  look4 = { k, till: performance.now() + 5000 }; say(`${NAMES[KEYS[k]]}: ${all.length} left, ${all.filter(reached).length} within reach now`);
});
function frame(now) { requestAnimationFrame(frame); const dt = Math.min(50, now - last) * (rush() ? RUSH : sv.fastOn ? FAST : 1); last = now; step(now, dt); draw(now); }

/* Panels */
/* A small copy of a picture on its plate. */
const wide = () => NC - .5, tall = () => (NR - 1) * .866 + .5;
function mini(c, k, F = 0, hue = v => ART.face(v)) {
  const x = c.getContext('2d'), u = (c.width - 2 * F) / wide(), at = [F, F, u * wide(), u * tall(), F || c.width * .05]; x.save(); x.beginPath(); hole(x, ...at); x.clip(); x.fillStyle = V.board; x.fillRect(0, 0, c.width, c.height);
  CELLS.forEach((v, i) => { const X = c.width / 2 + (v.x - MX) * u, Y = F + u * (tall() / 2 + (v.y - MY) * .866), f = hue(k[i]); if (F) ART.cell(x, X, Y, u * .577, k[i]); else if (f) ART.hex(x, X, Y, u * .6, f); }); x.restore(); if (F) rim(x, ...at);
}
function lost() {
  rest(); const free = replayed(), out = !free && !sv.lives;
  $('lp').textContent = sv.endless ? 'Unlimited lives are on, so it cost nothing.' : free ? 'This is a replay, so it cost no life.' : out ? `That was your last life. The next one arrives in ${wait()}, or win a finished picture again to earn one.` : `That cost a life. You have ${sv.lives} left.`;
  $('lundo').disabled = $('lagain').disabled = out; $('lalbum').hidden = !out || !sv.done.length;
}
const CHIP = { fast: ['#f5141d', 'bolt'], swap: ['#0a4bff', 'swap l'], hook: ['#ff7f00', 'hook l'], clear: ['#a23bff', 'clear'], bonus: ['#ff7f00', 'coin'], life: ['#f5141d', 'heart'], streak: ['#008f35'] };
const POINTS = 'M12 3.200l2.700 5.500 6 .9-4.300 4.200 1 6L12 17l-5.400 2.800 1-6L3.300 9.600l6-.9z';
const starSvg = (i, on) => `<svg viewBox="0 0 24 24" stroke-linejoin="round"><path class="off" stroke-width="3" d="${POINTS}"/>${on ? `<g class="on" style="--i:${i}"><path d="${POINTS}" transform="translate(0 1.400)" fill="#a85000" stroke="#a85000" stroke-width="4"/><path d="${POINTS}" fill="#ffffff" stroke="#ffffff" stroke-width="4"/><path d="${POINTS}" fill="#ffd400" stroke="#ffd400" stroke-width="1.200"/></g>` : ''}</svg>`;
/* The coins count up once the stars have landed. */
function total(n) { const put = v => { $('pn').textContent = '+' + Math.round(v).toLocaleString('en-US'); }; if (calm || !n) return put(n); put(0); const e = over, t0 = performance.now() + 1350, go = () => { if (over !== e) return; const q = ART.ramp(performance.now(), t0, t0 + 650); put(n * ART.smooth(q)); if (q < 1) requestAnimationFrame(go); }; go(); }
/* The framed picture takes whatever height the stars, rewards and button leave. */
function fit() { const s = document.querySelector('.sheet'), box = $('win').clientHeight * .955; if (!box) return; for (let w = 330; w >= 90; w -= 10) { s.style.setProperty('--fit', w + 'px'); const a = s.firstElementChild, b = s.lastElementChild; if (b.offsetTop + b.offsetHeight - a.offsetTop + 8 <= box) return; } }
addEventListener('resize', () => { if ($('win').open) fit(); });
/* Coins for a first win: by how hard the level is, and 5 a star. A replay pays a little, so nobody is ever stuck without any. */
const PAY = [20, 30, 50], AGAIN = 5;
function won() {
  check();
  if (S.left) return;
  /* Three stars for no wasted taps, two for up to four. A hint caps it at two. */
  const owed = new Set(TROPHY.due(sv)), before = sv.stars[L.n] || 0, again = replayed(), par = parOf(L), stars = Math.min(sv.help ? 2 : 3, sv.used <= par ? 3 : sv.used <= par + 4 ? 2 : 1), got = [], took = sv.used;
  if (!again) { sv.done.push(L.n); sv.streak++; sv.best = Math.max(sv.best || 0, sv.streak); } sv.wins++;
  const gain = again ? AGAIN : PAY[L.band] + 5 * stars, bonus = !again && sv.streak % 10 === 0 ? 100 : 0;
  sv.at_[L.n] = sv.now; sv.stars[L.n] = Math.max(stars, sv.stars[L.n] || 0); pay(gain + bonus);
  if (!again && stars === 3) { sv.fast++; got.push(['fast', 'Fast flight']); }
  if (bonus) { sv.items.clear++; got.push(['clear', 'Clear colour'], ['bonus', '100 coin bonus']); }
  else if (!again && sv.streak % 3 === 0) { const k = sv.streak % 2 ? 'swap' : 'hook'; sv.items[k]++; got.push([k, KIT[k].name]); }
  if (sv.wins % 3 === 0 && sv.lives < MAX) { sv.lives++; got.push(['life', 'Extra life']); }
  /* Trophies this win earned are paid now and shown after the picture lands. Older ones wait on the trophies page. */
  const zs = award(TROPHY.due(sv).filter(k => !owed.has(k)));
  sv.n = nextUp(); sv.moves = []; sv.used = 0; sv.fastOn = sv.help = false; save(); $('ls').textContent = hearts();
  mini($('winpic'), L.k, 34); $('wt').textContent = L.name; $('stars').innerHTML = [0, 1, 2].map(i => starSvg(i, i < stars)).join(''); $('stars').setAttribute('aria-label', stars + ' of 3 stars');
  if (!calm) for (let i = 0; i < stars; i++) setTimeout(() => tone([659, 784, 1046][i], .08), 700 + i * 280);
  $('wp').textContent = `${took} moves, ${took <= par ? 'the fewest possible' : 'fewest possible ' + par}`;
  if (!again) got.push(['streak', 'Win streak', sv.streak]);
  $('wg').innerHTML = chips(got);
  total(gain + bonus); $('win').showModal(); pageOf(L.n, !again ? 'new' : stars > before ? 'more' : '', zs); fit();
}
/* Trophies. trophies.js decides what is earned; this draws it, pays it and makes a moment of it. */
const CUPS = { silver: ['#c9d2df', '#8593a8', '#eef2f7'], gold: ['#ffd400', '#c98200', '#fff3b0'], none: ['var(--slot)', 'var(--slot)', 'var(--slot)'] };
/* A cup with a six-sided plate. mark: what the plate says. ring: the plate's colour. */
function cup(kind, mark = '', ring = '#ff7f00', won) {
  const [f, d, l] = CUPS[kind], off = kind === 'none', body = 'M15 9h34v15c0 11-7 18-17 18s-17-7-17-18z', side = 'M15 14H8c0 10 3 16 10 17M49 14h7c0 10-3 16-10 17';
  const one = (c, y) => `<g transform="translate(0 ${y})" fill="${c}"><path d="${side}" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="${body}"/><path d="M28 40h8v9h-8z"/><rect x="19" y="47" width="26" height="9" rx="4"/></g>`;
  return `<svg class="cup${won ? ' won' : ''}" viewBox="0 0 64 64" aria-hidden="true">${one(d, 4)}${one(f, 0)}<rect x="18" y="12" width="28" height="4" rx="2" fill="${l}"/><path d="M32 14l9 5.200v10.400l-9 5.200-9-5.200V19.200z" fill="${off ? 'var(--card)' : ring}"/><text x="32" y="29" text-anchor="middle" font-size="13" font-weight="700" fill="${off ? 'var(--sub)' : '#fff'}">${mark}</text></svg>`;
}
/* A medal: a comb cell on a ribbon. */
function medal(c, n, on = true) { const f = on ? '#ffd400' : 'var(--slot)', d = on ? '#c98200' : 'var(--slot)', r = on ? c : 'var(--slot)', h = y => `M32 ${19 + y}l18 10.400v20.800L32 ${60.6 + y} 14 ${50.2 + y}V${29.4 + y}z`; return `<svg class="cup" viewBox="8 1 48 66" aria-hidden="true"><path d="M20 3h24v24l-12 8-12-8z" fill="${r}"/><path d="${h(4)}" fill="${d}"/><path d="${h(0)}" fill="${f}"/><path d="M32 25.500l12.500 7.200v14.400L32 54.300l-12.500-7.200V32.700z" fill="${on ? '#fff3b0' : 'var(--card)'}"/><text x="32" y="${n > 99 ? 45 : 46}" text-anchor="middle" font-size="${n > 99 ? 14 : 18}" font-weight="700" fill="${on ? '#5c3300' : 'var(--sub)'}">${n}</text></svg>`; }
const emblem = z => z.t === 'm' ? medal(z.m.c, z.m.at[z.i]) : cup(z.t === 'p' ? 'silver' : 'gold', z.t === 'b' ? '★' : z.i + 1, z.b.c, true);
/* A picture not found yet shows only its ink, like a page waiting to be coloured. */
function ghost(c, n) { mini(c, paint(n), 0, v => v === BLACK || v === KEYS.indexOf('navy') ? V.slot : ''); }
function slotFor(n, i, tag = 'span') { const e = document.createElement(tag), c = document.createElement('canvas'), got = sv.done.includes(n); c.width = 200; c.height = 174; e.className = 'slot' + (got ? ' s' + (sv.stars[n] || 1) : ''); e.style.setProperty('--i', i); e.append(c); if (got) mini(c, paint(n)); else { ghost(c, n); e.insertAdjacentHTML('beforeend', `<span class="q">${n}</span>`); } return e; }
const back4 = () => grid(sizeOf(L.n, L.base));
let paying = 0, queue = [], goOn = false, opened = '', shown4 = 0;
/* Pays every key at once, so closing the game in the middle of the fun loses nothing. */
function award(keys) { sv.won ??= {}; const out = keys.map(k => TROPHY.prize(k)); for (const z of out) { sv.won[z.key] = 1; pay(z.coins); for (const k of z.items) give(k); } return out; }
const gifts = zs => { const n = {}; let c = 0; for (const z of zs) { c += z.coins; for (const k of z.items) n[k] = (n[k] || 0) + 1; } return [['bonus', c + ' coins'], ...Object.entries(n).map(([k, v]) => [k, KIT[k].name + (v > 1 ? ' ×' + v : '')])]; };
const chips = got => got.map(([k, t, n], i) => `<span class="chip" style="--i:${i}"><span class="disc" style="background:${CHIP[k][0]}">${n ?? pic(CHIP[k][1])}</span>${t}</span>`).join('');
/* The panel for one prize, or for several earned before there were trophies. */
function show(zs) {
  const z = zs[0], many = zs.length > 1; document.querySelector('#prize .bigcup').innerHTML = emblem(many ? zs.find(v => v.t !== 'm') || z : z);
  $('zt').textContent = many ? zs.length + ' trophies' : z.title; $('zp').textContent = many ? 'You had already earned these.' : z.sub; $('zs').innerHTML = ''; $('zs').className = many ? 'manycups' : 'slots' + (z.b?.pages[z.i]?.length > 4 ? ' five' : '');
  if (many) zs.slice(0, 18).forEach((v, i) => { $('zs').insertAdjacentHTML('beforeend', emblem(v)); $('zs').lastElementChild.style.setProperty('--i', i); }); else if (z.b && z.t !== 'b') { z.b.pages[z.i].forEach((n, i) => $('zs').append(slotFor(n, i))); back4(); }
  paying = owed(zs); $('got').innerHTML = chips(gifts(zs)); purse4(Math.max(0, sv.coins - owed(queue) - paying)); $('prize').showModal(); shown4 = performance.now(); refresh();
  petals = Array.from({ length: 34 }, () => ({ x: Math.random(), wait: Math.random() * 2200, r: 6 + Math.random() * 7, sway: Math.random() * 7, c: ['#ff33a6', '#ffffff', '#a23bff', '#f5141d'][Math.random() * 4 | 0] }));
  [523, 659, 784, 1046, 1318].forEach((n, i) => setTimeout(() => tone(n, .08), 120 + i * 110));
}
/* Every button gives under the finger and springs back. A greyed one shakes its head. A button that its own tap takes away pops where it stood. */
const face = b => b.closest('footer') ? b.querySelector('b') : b, give4 = f => Math.min(.12, 14 / Math.max(1, f.offsetWidth)), SOFT = 'cubic-bezier(.3,.7,.4,1)';
let held = null;
const spring = f => { const d = give4(f); f.animate({ scale: [1 - d, 1 + d * .75, 1 - d * .3, 1], offset: [0, .38, .7, 1], easing: SOFT }, 400); };
const letGo = () => { if (held) { held.a.cancel(); spring(held.f); held = null; } };
const within = (e, b) => { const r = b.getBoundingClientRect(); return r.width && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; };
addEventListener('touchstart', () => {}, { passive: true }); /* without this an iPhone never shows a button as pressed */
if (!calm) {
  addEventListener('pointerdown', e => {
    const t = e.target instanceof Element ? e.target : null, b = t?.closest('button'); letGo(); if (!t || t.closest('#taps')) return;
    if (b) { const f = face(b); held = { f, a: f.animate({ scale: 1 - give4(f) }, { duration: 60, fill: 'forwards', easing: 'ease-out' }) }; return; }
    const no = [...t.querySelectorAll('button:disabled')].find(b => !b.closest('#taps') && within(e, b)); if (no) { face(no).animate({ translate: [0, '-6px', '6px', '-4px', '3px', 0] }, 300); tone(196, .04); }
  }, true);
  for (const k of ["pointerup", "pointercancel"]) addEventListener(k, letGo, true); addEventListener("blur", letGo);
  addEventListener('click', e => {
    const b = e.target instanceof Element && e.target.closest('button'); if (!b || b.closest('#taps') || root.dataset.turn) return; if (!e.detail) spring(face(b));
    const r = b.getBoundingClientRect(), up = b.parentElement, i = [...up.children].indexOf(b), c = b.closest('footer') || b.querySelector('canvas') ? null : b.cloneNode(true), css = getComputedStyle(b);
    if (c) { c.disabled = true; for (const k of ['color', 'background', 'borderRadius', 'boxShadow', 'font', 'display', 'padding', 'gap', 'alignItems', 'justifyContent', 'placeItems', 'gridTemplateColumns', 'textAlign']) c.style[k] = css[k]; Object.assign(c.style, { position: 'fixed', left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', right: 'auto', bottom: 'auto', margin: 0, border: 0, minHeight: 0, maxWidth: 'none', opacity: 1, pointerEvents: 'none', overflow: 'visible', animation: 'none', boxSizing: 'border-box' }); }
    setTimeout(() => {
      if (b.isConnected && b.getClientRects().length) return; const next = up.isConnected && up.getClientRects().length && up.children[i]; if (next?.tagName === 'BUTTON') return spring(next); /* the panel was drawn again: the new button carries on */
      if (!c || !c.showPopover) return; c.removeAttribute('id'); c.popover = 'manual'; c.setAttribute('aria-hidden', 'true'); document.body.append(c); c.showPopover(); const end = () => c.remove(), a = c.animate({ scale: [1 - give4(b) || .95, 1.1], opacity: [1, 0] }, { duration: 230, easing: 'ease-out', fill: 'forwards' }); a.onfinish = end; a.oncancel = end;
    });
  }, true);
}
/* Collect: the coins jump out of their chip and into the purse, which counts up. A second tap skips to the end. */
let leaving = null;
const owed = zs => zs.reduce((n, z) => n + z.coins, 0);
function purse4(n) { $('zpurse').lastElementChild.textContent = n; }
function collect() {
  if (leaving) return leaving(); const all = sv.coins - queue.reduce((n, z) => n + z.coins, 0), from = Math.max(0, all - paying); if (calm) { purse4(all); return done4(); }
  const box = $('prize'), at = e => { let x = e.offsetWidth / 2, y = e.offsetHeight / 2; for (; e && e !== box; e = e.offsetParent) { x += e.offsetLeft; y += e.offsetTop; } return [x, y]; }, chips = [...$('got').children], bits = [], waits = [], late = (f, t) => waits.push(setTimeout(f, t));
  const [mid, zy] = at($('zpurse')), zx = mid - $('zpurse').offsetWidth / 2 + 22, n = Math.min(12, 6 + paying / 40 | 0); let home = 0;
  leaving = () => { leaving = null; waits.forEach(clearTimeout); bits.forEach(b => b.remove()); purse4(all); done4(); };
  const toss = (html, cls, [x, y], wait, land) => { const e = document.createElement('span'), a = Math.random() * 6.3, d = 34 + Math.random() * 46; e.className = 'toss ' + cls; e.innerHTML = html; box.append(e); bits.push(e); const go = (px, py, s) => `translate(${px}px,${py}px) translate(-50%,-50%) scale(${s})`;
    e.animate([{ transform: go(x, y, .3), opacity: 0 }, { transform: go(x, y, .5), opacity: 1, offset: .02 }, { transform: go(x + Math.cos(a) * d, y + Math.sin(a) * d * .8, 1.15), offset: .36, easing: 'ease-in' }, { transform: go(zx, zy, .75), opacity: 1, offset: .97 }, { transform: go(zx, zy, .4), opacity: 0 }], { duration: 620, delay: wait, fill: 'both', easing: 'ease-out' }); late(land, wait + 600); };
  document.querySelector('#prize .bigcup').animate({ translate: [0, '0 -16px', 0], rotate: ['0deg', '-5deg', '4deg', '0deg'] }, { duration: 460, easing: SOFT }); chips.forEach((c, i) => c.animate({ scale: [1, 1.12, 0] }, { duration: 260, delay: i * 70, fill: 'forwards', easing: 'ease-in' }));
  if (paying) for (let i = 0; i < n; i++) toss(pic('coin'), '', at(chips[0]), i * 42, () => { home++; purse4(Math.round(from + paying * home / n)); bump($('zpurse')); tone(880 + home * 60, .045); });
  chips.slice(paying ? 1 : 0).forEach((c, i) => toss(c.querySelector('.disc').outerHTML, 'tool', at(c), 90 + i * 90, () => bump($('zpurse'))));
  late(() => leaving?.(), 620 + n * 42 + 260);
}
function done4() { $('prize').close(); if (queue.length) return show([queue.shift()]); if (goOn) { goOn = false; $('next').click(); } else if ($('troph').open) shelf(opened); }
/* The win screen: the page this picture belongs to. The picture flies off its frame into its place, then the count goes up. better: it was new, or got more stars. */
function pageOf(n, better, zs) {
  const w = TROPHY.PLACE[n], e = $('wset'); queue = zs; goOn = false; e.hidden = !w; if (!w) return; const p = TROPHY.page(sv, w.b, w.i), miss = p.of.length - p.got.length, moving = better && !calm;
  const head = c => `<span>${w.b.name}</span><span>${c} of ${p.of.length}</span>` + cup(p.full && !moving ? p.gold ? 'gold' : 'silver' : 'none', w.i + 1, w.b.c), hint = () => p.gold ? 'Gold cup. Three stars on every one' : p.full ? 'Page complete! 3 stars on each for gold' : miss === 1 ? 'One more picture for a cup' : miss + ' more pictures for a cup';
  const isNew = better === 'new'; e.className = 'sets'; e.innerHTML = `<span class="top">${head(p.got.length - (moving && isNew ? 1 : 0))}</span><span class="slots${p.of.length > 4 ? ' five' : ''}"></span><span class="hint" style="display:block">${moving ? '&nbsp;' : hint()}</span>`; e.setAttribute('aria-label', `${w.b.name}, page ${w.i + 1}: ${p.got.length} of ${p.of.length} pictures. Open trophies`);
  p.of.forEach((m, i) => e.children[1].append(slotFor(m, i))); back4(); const at = e.children[1].children[p.of.indexOf(n)], pop = () => { if (queue.length && $('win').open && !$('prize').open && !$('troph').open) show([queue.shift()]); };
  if (!moving) { if (zs.length) setTimeout(pop, calm ? 900 : 2400); return; }
  const mine = over, was = at.querySelector('canvas'); at.classList.remove('s1', 's2', 's3'); if (isNew) was.style.visibility = 'hidden';
  const land = () => { if (over !== mine) return; document.getElementById('flyer')?.remove(); was.style.visibility = ''; at.classList.add('s' + (sv.stars[n] || 1), 'in'); tone(880, .07); setTimeout(() => tone(1318, .08), 80); e.children[0].innerHTML = `<span>${w.b.name}</span><span>${p.got.length} of ${p.of.length}</span>` + cup(p.full ? p.gold ? 'gold' : 'silver' : 'none', w.i + 1, w.b.c, p.full); bump(e.children[0].children[1]); e.children[2].textContent = hint(); if (p.full) setTimeout(() => { if (over === mine) e.classList.add('full'); }, 450); setTimeout(() => { if (over === mine) pop(); }, p.full ? 1700 : 1100); };
  setTimeout(() => {
    if (over !== mine || !$('win').open) return; if (root.dataset.turn) return land();
    const c = document.createElement('canvas'), a = $('winpic').getBoundingClientRect(), z = was.getBoundingClientRect(); c.id = 'flyer'; c.width = 360; c.height = 312; mini(c, paint(n)); back4(); c.style.width = a.width + 'px'; $('win').append(c);
    const q = z.width / a.width, up = Math.min(a.top, z.top) - 30, fly = c.animate([{ transform: `translate(${a.left}px,${a.top}px) scale(1)`, easing: 'ease-out' }, { transform: `translate(${a.left + a.width * .1}px,${up}px) scale(.8) rotate(4deg)`, offset: .35, easing: 'ease-in' }, { transform: `translate(${z.left}px,${z.top}px) scale(${q})` }], { duration: 720, fill: 'forwards' }); tone(520, .08); fly.onfinish = land; fly.oncancel = land;
  }, 1900);
}
/* The trophies page: every book, or one of them opened. */
const jobs = []; function later4(f) { jobs.push(f); if (jobs.length === 1) requestAnimationFrame(function go() { const t = performance.now(); while (jobs.length && performance.now() - t < 9) { jobs[0](); jobs.shift(); } back4(); if (jobs.length) requestAnimationFrame(go); }); }
const bar4 = (v, all, c) => `<div class="pbar"><i style="width:${v ? Math.max(5, 100 * v / all) : 0}%;--c:${c}"></i></div>`;
function shelf(id = '') {
  opened = id; const t = $('tp'), b = BOOKS.find(v => v.id === id); jobs.length = 0; t.innerHTML = `<div class="head"><button class="rd" id="tback" aria-label="${b ? 'All books' : 'Close trophies'}"><svg class="i l" aria-hidden="true"><use href="#i-${b ? 'prev' : 'close'}"/></svg></button><h2 tabindex="-1" autofocus>${b ? b.name : 'Trophies'}</h2></div>`;
  $('tback').onclick = () => b ? shelf() : $('troph').close();
  if (!b) {
    const all = BOOKS.map(v => TROPHY.book(sv, v)), sum = k => all.reduce((a, v) => a + v[k], 0), found = TROPHY.found(sv).length, due = TROPHY.due(sv);
    t.insertAdjacentHTML('beforeend', `<div class="sum"><span><b>${found}</b>of ${TROPHY.ALL} pictures</span><span><b>${sum('cups')}</b>of ${BOOKS.reduce((a, v) => a + v.pages.length, 0)} cups</span><span><b>${sum('gold')}</b>gold</span>${bar4(found, TROPHY.ALL, '#12cf5a')}</div>`);
    if (due.length) { const g = document.createElement('button'); g.className = 'go'; g.textContent = due.length > 1 ? `Collect ${due.length} trophies` : 'Collect your trophy'; g.onclick = () => { const zs = award(due); save(); show(zs); }; t.append(g); }
    t.insertAdjacentHTML('beforeend', '<h3>Medals</h3><div class="medals">' + TROPHY.MEDALS.map(m => { const s = TROPHY.step(m, sv); return `<div class="m">${medal(m.c, s.s ? m.at[s.s - 1] : m.at[0], s.s > 0)}<span><b>${m.name}</b>${s.next ? `${s.v} of ${s.next} ${m.what}` : `${s.v} ${m.what}. Done`}</span>${bar4(s.v - s.from, (s.next ?? s.v + 1) - s.from, m.c)}</div>`; }).join('') + '</div><h3>Books</h3>');
    BOOKS.forEach((v, i) => { const s = all[i], e = document.createElement('button'); e.className = 'bk'; e.innerHTML = cup(s.full ? 'gold' : s.cups ? 'silver' : 'none', s.full ? '★' : s.cups || '', v.c) + `<span>${v.name}</span><span class="n">${s.got} of ${s.all}</span>${bar4(s.got, s.all, v.c)}`; e.setAttribute('aria-label', `${v.name}: ${s.got} of ${s.all} pictures, ${s.cups} cups`); e.onclick = () => shelf(v.id); t.append(e); });
  } else {
    const s = TROPHY.book(sv, b); t.insertAdjacentHTML('beforeend', `<div class="sum"><span><b>${s.got}</b>of ${s.all} pictures</span><span><b>${s.cups}</b>of ${b.pages.length} cups</span><span><b>${s.gold}</b>gold</span>${bar4(s.got, s.all, b.c)}</div>`);
    if (s.next) { const g = document.createElement('button'); g.className = 'go'; g.style.marginBottom = '18px'; g.textContent = sv.book === b.id ? 'Keep filling this book' : 'Fill this book next'; g.onclick = () => { if (!alive(s.next)) return; sv.book = b.id; start(s.next); }; t.append(g); }
    b.pages.forEach((of, i) => { const p = TROPHY.page(sv, b, i), e = document.createElement('div'); e.className = 'pg'; e.innerHTML = `<div class="top"><span>Page ${i + 1}</span><span>${p.got.length} of ${of.length}</span>${cup(p.full ? p.gold ? 'gold' : 'silver' : 'none', i + 1, b.c)}</div><div class="slots${of.length > 4 ? ' five' : ''}"></div>`; t.append(e);
      of.forEach((n, j) => { const got = sv.done.includes(n), q = document.createElement('button'); q.className = 'slot'; q.style.aspectRatio = '1/1'; q.setAttribute('aria-label', got ? `${L4(n)}, ${sv.stars[n] || 1} stars` : `Level ${n}, not found yet. Play it`); q.onclick = () => got ? view(n) : alive(n) && start(n); e.lastElementChild.append(q); later4(() => { const r = slotFor(n, j, 'button'); q.className = r.className; q.style.aspectRatio = ''; q.replaceChildren(...r.childNodes); }); }); });
  }
  if (!$('troph').open) $('troph').showModal(); $('troph').scrollTop = 0;
}
const L4 = n => artOf(n)?.name || 'Level ' + n;
/* A level not finished before needs a life. */
function alive(n) { rest(); if (sv.lives || sv.done.includes(n)) return true; const h = document.querySelector('#tp .head h2'); h.textContent = `Next life in ${wait()}`; return false; }
/* One picture, large. */
function view(n) { mini($('vpic'), paint(n), 34); back4(); $('vt').textContent = L4(n); const s = sv.stars[n] || 1; document.querySelector('#view .st').innerHTML = [1, 2, 3].map(i => pic('star').replace('class="i ', `class="i ${i > s ? 'no ' : ''}`)).join(''); $('vplay').textContent = s < 3 ? 'Play for three stars' : 'Play again'; $('vplay').onclick = () => start(n); $('view').showModal(); }
function nextUp() {
  if (sv.mix) { const left = Array.from({ length: LAST }, (_, i) => i + 1).filter(n => n !== L.n && !sv.done.includes(n)); if (left.length) return left[Math.random() * left.length | 0]; }
  /* Filling one book: its next picture, until there are none. */
  if (sv.book) { const b = BOOKS.find(v => v.id === sv.book), n = b && b.pages.flat().find(v => v !== L.n && !sv.done.includes(v)); if (n) return n; sv.book = ''; }
  let n = L.n + 1; while (sv.done.includes(n)) n++; if (n > LAST) { const m = Array.from({ length: LAST }, (_, i) => i + 1).find(v => v !== L.n && !sv.done.includes(v)); if (m) return m; } return n;
}
const SWATCH = { honey: ['#fff1cf', '#efc878'], orchard: ['#ffdcc0', '#f5a66f'], dusk: ['#dcefff', '#8cc0ea'] };
function menu() {
  rest(); $('looks').innerHTML = '';
  for (const k in LOOKS) { const b = document.createElement('button'); b.innerHTML = `<i style="background:${SWATCH[k][0]};border-color:${SWATCH[k][1]}"></i>${LOOKS[k]}`; b.setAttribute('aria-pressed', sv.look === k); b.onclick = () => { sv.look = k; look(); save(); menu(); }; $('looks').append(b); }
  $('snd').textContent = 'Sound ' + (sv.snd ? 'on' : 'off'); $('endless').textContent = 'Unlimited lives ' + (sv.endless ? 'on' : 'off'); $('endless').setAttribute('aria-pressed', sv.endless);
  $('bases').innerHTML = ''; BASES.forEach((v, i) => { const b = document.createElement('button'); b.textContent = v.name; b.setAttribute('aria-pressed', sv.base === i); b.onclick = () => { sv.base = i; if (sv.moves.length || over) save(); else start(L.n); menu(); }; $('bases').append(b); });
  $('later').textContent = sv.base === sv.now ? '' : `This level stays ${BASES[sv.now].name}. Restart it, or go on to the next, to change.`;
  $('tally').innerHTML = [[sv.coins.toLocaleString('en-US'), 'coins'], [sv.streak, 'win streak'], sv.lives < MAX ? [3 - sv.wins % 3, sv.wins % 3 === 2 ? 'win to a life' : 'wins to a life'] : [sv.done.length, 'finished']].map(([a, b]) => `<span><b>${a}</b>${b}</span>`).join('');
  $('mix').textContent = 'Next: ' + (sv.book ? BOOKS.find(v => v.id === sv.book).name : sv.mix ? 'random' : 'in order'); $('num').value = L.n;
  $('skip').textContent = sv.mix ? 'Skip to another' : 'Skip this level'; $('skip').disabled = !sv.lives;
  { const n = TROPHY.due(sv).length; $('trophies').innerHTML = cup('gold', '', '#ff7f00') + 'Trophies' + (n ? `<span class="dot">${n}</span>` : ''); $('trophies').setAttribute('aria-label', n ? `Trophies, ${n} to collect` : 'Trophies'); }
  if (!$('opts').open) $('opts').showModal();
}
function look() {
  document.documentElement.dataset.look = sv.look; const css = getComputedStyle(document.documentElement); for (const k of ['bg', 'tray', 'card', 'ink', 'slot', 'board', 'boardlip', 'frame', 'framelit', 'frameline', 'trayveil', 'pick', 'edge']) V[k] = css.getPropertyValue('--' + k).trim();
  document.querySelector('meta[name=theme-color]').content = V.bg; ART.dye(COL, ['white', 'cyan', 'gold', 'peach', 'lemon', 'lime', 'mint', 'sky', 'lilac', 'pink', 'silver'], V.tray); swarm = {}; dirty = true;
}

$('undo').onclick = undo; $('again').onclick = $('lagain').onclick = () => start(L.n);
$('lundo').onclick = () => { $('lose').close(); undo(); }; $('lalbum').onclick = () => shelf();
$('lose').addEventListener('cancel', e => { e.preventDefault(); if (!$('lundo').disabled) $('lundo').click(); });
$('opts').addEventListener('close', () => { if (over?.done && S.left && !$('lose').open) { lost(); $('lose').showModal(); } });
$('win').addEventListener('cancel', e => { e.preventDefault(); $('next').click(); });
$('next').onclick = () => { if (queue.length) { goOn = true; return show([queue.shift()]); } start(sv.n === L.n ? nextUp() : sv.n); };
$('zgo').onclick = collect; $('prize').addEventListener('cancel', e => { e.preventDefault(); collect(); }); $('trophies').onclick = () => shelf(); $('wset').onclick = () => shelf(TROPHY.PLACE[L.n]?.b.id); $('vshut').onclick = () => $('view').close();
$('skip').onclick = () => { rest(); if (sv.lives) start(nextUp()); };
$('jump').onsubmit = e => {
  e.preventDefault(); rest(); const n = Math.min(9999, Math.max(1, Math.round(+$('num').value) || 1));
  if (!sv.lives && !sv.done.includes(n)) return $('later').textContent = `No lives left. The next one arrives in ${wait()}, or play a finished picture to earn one.`;
  start(n);
};
$('mix').onclick = () => { if (sv.book) sv.book = ''; else sv.mix = !sv.mix; save(); menu(); };
$('menu').onclick = menu; $('shut').onclick = $('x').onclick = () => $('opts').close();
$('snd').onclick = () => { sv.snd = !sv.snd; save(); menu(); }; $('endless').onclick = () => { sv.endless = !sv.endless; refresh(); save(); menu(); };
for (const k in KIT) $('k-' + k).onclick = () => useItem(k); $('purse').onclick = () => { if (!over) shop(false); }; $('bshut').onclick = () => $('bag').close(); $('ox').onclick = () => $('one').close(); $('oall').onclick = () => { $('one').close(); shop(false); };
const winnable = s => !!solve(s);
$('hint').onclick = () => {
  if (over) return;
  if (rush()) return say('Already won');
  /* Not a guess: every way to play on has been looked through. */
  const dead = new Set(), way = solve(S, dead); sv.help = true; save();
  if (way) { glow = way[0]; return say('Tap the outlined hive'); }
  if (dead.size < MOST && S.hooks.length < 6 && solve(roomy(S))) return say(have('hook') ? 'Use an extra hook. There is no way without one' : 'You need an extra hook here. Tap Hook to get one');
  if (dead.size >= MOST) return say('Too many ways to check. Undo a few moves and ask again');
  let back = 1; while (back < sv.moves.length && !winnable(replay(L, sv.moves.slice(0, -back)))) back++;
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
  /* The Queen bee became Clear colour. Everyone gets one of each to try the new bar. */
  if (o?.items && 'queen' in o.items) { const { queen, ...i } = o.items; o.items = { ...i, hook: i.hook + 1, clear: queen + 1 }; }
  /* Points became coins. */
  if (o && 'pts' in o) { o.coins = 100 + Math.round(o.pts / 20); delete o.pts; delete o.best; } if (o) delete o.cells;
  if (o && o.deal !== DEAL) for (const m of o.moves || []) if (kindOf(m) && o.items) o.items[m >= 20 ? 'swap' : kindOf(m)]++;
  if (o && o.deal !== DEAL) Object.assign(o, { used: 0, moves: [], stuck: false, help: false });
  /* The grown-up pictures were mixed in among the others: finished levels keep their picture, stars and place in the album, and play goes on at the first level not yet done. */
  if (typeof MOVED !== 'undefined') {
    if (o && !o.mixed) {
      const to = n => MOVED[n - 1], move = v => Object.fromEntries(Object.entries(v || {}).filter(([n]) => to(n)).map(([n, x]) => [to(n), x]));
      o.done = (o.done || []).filter(to).map(to); o.stars = move(o.stars); o.at_ = move(o.at_); Object.assign(o, { used: 0, moves: [], stuck: false, help: false });
      o.n = 1; while (o.done.includes(o.n)) o.n++;
    }
    sv.mixed = true;
  }
  /* Then the mandalas and fractals came in, and the pictures they replaced moved to the end. */
  if (typeof SWAPS !== 'undefined') {
    if (o && !o.swapped) { const to = n => SWAPS[n] || n, move = v => Object.fromEntries(Object.entries(v || {}).map(([n, x]) => [to(+n), x])); o.done = (o.done || []).map(to); o.stars = move(o.stars); o.at_ = move(o.at_); }
    sv.swapped = true;
  }
  if (o) Object.assign(sv, o, { deal: DEAL }, sv.mixed && { mixed: true }, sv.swapped && { swapped: true }); look(); start(sv.n, true); requestAnimationFrame(t => { last = t; frame(t); });
}
boot();
/* Trophies are new: someone with pictures already finished is told once. */
if (!sv.won) { sv.won = {}; save(); const n = TROPHY.due(sv).length; if (n) setTimeout(() => say(`New: ${n} ${n > 1 ? 'trophies are' : 'trophy is'} waiting in the menu`), 3600); }
}
