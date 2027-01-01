/* Comb Over: the rules, the level maker and the bee trails. No drawing here, so it can be tested alone. */
/* How a level is set up. Levels go round in fives, from easy to hard. band: 0 easy (5 colours at most), 1 moderate (7 or 8), 2 hard (9 to 11). */
const artOf = n => typeof DRAWN !== 'undefined' && DRAWN[(n - 1) % Math.max(200, DRAWN.length)] || null; /* a picture drawn by hand: { name, band, k: a letter per place, . where the board shows } */
const bandOf = (n, base) => artOf(n) ? artOf(n).band : n === 1 ? 0 : [[0, 0, 1, 0, 1], [0, 1, 1, 2, 2], [1, 2, 2, 2, 2]][base][(n - 1) % 5];
/* The last of each five can only be won with a power-up (each ten on Steady). */
const toolAt = (n, base) => n % (base ? 5 : 10) === 0;
const shades = (n, base) => { const b = bandOf(n, base), m = Math.min(11, 9 + (n > 30) + (n > 80) + (base === 2)); return b === 0 ? [4, 5] : b === 1 ? [7, 8] : artOf(n) ? [9, 11] : [m - 1, m]; };
/* Cells across. They get a little smaller further on, and on hard levels. More than 33 can't be counted on a phone. */
const sizeOf = (n, base) => artOf(n) ? Math.sqrt(artOf(n).k.length) : 27 + 2 * Math.min(2, (n - 1) / 40 | 0) + (bandOf(n, base) === 2 ? 2 : 0);

const mul = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
/* The comb: a hexagon grid with rounded corners. RIM is the ring of empty places around it that bees travel along. grid(size) makes that size the current one.
   N cells; SPOTS is the cells and then the rim. BY and RANK: cells nearest the hooks go first. RING: how many cells in from the edge. Z1, Z2: fingerprints. */
let NC, NR, MX, MY, N, CELLS, AT, SPOTS, BY, RANK, RING, Z1, Z2; const GRIDS = {}, id = (c, r) => c + ',' + r;
const around = (c, r) => { const o = r & 1; return [[1, 0], [-1, 0], [o ? 1 : 0, -1], [o ? 0 : -1, -1], [o ? 1 : 0, 1], [o ? 0 : -1, 1]].map(([a, b]) => [c + a, r + b]); };
const place = (c, r) => ({ c, r, x: c + (r & 1 ? .5 : 0), y: r });
function grid(size) {
  const q = GRIDS[size] ??= lay_(size); if (NC === size) return; ({ NC, NR, MX, MY, N, CELLS, AT, SPOTS, BY, RANK, RING, Z1, Z2 } = q);
}
function lay_(NC) {
  const NR = NC, MX = (NC - .5) / 2, MY = (NR - 1) / 2, CELLS = [], AT = {};
  for (let r = 0; r < NR; r++) for (let c = 0; c < NC; c++) {
    const cut = [3, 2, 1][Math.min(r, NR - 1 - r)] || 0;
    if (c >= cut && c < NC - cut) { AT[id(c, r)] = CELLS.length; CELLS.push(place(c, r)); }
  }
  const SPOTS = [...CELLS], N = CELLS.length;
  for (const q of CELLS) for (const [c, r] of around(q.c, q.r)) if (!(id(c, r) in AT)) { AT[id(c, r)] = SPOTS.length; SPOTS.push(place(c, r)); }
  for (const q of SPOTS) q.nb = around(q.c, q.r).map(([c, r]) => AT[id(c, r)]).filter(v => v !== undefined);
  for (const q of CELLS) { q.edge = q.nb.some(v => v >= N); q.in = q.nb.filter(v => v < N); }
  const near = q => q.r * 100 - Math.abs(q.x - MX) * 2, BY = CELLS.map((_, i) => i).sort((a, b) => near(CELLS[b]) - near(CELLS[a]) || a - b), RANK = []; BY.forEach((c, r) => RANK[c] = r);
  const RING = CELLS.map(q => q.edge ? 0 : 9); for (let d = 1; d < 4; d++) CELLS.forEach((q, i) => { if (RING[i] > d && q.in.some(v => RING[v] === d - 1)) RING[i] = d; });
  const R = mul(99), Z1 = CELLS.map(() => R() * 2 ** 32 | 0), Z2 = CELLS.map(() => R() * 2 ** 32 | 0);
  return { NC, NR, MX, MY, N, CELLS, AT, SPOTS, BY, RANK, RING, Z1, Z2 };
}
grid(27);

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

