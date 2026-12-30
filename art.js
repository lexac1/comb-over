/* Comb Over: how the pieces are drawn. Flat colour only: depth comes from a solid darker lower edge, never a gradient or a glow. */
const ART = (() => {
  const TAU = Math.PI * 2, rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  const mix = (a, b, t) => { const A = rgb(a), B = rgb(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  const dark = (c, t) => mix(c, '#2b1226', t), pale = (c, t) => mix(c, '#ffffff', t), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ramp = (t, a, b) => clamp((t - a) / (b - a));
  const smooth = t => t * t * (3 - 2 * t), back = (t, k = 1.9) => { t = clamp(t) - 1; return 1 + t * t * ((k + 1) * t + k); };
  /* Colours by number: face, lower edge, band, hole in the hive, writing. */
  let skin = [], soft = [];
  /* soft: the same colours faded toward the ground, for hives that are not next. */
  const dye = (pal, light, ground) => { soft = (skin = KEYS.map(n => { const f = pal[n]; return { face: f, lip: dark(f, .36), rim: dark(f, .2), band: dark(f, .13), door: dark(f, .7), ink: light.includes(n) ? dark(f, .8) : '#ffffff' }; })).map(c => Object.fromEntries(Object.entries(c).map(([k, v]) => [k, mix(v, ground, k === 'ink' ? .12 : .24)]))); };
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
  /* One cell of the picture. white: 0 to 1, how far it is lit up. */
  function cell(g, x, y, r, k, white = 0) { const c = skin[k]; if (!white) hex(g, x, y + r * .13, r, c.rim); hex(g, x, y - r * .05, r, white ? pale(c.face, white) : c.face); }
  const box = (g, x, y, w, h, r, f) => { g.beginPath(); g.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)); g.fillStyle = f; g.fill(); };
  const oval = (g, x, y, a, b, f) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, TAU); g.fillStyle = f; g.fill(); };
  const FONT = 'Fredoka,ui-rounded,system-ui,sans-serif', word = (g, s, x, y, z, f) => { g.font = `700 ${z}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = f; g.fillText(s, x, y + z * .05); };
  /* One mark per colour, on the hives and scattered through the comb, for eyes that can't tell the colours apart. */
  function mark(g, k, x, y, r) {
    g.strokeStyle = g.fillStyle = skin[k].ink; g.lineWidth = Math.max(1.3, r * .34); g.lineCap = 'round'; g.beginPath();
    const lines = a => { for (const [x1, y1, x2, y2] of a) { g.moveTo(x + r * x1, y + r * y1); g.lineTo(x + r * x2, y + r * y2); } g.stroke(); };
    if (k === 0) { g.arc(x, y, r * .55, 0, 7); g.fill(); } else if (k === 1) lines([[-1, 0, 1, 0]]);
    else if (k === 2) { g.arc(x, y, r * .75, 0, 7); g.stroke(); } else if (k === 3) { g.moveTo(x, y - r); g.lineTo(x + r, y + r * .7); g.lineTo(x - r, y + r * .7); g.closePath(); g.fill(); }
    else if (k === 4) lines([[-.7, -.7, .7, .7], [.7, -.7, -.7, .7]]); else if (k === 5) lines([[0, -1, 0, 1]]); else if (k === 6) lines([[-1, 0, 1, 0], [0, -1, 0, 1]]);
    else if (k === 7) lines([[-1, .4, 0, -.5], [0, -.5, 1, .4]]); else if (k === 8) g.fillRect(x - r * .6, y - r * .6, r * 1.2, r * 1.2); else if (k === 10) lines([[-.45, -.9, -.45, .9], [.45, -.9, .45, .9]]); else if (k === 11) lines([[-.8, .8, .8, -.8]]); else if (k === 12) lines([[-.8, -.8, .8, .8]]); else if (k === 9) lines([[-1, -.45, 1, -.45], [-1, .45, 1, .45]]);
    else if (k === 13) lines([[-1, -.4, 0, .5], [0, .5, 1, -.4]]); else if (k === 14) lines([[-.4, -1, .5, 0], [.5, 0, -.4, 1]]); else if (k === 15) lines([[.4, -1, -.5, 0], [-.5, 0, .4, 1]]);
    else if (k === 16) { g.moveTo(x, y + r); g.lineTo(x + r, y - r * .7); g.lineTo(x - r, y - r * .7); g.closePath(); g.fill(); } else if (k === 17) { g.moveTo(x, y - r); g.lineTo(x + r, y); g.lineTo(x, y + r); g.lineTo(x - r, y); g.closePath(); g.stroke(); }
    else if (k === 18) lines([[-.9, .5, .9, .5], [0, -.8, 0, .5]]); else if (k === 19) lines([[-.9, -.5, .9, -.5], [0, -.5, 0, .8]]); else if (k === 20) { g.moveTo(x, y - r); g.lineTo(x + r * .8, y); g.lineTo(x, y + r); g.lineTo(x - r * .8, y); g.closePath(); g.fill(); } else g.strokeRect(x - r * .7, y - r * .7, r * 1.4, r * 1.4);
  }
  /* The hive: whole when it is at the front or on a hook, low when it waits further back. o: low, marks, flip (mark on the right), squash (0 to 1), turn. */
  const TALL = [[-29, 13, 15], [-19, 21, 17], [-6, 28, 18], [7, 25, 17]], LOW = [[-12, 22, 14], [-2, 26, 15]];
  function hive(g, x, y, s, k, label, o = {}) {
    const c = (o.low ? soft : skin)[k], bands = o.low ? LOW : TALL, shape = d => { g.beginPath(); for (const [t, w, h] of bands) g.roundRect(-w, t + d, w * 2, h, h / 2); };
    g.save(); g.translate(x, y); if (o.turn) g.rotate(o.turn); g.scale(s, s); if (o.squash) { g.translate(0, 26); g.scale(1 + o.squash * .5, 1 - o.squash); g.translate(0, -26); }
    shape(4.5); g.fillStyle = c.lip; g.fill(); shape(0); g.fillStyle = c.face; g.fill();
    g.save(); g.clip(); for (const [t, w, h] of bands) box(g, -w, t + h - 4.4, w * 2, 6, 3, c.band); g.restore();
    if (!o.low) { g.beginPath(); g.ellipse(0, 24, 7, 7.5, 0, Math.PI, 0); g.fillStyle = c.door; g.fill(); }
    if (label === '✓') { g.beginPath(); g.moveTo(-9, 3); g.lineTo(-2.5, 9.5); g.lineTo(10, -4); g.lineCap = g.lineJoin = 'round'; g.lineWidth = 5; g.strokeStyle = c.ink; g.stroke(); }
    else word(g, label, 0, o.low ? .5 : 3, o.low ? 18 : 23, c.ink);
    if (o.marks) o.low ? mark(g, k, o.flip ? 18 : -18, 1, 3.4) : mark(g, k, 0, -20.5, 4);
    g.restore();
  }
  /* A bee seen from above, facing right. pose: 0 to 1, wings forward to back. */
  function bee(g, pose, edge) {
    for (const z of [-1, 1]) { g.save(); g.translate(-1, z * 2); g.rotate(z * (.25 + pose * .6)); oval(g, -2.4, z * 6.2, 3.9, 6.6, '#ffffff'); if (edge) { g.strokeStyle = edge; g.lineWidth = .8; g.stroke(); } g.restore(); }
    g.beginPath(); g.ellipse(-2, 0, 8, 5.4, 0, 0, TAU); g.fillStyle = '#ffc31f'; g.fill(); g.save(); g.clip(); box(g, -6.6, -6, 2.6, 12, 1, '#3a2016'); box(g, -1.9, -6, 2.6, 12, 1, '#3a2016'); g.restore();
    oval(g, 6, 0, 3.7, 3.7, '#3a2016'); oval(g, 7.2, -1.5, .9, .9, '#fff'); oval(g, 7.2, 1.5, .9, .9, '#fff');
  }
  /* A leaf growing from x, y at angle a, and a blossom. Both have a dark edge, so they stay clear on any ground. */
  function leaf(g, x, y, l, a, f, edge, w) { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * .45, -l * .52, l, 0); g.quadraticCurveTo(l * .45, l * .52, 0, 0); g.closePath(); if (edge) { g.lineJoin = 'round'; g.lineWidth = w * 2; g.strokeStyle = edge; g.stroke(); } g.fillStyle = f; g.fill(); g.restore(); }
  function blossom(g, x, y, r, f, edge, w) { for (const [d, c] of [[w, edge], [0, f]]) for (let i = 0; i < 5; i++) { const a = i * TAU / 5 - TAU / 4; oval(g, x + r * .56 * Math.cos(a), y + r * .56 * Math.sin(a), r * .44 + d, r * .44 + d, c); } oval(g, x, y, r * .36 + w * .7, r * .36 + w * .7, edge); oval(g, x, y, r * .36, r * .36, '#ffc31f'); }
  /* Wings for a full hive about to leave. open: 0 to 1. */
  function wings(g, x, y, s, open, flap) { for (const z of [-1, 1]) { g.save(); g.translate(x + z * 21 * s, y - 9 * s); g.rotate(z * (.5 + flap * .35)); oval(g, z * 15 * s * open, -5 * s, 17 * s * open, 9 * s * open, '#ffffff'); oval(g, z * 15 * s * open, -2.5 * s, 12 * s * open, 5 * s * open, '#f6e6b8'); g.restore(); } }
  const HEART = new Path2D('M12 20.6C5.6 16.2 2.8 12.6 2.8 8.9 2.8 5.9 5 3.9 7.6 3.9c1.8 0 3.4 1 4.4 2.7 1-1.7 2.6-2.7 4.4-2.7 2.6 0 4.8 2 4.8 5 0 3.7-2.8 7.3-9.2 11.7z');
  return { dye, dark, pale, ramp, clamp, smooth, back, hex, ring, cell, box, oval, word, mark, hive, bee, leaf, blossom, wings, HEART, face: k => skin[k].face, lip: k => skin[k].lip, ink: k => skin[k].ink };
})();
