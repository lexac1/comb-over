/* Comb Over: what is collected and what it earns. No drawing here, so it can be tested alone. books.js says where each picture belongs.
   A prize has a key: p:book:page (every picture on it), g:book:page (three stars on all of them), b:book (the whole book), m:medal:step. sv.won holds the keys already paid. */
const TROPHY = (() => {
  const PLACE = {}; for (const b of BOOKS) b.pages.forEach((p, i) => p.forEach(n => PLACE[n] = { b, i }));
  const ALL = Object.keys(PLACE).length, found = sv => sv.done.filter(n => PLACE[n]);
  /* Medals climb in steps. of: how far along the player is. */
  const MEDALS = [
    { id: 'pics', name: 'Collector', what: 'pictures', c: '#ff7f00', at: [3, 10, 25, 50, 100, 200, 300, ALL], of: sv => found(sv).length },
    { id: 'stars', name: 'Perfect bee', what: 'three-star wins', c: '#c98200', at: [3, 10, 25, 50, 100, 200], of: sv => found(sv).filter(n => sv.stars[n] === 3).length },
    { id: 'streak', name: 'On a roll', what: 'wins in a row', c: '#008f35', at: [5, 10, 20, 40], of: sv => Math.max(sv.best || 0, sv.streak || 0) },
    { id: 'brave', name: 'Brave bee', what: 'wins on Wicked', c: '#a23bff', at: [1, 5, 15, 40, 100], of: sv => found(sv).filter(n => sv.at_[n] === 2).length }
  ];
  const step = (m, sv) => { const v = m.of(sv), s = m.at.filter(a => v >= a).length; return { v, s, next: m.at[s] ?? null, from: m.at[s - 1] ?? 0 }; };
  const page = (sv, b, i) => { const of = b.pages[i], got = of.filter(n => sv.done.includes(n)); return { of, got, full: got.length === of.length, gold: of.every(n => sv.stars[n] === 3 && sv.done.includes(n)) }; };
  const book = (sv, b) => { const all = b.pages.flat(), got = all.filter(n => sv.done.includes(n)).length, ps = b.pages.map((_, i) => page(sv, b, i)); return { all: all.length, got, full: got === all.length, cups: ps.filter(p => p.full).length, gold: ps.filter(p => p.gold).length, next: all.find(n => !sv.done.includes(n)) }; };
  /* Every prize earned and not yet paid. */
  function due(sv) {
    const out = [], won = sv.won || {}, add = k => { if (!won[k]) out.push(k); };
    for (const m of MEDALS) for (let i = 0; i < step(m, sv).s; i++) add(`m:${m.id}:${i}`);
    for (const b of BOOKS) { b.pages.forEach((_, i) => { const p = page(sv, b, i); if (p.full) add(`p:${b.id}:${i}`); if (p.gold) add(`g:${b.id}:${i}`); }); if (book(sv, b).full) add('b:' + b.id); }
    return out;
  }
  function prize(key) {
    const [t, id, i] = key.split(':'), b = BOOKS.find(v => v.id === id), m = MEDALS.find(v => v.id === id);
    if (t === 'p') return { key, t, b, i: +i, title: 'Page complete', sub: `${b.name}, page ${+i + 1}`, coins: 25, items: [] };
    if (t === 'g') return { key, t, b, i: +i, title: 'Gold cup', sub: `Three stars on every picture of ${b.name}, page ${+i + 1}`, coins: 50, items: [] };
    if (t === 'b') return { key, t, b, title: 'Book complete', sub: `All ${b.pages.flat().length} pictures of ${b.name}`, coins: 200, items: ['hook', 'swap', 'clear'] };
    return { key, t, m, i: +i, title: m.name, sub: `${m.at[i]} ${m.at[i] === 1 ? m.what.replace('wins', 'win') : m.what}`, coins: 20 * (+i + 1), items: +i && +i % 2 ? ['fast'] : [] };
  }
  return { PLACE, ALL, MEDALS, found, step, page, book, due, prize };
})();