/* Picture n in the colours its level allows. */
const drawn = (n, most) => { const i = n + 1 >> 1; return n % 2 && i <= PICS.length ? PICS[i - 1] : invent(n, most); };
let lastPic = [];
const picOf = (n, base) => { const m = shades(n, base)[1], key = n + '/' + m; if (artOf(n)) return [artOf(n).name]; return (lastPic[0] === key ? lastPic : lastPic = [key, drawn(n, m)])[1]; };
function paint(n, base = 1) {
  grid(sizeOf(n, base)); const art = artOf(n); if (art) return CELLS.map(q => art.k.charCodeAt(q.r * NC + q.c) - 97).map(v => v < 0 ? -1 : v);
  const f = picOf(n, base)[1], k = CELLS.map(q => KEYS.indexOf(f((q.x - MX) / MX, (q.y - MY) / MY))), [few, most] = shades(n, base);
  const dark = KEYS.indexOf('navy'), size = sizes(k); if (size[dark] < N * .07) k.forEach((v, i) => { if (v === dark) k[i] = BLACK; }); /* small dark details are ink */
  const back = outline(k, most); calm(k, back, n, few); fewer(k, most); shade(k, few);
  /* A colour with only a cell or two joins its neighbours. */
  for (let c = 0; c < KEYS.length; c++) { const at = k.flatMap((v, i) => v === c ? [i] : []); if (at.length && at.length < 6) for (const i of at) { const m = {}; for (const v of CELLS[i].in) if (k[v] !== c && k[v] >= 0) m[k[v]] = (m[k[v]] || 0) + 1; const b = Object.keys(m).sort((a, b) => m[b] - m[a])[0]; if (b !== undefined) k[i] = +b; } }
  return k;
}
const BLACK = KEYS.indexOf('black'), GREY = KEYS.indexOf('grey'), inked = c => c === BLACK || c === GREY;
/* An inked line round each thing in the picture, like a drawing turned into dots. What touches the frame is background. The largest thing gets black, smaller ones grey. The line goes outside, so the thing keeps its shape. */
function outline(k, most) {
  const rim = KEYS.map(() => 0); k.forEach((v, i) => { if (!RING[i]) rim[v]++; }); const back = new Set(), line = k.flatMap((v, i) => !RING[i] && rim[v] > 3 ? [i] : []);
  for (const i of line) { if (back.has(i)) continue; back.add(i); for (const w of CELLS[i].in) if (!back.has(w) && rim[k[w]] > 3) line.push(w); }
  const seen = new Set(), things = []; k.forEach((_, i) => { if (back.has(i) || seen.has(i)) return; const all = [i]; seen.add(i); for (const j of all) for (const w of CELLS[j].in) if (!back.has(w) && !seen.has(w)) { seen.add(w); all.push(w); } if (all.length > 24) things.push(all); });
  let left = N * .15; things.sort((a, b) => b.length - a.length).forEach((all, i) => { const ink = new Set(all.flatMap(j => CELLS[j].in.filter(w => back.has(w) && RING[w]))); if (ink.size > left || ink.size > all.length * 1.1) return; left -= ink.size; for (const w of ink) k[w] = i && most > 6 ? GREY : BLACK; });
  for (const i of [...back]) if (inked(k[i])) back.delete(i); return back;
}
/* What lies behind the thing is one pale colour in a soft round patch, with bare board outside it, so the eye goes to the thing. */
const PALE = ['sky', 'mint', 'lilac', 'peach', 'lemon', 'pink'].map(c => KEYS.indexOf(c));
function calm(k, back, n, few) {
  const inside = i => Math.abs((CELLS[i].x - MX) / (MX * .97)) ** 2.6 + Math.abs((CELLS[i].y - MY) / (MY * .92)) ** 2.6 < 1;
  /* A pattern that fills the whole comb has nothing behind it: it keeps its colours, in the same round patch. */
  if (N - back.size < N * .36) { CELLS.forEach((_, i) => { if (!inside(i)) k[i] = -1; }); return; }
  /* Specks on their own belong to what is behind. */
  const seen = new Set(); k.forEach((_, i) => { if (back.has(i) || seen.has(i)) return; const all = [i]; seen.add(i); for (const j of all) for (const w of CELLS[j].in) if (!back.has(w) && !seen.has(w)) { seen.add(w); all.push(w); } if (all.length < 12 || all.length < 60 && !all.every(inside)) for (const j of all) back.add(j); });
  const s = sizes(k.filter((_, i) => !back.has(i))), far = c => Math.min(...KEYS.map((_, d) => s[d] > 20 ? alike(c, d) : 999)), best = (list, turn) => { const good = list.filter(c => far(c) > 95); return good.length ? good[turn % good.length] : list.slice().sort((a, b) => far(b) - far(a))[0]; };
  const sky = best(PALE, n >> 1), land = n % 2 && s.filter(Boolean).length + 1 < few ? best(LAND.filter(c => c !== sky && !s[c] && alike(c, sky) > 95), n >> 2) : undefined, low = CELLS.map(q => (q.y - MY) / MY > .5 + .07 * sin(q.x / MX * 2.6 + n));
  for (const i of back) k[i] = !inside(i) ? -1 : land !== undefined && low[i] ? land : sky;
}
const LAND = ['lime', 'cyan', 'peach', 'mint', 'lilac'].map(c => KEYS.indexOf(c));
/* Too few colours: the largest gets a darker or lighter shade of itself on its lower right side, like the shadow on a drawing. */
const TONE = { gold: 'orange', red: 'crimson', blue: 'navy', green: 'forest', violet: 'lilac', white: 'silver', navy: 'blue', cyan: 'blue', magenta: 'pink', orange: 'gold', lemon: 'gold', lime: 'green', pink: 'magenta', silver: 'grey', mint: 'green', peach: 'orange' };
function shade(k, few) {
  const did = new Set(), of = c => KEYS.indexOf(TONE[KEYS[c]]);
  for (;;) {
    const s = sizes(k); if (s.filter(Boolean).length >= few) return;
    const c = s.map((v, i) => i).filter(i => s[i] > 40 && !did.has(i) && !inked(i) && of(i) >= 0 && !s[of(i)]).sort((a, b) => s[b] - s[a])[0]; if (c === undefined) return; did.add(c);
    const at = k.flatMap((v, i) => v === c ? [i] : []), xs = at.map(i => CELLS[i].x), ys = at.map(i => CELLS[i].y), lo = Math.min, hi = Math.max, x = lo(...xs) + (hi(...xs) - lo(...xs)) * .36, y = lo(...ys) + (hi(...ys) - lo(...ys)) * .3, away = i => Math.hypot(CELLS[i].x - x, (CELLS[i].y - y) * .87);
    at.sort((a, b) => away(b) - away(a)).slice(0, at.length * .36 | 0).forEach(i => k[i] = of(c));
  }
}
/* No colour may take over the picture: the inside of its largest areas is shared with another, in stripes, rings, rays or patches. A rim of the first colour stays round every shape. */
const WAYS = [(q, z) => (q.x + q.y * .58) / z % 2 < 1, (q, z) => q.y / z % 2 < 1, (q, z) => Math.hypot(q.x - MX, (q.y - MY) * .87) / z % 2 < 1, (q, z) => (Math.atan2(q.y - MY, q.x - MX) + 4) / Math.PI * 7 % 2 < 1, (q, z) => (q.x - q.y * .5 + 40) / z % 2 < 1, (q, z) => Math.sin(q.x * 2.6 / z) + Math.sin(q.y * 2.6 / z) > .1];
function even(k, n, share, most) {
  const R = mul(n * 131 + 7);
  for (let go = 0; go < 9; go++) {
    const s = sizes(k), c = s.indexOf(Math.max(...s)), new_ = s.filter(Boolean).length < most; if (s[c] <= N * share) return;
    const pick = BRIGHT.map((_, i) => i).filter(i => i !== c && !inked(i) && (new_ || s[i]) && s[i] < N * share * .75), like = PARTNER[KEYS[c]] || [], to = pick.sort((a, b) => (s[a] - s[b]) / N + (like.includes(KEYS[b]) - like.includes(KEYS[a])) * .12)[0]; if (to === undefined) return;
    const deep = go < 5, in_ = CELLS.map((q, i) => k[i] === c && RING[i] > 0 && (!deep || q.in.every(v => k[v] === c))), z = 2.6 + R() * 1.6, on = WAYS[(n + go) % 6]; let room = Math.max(12, Math.min(s[c] - N * share * .8, N * share * .85 - s[to]));
    CELLS.forEach((q, i) => { if (in_[i] && room > 0 && on(q, z)) { k[i] = to; room--; } });
  }
}
/* How alike two colours look. */
const RGB = KEYS.map(n => [1, 3, 5].map(i => parseInt(COL[n].slice(i, i + 2), 16))), alike = (a, b) => Math.hypot(...RGB[a].map((v, i) => v - RGB[b][i]));
const sizes = k => { const s = KEYS.map(() => 0); for (const v of k) if (v >= 0) s[v]++; return s; };
/* Too many colours: the smallest takes on one that looks like it, though not one it lies against, or the shape would vanish. */
function fewer(k, most) {
  /* The pair that costs least: few cells changed, a small change of colour, and little of it touching. */
  for (;;) {
    const s = sizes(k), have = s.flatMap((v, c) => v ? [c] : []); if (have.length <= most) return;
    const touch = KEYS.map(() => KEYS.map(() => 0)), all = KEYS.map(() => 1); k.forEach((v, i) => { if (v >= 0) for (const w of CELLS[i].in) if (k[w] !== v && k[w] >= 0) { touch[v][k[w]]++; all[v]++; } });
    let c, to, low = Infinity; for (const p of have) for (const q of have) if (p !== q && !inked(p) && !inked(q)) { const cost = (s[p] + N * .02) * (40 + alike(p, q) + 420 * touch[p][q] / all[p]); if (cost < low) { low = cost; c = p; to = q; } }
    k.forEach((v, i) => { if (v === c) k[i] = to; });
  }
}
/* Too few: part of the largest colour takes a new one, in stripes, rings, rays or patches. */
function more(k, few, n) {
  const R = mul(n * 37 + 5);
  for (let go = 0; go < 12; go++) {
    const s = sizes(k), have = s.filter(Boolean).length; if (have >= few) return;
    const c = s.indexOf(Math.max(...s)), to = BRIGHT.map((_, i) => i).filter(i => !s[i]).sort((a, b) => Math.abs(alike(a, c) - 190) - Math.abs(alike(b, c) - 190))[R() * 3 | 0] ?? s.indexOf(0), z = 2.4 + R() * 2, way = (n + go) % 5, turn = R() * 6;
    const on = [q => (q.x + q.y * .58) / z % 2 < 1, q => q.y / z % 2 < 1, q => Math.hypot(q.x - MX, (q.y - MY) * .87) / z % 2 < 1, q => (Math.atan2(q.y - MY, q.x - MX) + 4) / Math.PI * 6 % 2 < 1, q => Math.sin(q.x * .8 + turn) + Math.sin(q.y * .8) > 0][way];
    let got = 0; CELLS.forEach((q, i) => { if (k[i] === c && on(q)) { k[i] = to; got++; } }); if (got < 14) k.forEach((v, i) => { if (v === to) k[i] = c; });
  }
}
/* A picture with many colours on its rim leaves nothing walled in, so there is nothing to plan. It gets a frame, sometimes a double one. */
function border(k, n) {
  if (n === 1) return; const count = f => KEYS.map((_, c) => k.filter((v, i) => v === c && f(i)).length), rim = count(i => !RING[i]), all = count(() => true);
  if (rim.filter(v => v > 3).length < 3) return;
  const order = all.map((v, c) => c).filter(c => all[c] && !inked(c)).sort((a, b) => all[a] - all[b]), near = count(i => RING[i] === 2), c = order.slice(0, 5).sort((a, b) => near[a] - near[b])[n % 2], two = n % 3 === 0;
  const e = order.filter(v => v !== c).sort((a, b) => near[a] - near[b])[0]; CELLS.forEach((_, i) => { if (!RING[i]) k[i] = c; else if (two && RING[i] === 1) k[i] = e; });
}
/* Colours that sit well side by side. */
const PARTNER = { gold: ['white', 'magenta', 'orange'], red: ['magenta', 'gold', 'navy'], blue: ['cyan', 'violet', 'navy'], green: ['cyan', 'gold', 'blue'], violet: ['magenta', 'cyan', 'blue'], white: ['cyan', 'magenta', 'gold'], navy: ['blue', 'violet', 'magenta'], cyan: ['violet', 'blue', 'white'], magenta: ['violet', 'white', 'gold'], orange: ['gold', 'white', 'red'] };

