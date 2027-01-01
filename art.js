/* Comb Over: how the pieces are drawn. Flat colour only: depth comes from a solid darker lower edge, never a gradient or a glow. */
const ART = (() => {
  const TAU = Math.PI * 2, rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  const mix = (a, b, t) => { const A = rgb(a), B = rgb(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  const dark = (c, t) => mix(c, '#2b1226', t), pale = (c, t) => mix(c, '#ffffff', t), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ramp = (t, a, b) => clamp((t - a) / (b - a));
  const smooth = t => t * t * (3 - 2 * t), back = (t, k = 1.9) => { t = clamp(t) - 1; return 1 + t * t * ((k + 1) * t + k); };
  /* Colours by number: face, lower edge, band, hole in the hive, writing. */
  let skin = [], soft = [];
  /* soft: the same colours faded toward the ground, for hives that are not next. */
  const dye = (pal, light, ground) => { soft = (skin = KEYS.map(n => { const f = pal[n]; return { face: f, lip: dark(f, .36), rim: dark(f, .2), wall: dark(f, n === 'white' ? .2 : .27), lit: pale(f, n === 'black' ? .3 : .5), band: dark(f, .13), door: dark(f, .7), ink: light.includes(n) ? dark(f, .8) : '#ffffff' }; })).map(c => Object.fromEntries(Object.entries(c).map(([k, v]) => [k, mix(v, ground, k === 'ink' ? .12 : .24)]))); };
  /* A hexagon with softened corners, kept as a path because the comb draws hundreds. */
  const kept = new Map();
  function hexPath(r) {
    const key = Math.round(r * 50); if (kept.has(key)) return kept.get(key); if (kept.size > 400) kept.clear();
    const p = new Path2D(), at = a => [r * Math.cos(a), r * Math.sin(a)], step = Math.PI / 3, near = (P, Q) => [P[0] + (Q[0] - P[0]) * .2, P[1] + (Q[1] - P[1]) * .2];
    for (let i = 0; i < 6; i++) { const a = step * i + step / 2, B = at(a), s = near(B, at(a - step)), e = near(B, at(a + step)); i ? p.lineTo(...s) : p.moveTo(...s); p.quadraticCurveTo(...B, ...e); }
    p.closePath(); kept.set(key, p); return p;
  }
  function hex(g, x, y, r, f) { if (r <= 0) return; g.translate(x, y); g.fillStyle = f; g.fill(hexPath(r)); g.translate(-x, -y); }
  const ring = (g, x, y, r, c, w) => { g.translate(x, y); g.strokeStyle = c; g.lineWidth = w; g.stroke(hexPath(r)); g.translate(-x, -y); };
  /* One cell of the picture: a solid block. Its darker sides fill the whole place, so blocks stand wall to wall and no board shows between them; the top face sits a little high, with a light edge along its two upper sides. All flat colour.
     r is the full place. white: 0 to 1, how far it is lit up. */
  const SIDES = Array.from({ length: 6 }, (_, i) => [Math.cos(Math.PI / 3 * i + Math.PI / 6), Math.sin(Math.PI / 3 * i + Math.PI / 6)]);
  function cell(g, x, y, r, k, white = 0) {
    if (r <= 0) return; const c = skin[k], up = (f) => white ? pale(f, white) : f, R = r * 1.02;
    g.beginPath(); for (const [a, b] of SIDES) g.lineTo(x + a * R, y + b * R); g.closePath(); g.fillStyle = up(c.wall); g.fill();
    hex(g, x, y - r * .1, r * .87, up(c.face));
    if (r > 2.5) { const q = r * .74, Y = y - r * .1; g.beginPath(); g.moveTo(x - q * .866, Y - q * .42); g.lineTo(x, Y - q * .92); g.lineTo(x + q * .866, Y - q * .42); g.lineWidth = r * .15; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = up(c.lit); g.stroke(); }
  }
  const box = (g, x, y, w, h, r, f) => { g.beginPath(); g.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)); g.fillStyle = f; g.fill(); };
  const oval = (g, x, y, a, b, f) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, TAU); g.fillStyle = f; g.fill(); };
  const FONT = 'Fredoka,ui-rounded,system-ui,sans-serif', word = (g, s, x, y, z, f) => { g.font = `700 ${z}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = f; g.fillText(s, x, y + z * .05); };
  /* The hive. o: wait (not next, so faded), hide (a mystery: a starry night sky, with a gold question mark), squash (0 to 1), turn, thin (0 to 1, how far it has turned side-on). */
  const BANDS = [[-29, 13, 15], [-19, 21, 17], [-6, 28, 18], [7, 25, 17]], MYSTERY = { face: '#3d1f73', lip: '#1b0c33', band: '#30175c', door: '#3d1f73', ink: '#ffc400', line: '#ffc400' }, STARS = [[-17, -11, 3.6], [18, -12, 2.6], [-21, 8, 2.8], [20, 7, 4], [-15, 18, 2.4], [0, -23, 2.8]];
  function hive(g, x, y, s, k, label, o = {}) {
    const c = o.hide ? MYSTERY : (o.wait ? soft : skin)[k], shape = d => { g.beginPath(); for (const [t, w, h] of BANDS) g.roundRect(-w, t + d, w * 2, h, h / 2); };
    g.save(); g.translate(x, y); if (o.turn) g.rotate(o.turn); g.scale(s * (1 - (o.thin || 0)), s); if (o.squash) { g.translate(0, 26); g.scale(1 + o.squash * .5, 1 - o.squash); g.translate(0, -26); }
    /* a mystery has a gold outline, which no real hive has */
    if (o.hide) { g.lineWidth = 5; g.strokeStyle = c.line; shape(4.5); g.stroke(); shape(0); g.stroke(); }
    shape(4.5); g.fillStyle = c.lip; g.fill(); shape(0); g.fillStyle = c.face; g.fill();
    g.save(); g.clip(); for (const [t, w, h] of BANDS) box(g, -w, t + h - 4.4, w * 2, 6, 3, c.band); g.restore();
    if (o.hide) for (const [a, b, r] of STARS) { g.beginPath(); for (let i = 0; i < 8; i++) { const q = i * TAU / 8, R = i % 2 ? r * .38 : r; g.lineTo(a + R * Math.sin(q), b - R * Math.cos(q)); } g.closePath(); g.fillStyle = '#ffe27a'; g.fill(); }
    else { g.beginPath(); g.ellipse(0, 24, 7, 7.5, 0, Math.PI, 0); g.fillStyle = c.door; g.fill(); }
    if (label === '✓') { g.beginPath(); g.moveTo(-9, 3); g.lineTo(-2.5, 9.5); g.lineTo(10, -4); g.lineCap = g.lineJoin = 'round'; g.lineWidth = 5; g.strokeStyle = c.ink; g.stroke(); }
    else if (o.hide) word(g, '?', 0, 1, 34, c.line); else word(g, label, 0, 3, 23, c.ink);
    g.restore();
  }
  /* A bee seen from above, facing right, in its hive's colour. pose: 0 to 1, wings forward to back. */
  const INKY = '#2b1226', deep = f => { const [r, g, b] = rgb(f); return r * .3 + g * .59 + b * .11 < 62; };
  function bee(g, pose, edge, k) {
    const f = skin[k].face, stripe = deep(f) ? pale(f, .6) : dark(f, .62);
    for (const z of [-1, 1]) { g.save(); g.translate(-1, z * 2); g.rotate(z * (.25 + pose * .6)); oval(g, -2.4, z * 6.2, 3.9, 6.6, '#ffffff'); if (edge) { g.strokeStyle = edge; g.lineWidth = .8; g.stroke(); } g.restore(); }
    oval(g, -2, 0, 8.9, 6.3, INKY); g.beginPath(); g.ellipse(-2, 0, 8, 5.4, 0, 0, TAU); g.fillStyle = f; g.fill(); g.save(); g.clip(); box(g, -6.2, -6, 1.7, 12, .8, stripe); box(g, -1.9, -6, 1.7, 12, .8, stripe); g.restore();
    oval(g, 6.2, 0, 3.7, 3.7, INKY); oval(g, 7.4, -1.5, 1, 1, '#fff'); oval(g, 7.4, 1.5, 1, 1, '#fff');
  }
  /* A leaf growing from x, y at angle a. */
  function leaf(g, x, y, l, a, f, edge, w) { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * .45, -l * .52, l, 0); g.quadraticCurveTo(l * .45, l * .52, 0, 0); g.closePath(); if (edge) { g.lineJoin = 'round'; g.lineWidth = w * 2; g.strokeStyle = edge; g.stroke(); } g.fillStyle = f; g.fill(); g.restore(); }
  /* Tied hives wear the same badge: its own shape and its own colour, so a pair can be told by either. n: which pair. */
  const BADGES = [['#f5141d', (g, r) => { g.scale(r / 11, r / 11); g.translate(-12, -12.6); g.fill(HEART); }],
    ['#0a4bff', (g, r) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * TAU / 10, R = i % 2 ? r * .46 : r; g.lineTo(R * Math.sin(a), -R * Math.cos(a)); } g.fill(); }],
    ['#8b3dff', (g, r) => { g.beginPath(); g.arc(0, 0, r * .9, .9, 5.4); g.arc(r * .42, -r * .1, r * .68, 5, 1.2, true); g.fill(); }],
    ['#009a3a', (g, r) => { g.beginPath(); for (let i = 0; i < 4; i++) g.lineTo(r * Math.sin(i * TAU / 4), -r * Math.cos(i * TAU / 4)); g.fill(); }],
    ['#ff7f00', (g, r) => { for (let i = 0; i < 3; i++) { const a = i * TAU / 3 - TAU / 4; oval(g, Math.cos(a) * r * .45, Math.sin(a) * r * .45, r * .5, r * .5, '#fff'); } }],
    ['#008296', (g, r) => { box(g, -r * .3, -r * .9, r * .6, r * 1.8, r * .2, '#fff'); box(g, -r * .9, -r * .3, r * 1.8, r * .6, r * .2, '#fff'); }]];
  function badge(g, x, y, r, n, lit) { const [c, draw] = BADGES[n % BADGES.length]; oval(g, x, y, r * 1.2, r * 1.2, lit ? '#fff' : '#2b1226'); oval(g, x, y, r, r, c); g.save(); g.translate(x, y); g.fillStyle = '#fff'; draw(g, r * .66); g.restore(); }
  /* Wings for a full hive about to leave. open: 0 to 1. */
  function wings(g, x, y, s, open, flap) { for (const z of [-1, 1]) { g.save(); g.translate(x + z * 21 * s, y - 9 * s); g.rotate(z * (.5 + flap * .35)); oval(g, z * 15 * s * open, -5 * s, 17 * s * open, 9 * s * open, '#ffffff'); oval(g, z * 15 * s * open, -2.5 * s, 12 * s * open, 5 * s * open, '#f6e6b8'); g.restore(); } }
  const HEART = new Path2D('M12 20.6C5.6 16.2 2.8 12.6 2.8 8.9 2.8 5.9 5 3.9 7.6 3.9c1.8 0 3.4 1 4.4 2.7 1-1.7 2.6-2.7 4.4-2.7 2.6 0 4.8 2 4.8 5 0 3.7-2.8 7.3-9.2 11.7z');
  return { dye, dark, pale, ramp, clamp, smooth, back, hex, ring, cell, box, oval, word, hive, bee, leaf, badge, tint: n => BADGES[n % BADGES.length][0], wings, HEART, face: k => skin[k].face, lip: k => skin[k].lip, ink: k => skin[k].ink };
})();
