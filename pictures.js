/* Comb Over: the pictures. Each one is original and drawn as a formula.
   x and y run from -1 to 1, y downward; the function returns a colour name. */
const COL = { gold: '#f4a71d', poppy: '#e2492f', blue: '#3f6fd8', leaf: '#3f9150', lilac: '#b48cf0', cream: '#fff3d2', plum: '#7a2f78', sky: '#79d2f0', pink: '#ff9cc0', soil: '#a0673a' };
const KEYS = Object.keys(COL);
const { abs, sin, cos, hypot, atan2, sqrt, floor } = Math;
const E = (x, y, a, b, r, s = r) => ((x - a) / r) ** 2 + ((y - b) / s) ** 2 < 1;
const star = (x, y) => [[-.8, -.8], [-.35, -.9], [.55, -.86], [.86, -.35], [-.88, -.2], [.2, -.7], [.8, .2], [-.6, -.5]].some(([a, b]) => E(x, y, a, b, .045));

const PICS = [
  ['Sunflower', (x, y) => {
    const r = hypot(x, y + .25), a = atan2(y + .25, x);
    if (r < .13) return 'plum';
    if (r < .25) return 'soil';
    if (r < .42 + .05 * cos(a * 12)) return 'poppy';
    if (r < .6 + .1 * cos(a * 12)) return 'gold';
    if (abs(x) < .06 && y > 0 || E(x, y, .3, .62, .26, .13) || E(x, y, -.3, .78, .26, .13)) return 'leaf';
    if (E(x, y, -.75, -.72, .2, .1) || E(x, y, .74, -.6, .18, .09)) return 'cream';
    return 'sky';
  }],
  ['Rubber duck in shades', (x, y) => {
    if (y > .5) return y - .56 - .05 * sin(x * 12) < 0 ? 'cream' : sin(y * 22 + sin(x * 6)) > .6 ? 'blue' : 'sky';
    if (y > -.36 && y < -.2 && x > -.62 && x < -.02) return 'plum';
    if (E(x, y, -.68, -.1, .19, .09)) return 'poppy';
    if (E(x, y, -.3, -.25, .35)) return 'gold';
    if (E(x, y, .22, .26, .28, .16)) return 'cream';
    if (E(x, y, .1, .32, .62, .36) || x > .5 && x < .88 && y > -.2 && y < .3 && y > .3 - (x - .4) * 1.05) return 'gold';
    if (E(x, y, .6, -.62, .12) || E(x, y, .3, -.8, .07) || E(x, y, .82, -.36, .06)) return 'cream';
    return 'pink';
  }],
  ['Smiling toadstool', (x, y) => {
    const a = abs(x);
    if (y > .78) return 'leaf';
    if (y < .12 && hypot(x, y * 1.05 - .1) < .76) return E(x, y, -.3, -.2, .14) || E(x, y, .32, -.12, .13) || E(x, y, .04, -.44, .12) || E(x, y, -.58, .02, .08) ? 'cream' : 'poppy';
    if (y >= .12 && y < .22 && a < .5 - (y - .12) * 2) return 'pink';
    if (y > .12 && a < .21) return E(a, y, .09, .46, .035, .05) || E(x, y, 0, .58, .07, .03) ? 'plum' : 'cream';
    if (E(a, y, .72, -.72, .09) || E(x, y, -.8, .35, .07)) return 'gold';
    return 'lilac';
  }],
  ['Fox at night', (x, y) => {
    const a = abs(x);
    if (E(a, y, .3, -.02, .075, .1) || E(x, y, 0, .5, .1, .075)) return 'plum';
    if (y < .75 && y > -.4 && a < .8 - (y + .35) * .66) return E(a, y, .44, .3, .3, .27) || E(x, y, 0, .52, .2, .24) ? 'cream' : a < .07 && y < -.05 ? 'poppy' : 'gold';
    if (y > -.9 && y <= -.2 && abs(a - .5) < (y + .9) * .42) return abs(a - .5) < (y + .62) * .3 ? 'pink' : 'poppy';
    if (y > .8) return 'leaf';
    return star(x, y) ? 'cream' : 'blue';
  }],
  ['Cactus on holiday', (x, y) => {
    const a = abs(x);
    if (y > .45 && y < .92 && a < .46 - (y - .45) * .3) return y < .58 ? 'poppy' : 'soil';
    if (E(x, y, 0, -.76, .16, .13)) return 'pink';
    if (y > -.44 && y < -.24 && a < .26) return a < .035 && y > -.36 ? 'leaf' : 'plum';
    if (a < .22 && y > -.7 && y <= .45) return E(x, y, 0, -.06, .1, .045) ? 'cream' : a > .13 && a < .17 ? 'sky' : 'leaf';
    if (y > -.32 && y < .08 && abs(a - .52) < .1 || abs(y - .05) < .09 && a < .6) return 'leaf';
    return E(x, y, .7, -.68, .2) ? 'cream' : 'gold';
  }],
  ['Octopus', (x, y) => {
    const a = abs(x);
    if (E(a, y, .18, -.17, .055, .075)) return 'plum';
    if (E(a, y, .2, -.2, .13, .15)) return 'cream';
    if (E(x, y, 0, .03, .09, .04)) return 'plum';
    if (E(a, y, .36, .02, .07, .05) || E(x, y, -.22, -.58, .09) || E(x, y, .1, -.64, .06)) return 'pink';
    if (E(x, y, 0, -.26, .52, .48)) return 'lilac';
    if (y > .05) for (let k = 0; k < 4; k++) {
      const c = a - (.1 + k * .2 + .06 * sin(y * 9 + k));
      if (abs(c) < .08 && y < .82 - k * .12) return c > .01 && (y * 7 + k * .3) % 1 < .4 ? 'pink' : 'lilac';
    }
    if (y > .84) return 'gold';
    return E(x, y, .78, -.6, .1) || E(x, y, .7, -.84, .06) || E(x, y, -.8, -.4, .08) || E(x, y, -.7, -.75, .12) ? 'sky' : 'blue';
  }],
  ['Volcano', (x, y) => {
    const a = abs(x), l = abs(x + .07 * sin(y * 8));
    if (y > .72) return sin(x * 14 + y * 30) > .55 ? 'sky' : 'blue';
    if (y > -.25 && a < .2 + (y + .25) * .72) return l < .05 ? 'gold' : l < .12 || abs(x - .12 - (y + .2) * .4) < .05 && y > -.1 ? 'poppy' : sin(x * 17) + sin(y * 13) > 1.2 ? 'plum' : 'soil';
    if (E(x, y, 0, -.38, .13, .2)) return 'gold';
    if (E(x, y, 0, -.44, .26, .3) || E(a, y, .44, -.3, .06) || E(a, y, .36, -.62, .05)) return 'poppy';
    if (E(x, y, -.38, -.8, .32, .14) || E(x, y, .36, -.84, .36, .13)) return 'cream';
    return y > .35 ? 'pink' : 'lilac';
  }],
  ['Happy taco', (x, y) => {
    const a = abs(x), t = atan2(y - .3, x), k = .04 * sin(t * 22);
    if (y < .34 && E(x, y, 0, .34, .74, .7)) return E(a, y, .2, 0, .05, .075) || E(x, y, 0, .13, .09, .04) ? 'plum' : E(a, y, .36, .12, .07, .05) ? 'pink' : sin(x * 19) * sin(y * 23) > .72 ? 'soil' : 'gold';
    if (y < .34 && E(x, y, 0, .3, .86 + k, .9 + k)) { const z = sin(t * 16); return z > .35 ? 'leaf' : z > -.45 ? 'poppy' : 'cream'; }
    if (y >= .34 && y < .46 && a < .9) return 'cream';
    if (y >= .46) return (floor(x * 4 + 9) + floor(y * 4)) & 1 ? 'blue' : 'cream';
    return 'sky';
  }],
  ['Night owl', (x, y) => {
    const a = abs(x);
    if (E(a, y, .24, -.2, .075)) return 'plum';
    if (E(a, y, .24, -.2, .15)) return 'gold';
    if (y > -.14 && y < .1 && a < (.1 - y) * .42) return 'poppy';
    if (E(a, y, .24, -.2, .24)) return 'cream';
    if (y > .8 && y < .9) return 'leaf';
    if (E(a, y, .16, .8, .09, .06)) return 'gold';
    if (E(a, y, .52, .24, .15, .42)) return 'blue';
    if (E(x, y, 0, .42, .35, .36)) return sin(y * 20 - a * 14) > 0 ? 'cream' : 'gold';
    if (E(x, y, 0, .14, .58, .68) || y > -.8 && y < -.3 && a > .2 && a < .5 && a > -.1 - y * .7) return 'soil';
    if (E(x, y, .76, -.72, .2)) return 'cream';
    return star(x, y) ? 'sky' : 'plum';
  }],
  ['Butterfly', (x, y) => {
    const a = abs(x), up = hypot(a - .46, y + .28), low = hypot(a - .36, y - .4);
    if (a < .06 && y > -.55 && y < .6) return 'plum';
    if (up < .08) return 'poppy';
    if (up < .19) return 'gold';
    if (up < .35) return 'lilac';
    if (up < .43) return 'plum';
    if (low < .13) return 'cream';
    if (low < .27) return 'pink';
    if (low < .34) return 'plum';
    if (y < -.5 && y > -.92 && abs(a + (y + .45) * .5) < .04) return 'plum';
    return E(a, y, .86, .72, .08) || E(a, y, .88, -.84, .07) ? 'cream' : 'leaf';
  }],
  ['Space bee', (x, y) => {
    const b = abs(x - .12);
    if (E(b, y, .13, -.18, .05, .08) || E(x, y, .12, -.02, .08, .035)) return 'plum';
    if (E(b, y, .23, -.06, .055, .04)) return 'pink';
    if (E(x, y, .12, -.13, .31, .28)) return 'gold';
    if (y < -.35 && y > -.58 && abs(b - .12 - (-.35 - y) * .3) < .035) return 'soil';
    if (E(x, y, .12, -.2, .44, .42)) return 'sky';
    if (E(x, y, .12, -.2, .54, .52)) return 'cream';
    if (E(x, y, .12, .55, .33, .35)) return sin(y * 22) > 0 ? 'gold' : 'soil';
    if (E(b, y, .44, .5, .2, .14)) return 'cream';
    if (abs((x + .68) * .35 + (y - .62)) < .045 && x < -.24) return 'gold';
    if (E(x, y, -.68, .62, .27)) return sin(y * 20) > .3 ? 'lilac' : 'pink';
    return star(x, y) ? 'cream' : 'plum';
  }],
  ['Whale in a hat', (x, y) => {
    const w = y - .5 - .04 * sin(x * 14);
    if (E(x, y, -.48, .14, .05, .06)) return 'plum';
    if (E(x, y, -.3, -.3, .2, .14) && y < -.24) return 'poppy';
    if (y > -.25 && y < -.19 && x > -.56 && x < -.04) return 'cream';
    if (E(x, y, -.12, .22, .64, .42) && w < 0) return y > .34 - .1 * x && x < .3 ? sin(x * 26) > .3 ? 'pink' : 'cream' : 'lilac';
    if (x > .38 && x < .76 && abs(y - .1 + (x - .42) * 1.05) < .12 || E(x, y, .58, -.34, .2, .09) || E(x, y, .88, -.3, .17, .09)) return 'lilac';
    if (w > 0) return sin(y * 20 + sin(x * 8)) > .6 ? 'sky' : 'blue';
    if (E(x, y, .1, -.66, .14, .08) || E(x, y, .3, -.56, .1, .07) || abs(x - .2) < .03 && y > -.6 && y < -.2) return 'sky';
    return E(x, y, -.76, -.72, .17) ? 'poppy' : 'gold';
  }],
  ['Northern lights', (x, y) => {
    const v = y + .2 * sin(x * 3) + .05 * sin(x * 10), m = Math.min(abs(x + .45) * .95 - .02, abs(x - .42) * .85 + .1);
    if (y > .76) return sin(y * 30 + x * 3) > .4 ? 'leaf' : 'sky';
    for (const [c, h] of [[-.82, .34], [-.6, .5], [.72, .4], [.9, .28]]) if (y > .76 - h && abs(x - c) < (y - .76 + h) * .3) return 'leaf';
    if (E(x, y, .1, .7, .06, .05)) return 'gold';
    if (y > .6 && abs(x - .1) < .14 || y > .48 && y <= .6 && abs(x - .1) < (y - .46) * 1.4) return 'soil';
    if (y > m) return y < m + .15 + .04 * sin(x * 30) ? 'cream' : 'blue';
    if (v > -.68 && v < -.52) return 'leaf';
    if (v >= -.52 && v < -.4) return 'sky';
    if (v > -.3 && v < -.2) return 'pink';
    if (v >= -.2 && v < -.1) return 'lilac';
    return star(x, y) ? 'cream' : 'plum';
  }],
  ['Cat nap', (x, y) => {
    const h = abs(x + .3);
    if (abs(y - .3 - .05 * cos((h - .13) * 22)) < .03 && abs(h - .13) < .08) return 'plum';
    if (E(x, y, -.3, .42, .05, .035)) return 'pink';
    if (E(x, y, -.3, .46, .16, .1)) return 'cream';
    if (E(x, y, -.3, .32, .33, .26)) return h < .12 && y < .2 && sin(x * 40) > 0 ? 'soil' : 'gold';
    if (y > -.08 && y < .2 && abs(h - .2) < (y + .08) * .5) return 'poppy';
    if (E(x, y, .08, .24, .66, .44) && y < .62) return sin(x * 15 + y * 4) > .45 && y < .18 ? 'soil' : x > .3 && y > .42 ? 'cream' : 'gold';
    if (E(x, y, 0, .62, .92, .24)) return sin(x * 18) > .7 ? 'pink' : 'poppy';
    if (x > .2 && x < .84 && y > -.88 && y < -.3) return x < .26 || x > .78 || y < -.82 || y > -.36 || abs(x - .52) < .03 ? 'cream' : E(x, y, .67, -.64, .08) ? 'gold' : 'blue';
    return y > .76 ? 'soil' : 'lilac';
  }],
  ['Goldfish', (x, y) => {
    if (E(x, y, -.48, -.12, .06)) return 'plum';
    if (E(x, y, -.48, -.12, .1)) return 'cream';
    if (E(x, y, -.8, -.45, .1) || E(x, y, -.66, -.72, .07) || E(x, y, -.86, -.78, .05)) return 'sky';
    if ((x / .62 + .18) ** 2 + (y / .42) ** 2 < 1) return x > -.2 && x < -.06 || x > .14 && x < .26 ? 'cream' : 'gold';
    if (E(x, y, -.1, -.42, .26, .2) || x > .4 && x < .85 && abs(y) < (x - .3) * .95) return 'poppy';
    if (y > .76) return 'soil';
    return abs(x - .72 - .05 * sin(y * 12)) < .05 && y > .4 || abs(x + .7 - .05 * sin(y * 12)) < .05 && y > .25 ? 'leaf' : 'blue';
  }],
  ['Hot-air balloon', (x, y) => {
    const t = y * .92 + .28, a = abs(x);
    if (hypot(x, t) < .6) return abs(y + .28) < .07 ? 'cream' : ['poppy', 'gold', 'lilac', 'pink'][(floor((x / sqrt(Math.max(.05, .37 - t * t)) + 1) * 3.5) + 8) % 4];
    if (y > .54 && y < .78 && a < .16) return sin(x * 40) > 0 || y < .6 ? 'soil' : 'gold';
    if (y > .3 && y <= .54 && abs(a - .15 - (.54 - y) * .5) < .025) return 'plum';
    if (y > .82 + .08 * sin(x * 5)) return 'leaf';
    return E(x, y, -.72, .42, .2, .09) || E(x, y, -.6, .35, .12, .09) || E(x, y, .74, .2, .18, .08) ? 'cream' : 'sky';
  }],
];
