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

/* Colours of picture n. After one full round the pictures come back recoloured and flipped. */
const picOf = n => PICS[(n - 1) % PICS.length];
function paint(n) {
  const round = Math.floor((n - 1) / PICS.length), R = mul(round * 977 + 5), to = KEYS.map((_, i) => i);
  if (round) for (let i = to.length - 1; i; i--) { const j = R() * (i + 1) | 0; [to[i], to[j]] = [to[j], to[i]]; }
  return CELLS.map(q => to[KEYS.indexOf(picOf(n)[1]((q.x - MX) / MX * (round & 1 ? -1 : 1), (q.y - MY) / MY))]);
}

/* A small heap per colour holds the cells of that colour a bee can reach. */
const push = (h, v) => { let i = h.push(v) - 1; while (i) { const p = i - 1 >> 1; if (h[p] <= v) break; h[i] = h[p]; i = p; } h[i] = v; };
const pop = h => { const top = h[0], v = h.pop(); if (h.length) { let i = 0, c; while ((c = 2 * i + 1) < h.length) { if (c + 1 < h.length && h[c + 1] < h[c]) c++; if (h[c] >= v) break; h[i] = h[c]; i = c; } h[i] = v; } return top; };

/* State: k = colour per cell (-1 once gathered), hooks = [{k, n}|null], cols = waiting hives [{k, n}]. */
function fresh(k, hooks, cols) {
  const s = { k: Int8Array.from(k), open: new Uint8Array(N), heap: KEYS.map(() => []), hooks: Array(hooks).fill(null), cols: cols.map(c => c.slice()), left: N };
  CELLS.forEach((q, i) => { if (q.edge) { s.open[i] = 1; push(s.heap[k[i]], RANK[i]); } });
  return s;
}
const copy = s => ({ k: s.k.slice(), open: s.open.slice(), heap: s.heap.map(h => h.slice()), hooks: s.hooks.map(h => h && { ...h }), cols: s.cols.map(c => c.slice()), left: s.left });

/* Each hook in turn sends one bee for one cell, until nothing more is in reach. */
function settle(s, log) {
  for (let go = true; go;) {
    go = false;
    for (let h = 0; h < s.hooks.length; h++) {
      const H = s.hooks[h];
      if (!H || !s.heap[H.k].length) continue;
      const b = BY[pop(s.heap[H.k])];
      s.k[b] = -1; s.left--; go = true;
      for (const v of CELLS[b].in) if (!s.open[v]) { s.open[v] = 1; push(s.heap[s.k[v]], RANK[v]); }
      if (log) log.push({ t: 'haul', h, cell: b });
      if (!--H.n) s.hooks[h] = null;
    }
  }
}
/* Every hive takes its own hook and holds it until it is full. Hives tied by a garland (same l) leave together:
   both must be at the front, and they need two free hooks. */
const free = s => s.hooks.reduce((n, h) => n + !h, 0);
const mate = (s, i) => { const l = s.cols[i][0].l; return l ? s.cols.findIndex((c, j) => j !== i && c.length && c[0].l === l) : -1; };
const can = (s, i) => s.cols[i].length > 0 && (s.cols[i][0].l ? mate(s, i) >= 0 && free(s) > 1 : free(s) > 0);
const legal = s => [0, 1, 2, 3].filter(i => can(s, i));
function hang(s, group, log) { for (const o of group) { const h = s.hooks.indexOf(null); s.hooks[h] = { k: o.k, n: o.n }; if (log) log.push({ t: 'enter', h, k: o.k, n: o.n, col: o.col }); } settle(s, log); }
function tap(s, i, log) { const m = mate(s, i), from = m < 0 ? [i] : [i, m], group = from.map(c => ({ ...s.cols[c][0], col: c })); for (const c of from) s.cols[c] = s.cols[c].slice(1); hang(s, group, log); }
const replay = (L, moves) => { const s = fresh(L.k, L.hooks, L.cols); for (const i of moves) tap(s, i); return s; };
/* Random game from here: the first tap if it wins, else null. A sensible player avoids colours with nothing in reach, so this does too when it can. */
function playout(s, R) {
  s = copy(s); let first = -1;
  while (s.left) {
    const l = legal(s); if (!l.length) return null;
    const good = l.filter(i => s.heap[s.cols[i][0].k].length), p = good.length ? good : l, i = p[R() * p.length | 0];
    if (first < 0) first = i; tap(s, i);
  }
  return first;
}

