/* Comb Over: the rules, the level maker and the bee trails. No drawing here, so it can be tested alone. */
/* 27 across keeps the cells big enough to count on a phone. */
const NC = 27, NR = 27, MX = (NC - .5) / 2, MY = (NR - 1) / 2;
const mul = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

/* The comb: a hexagon grid with rounded corners. RIM is the ring of empty places around it that bees travel along. */
const CELLS = [], AT = {}, id = (c, r) => c + ',' + r;
const around = (c, r) => { const o = r & 1; return [[1, 0], [-1, 0], [o ? 1 : 0, -1], [o ? 0 : -1, -1], [o ? 1 : 0, 1], [o ? 0 : -1, 1]].map(([a, b]) => [c + a, r + b]); };
const place = (c, r) => ({ c, r, x: c + (r & 1 ? .5 : 0), y: r });
for (let r = 0; r < NR; r++) for (let c = 0; c < NC; c++) {
  const cut = [3, 2, 1][Math.min(r, NR - 1 - r)] || 0;
  if (c >= cut && c < NC - cut) { AT[id(c, r)] = CELLS.length; CELLS.push(place(c, r)); }
}
const SPOTS = [...CELLS], N = CELLS.length;
for (const q of CELLS) for (const [c, r] of around(q.c, q.r)) if (!(id(c, r) in AT)) { AT[id(c, r)] = SPOTS.length; SPOTS.push(place(c, r)); }
for (const q of SPOTS) q.nb = around(q.c, q.r).map(([c, r]) => AT[id(c, r)]).filter(v => v !== undefined);
for (const q of CELLS) { q.edge = q.nb.some(v => v >= N); q.in = q.nb.filter(v => v < N); }
/* Cells nearest the hooks go first. */
const near = q => q.r * 100 - Math.abs(q.x - MX) * 2;
const BY = CELLS.map((_, i) => i).sort((a, b) => near(CELLS[b]) - near(CELLS[a]) || a - b), RANK = [];
BY.forEach((c, r) => RANK[c] = r);

/* Shortest trail from one rim place, along the rim and through cells where opened(v) is true, to the nearest cell in want. Null if none can be reached. */
function trailTo(from, opened, want) {
  const back = new Int16Array(SPOTS.length).fill(-1), line = [from]; back[from] = from;
  for (let i = 0; i < line.length; i++) for (const v of SPOTS[line[i]].nb) if (back[v] < 0) {
    back[v] = line[i];
    if (want.has(v)) { const way = [v]; for (let q = v; q !== from;) way.push(q = back[q]); return way; }
    if (v >= N || opened(v)) line.push(v);
  }
  return null;
}