/* A small heap per colour holds the cells of that colour a bee can reach. */
const push = (h, v) => { let i = h.push(v) - 1; while (i) { const p = i - 1 >> 1; if (h[p] <= v) break; h[i] = h[p]; i = p; } h[i] = v; };
const pop = h => { const top = h[0], v = h.pop(); if (h.length) { let i = 0, c; while ((c = 2 * i + 1) < h.length) { if (c + 1 < h.length && h[c + 1] < h[c]) c++; if (h[c] >= v) break; h[i] = h[c]; i = c; } h[i] = v; } return top; };

/* State: k = colour per cell (-1 once gathered), hooks = [{k, n}|null], cols = waiting hives [{k, n}]. z and y are a fingerprint of the gathered cells. */
function fresh(k, hooks, cols) {
  const s = { k: Int8Array.from(k), open: new Uint8Array(N), heap: KEYS.map(() => []), hooks: Array(hooks).fill(null), cols: cols.map(c => c.slice()), left: k.reduce((t, v) => t + (v >= 0), 0), z: 0, y: 0 };
  CELLS.forEach((q, i) => { if (q.edge) reach(s, i); });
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
const HOOK = 4, CLEAR = 10, ROW = 40, kindOf = m => m < HOOK ? '' : m === HOOK ? 'hook' : m < ROW ? 'clear' : 'swap';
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
/* see: called with the board at the start and after every move. */
const replay = (L, moves, see) => { const s = fresh(L.k, L.hooks, L.cols); see?.(s); for (const m of moves) { act(s, m); see?.(s); } return s; };
/* Mystery hives: q numbers them. Only the look of a waiting hive changes, never the layout, so a level is as winnable as before. None on easy levels, 3 to 5 on moderate ones, 5 to 7 on hard ones.
   Never one that starts at the front or is tied. The first is always in a row you can see. */
const ROWS = 4;
function veil(L) {
  if (!L.band || L.cols.some(c => c.some(o => o.q))) return L;
  const R = mul(L.n * 31 + L.base), pool = L.cols.flatMap(c => c.flatMap((o, j) => j && !o.l ? [{ o, j }] : [])), want = L.band * 2 + 1 + L.base;
  for (let q = 1; q <= want; q++) { const from = pool.filter(p => !p.o.q && (q > 1 || p.j < ROWS)); if (!from.length) break; from[Math.floor(R() * from.length)].o.q = q; }
  return L;
}
/* Every hive has to go up, so a win always takes this many taps. Anything more was undone or was a power-up. */
const parOf = L => tapsIn(L.cols) + (L.tool ? 1 : 0);
/* The same board with one more hook. */
const roomy = s => { const c = copy(s); c.hooks.push(null); return c; };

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
const BASES = [{ name: 'Steady', ease: 1.3 }, { name: 'Tricky', ease: 1 }, { name: 'Wicked', ease: .6 }];
const aimOf = (n, base) => { const b = [{ look: .5, luck: .3 }, { look: .17, luck: .07 }, { look: .05, luck: .02 }][bandOf(n, base)], w = [1, 1.3, .8, 1.1, .7, 1.4, .9, .6][n % 8] * BASES[base].ease; return n === 1 ? { look: 1, luck: .9, hooks: 5, ties: 0 } : { look: Math.min(.8, b.look * w), luck: b.luck * w, hooks: toolAt(n, base) ? 4 + (n / 5 & 1) : [4, 3, 5, 4, 3, 4, 5, 3][(n * 5 + base) % 8], ties: n === 2 ? 1 : 2 + n % 3 }; };

/* Tied hives sit in different stacks, next door or further along, level or one row apart. */
function sound(cols) {
  const at = {}; cols.forEach((c, i) => c.forEach((o, j) => { if (o.l) (at[o.l] ??= []).push([i, j]); }));
  return cols.every(c => c.length > 2 && c.length < 8) && Object.values(at).every(p => p.length === 2 && p[0][0] !== p[1][0] && Math.abs(p[0][1] - p[1][1]) < 2);
}
/* A first layout: play a winning game with a random bag of hives, then stack them in that order. */
function deal(k, a, R) {
  const bag = [], one = f => f[R() * f.length | 0], wide = (.85 + R() * .45) * k.filter(v => v >= 0).length / 715;
  for (const c of new Set(k)) if (c >= 0) for (let m = k.filter(v => v === c).length; m > 0;) { const t = R(), z = t < .3 ? 5 + R() * 9 : t < .75 ? 16 + R() * 20 : 38 + R() * 26; let q = Math.min(m, Math.round(z * wide), k.length > 1200 ? 76 : 99); if (m - q < 4) q = m; bag.push({ k: c, n: q }); m -= q; }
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
  const k = paint(n, base), a = { ...aimOf(n, base), ...(hooks && { hooks }) }, R = mul(n * 7919 + base * 104729 + (hooks || 0) * 13 + salt * 7 + 3), at = m => R() * m | 0, most_ = k.filter(v => v >= 0).length / 715;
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
        else if (w < .8) { const same = cols.flat().filter(o => o.k === p.k && o !== p), o = same[at(same.length)], m = 1 + at(12); if (o && p.n - m > 3 && o.n + m < Math.min(80, 70 * most_)) { p.n -= m; o.n += m; } }
        else { const far = R(), o = cols[i + (far < .5 ? 1 : far < .82 ? 2 : 3)]?.[j + at(3) - 1]; /* a tie reaches the next stack half the time, or one further along */ if (p.l) { const l = p.l; for (const u of cols.flat()) if (u.l === l) delete u.l; } else if (o && !o.l) { const l = 1 + Math.max(0, ...cols.flat().map(u => u.l || 0)); p.l = o.l = l; } }
      }
    }
    /* most: boards bigger than this are passed over, unless nothing smaller turns up. */
    if (++spent % 30 === 0 && !best) most *= 2; const r = rate(cols); if (!r) continue;
    if (!now || r.off <= now.off || R() < .5 * Math.exp((now.off - r.off) * 9)) now = r;
    if (!best || r.off < best.off) best = r;
    if (best.off < .45) break;
  }
  /* A busy picture keeps everything in reach, so many hooks can never be hard there: try one fewer. */
  if (budget > 99 && (!best || best.off > .9) && a.hooks > 3 && a.look < .9) { const b = brew(n, base, budget, a.hooks - 1, salt); if (b && (!best || b.off < best.off)) return b; }
  return best && { cols: best.cols, ease: best.v[2], luck: best.v[1], blind: best.v[0], off: best.off, k, hooks: a.hooks };
}

