/* Comb Over: invented pictures, for every number after the drawn ones. Each maker takes a dice R and returns a name and a formula like the ones in pictures.js.
   The same number always gives the same picture. */
const dice = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const some = (R, a) => a[R() * a.length | 0], span = (R, a, b) => a + R() * (b - a);
const mixed = (R, a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = R() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
/* Backgrounds that never fight with what stands in front: two calm colours in a pattern. */
const GROUND = [['blue', 'sky'], ['plum', 'blue'], ['sky', 'cream'], ['leaf', 'sky'], ['lilac', 'pink'], ['plum', 'lilac'], ['pink', 'cream'], ['leaf', 'gold'], ['blue', 'lilac'], ['soil', 'plum']];
function ground(R, not = []) {
  const [p, q] = some(R, GROUND.filter(g => !g.some(c => not.includes(c)))), way = R() * 5 | 0, z = span(R, 3.2, 5), t = span(R, -.6, .6);
  const f = [(x, y) => sin((x + y * t) * z * 2) > .1, (x, y) => sin(hypot(x, y) * z * 2.4) > .1, (x, y) => sin(atan2(y, x) * (4 + (z | 0))) > 0, (x, y) => sin(y * z * 2 + sin(x * 4) * .6) > .1, (x, y) => (floor(x * z + 9) + floor(y * z + 9)) & 1][way];
  return { p, q, at: (x, y) => f(x, y) ? p : q };
}
const others = (R, ...used) => mixed(R, KEYS.filter(c => !used.includes(c)));

const MAKERS = [
  R => { /* a small monster, the same on both sides */
    const G = ground(R), [body, belly, horn, spot] = others(R, G.p, G.q, 'cream', 'plum'), eyes = 1 + R() * 3 | 0, w = span(R, .5, .66), h = span(R, .5, .66), up = R() * 3 | 0, teeth = R() < .6, z = span(R, 9, 15), dark = G.p === 'plum' || G.q === 'plum' ? 'soil' : 'plum';
    return [some(R, ['Grumbly', 'Wobbly', 'Bashful', 'Hungry', 'Sleepy', 'Cheeky', 'Fuzzy']) + ' ' + some(R, ['Blip', 'Gorp', 'Mumble', 'Snorf', 'Plonk', 'Zib', 'Noodle', 'Bogle']), (x, y) => {
      const a = abs(x), ex = eyes === 1 ? a : eyes === 2 ? abs(a - .24) : Math.min(a, abs(a - .34)), er = eyes === 1 ? .2 : .14;
      if (hypot(ex, y + .14) < er * .5) return dark; if (hypot(ex, y + .14) < er) return 'cream';
      if (E(x, y, 0, .24, .27, .12) && y > .2) return teeth && y < .28 && sin(x * 30) > 0 ? 'cream' : dark;
      if (E(x, y, 0, .58, w * .55, .2)) return belly;
      if (E(x, y, 0, .12, w, h)) return sin(x * z) * sin(y * z + 1) > .62 ? spot : body;
      if (up === 0 && abs(a - .34 - (y + .4) * -.3) < .1 + (y + .8) * .1 && y > -.82 && y < -.2) return horn;
      if (up === 1 && (E(a, y, .42, -.5, .2, .24))) return E(a, y, .42, -.5, .1, .13) ? spot : body;
      if (up === 2 && (E(a, y, .3, -.76, .1) || abs(a - .26) < .045 && y > -.76 && y < -.3)) return horn;
      if (E(a, y, w + .08, .24, .15, .1) || E(a, y, .26, .78, .18, .12)) return horn;
      return G.at(x, y);
    }];
  },
  R => { /* a fish */
    const [a, b, c, d] = others(R, 'blue', 'sky', 'plum', 'cream', 'leaf'), flip = R() < .5 ? -1 : 1, h = span(R, .32, .46), z = span(R, 9, 16), deep = R() < .5 ? 'blue' : 'plum', kind = R() * 3 | 0, k = span(R, 2, 6);
    return [some(R, ['Striped', 'Royal', 'Tiny', 'Lazy', 'Midnight', 'Lucky']) + ' ' + some(R, ['guppy', 'snapper', 'betta', 'wrasse', 'tang', 'minnow']), (x, y) => {
      x *= flip; if (E(x, y, -.42, -.08, .055)) return 'plum'; if (E(x, y, -.42, -.08, .11)) return 'cream';
      const inb = E(x, y, -.12, 0, .56, h);
      if (inb && x > -.22) return (kind === 0 ? sin(x * z) > .1 : kind === 1 ? sin(x * z) * sin(y * z) > .3 : sin(y * z * 1.3) > .2) ? b : a;
      if (inb) return c;
      if (x > .34 && x < .86 && abs(y) < (x - .24) * .78) return sin(y * 18) > .2 ? d : c;
      if (E(x, y, -.05, -h, .3, .2) || E(x, y, .02, h, .2, .16)) return d;
      if (y > .8 + .05 * sin(x * 7)) return 'soil';
      if (abs(x + .72 - .06 * sin(y * 11)) < .06 && y > .1 || abs(x - .74 - .06 * sin(y * 11)) < .06 && y > .45) return 'leaf';
      if (E(x, y, -.76, -.36, .08) || E(x, y, -.66, -.62, .11) || E(x, y, -.84, -.84, .07)) return 'cream';
      return sin(y * 9 + sin(x * k)) > .2 ? 'sky' : deep;
    }];
  },
  R => { /* a mandala */
    const c = mixed(R, KEYS), m = 5 + R() * 5 | 0, z = [0, .12, .26, .42, .58, .76, 1.5].map((v, i) => v + (i && i < 6 ? span(R, -.03, .03) : 0)), tw = span(R, -1.2, 1.2), g = [0, 1, 2, 3, 4, 5].map(() => span(R, .02, .09));
    return [some(R, ['Kaleidoscope', 'Mandala', 'Spinning plate', 'Rose window', 'Carnival wheel']), (x, y) => {
      const r = hypot(x, y), a = atan2(y, x) + r * tw;
      for (let i = 0; i < 6; i++) if (r < z[i + 1] + g[i] * cos(a * m * (i % 2 + 1))) return i === 0 ? c[0] : i % 2 ? (cos(a * m) > 0 ? c[i] : c[i + 1]) : cos(a * m * 2 + 1.5) > .3 ? c[i + 2] : c[i + 1];
      return c[8];
    }];
  },
  R => { /* hills, water and a big sun or moon */
    const [s1, s2, s3] = some(R, [['pink', 'gold', 'poppy'], ['plum', 'lilac', 'pink'], ['blue', 'sky', 'cream'], ['lilac', 'pink', 'gold']]), [h1, h2, h3] = some(R, [['soil', 'leaf', 'plum'], ['plum', 'soil', 'leaf'], ['blue', 'leaf', 'soil']]), sx = span(R, -.5, .5), sy = span(R, -.6, -.3), sr = span(R, .2, .32), p = [0, 1, 2, 3].map(() => R() * 7), boat = R() < .6, ball = s1 === 'gold' || s2 === 'gold' ? 'cream' : 'gold', water = h1 === 'blue' || s1 === 'blue' ? 'lilac' : 'blue';
    return [some(R, ['Sunset over', 'Morning at', 'Quiet night at', 'Postcard from', 'Storm near']) + ' ' + some(R, ['Lake Mellow', 'the Humps', 'Pine Bay', 'Copper Ridge', 'Far Harbour', 'the Twins']), (x, y) => {
      if (y > .5) { if (boat && y < .68 && abs(x + .3) < .26 - (y - .5) * .8) return 'poppy'; return sin(y * 26 + sin(x * 5)) > .35 || abs(x - sx) < .1 && sin(y * 40) > 0 ? (abs(x - sx) < .22 ? ball : 'sky') : water; }
      if (boat && x > -.32 && x < -.02 && y > .02 && x + .32 < (y - .02) * .62) return 'cream';
      if (y > .3 + .1 * sin(x * 3 + p[0])) return h3;
      if (y > .12 + .2 * sin(x * 2.6 + p[1])) return h2;
      const pk = Math.min(abs(x - .4 + p[2] * .05) * .9, abs(x + .5 - p[3] * .05) * 1.1 + .1) - .3; if (y > pk) return y < pk + .14 ? 'cream' : h1;
      if (hypot(x - sx, y - sy) < sr) return ball;
      return y + .06 * sin(x * 6) < -.6 ? s1 : y + .06 * sin(x * 6) < -.25 ? s2 : s3;
    }];
  },
  R => { /* a planet with a ring */
    const [a, b, c, ring, moon] = others(R, 'plum', 'blue', 'cream'), r = span(R, .42, .54), t = span(R, -.5, .5), z = span(R, 8, 13), sky = R() < .5 ? ['plum', 'blue'] : ['blue', 'plum'], mx = some(R, [-.7, .7]), nz = span(R, 2, 4);
    return ['Planet ' + some(R, ['Zorb', 'Pim', 'Ooloo', 'Gravy', 'Tock', 'Velma', 'Brindle', 'Quill']) + ' ' + (1 + R() * 9 | 0), (x, y) => {
      const u = x * cos(t) + y * sin(t), v = y * cos(t) - x * sin(t), d = (u / (r + .38)) ** 2 + (v / .2) ** 2, front = v > 0;
      if (d < 1 && d > .5 && (front || hypot(x, y) > r)) return d > .74 ? ring : 'cream';
      if (hypot(x, y) < r) return E(u, v, -.16, -.2, .12, .08) ? c : sin(v * z + sin(u * 4) * .5) > .1 ? a : b;
      if (E(x, y, mx, -.7, .16)) return E(x, y, mx + .05, -.66, .06) ? ring : moon;
      return star(x, y) || star(-y, x * .9) ? 'cream' : sin(x * nz + y * 3) + sin(y * nz * 1.4 - x * 2) > .5 ? sky[1] : sky[0];
    }];
  },
  R => { /* a butterfly or moth */
    const G = ground(R, ['plum']), [a, b, c, d] = others(R, G.p, G.q, 'plum'), u = span(R, .36, .45), l = span(R, .26, .34), z = 3 + R() * 4 | 0;
    return [some(R, ['Painted', 'Velvet', 'Lantern', 'Harlequin', 'Paper', 'Dusty']) + ' ' + some(R, ['moth', 'butterfly', 'skipper', 'swallowtail']), (x, y) => {
      const m = abs(x), up = hypot(m - .45, (y + .3) * 1.1), lo = hypot(m - .34, y - .4), t = atan2(y + .3, m - .45), q = atan2(y - .4, m - .34);
      if (m < .07 && y > -.5 && y < .66) return sin(y * 24) > .3 ? 'cream' : 'plum';
      if (y < -.48 && y > -.92 && abs(m - .05 + (y + .48) * .55) < .045) return 'plum';
      if (up < u * .3) return c; if (up < u * .8) return cos(t * z) > .1 ? a : b; if (up < u + .05) return 'plum';
      if (lo < l * .35) return a; if (lo < l * .8) return cos(q * z) > 0 ? d : c; if (lo < l + .05) return 'plum';
      return G.at(x, y);
    }];
  },
  R => { /* flowers in a vase */
    const G = ground(R, ['leaf']), [v1, v2, p1, p2, p3] = others(R, G.p, G.q, 'leaf'), n = 3 + R() * 2 | 0, fl = Array.from({ length: n }, (_, i) => [(i - (n - 1) / 2) * (1.24 / n) + span(R, -.06, .06), span(R, -.58, -.2) - (i % 2 ? .12 : 0), span(R, .2, .28), 5 + R() * 4 | 0, [p1, p2, p3][i % 3], [p2, p3, p1][i % 3]]), z = span(R, 14, 24);
    return [some(R, ['Kitchen', 'Birthday', 'Stolen', 'Sunday', 'Apology', 'Garden']) + ' ' + some(R, ['posy', 'bouquet', 'flowers', 'bunch']), (x, y) => {
      for (const [fx, fy, fr, m, c, e] of fl) { const r = hypot(x - fx, y - fy); if (r < fr * .36) return e; if (r < fr * (.86 + .2 * cos(atan2(y - fy, x - fx) * m))) return c; }
      if (y > .26 && y < .9 && abs(x) < .2 + .14 * sin((y - .2) * 4.2)) return sin(y * z) > 0 ? v1 : v2;
      if (y > -.4 && y < .3) for (const [fx, fy] of fl) if (y > fy && abs(x - fx * (1 - (y - fy) / (.34 - fy))) < .045) return 'leaf';
      if (y > -.1 && y < .24 && (E(x, y, .3, .1, .2, .09) || E(x, y, -.3, .06, .2, .09))) return 'leaf';
      return y > .84 ? 'soil' : G.at(x, y);
    }];
  },
  R => { /* a quilt */
    const c = mixed(R, KEYS), z = 2 + R() * 1.6, kind = R() * 4 | 0, s = span(R, .3, .5);
    return [some(R, ["Grandma's", 'Picnic', 'Harlequin', 'Attic', 'Winter', 'Patchwork']) + ' ' + some(R, ['quilt', 'blanket', 'rug', 'tiles']), (x, y) => {
      if (Math.max(abs(x), abs(y)) > .88) return sin(atan2(y, x) * 16) > 0 ? c[0] : c[7];
      const u = x * z + 20, v = y * z + 20, i = floor(u), j = floor(v), p = u - i - .5, q = v - j - .5, o = (i + j) & 1;
      if (kind === 0) return abs(p) + abs(q) < s ? c[1 + (i * 2 + j) % 3] : o ? c[4] : c[5];
      if (kind === 1) return hypot(p, q) < s * .5 ? c[6] : hypot(p, q) < s ? c[1 + (i + j * 2) % 3] : o ? c[4] : c[5];
      if (kind === 2) return p + q > 0 ? c[1 + (i + j) % 3] : c[4 + (i + 2 * j) % 3];
      return abs(p) > abs(q) ? (p > 0 ? c[1] : c[2 + (j & 1)]) : q > 0 ? c[4 + (i & 1)] : c[6];
    }];
  },
  R => { /* stained glass: every place takes the colour of the nearest pane, mirrored */
    const n = 9 + R() * 5 | 0, c = mixed(R, KEYS), at = Array.from({ length: n }, (_, i) => [R(), span(R, -1, 1), c[i % 8]]), lead = c[8], w = span(R, .05, .08);
    return [some(R, ['Chapel', 'Harbour', 'Cathedral', 'Lantern', 'Ice', 'Orchard']) + ' window', (x, y) => {
      const m = abs(x); let a = 9, b = 9, k = lead; for (const [u, v, e] of at) { const d = hypot(m - u, y - v); if (d < a) { b = a; a = d; k = e; } else if (d < b) b = d; }
      return hypot(x, y) < .16 ? c[9] : b - a < w ? lead : k;
    }];
  },
  R => { /* a tall cake */
    const G = ground(R), [a, b, c, d, e] = others(R, G.p, G.q, 'cream'), n = 1 + 2 * (R() * 2 | 0), z = span(R, 14, 22), k = span(R, 0, 6);
    return [some(R, ['Wobbly', 'Three-storey', 'Birthday', 'Royal', 'Midnight', 'Surprise']) + ' cake', (x, y) => {
      const m = abs(x);
      if (y > .78 && y < .88 && m < .86) return 'cream';
      for (const [t, h, w, p, q] of [[.34, .78, .7, a, b], [-.06, .34, .5, c, a], [-.4, -.06, .3, b, d]]) if (y > t && y <= h && m < w) return y < t + .1 + .05 * sin(x * z + k) ? 'cream' : (y - t) / (h - t) > .62 && (y - t) / (h - t) < .84 ? (sin(x * 20) > 0 ? q : e) : p;
      const cx = n === 1 ? m : Math.min(m, abs(m - .2)); if (y > -.68 && y <= -.4 && cx < .045) return sin(y * 40) > 0 ? e : 'cream'; if (E(cx, y, 0, -.76, .06, .1)) return y > -.74 ? 'gold' : 'poppy';
      return y >= .88 ? d : G.at(x, y);
    }];
  },
  R => { /* a robot */
    const G = ground(R, ['cream']), [a, b, c, d, e] = others(R, G.p, G.q, 'cream', 'plum'), eye = R() * 2 | 0, w = span(R, .4, .52), dark = G.p === 'plum' || G.q === 'plum' ? c : 'plum', z = span(R, 16, 28);
    return [some(R, ['Unit', 'Model', 'Helper', 'Bolt', 'Tin']) + ' ' + some(R, ['Seven', 'Bertie', 'Number Nine', 'Doris', 'X', 'Clank']), (x, y) => {
      const m = abs(x);
      if (E(x, y, 0, -.86, .1)) return 'poppy'; if (m < .04 && y < -.6 && y > -.86) return dark;
      if (eye ? E(m, y, .2, -.34, .12) : abs(m - .2) < .12 && abs(y + .34) < .09) return E(m, y, .2, -.34, .055) ? dark : 'cream';
      if (m < .26 && y > -.17 && y < -.05) return sin(x * z) > 0 ? dark : 'cream';
      if (m < w && y > -.62 && y < .02) return m > w - .08 ? b : a;
      if (m < .14 && y >= .02 && y < .1) return dark;
      if (m < w + .08 && y >= .1 && y < .66) return m < .26 && y > .2 && y < .5 ? (floor(x * 8 + 9) + floor(y * 8 + 9)) % 3 ? c : d : y > .58 ? e : b;
      if (m > w + .08 && m < w + .22 && y > .14 && y < .54) return a; if (E(m, y, w + .15, .6, .12)) return e;
      if (m > .1 && m < .32 && y >= .66 && y < .86) return a; if (m > .06 && m < .4 && y >= .86) return dark;
      return G.at(x, y);
    }];
  },
  R => { /* ice cream, piled too high */
    const G = ground(R, ['soil']), s = others(R, G.p, G.q, 'soil'), n = 2 + R() * 2 | 0, z = span(R, 11, 17), r = n === 2 ? .34 : .28;
    return [some(R, ['Double', 'Leaning', 'Melting', 'Heroic', 'Ill-advised', 'Seaside']) + ' ' + some(R, ['scoop', 'sundae', 'cone', 'gelato']), (x, y) => {
      if (E(x, y, .05, .02 - r * 1.25 * n - .02, .09)) return 'poppy';
      if (y > .14 && y < .96 && abs(x) < (.96 - y) * .46) return sin((x + y) * z * 1.5) > .5 || sin((x - y) * z * 1.5) > .5 ? 'soil' : 'gold';
      for (let i = 0; i < n; i++) { const cy = .02 - i * r * 1.25, cx = (i % 2 ? .07 : -.05); if (E(x, y, cx, cy, r + .05, r)) return sin(x * z + i) * sin(y * z + i * 2) > .6 ? s[i + 3] ?? 'cream' : y > cy + r * .55 && sin(x * 18 + i) > 0 ? s[(i + 1) % n] : s[i]; }
      if (E(x, y, -.05, .2, .34, .09)) return s[0];
      return G.at(x, y);
    }];
  },
];
function invent(n) { const R = dice(n * 2654435761 % 4294967296 + 17); for (let i = 0; i < 5; i++) R(); return MAKERS[n * 5 % MAKERS.length](R); }