/* Colours of picture n: the 16 drawn ones first, then invented ones that never run out. */
const drawn = n => n <= PICS.length ? PICS[n - 1] : invent(n);
let lastPic = [];
const picOf = n => (lastPic[0] === n ? lastPic : lastPic = [n, drawn(n)])[1];
function paint(n) {
  const f = picOf(n)[1], k = CELLS.map(q => KEYS.indexOf(f((q.x - MX) / MX, (q.y - MY) / MY)));
  weave(k, n); border(k, n);
  /* A colour with only a cell or two joins its neighbours. */
  for (let c = 0; c < KEYS.length; c++) { const at = k.flatMap((v, i) => v === c ? [i] : []); if (at.length && at.length < 4) for (const i of at) { const m = {}; for (const v of CELLS[i].in) if (k[v] !== c) m[k[v]] = (m[k[v]] || 0) + 1; const b = Object.keys(m).sort((a, b) => m[b] - m[a])[0]; if (b !== undefined) k[i] = +b; } }
  return k;
}
/* Rings in from the edge: 0 is the rim. */
const RING = CELLS.map(q => q.edge ? 0 : 9); for (let d = 1; d < 4; d++) CELLS.forEach((q, i) => { if (RING[i] > d && q.in.some(v => RING[v] === d - 1)) RING[i] = d; });
/* A picture with many colours on its rim leaves nothing walled in, so there is nothing to plan. It gets a frame, sometimes a double one. */
function border(k, n) {
  if (n === 1) return; const count = f => KEYS.map((_, c) => k.filter((v, i) => v === c && f(i)).length), rim = count(i => !RING[i]), all = count(() => true);
  if (rim.filter(v => v > 3).length < 3) return;
  const order = all.map((v, c) => c).filter(c => all[c]).sort((a, b) => all[a] - all[b]), near = count(i => RING[i] === 2), c = order.slice(0, 5).sort((a, b) => near[a] - near[b])[n % 2], two = n % 3 === 0;
  const e = order.filter(v => v !== c).sort((a, b) => near[a] - near[b])[0]; CELLS.forEach((_, i) => { if (!RING[i]) k[i] = c; else if (two && RING[i] === 1) k[i] = e; });
}
/* When one colour covers more than a third of the picture, part of it takes a second colour in a pattern, so the hives are a better mix. A rim of the first colour stays round every shape. */
const PARTNER = { gold: ['cream', 'pink', 'soil'], poppy: ['pink', 'gold', 'plum'], blue: ['sky', 'lilac', 'plum'], leaf: ['sky', 'gold', 'blue'], lilac: ['pink', 'sky', 'blue'], cream: ['sky', 'pink', 'gold'], plum: ['blue', 'lilac', 'soil'], sky: ['lilac', 'blue', 'cream'], pink: ['lilac', 'cream', 'gold'], soil: ['gold', 'plum', 'poppy'] };
function weave(k, n) {
  const R = mul(n * 131 + 7), size = KEYS.map((_, i) => k.filter(v => v === i).length);
  for (let go = 0; go < 2; go++) {
    const c = size.indexOf(Math.max(...size)); if (size[c] < N * .34) return;
    const to = PARTNER[KEYS[c]].map(v => KEYS.indexOf(v)).sort((a, b) => size[a] - size[b])[0], in_ = CELLS.map((q, i) => k[i] === c && RING[i] > 1 && q.in.every(v => k[v] === c)), way = (n + go * 3) % 6, z = 3 + R() * 2;
    const on = [q => (q.x + q.y * .58) / z % 2 < 1, q => q.y / z % 2 < 1, q => (Math.atan2(q.y - MY, q.x - MX) + 4) / Math.PI * 6 % 2 < 1, q => Math.hypot(q.x - MX, (q.y - MY) * .87) / z % 2 < 1, q => (q.x - q.y * .5 + 40) / z % 2 < 1, q => q.y > MY * (1 + .1 * Math.sin(q.x))][way];
    CELLS.forEach((q, i) => { if (in_[i] && on(q)) { k[i] = to; size[c]--; size[to]++; } });
  }
}

/* A small heap per colour holds the cells of that colour a bee can reach. */
const push = (h, v) => { let i = h.push(v) - 1; while (i) { const p = i - 1 >> 1; if (h[p] <= v) break; h[i] = h[p]; i = p; } h[i] = v; };
const pop = h => { const top = h[0], v = h.pop(); if (h.length) { let i = 0, c; while ((c = 2 * i + 1) < h.length) { if (c + 1 < h.length && h[c + 1] < h[c]) c++; if (h[c] >= v) break; h[i] = h[c]; i = c; } h[i] = v; } return top; };

/* State: k = colour per cell (-1 once gathered), hooks = [{k, n}|null], cols = waiting hives [{k, n}]. z and y are a fingerprint of the gathered cells. */
const ZR = mul(99), Z1 = CELLS.map(() => ZR() * 2 ** 32 | 0), Z2 = CELLS.map(() => ZR() * 2 ** 32 | 0);
function fresh(k, hooks, cols) {
  const s = { k: Int8Array.from(k), open: new Uint8Array(N), heap: KEYS.map(() => []), hooks: Array(hooks).fill(null), cols: cols.map(c => c.slice()), left: N, z: 0, y: 0 };
  CELLS.forEach((q, i) => { if (q.edge) { s.open[i] = 1; push(s.heap[k[i]], RANK[i]); } });
  return s;
}
const copy = s => ({ k: s.k.slice(), open: s.open.slice(), heap: s.heap.map(h => h.slice()), hooks: s.hooks.map(h => h && { ...h }), cols: s.cols.slice(), left: s.left, z: s.z, y: s.y });