/* A player who looks one tap ahead: takes the hive that leaves the most hooks free, and slips one time in five. */
function careful(s, R) {
  s = copy(s);
  while (s.left) {
    const l = legal(s); if (!l.length) return false;
    let best = null, top = -1;
    if (l.length > 1 && R() < .2) { const g = l.filter(i => s.heap[s.cols[i][0].k].length), p = g.length ? g : l; tap(s, p[R() * p.length | 0]); continue; }
    for (const i of l) { const c = copy(s); tap(c, i); const v = c.left ? free(c) * 1000 + s.left - c.left + R() : 1e9; if (v > top) { top = v; best = c; } }
    s = best;
  }
  return true;
}
/* Difficulty is how often that player wins. One picture to learn on, one to warm up, then waves of hard ones. */
const AIM = [.15, .35, .5, .2, .4, .1, .45, .05];
function level(n) {
  const k = paint(n), R = mul(n * 7919 + 3), kinds = [...new Set(k)], aim = n === 1 ? 1 : n === 2 ? .7 : AIM[n % 8];
  let best = null;
  /* Too easy counts double: a hard picture may miss low, not high. */
  const off = L => L.ease > aim ? 2 * (L.ease - aim) : aim - L.ease;
  /* Harder pictures look for fewer hooks, uneven stacks and colours buried deep. */
  for (let hooks = aim > .7 ? 5 : aim > .3 ? 4 : 3; hooks >= (aim < .7 ? 2 : 3); hooks--) for (let tries = 0, ok = 0; tries < 400 && ok < 70 && !(best && off(best) < .06); tries++) {
    const plan = aim > .7 ? .9 : .35 + R() * .5, lean = aim > .7 ? 0 : R() * 4 | 0;
    const bag = [], seq = [];
    for (const c of kinds) {
      let m = k.filter(v => v === c).length;
      for (let p = Math.max(1, Math.round(m / 34)); p; p--) { const z = p === 1 ? m : Math.max(5, Math.round(m / p + (R() - .5) * 16)); bag.push({ k: c, n: z }); m -= z; }
    }
    /* Play a winning game first, then deal the hives in that order: beatable by construction. */
    const s = fresh(k, hooks, []), ties = n < 3 ? 0 : 2 + (n % 3); let tied = 0;
    const draw = () => { const good = bag.filter(o => s.heap[o.k].length), f = good.length && R() < plan ? good : bag, o = f[R() * f.length | 0]; bag.splice(bag.indexOf(o), 1); return o; };
    while (bag.length && free(s)) {
      const group = [draw()];
      if (tied < ties && bag.length && free(s) > 1 && seq.length > 1 && R() < .3) { group.push(draw()); tied++; for (const o of group) o.l = tied; }
      seq.push(group); hang(s, group);
    }
    if (s.left) continue;
    const cols = [[], [], [], []], order = [];
    for (const group of seq) {
      const lo = Math.min(...cols.map(c => c.length)), fits = i => i >= 0 && i < 4 && cols[i].length < 7, pick = [0, 1, 2, 3].filter(i => fits(i) && cols[i].length <= lo + lean), i = pick[R() * pick.length | 0];
      /* A tied pair sits in neighbouring stacks so its garland can be seen. */
      const side = [i - 1, i + 1].filter(fits).sort((a, b) => cols[a].length - cols[b].length)[0];
      cols[i].push(group[0]); order.push(i);
      if (group[1]) { if (side === undefined) break; cols[side].push(group[1]); }
    }
    if (order.length < seq.length || cols.flat().length < seq.flat().length) continue;
    ok++;
    const L = { n, k, hooks, cols, order, name: picOf(n)[0] }, st = fresh(k, hooks, cols);
    /* A few games throw out the far misses, then more games settle the number. */
    let w = 0, m = 0; for (const upto of [8, 40]) { for (; m < upto; m++) if (careful(st, R)) w++; if (Math.abs(w / m - aim) > .3) break; }
    L.ease = w / m;
    if (best && off(L) >= off(best)) continue;
    /* Never one that is all but hopeless: that player wins now and then, and so does chance, so Hint has a way to find. */
    if (best && !L.ease) continue;
    let luck = false; for (let i = 0; i < 80 && !luck; i++) luck = playout(st, R) !== null;
    if (luck || !best) { best = L; if (!luck || !L.ease) L.ease = 2; }
  }
  best.tag = best.ease >= .8 ? 'Gentle' : best.ease >= .5 ? 'Steady' : best.ease >= .2 ? 'Tricky' : 'Wicked';
  return best;
}
