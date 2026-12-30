/* Comb Over: the pictures. Each one is original and drawn as a formula.
   x and y run from -1 to 1, y downward; the function returns a colour name. */
const COL = { gold: '#ffc400', red: '#f5222d', blue: '#1b55f5', green: '#17a83c', violet: '#8b3dff', white: '#ffffff', navy: '#1c2a78', cyan: '#19b8f5', magenta: '#ee2a94', orange: '#ff7a00', black: '#1d1b26', grey: '#7b8496', crimson: '#b3122f', peach: '#ffc48a', lemon: '#fff06a', lime: '#9be02a', forest: '#0b6b3a', mint: '#a9f0c9', sky: '#8fdcff', lilac: '#cfa8ff', pink: '#ff8cc6', silver: '#c3cbd8' };
const KEYS = Object.keys(COL), BRIGHT = KEYS.slice(0, 10); /* the made-up pictures use the bright ten; the drawn ones use them all */
const { abs, sin, cos, hypot, atan2, sqrt, floor } = Math;
const E = (x, y, a, b, r, s = r) => ((x - a) / r) ** 2 + ((y - b) / s) ** 2 < 1;
const star = (x, y) => [[-.8, -.8], [-.35, -.9], [.55, -.86], [.86, -.35], [-.88, -.2], [.2, -.7], [.8, .2], [-.6, -.5]].some(([a, b]) => E(x, y, a, b, .045));