/* A cell comes into reach. If a power-up already emptied it, everything behind it does too. */
function reach(s, v) { if (s.open[v]) return; s.open[v] = 1; if (s.k[v] < 0) for (const w of CELLS[v].in) reach(s, w); else push(s.heap[s.k[v]], RANK[v]); }
/* Each hook in turn sends one bee for one cell, until nothing more is in reach. */
function settle(s, log) {
  for (let go = true; go;) {
    go = false;
    for (let h = 0; h < s.hooks.length; h++) {
      const H = s.hooks[h];
      if (!H || !s.heap[H.k].length) continue;
      const b = BY[pop(s.heap[H.k])];
      s.k[b] = -1; s.left--; s.z ^= Z1[b]; s.y ^= Z2[b]; go = true;
      for (const v of CELLS[b].in) reach(s, v);
      if (log) log.push({ t: 'haul', h, cell: b });
      if (!--H.n) s.hooks[h] = null;
    }
  }
}
/* Every hive takes its own hook and holds it until it is full. Tied hives (same l) leave together:
   both must be at the front, and they need two free hooks. */
const free = s => s.hooks.reduce((n, h) => n + !h, 0);
const mate = (s, i) => { const l = s.cols[i][0].l; return l ? s.cols.findIndex((c, j) => j !== i && c.length && c[0].l === l) : -1; };
const can = (s, i) => s.cols[i].length > 0 && (s.cols[i][0].l ? mate(s, i) >= 0 && free(s) > 1 : free(s) > 0);
const legal = s => [0, 1, 2, 3].filter(i => can(s, i));
function hang(s, group, log) { for (const o of group) { const h = s.hooks.indexOf(null); s.hooks[h] = { k: o.k, n: o.n }; if (log) log.push({ t: 'enter', h, k: o.k, n: o.n, col: o.col }); } settle(s, log); }
function tap(s, i, log) { const m = mate(s, i), from = m < 0 ? [i] : [i, m], group = from.map(c => ({ ...s.cols[c][0], col: c })); for (const c of from) s.cols[c] = s.cols[c].slice(1); hang(s, group, log); }
/* A move is a number. 0 to 3 hangs the front hive of that stack. The rest are power-ups: HOOK adds a hook, CLEAR + k takes one colour
   out of the game (its cells and its hives), ROW trades the front hive of every stack with the one behind it. */
const HOOK = 4, CLEAR = 10, ROW = 20, kindOf = m => m < HOOK ? '' : m === HOOK ? 'hook' : m < ROW ? 'clear' : 'swap';
/* Could every hive leave, hooks aside? Crossed vines can hold each other back for good. */
function loose(cols) {
  const c = cols.map(v => v.slice());
  for (let go = true; go;) { go = false; for (let i = 0; i < c.length; i++) { const l = c[i][0]?.l, j = l ? c.findIndex((v, x) => x !== i && v[0]?.l === l) : i; if (c[i].length && j >= 0) { c[i].shift(); if (j !== i) c[j].shift(); go = true; } } }
  return c.every(v => !v.length);
}
/* A stack whose trade would lock two vines together stays as it is. */
const traded = cols => cols.reduce((all, c, i) => { if (c.length < 2) return all; const t = all.slice(); t[i] = [c[1], c[0], ...c.slice(2)]; return loose(t) ? t : all; }, cols);
/* How many taps a set of stacks still takes: a tied pair goes up on one. */
const tapsIn = cols => cols.flat().length - new Set(cols.flat().map(o => o.l).filter(Boolean)).size;
function act(s, m, log) {
  if (m < HOOK) return tap(s, m, log);
  if (m === HOOK) return void s.hooks.push(null);
  if (m >= ROW) return void (s.cols = traded(s.cols));
  const k = m - CLEAR, took = CELLS.flatMap((_, i) => s.k[i] === k ? [i] : []), cut = new Set(s.cols.flat().filter(o => o.k === k && o.l).map(o => o.l));
  for (const b of took) { s.k[b] = -1; s.left--; s.z ^= Z1[b]; s.y ^= Z2[b]; if (log) log.push({ t: 'take', cell: b }); }
  s.heap[k] = []; s.hooks = s.hooks.map(h => h && h.k === k ? null : h);
  s.cols = s.cols.map(c => c.filter(o => o.k !== k).map(o => { if (!cut.has(o.l)) return o; const { l, ...rest } = o; return rest; }));
  for (const b of took) if (s.open[b]) for (const v of CELLS[b].in) reach(s, v);
  settle(s, log);
}
const replay = (L, moves) => { const s = fresh(L.k, L.hooks, L.cols); for (const m of moves) act(s, m); return s; };
/* Every hive has to go up, so a win always takes this many taps. Anything more was undone or was a power-up. */
const parOf = L => tapsIn(L.cols);