/* Most layouts were worked out ahead of time and sit in deals.js, one line each: hooks, ease, then the four stacks. A letter for the hooks (B is 2) means it takes a power-up to win. Each hive is a colour digit, its number in base 36 and, if tied, a capital letter. */
const pack = b => (b.tool ? String.fromCharCode(64 + b.hooks) : b.hooks) + Math.min(99, Math.round(b.ease * 100)).toString(36).padStart(2, '0') + b.cols.map(c => c.map(o => o.k.toString(36) + o.n.toString(36).padStart(2, '0') + (o.l ? String.fromCharCode(64 + o.l) : '')).join('')).join('.');
const unpack = t => ({ hooks: +t[0] || t.charCodeAt(0) - 64, tool: t[0] > '9', ease: parseInt(t.slice(1, 3), 36) / 100, cols: t.slice(3).split('.').map(c => [...c.matchAll(/([0-9a-z])([0-9a-z]{2})([A-Z]?)/g)].map(m => ({ k: parseInt(m[1], 36), n: parseInt(m[2], 36), ...(m[3] && { l: m[3].charCodeAt(0) - 64 }) }))) });
/* Past the prepared levels a picture gets a short search, and if that finds nothing, any deal that a winning game was played on. */
function rough(n, base) { const k = paint(n, base), a = aimOf(n, base), R = mul(n); for (;;) { const cols = deal(k, a, R); if (cols && cols.every(c => c.length)) return { cols, hooks: a.hooks, ease: .5, k }; } }
const made = {};
function level(n, base = 1) {
  if (made.n === n && made.base === base) { grid(sizeOf(n, base)); return made.L; }
  const k = paint(n, base), line = typeof DEALS !== 'undefined' && DEALS[base]?.[n - 1]; let b = line ? unpack(line) : null;
  /* If this browser paints a cell differently, the numbers would not add up: deal afresh. */
  if (b && KEYS.some((_, c) => k.filter(v => v === c).length !== b.cols.flat().reduce((t, o) => t + (o.k === c ? o.n : 0), 0))) b = null;
  b ??= brew(n, base, 10) ?? rough(n, base);
  const L = { n, base, k, hooks: b.hooks, tool: !!b.tool, cols: b.cols, ease: b.ease, band: bandOf(n, base), baked: !!line, name: picOf(n, base)[0], get order() { const s = fresh(k, b.hooks, b.cols), way = solve(b.tool ? roomy(s) : s); return way && b.tool ? [HOOK, ...way] : way; } };
  L.tag = ['Easy', 'Moderate', 'Hard'][L.band];
  Object.assign(made, { n, base, L }); return L;
}