const PICS = [
  ['Sunflower', (x, y) => {
    const r = hypot(x, y + .25), a = atan2(y + .25, x);
    if (r < .13) return 'navy';
    if (r < .25) return 'orange';
    if (r < .42 + .05 * cos(a * 12)) return 'red';
    if (r < .6 + .1 * cos(a * 12)) return 'gold';
    if (abs(x) < .06 && y > 0 || E(x, y, .3, .62, .26, .13) || E(x, y, -.3, .78, .26, .13)) return 'green';
    if (E(x, y, -.75, -.72, .2, .1) || E(x, y, .74, -.6, .18, .09)) return 'white';
    return 'cyan';
  }],
  ['Rubber duck in shades', (x, y) => {
    if (y > .5) return y - .56 - .05 * sin(x * 12) < 0 ? 'white' : sin(y * 22 + sin(x * 6)) > .6 ? 'blue' : 'cyan';
    if (y > -.36 && y < -.2 && x > -.62 && x < -.02) return 'navy';
    if (E(x, y, -.68, -.1, .19, .09)) return 'red';
    if (E(x, y, -.3, -.25, .35)) return 'gold';
    if (E(x, y, .22, .26, .28, .16)) return 'white';
    if (E(x, y, .1, .32, .62, .36) || x > .5 && x < .88 && y > -.2 && y < .3 && y > .3 - (x - .4) * 1.05) return 'gold';
    if (E(x, y, .6, -.62, .12) || E(x, y, .3, -.8, .07) || E(x, y, .82, -.36, .06)) return 'white';
    return 'magenta';
  }],
  ['Smiling toadstool', (x, y) => {
    const a = abs(x);
    if (y > .78) return 'green';
    if (y < .12 && hypot(x, y * 1.05 - .1) < .76) return E(x, y, -.3, -.2, .14) || E(x, y, .32, -.12, .13) || E(x, y, .04, -.44, .12) || E(x, y, -.58, .02, .08) ? 'white' : 'red';
    if (y >= .12 && y < .22 && a < .5 - (y - .12) * 2) return 'magenta';
    if (y > .12 && a < .21) return E(a, y, .09, .46, .035, .05) || E(x, y, 0, .58, .07, .03) ? 'navy' : 'white';
    if (E(a, y, .72, -.72, .09) || E(x, y, -.8, .35, .07)) return 'gold';
    return 'violet';
  }],
  ['Fox at night', (x, y) => {
    const a = abs(x);
    if (E(a, y, .3, -.02, .075, .1) || E(x, y, 0, .5, .1, .075)) return 'navy';
    if (y < .75 && y > -.4 && a < .8 - (y + .35) * .66) return E(a, y, .44, .3, .3, .27) || E(x, y, 0, .52, .2, .24) ? 'white' : a < .07 && y < -.05 ? 'red' : 'gold';
    if (y > -.9 && y <= -.2 && abs(a - .5) < (y + .9) * .42) return abs(a - .5) < (y + .62) * .3 ? 'magenta' : 'red';
    if (y > .8) return 'green';
    return star(x, y) ? 'white' : 'blue';
  }],
  ['Cactus on holiday', (x, y) => {
    const a = abs(x);
    if (y > .45 && y < .92 && a < .46 - (y - .45) * .3) return y < .58 ? 'red' : 'orange';
    if (E(x, y, 0, -.76, .16, .13)) return 'magenta';
    if (y > -.44 && y < -.24 && a < .26) return a < .035 && y > -.36 ? 'green' : 'navy';
    if (a < .22 && y > -.7 && y <= .45) return E(x, y, 0, -.06, .1, .045) ? 'white' : a > .13 && a < .17 ? 'cyan' : 'green';
    if (y > -.32 && y < .08 && abs(a - .52) < .1 || abs(y - .05) < .09 && a < .6) return 'green';
    return E(x, y, .7, -.68, .2) ? 'white' : 'gold';
  }],
  ['Octopus', (x, y) => {
    const a = abs(x);
    if (E(a, y, .18, -.17, .055, .075)) return 'navy';
    if (E(a, y, .2, -.2, .13, .15)) return 'white';
    if (E(x, y, 0, .03, .09, .04)) return 'navy';
    if (E(a, y, .36, .02, .07, .05) || E(x, y, -.22, -.58, .09) || E(x, y, .1, -.64, .06)) return 'magenta';
    if (E(x, y, 0, -.26, .52, .48)) return 'violet';
    if (y > .05) for (let k = 0; k < 4; k++) {
      const c = a - (.1 + k * .2 + .06 * sin(y * 9 + k));
      if (abs(c) < .08 && y < .82 - k * .12) return c > .01 && (y * 7 + k * .3) % 1 < .4 ? 'magenta' : 'violet';
    }
    if (y > .84) return 'gold';
    return E(x, y, .78, -.6, .1) || E(x, y, .7, -.84, .06) || E(x, y, -.8, -.4, .08) || E(x, y, -.7, -.75, .12) ? 'cyan' : 'blue';
  }],
  ['Volcano', (x, y) => {
    const a = abs(x), l = abs(x + .07 * sin(y * 8));
    if (y > .72) return sin(x * 14 + y * 30) > .55 ? 'cyan' : 'blue';
    if (y > -.25 && a < .2 + (y + .25) * .72) return l < .05 ? 'gold' : l < .12 || abs(x - .12 - (y + .2) * .4) < .05 && y > -.1 ? 'red' : sin(x * 17) + sin(y * 13) > 1.2 ? 'navy' : 'orange';
    if (E(x, y, 0, -.38, .13, .2)) return 'gold';
    if (E(x, y, 0, -.44, .26, .3) || E(a, y, .44, -.3, .06) || E(a, y, .36, -.62, .05)) return 'red';
    if (E(x, y, -.38, -.8, .32, .14) || E(x, y, .36, -.84, .36, .13)) return 'white';
    return y > .35 ? 'magenta' : 'violet';
  }],
  ['Happy taco', (x, y) => {
    const a = abs(x), t = atan2(y - .3, x), k = .04 * sin(t * 22);
    if (y < .34 && E(x, y, 0, .34, .74, .7)) return E(a, y, .2, 0, .05, .075) || E(x, y, 0, .13, .09, .04) ? 'navy' : E(a, y, .36, .12, .07, .05) ? 'magenta' : sin(x * 19) * sin(y * 23) > .72 ? 'orange' : 'gold';
    if (y < .34 && E(x, y, 0, .3, .86 + k, .9 + k)) { const z = sin(t * 16); return z > .35 ? 'green' : z > -.45 ? 'red' : 'white'; }
    if (y >= .34 && y < .46 && a < .9) return 'white';
    if (y >= .46) return (floor(x * 4 + 9) + floor(y * 4)) & 1 ? 'blue' : 'white';
    return 'cyan';
  }],
  ['Night owl', (x, y) => {
    const a = abs(x);
    if (E(a, y, .24, -.2, .075)) return 'navy';
    if (E(a, y, .24, -.2, .15)) return 'gold';
    if (y > -.14 && y < .1 && a < (.1 - y) * .42) return 'red';
    if (E(a, y, .24, -.2, .24)) return 'white';
    if (y > .8 && y < .9) return 'green';
    if (E(a, y, .16, .8, .09, .06)) return 'gold';
    if (E(a, y, .52, .24, .15, .42)) return 'blue';
    if (E(x, y, 0, .42, .35, .36)) return sin(y * 20 - a * 14) > 0 ? 'white' : 'gold';
    if (E(x, y, 0, .14, .58, .68) || y > -.8 && y < -.3 && a > .2 && a < .5 && a > -.1 - y * .7) return 'orange';
    if (E(x, y, .76, -.72, .2)) return 'white';
    return star(x, y) ? 'cyan' : 'navy';
  }],
  ['Butterfly', (x, y) => {
    const a = abs(x), up = hypot(a - .46, y + .28), low = hypot(a - .36, y - .4);
    if (a < .06 && y > -.55 && y < .6) return 'navy';
    if (up < .08) return 'red';
    if (up < .19) return 'gold';
    if (up < .35) return 'violet';
    if (up < .43) return 'navy';
    if (low < .13) return 'white';
    if (low < .27) return 'magenta';
    if (low < .34) return 'navy';
    if (y < -.5 && y > -.92 && abs(a + (y + .45) * .5) < .04) return 'navy';
    return E(a, y, .86, .72, .08) || E(a, y, .88, -.84, .07) ? 'white' : 'green';
  }],
  ['Space bee', (x, y) => {
    const b = abs(x - .12);
    if (E(b, y, .13, -.18, .05, .08) || E(x, y, .12, -.02, .08, .035)) return 'navy';
    if (E(b, y, .23, -.06, .055, .04)) return 'magenta';
    if (E(x, y, .12, -.13, .31, .28)) return 'gold';
    if (y < -.35 && y > -.58 && abs(b - .12 - (-.35 - y) * .3) < .035) return 'orange';
    if (E(x, y, .12, -.2, .44, .42)) return 'cyan';
    if (E(x, y, .12, -.2, .54, .52)) return 'white';
    if (E(x, y, .12, .55, .33, .35)) return sin(y * 22) > 0 ? 'gold' : 'black';
    if (E(b, y, .44, .5, .2, .14)) return 'white';
    if (abs((x + .68) * .35 + (y - .62)) < .045 && x < -.24) return 'gold';
    if (E(x, y, -.68, .62, .27)) return sin(y * 20) > .3 ? 'violet' : 'magenta';
    return star(x, y) ? 'white' : 'navy';
  }],
  ['Whale in a hat', (x, y) => {
    const w = y - .5 - .04 * sin(x * 14);
    if (E(x, y, -.48, .14, .05, .06)) return 'navy';
    if (E(x, y, -.3, -.3, .2, .14) && y < -.24) return 'red';
    if (y > -.25 && y < -.19 && x > -.56 && x < -.04) return 'white';
    if (E(x, y, -.12, .22, .64, .42) && w < 0) return y > .34 - .1 * x && x < .3 ? sin(x * 26) > .3 ? 'magenta' : 'white' : 'violet';
    if (x > .38 && x < .76 && abs(y - .1 + (x - .42) * 1.05) < .12 || E(x, y, .58, -.34, .2, .09) || E(x, y, .88, -.3, .17, .09)) return 'violet';
    if (w > 0) return sin(y * 20 + sin(x * 8)) > .6 ? 'cyan' : 'blue';
    if (E(x, y, .1, -.66, .14, .08) || E(x, y, .3, -.56, .1, .07) || abs(x - .2) < .03 && y > -.6 && y < -.2) return 'cyan';
    return E(x, y, -.76, -.72, .17) ? 'red' : 'gold';
  }],
  ['Northern lights', (x, y) => {
    const v = y + .2 * sin(x * 3) + .05 * sin(x * 10), m = Math.min(abs(x + .45) * .95 - .02, abs(x - .42) * .85 + .1);
    if (y > .76) return sin(y * 30 + x * 3) > .4 ? 'green' : 'cyan';
    for (const [c, h] of [[-.82, .34], [-.6, .5], [.72, .4], [.9, .28]]) if (y > .76 - h && abs(x - c) < (y - .76 + h) * .3) return 'green';
    if (E(x, y, .1, .7, .06, .05)) return 'gold';
    if (y > .6 && abs(x - .1) < .14 || y > .48 && y <= .6 && abs(x - .1) < (y - .46) * 1.4) return 'orange';
    if (y > m) return y < m + .15 + .04 * sin(x * 30) ? 'white' : 'blue';
    if (v > -.68 && v < -.52) return 'green';
    if (v >= -.52 && v < -.4) return 'cyan';
    if (v > -.3 && v < -.2) return 'magenta';
    if (v >= -.2 && v < -.1) return 'violet';
    return star(x, y) ? 'white' : 'navy';
  }],
  ['Cat nap', (x, y) => {
    const h = abs(x + .3);
    if (abs(y - .3 - .05 * cos((h - .13) * 22)) < .03 && abs(h - .13) < .08) return 'navy';
    if (E(x, y, -.3, .42, .05, .035)) return 'magenta';
    if (E(x, y, -.3, .46, .16, .1)) return 'white';
    if (E(x, y, -.3, .32, .33, .26)) return h < .12 && y < .2 && sin(x * 40) > 0 ? 'black' : 'gold';
    if (y > -.08 && y < .2 && abs(h - .2) < (y + .08) * .5) return 'red';
    if (E(x, y, .08, .24, .66, .44) && y < .62) return sin(x * 15 + y * 4) > .45 && y < .18 ? 'orange' : x > .3 && y > .42 ? 'white' : 'gold';
    if (E(x, y, 0, .62, .92, .24)) return sin(x * 18) > .7 ? 'magenta' : 'red';
    if (x > .2 && x < .84 && y > -.88 && y < -.3) return x < .26 || x > .78 || y < -.82 || y > -.36 || abs(x - .52) < .03 ? 'white' : E(x, y, .67, -.64, .08) ? 'gold' : 'blue';
    return y > .76 ? 'orange' : 'violet';
  }],
  ['Goldfish', (x, y) => {
    if (E(x, y, -.48, -.12, .06)) return 'navy';
    if (E(x, y, -.48, -.12, .1)) return 'white';
    if (E(x, y, -.8, -.45, .1) || E(x, y, -.66, -.72, .07) || E(x, y, -.86, -.78, .05)) return 'cyan';
    if ((x / .62 + .18) ** 2 + (y / .42) ** 2 < 1) return x > -.2 && x < -.06 || x > .14 && x < .26 ? 'white' : 'gold';
    if (E(x, y, -.1, -.42, .26, .2) || x > .4 && x < .85 && abs(y) < (x - .3) * .95) return 'red';
    if (y > .76) return 'orange';
    return abs(x - .72 - .05 * sin(y * 12)) < .05 && y > .4 || abs(x + .7 - .05 * sin(y * 12)) < .05 && y > .25 ? 'green' : 'blue';
  }],
  ['Hot-air balloon', (x, y) => {
    const t = y * .92 + .28, a = abs(x);
    if (hypot(x, t) < .6) return abs(y + .28) < .07 ? 'white' : ['red', 'gold', 'violet', 'magenta'][(floor((x / sqrt(Math.max(.05, .37 - t * t)) + 1) * 3.5) + 8) % 4];
    if (y > .54 && y < .78 && a < .16) return sin(x * 40) > 0 || y < .6 ? 'orange' : 'gold';
    if (y > .3 && y <= .54 && abs(a - .15 - (.54 - y) * .5) < .025) return 'navy';
    if (y > .82 + .08 * sin(x * 5)) return 'green';
    return E(x, y, -.72, .42, .2, .09) || E(x, y, -.6, .35, .12, .09) || E(x, y, .74, .2, .18, .08) ? 'white' : 'cyan';
  }],
];