/* Two boards with the same mark play the same from there on, so each is worked out once. */
const mark_ = s => s.cols.map(c => c.length).join('') + s.hooks.map(h => h ? h.k * 100 + h.n : 0).sort().join() + '/' + s.z + '/' + s.y;
/* Tapping either hive of a tied pair is the same move. */
const moves = s => legal(s).filter(i => { const m = mate(s, i); return m < 0 || i < m; });
const after = (s, i) => { const c = copy(s); tap(c, i); return c; };
const worth = (s, c) => c.left ? free(c) * 1000 + s.left - c.left : 1e9;

/* Looks through every way to play on. Returns the taps that win from here, or null when none do. A board past the prepared levels can be too big to finish: then dead reaches MOST. */
const MOST = 25000;
function solve(s, dead = new Set()) {
  if (!s.left) return []; if (dead.size >= MOST) return null;
  const m = mark_(s); if (dead.has(m)) return null;
  for (const [i, c] of moves(s).map(i => [i, after(s, i)]).sort((a, b) => worth(s, b[1]) - worth(s, a[1]))) { const way = solve(c, dead); if (way) return [i, ...way]; }
  dead.add(m); return null;
}
/* The exact chance of winning for three players, not a sample: one who taps blindly, one who only avoids hives with nothing in reach,
   and one who looks a tap ahead and slips one time in five. Fourth: how many hooks stay free at the tightest moment. All zero means nobody can win. cap stops at boards too big to finish. */
function odds(L, cap = 9000) {
  const seen = new Map(); let any = false;
  const go = s => {
    if (!s.left) { any = true; return [1, 1, 1, 9]; }
    const m = mark_(s), old = seen.get(m); if (old) return old;
    let r = [0, 0, 0, 0]; const kids = seen.size < cap ? moves(s).map(i => { const c = after(s, i); return { i, f: free(c), w: worth(s, c), v: go(c) }; }) : [];
    if (kids.length) {
      const sane = kids.filter(o => s.heap[s.cols[o.i][0].k].length), g = sane.length ? sane : kids, mean = (a, j) => a.reduce((t, o) => t + o.v[j], 0) / a.length;
      r = [mean(kids, 0), mean(g, 1), .8 * kids.reduce((a, b) => b.w > a.w ? b : a).v[2] + .2 * mean(g, 2), kids.reduce((t, o) => t + Math.min(o.f, o.v[3]), 0) / kids.length];
    }
    seen.set(m, r); return r;
  };
  const r = go(fresh(L.k, L.hooks, L.cols)); return any && seen.size < cap ? r : null;
}

/* How hard each setting aims: how often the player who looks a tap ahead may win, and the most a careless one may. */
const BASES = [{ name: 'Steady', look: .45, luck: .3 }, { name: 'Tricky', look: .16, luck: .06 }, { name: 'Wicked', look: .03, luck: .012 }];
const aimOf = (n, base) => { const b = BASES[base], w = [1, 1.5, .7, 1.2, .5, 1.7, .8, .4][n % 8]; return n === 1 ? { look: 1, luck: .9, hooks: 5, ties: 0 } : { look: Math.min(.8, b.look * w), luck: b.luck * w, hooks: [4, 3, 5, 4, 3, 4, 5, 3][(n * 5 + base) % 8], ties: n === 2 ? 1 : 2 + n % 3 }; };

/* Tied hives sit in different stacks, next door or further along, level or one row apart. */
function sound(cols) {
  const at = {}; cols.forEach((c, i) => c.forEach((o, j) => { if (o.l) (at[o.l] ??= []).push([i, j]); }));
  return cols.every(c => c.length > 2 && c.length < 8) && Object.values(at).every(p => p.length === 2 && p[0][0] !== p[1][0] && Math.abs(p[0][1] - p[1][1]) < 2);
}
/* A first layout: play a winning game with a random bag of hives, then stack them in that order. */
function deal(k, a, R) {
  const bag = [], one = f => f[R() * f.length | 0], wide = .85 + R() * .45;
  for (const c of new Set(k)) for (let m = k.filter(v => v === c).length; m > 0;) { const t = R(), z = t < .3 ? 5 + R() * 9 : t < .75 ? 16 + R() * 20 : 38 + R() * 26; let q = Math.min(m, Math.round(z * wide)); if (m - q < 4) q = m; bag.push({ k: c, n: q }); m -= q; }
  if (bag.length > 28 || bag.length < 14) return null;
  const s = fresh(k, a.hooks, []), cols = [[], [], [], []], plan = a.look > .9 ? .95 : R() * .7;
  while (bag.length && free(s)) {
    const good = bag.filter(o => s.heap[o.k].length), f = good.length && (R() < plan || free(s) < 2) ? good : bag, o = one(f); bag.splice(bag.indexOf(o), 1); hang(s, [o]);
    const lo = Math.min(...cols.map(c => c.length)), fit = cols.filter(c => c.length < 7 && c.length <= lo + 1), mix = fit.filter(c => c.at(-1)?.k !== o.k); one(mix.length ? mix : fit).push(o);
  }
  return s.left ? null : cols;
}
/* The board gets better by small changes: swap two hives, move one, shift cells between two of a colour, tie or untie a pair. Each try is scored with its exact odds. */
function brew(n, base, budget, hooks, salt = 0) {
  const k = paint(n), a = { ...aimOf(n, base), ...(hooks && { hooks }) }, R = mul(n * 7919 + base * 104729 + (hooks || 0) * 13 + salt * 7 + 3), at = m => R() * m | 0;
  const rate = cols => {
    if (!sound(cols)) return null;
    const v = odds({ k, hooks: a.hooks, cols }, most); if (!v) return null;
    const far = (x, y) => Math.log((x + .004) / (y + .004)), front = new Set(cols.map(c => c[0].k)).size, twins = cols.reduce((t, c) => t + c.filter((o, j) => j && c[j - 1].k === o.k).length, 0), ties = new Set(cols.flat().map(o => o.l).filter(Boolean)).size;
    const d = far(v[2], a.look), miss = (a.look > .9 ? 3 : 1) * (d > 0 ? d : -.6 * d) + (a.look > .9 ? 0 : Math.max(0, far(v[1], a.luck)) + .8 * Math.max(0, far(v[0], a.luck)) + (v[2] < .002 ? 1 : 0) + (v[0] > .3 ? v[3] * .6 : 0)); /* a natural player must win now and then, or it is only guesswork */
    return { cols, v, off: miss + (4 - front) * .35 + twins * .06 + Math.abs(ties - a.ties) * .15, miss };
  };
  let best = null, now = null, spent = 0, most = 3500;
  for (let t = 0; t < 4000 && spent < budget; t++) {
    let cols;
    if (!now || spent < budget * .12) { cols = deal(k, a, R); if (!cols) continue; }
    else {
      cols = now.cols.map(c => c.map(o => ({ ...o })));
      for (let c = 1 + at(2); c; c--) {
        const i = at(4), j = at(cols[i].length), x = at(4), y = at(cols[x].length), p = cols[i][j], q = cols[x][y], w = R(); if (!p || !q) continue;
        if (w < .4) { cols[i][j] = q; cols[x][y] = p; }
        else if (w < .6) { cols[i].splice(j, 1); cols[x].splice(at(cols[x].length + 1), 0, p); }
        else if (w < .8) { const same = cols.flat().filter(o => o.k === p.k && o !== p), o = same[at(same.length)], m = 1 + at(12); if (o && p.n - m > 3 && o.n + m < 70) { p.n -= m; o.n += m; } }
        else { const far = R(), o = cols[i + (far < .5 ? 1 : far < .82 ? 2 : 3)]?.[j + at(3) - 1]; /* a tie reaches the next stack half the time, or one further along */ if (p.l) { const l = p.l; for (const u of cols.flat()) if (u.l === l) delete u.l; } else if (o && !o.l) { const l = 1 + Math.max(0, ...cols.flat().map(u => u.l || 0)); p.l = o.l = l; } }
      }
    }
    /* most: boards bigger than this are passed over, unless nothing smaller turns up. */
    if (++spent % 30 === 0 && !best) most *= 2; const r = rate(cols); if (!r) continue;
    if (!now || r.off <= now.off || R() < .5 * Math.exp((now.off - r.off) * 9)) now = r;
    if (!best || r.off < best.off) best = r;
    if (best.off < .25) break;
  }
  /* A busy picture keeps everything in reach, so many hooks can never be hard there: try one fewer. */
  if (budget > 99 && (!best || best.off > .9) && a.hooks > 3 && a.look < .9) { const b = brew(n, base, budget, a.hooks - 1, salt); if (b && (!best || b.off < best.off)) return b; }
  return best && { cols: best.cols, ease: best.v[2], luck: best.v[1], blind: best.v[0], off: best.off, k, hooks: a.hooks };
}

/* Most layouts were worked out ahead of time and sit in deals.js, one line each: hooks, ease, then the four stacks. Each hive is a colour digit, its number in base 36 and, if tied, a capital letter. */
const pack = b => b.hooks + Math.min(99, Math.round(b.ease * 100)).toString(36).padStart(2, '0') + b.cols.map(c => c.map(o => o.k + o.n.toString(36).padStart(2, '0') + (o.l ? String.fromCharCode(64 + o.l) : '')).join('')).join('.');
const unpack = t => ({ hooks: +t[0], ease: parseInt(t.slice(1, 3), 36) / 100, cols: t.slice(3).split('.').map(c => [...c.matchAll(/(\d)([0-9a-z]{2})([A-Z]?)/g)].map(m => ({ k: +m[1], n: parseInt(m[2], 36), ...(m[3] && { l: m[3].charCodeAt(0) - 64 }) }))) });
/* Past the prepared levels a picture gets a short search, and if that finds nothing, any deal that a winning game was played on. */
function rough(n, base) { const k = paint(n), a = aimOf(n, base), R = mul(n); for (;;) { const cols = deal(k, a, R); if (cols && cols.every(c => c.length)) return { cols, hooks: a.hooks, ease: .5, k }; } }
const made = {};
function level(n, base = 1) {
  if (made.n === n && made.base === base) return made.L;
  const k = paint(n), line = typeof DEALS !== 'undefined' && DEALS[base]?.[n - 1]; let b = line ? unpack(line) : null;
  /* If this browser paints a cell differently, the numbers would not add up: deal afresh. */
  if (b && KEYS.some((_, c) => k.filter(v => v === c).length !== b.cols.flat().reduce((t, o) => t + (o.k === c ? o.n : 0), 0))) b = null;
  b ??= brew(n, base, 10) ?? rough(n, base);
  const L = { n, base, k, hooks: b.hooks, cols: b.cols, ease: b.ease, baked: !!line, name: picOf(n)[0], get order() { return solve(fresh(k, b.hooks, b.cols)); } };
  L.tag = b.ease >= .6 ? 'Gentle' : b.ease >= .28 ? 'Steady' : b.ease >= .06 ? 'Tricky' : 'Wicked';
  Object.assign(made, { n, base, L }); return L;
}
