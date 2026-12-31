import { describe, expect, it } from 'vitest';
import { act, answered, cardOf, GAMES, guestList, newFull, ORDER, P, porraRows, same, songList, suggest, tick, waiting, REF, TAPS } from './engine';
import { lines, IMPOSTOR, PORRA } from './bank/altres';
import { BETS, FRASES, MIL } from './bank/tancat';
import { WORDS } from './bank/paraules';
import { tempoErr } from './tempo';
import type { Full, GameId } from './types';

const seeded = (n: number) => () => { n = (n * 16807) % 2147483647; return n / 2147483647; };
const party = (n = 14, r = seeded(7)) => {
  let f = newFull('TEST');
  for (let i = 0; i < n; i++) f = act(f, 'p' + i, { t: 'join', name: 'J' + i, emoji: '🍇' }, 0, r);
  return act(f, null, { t: 'ctl', c: 'mix' }, 0, r);
};
/** A plausible answer for whoever is asked. */
function answer(f: Full, id: string, r: () => number): any {
  const g = f.s.g!, d = g.d, pick = (a: any[]) => a[Math.floor(r() * a.length)];
  switch (g.k + '/' + g.st) {
    case 'majoria/q': return pick(f.s.players).id;
    case 'cancons/q': return pick(songList());
    case 'pixels/q': case 'whats/q': return pick(d.co);
    case 'milio/q': return pick([d.ok, d.ok, d.ok, 0, -1]);
    case 'reves/rec': case 'reves/try': return 1;
    case 'excusa/write': return 'text de ' + id;
    case 'excusa/vote': return 0;
    case 'impostor/vote': return pick(d.speak.filter((x: string) => x !== id));
    case 'impostor/guess': return pick(d.opts);
  }
}

describe('banks', () => {
  it('every word has forbidden words and does not forbid itself', () => {
    const ws = lines(WORDS).map(cardOf);
    expect(ws.length).toBeGreaterThan(100);
    expect(new Set(ws.map((c) => c.w)).size).toBe(ws.length);
    for (const c of ws) { expect(c.f.length, c.w).toBe(5); expect(c.f.map((x) => x.toLowerCase())).not.toContain(c.w.toLowerCase()); }
  });
  it('impostor sets have 6 options', () => { for (const l of lines(IMPOSTOR)) expect(l.split('|').length).toBe(6); });
});

describe('teams', () => {
  it('17 people make 6+6+5, at random', () => {
    const f = party(17), g = party(17, seeded(99));
    expect(f.s.teams.map((_, t) => f.s.players.filter((p) => p.team === t).length)).toEqual([6, 6, 5]);
    expect(f.s.players.map((p) => p.team)).not.toEqual(g.s.players.map((p) => p.team));
  });
  it('guest list: numbers, nicknames, repeated names, notes', () => {
    expect(guestList('1.Anna\n2. Pau (Fletxa)\n5.Anna\n18. Joan (arriba tard)')).toEqual([{ n: 'Anna', a: undefined }, { n: 'Pau', a: 'Fletxa' }, { n: 'Anna 2', a: undefined }, { n: 'Joan', a: 'arriba tard' }]);
  });
  it('faces, own team name, and coming back from another browser', () => {
    const png = 'data:image/png;base64,AAAA'; let f = newFull('T');
    f = act(f, null, { t: 'ctl', c: 'own', a: { guests: 'Pau (fletxa)\nAnna' } }, 0); f = act(f, null, { t: 'ctl', c: 'app', a: { Fletxa: png } }, 0);
    f = act(f, 'aaaaaaaa', { t: 'join', name: 'Pau', emoji: 'x' }, 0); f = act(f, 'bbbbbbbb', { t: 'join', name: 'Anna', emoji: 'x' }, 0);
    expect(P(f.s, 'aaaaaaaa')!.fv).toBe(1); expect(P(f.s, 'bbbbbbbb')!.fv).toBeUndefined();
    f = act(f, 'bbbbbbbb', { t: 'team', name: 'Els millors', emoji: '🔥' }, 0); expect(f.s.teams[P(f.s, 'bbbbbbbb')!.team].name).toBe('Els millors');
    expect(act(f, 'cccccccc', { t: 'join', name: 'pau', emoji: 'x' }, 0)).toBe(f); // still connected
    f = tick(f, ['bbbbbbbb'], 1); f = act(f, 'cccccccc', { t: 'join', name: 'pau', emoji: 'x' }, 2);
    expect(f.s.players.length).toBe(2); expect(f.h.faces!['cccccccc']).toBe(png); expect(f.s.pres).toBe('cccccccc');
  });
  it('only the presenter and the screen control', () => {
    const f = party();
    expect(act(f, 'p5', { t: 'ctl', c: 'start', a: 'majoria' }, 0)).toBe(f);
    expect(act(f, 'p0', { t: 'ctl', c: 'start', a: 'majoria' }, 0).s.g?.k).toBe('majoria');
  });
});

for (const k of ORDER) for (const n of [2, 3, 7, 14]) if (k !== 'excusa' || n > 2) it(`${GAMES[k].name}: a whole game with ${n} players`, () => {
  const r = seeded(n * 31 + k.length); let f = party(n, r), now = 1000;
  f = act(f, null, { t: 'ctl', c: 'own', a: { whats: 'J0: hola\nJ1: ei: què\nAnna: res' } }, now, r); f = act(f, 'p0', { t: 'face', d: 'data:image/png;base64,AA' }, now, r); f = act(f, null, { t: 'ctl', c: 'pics', a: [{ id: 'q', n: 'Rosalía' }] }, now, r);
  f = act(f, null, { t: 'ctl', c: 'start', a: k as GameId }, now, r);
  expect(f.s.g?.k).toBe(k);
  let guard = 0;
  while (f.s.g && guard++ < 400) {
    now += 1000; const g = f.s.g;
    if (g.k === 'bomba' && g.st === 'play') {
      const rival = f.s.players.find((p) => p.team !== g.d.team)!;
      f = act(f, g.d.who, { t: 'bomb', x: g.x, i: g.d.i, v: 'ok' }, now, r); f = act(f, f.s.g!.d.who, { t: 'bomb', x: g.x, i: f.s.g!.d.i, v: 'ok' }, now, r);
      f = act(f, rival.id, { t: 'bomb', x: g.x, i: f.s.g!.d.i, v: 'bomb' }, now, r);
      const same = act(f, g.d.who, { t: 'bomb', x: g.x, i: 1, v: 'ok' }, now, r); expect(same).toBe(f); // old card
      f = tick(f, f.s.on, now + 61000, r); expect(f.s.g!.gain[g.d.team]).toBe(1); continue;
    }
    if ((g.k === 'duels' || g.k === 'mida') && g.st === 'play') { g.d.champs.forEach((id: string | null, i: number) => { if (id) f = act(f, id, { t: 'duel', x: g.x, score: i, txt: 'x' }, now, r); }); expect(f.s.g!.st).toBe('r'); continue; }
    if (g.k === 'porra' && g.st === 'write') { f = act(f, 'p1', { t: 'ans', x: g.x, v: PORRA.map(() => 'a') }, now, r); }
    const w = waiting(f.s);
    if (!w.length) { f = act(f, null, { t: 'ctl', c: 'next', a: g.x }, now, r); continue; }
    for (const id of w) if (f.s.g?.x === g.x) f = act(f, id, { t: 'ans', x: g.x, v: answer(f, id, r) }, now, r);
    expect(f.s.g?.x).not.toBe(g.x); // everybody answered → it moves on by itself
  }
  expect(f.s.g).toBeNull(); expect(f.s.phase).toBe('menu');
  f.s.log[0].pts.forEach((x, t) => { expect(Number.isFinite(x)).toBe(true); expect(f.s.teams[t].pts).toBe(x); });
  if (k === 'porra') expect(f.h.porra!.by).toEqual([{ name: 'J1', a: PORRA.map(() => 'a') }]);
  if (k === 'porra') { f = act(f, null, { t: 'ctl', c: 'porra' }, now, r); expect(f.s.g!.st).toBe('r'); f = act(f, null, { t: 'ctl', c: 'next' }, now, r); expect(f.s.g!.d.i).toBe(1); f = act(f, null, { t: 'ctl', c: 'back' }, now, r); expect(f.s.g!.d.i).toBe(0); expect(porraRows([{ name: 'x', a: [['A', 'B']] }, { name: 'y', a: [['B']] }, { name: 'z', a: [''] }], 0)).toEqual([{ v: 'B', who: ['x', 'y'] }, { v: 'A', who: ['x'] }]); }
});

it('a phone that disconnects does not block the step', () => {
  const r = seeded(3); let f = act(party(5, r), null, { t: 'ctl', c: 'start', a: 'majoria' }, 0, r); const x = f.s.g!.x;
  for (const id of ['p0', 'p1', 'p2', 'p3']) f = act(f, id, { t: 'ans', x, v: 'p1' }, 1, r);
  expect(f.s.g!.st).toBe('q'); expect(answered(f.s, 'p4')).toBe(false);
  f = tick(f, ['p0', 'p1', 'p2', 'p3'], 2, r); expect(f.s.g!.st).toBe('r'); expect(f.s.g!.d.top).toEqual(['p1']);
});
it('quiz: sooner is better, one try, and the team average counts', () => {
  const r = seeded(11); let f = act(party(6, r), null, { t: 'ctl', c: 'start', a: 'cancons', b: 1 }, 1000, r); const g = f.s.g!, d = g.d, bad = songList().find((x) => x !== d.right)!;
  expect(new Set(d.co).size).toBe(6); expect(d.co).toContain(d.right); expect(act(f, 'p0', { t: 'ans', x: g.x, v: 'una altra cosa' }, 1001, r)).toBe(f); // only songs from the list
  const team = (t: number) => f.s.players.filter((p) => p.team === t).map((p) => p.id), [a, b] = team(0), [c, e] = team(1), [h, i] = team(2);
  const say = (id: string, v: string, ms: number) => { f = act(f, id, { t: 'ans', x: g.x, v }, 1000 + ms, r); };
  say(a, d.right, 1000); say(b, d.right, 12000); say(c, bad, 1000); say(c, d.right, 1500); say(e, d.right, 26000); say(h, bad, 100); say(i, bad, 27000);
  expect(f.s.g!.st).toBe('r'); expect(f.s.g!.gain).toEqual([5, 1, 0]); // (5+4)/2, (0+1)/2 rounded, 0
});
it('al revés: same theme for every team, no phrase twice, the app checks the answer', () => {
  const r = seeded(21); let f = act(party(9, r), null, { t: 'ctl', c: 'pack', a: { frases: 'Primera del grup\nSegona del grup\nTercera del grup' } }, 0, r); f = act(f, null, { t: 'ctl', c: 'start', a: 'reves', b: 5 }, 0, r); expect(f.s.g!.n).toBe(15);
  const seen: string[] = [], th: string[] = [];
  while (f.s.g) { const g = f.s.g, d = g.d; if (g.st === 'rec') { seen.push(d.txt); th.push(d.tema.name); expect(d.from).not.toBe(d.team); expect(P(f.s, d.reader)!.team).toBe(d.from); expect(P(f.s, d.who)!.team).toBe(d.team); }
    if (g.st === 'play') { const me = f.s.players.find((p) => p.team === d.team)!.id, riv = f.s.players.find((p) => p.team !== d.team)!.id; expect(act(f, riv, { t: 'guess', x: g.x, v: d.txt }, 2, r)).toBe(f); f = act(f, me, { t: 'guess', x: g.x, v: 'una cosa ben diferent' }, 2, r); expect(f.s.g!.st).toBe('play'); f = act(f, me, { t: 'guess', x: g.x, v: (d.alt[0] ?? d.txt).toUpperCase() }, 2, r); expect(f.s.g!.st).toBe('r'); continue; }
    if (g.st === 'r') { expect(g.gain[d.team]).toBe(3); f = act(f, null, { t: 'ctl', c: 'next' }, 2, r); continue; }
    for (const id of waiting(f.s)) if (f.s.g?.x === g.x) f = act(f, id, { t: 'ans', x: g.x, v: 1 }, 2, r); }
  expect(new Set(seen).size).toBe(15); for (let i = 0; i < 15; i += 3) expect(new Set(th.slice(i, i + 3)).size).toBe(1); expect(new Set(th).size).toBe(4); expect(th[3]).toBe('Amics 2026');
});
it('al revés: phrases can be read in one go and are not repeated', () => {
  for (const F of FRASES) { expect(F.l.length).toBeGreaterThan(11); expect(new Set(F.l).size).toBe(F.l.length); for (const x of F.l) expect(x.split('|')[0].length).toBeLessThan(45); }
});
it('milionari: safe levels, lifelines only from your own team', () => {
  const r = seeded(31); let f = act(party(9, r), null, { t: 'ctl', c: 'start', a: 'milio' }, 0, r); f = act(f, null, { t: 'ctl', c: 'next' }, 1, r);
  const who = (t: number) => f.s.g!.d.t[t].who as string, say = (id: string, v: number) => { f = act(f, id, { t: 'ans', x: f.s.g!.x, v }, 2, r); };
  const mate = f.s.players.find((p) => p.team === 0 && p.id !== who(0))!.id, x = f.s.g!.x;
  expect(act(f, who(0), { t: 'life', x, k: 'tel', to: who(1) }, 2, r)).toBe(f);
  f = act(f, who(0), { t: 'life', x, k: 'tel', to: mate }, 2, r); f = act(f, mate, { t: 'help', x, v: 2 }, 2, r); expect(f.s.g!.d.t[0].tel.v).toBe(2);
  expect(act(f, who(1), { t: 'help', x, v: 1 }, 2, r)).toBe(f);
  f = act(f, who(0), { t: 'life', x, k: 'ff' }, 2, r); expect(f.s.g!.d.t[0].hide).not.toContain(f.s.g!.d.ok); expect(act(f, who(0), { t: 'life', x, k: 'ff' }, 2, r)).toBe(f);
  for (let i = 0; i < 10; i++) { const d = f.s.g!.d; say(who(0), d.ok); if (i <= 4) say(who(1), i < 4 ? d.ok : (d.ok + 1) % 4); if (i <= 5) say(who(2), i < 5 ? d.ok : -1); expect(f.s.g!.st).toBe('r'); if (i < 9) f = act(f, null, { t: 'ctl', c: 'next' }, 3, r); }
  expect(f.s.g!.gain).toEqual([10, 3, 5]); expect(f.s.teams.map((t) => t.pts)).toEqual([10, 3, 5]);
});
it('bet: 25–75 % of the points, won or lost', () => {
  const r = seeded(8); let f = party(6, r); [40, 10, 0].forEach((n, t) => { f = act(f, null, { t: 'ctl', c: 'pts', a: t, b: n }, 0, r); }); f = act(f, null, { t: 'ctl', c: 'start', a: 'aposta' }, 0, r);
  const m = (t: number) => f.s.players.find((p) => p.team === t)!.id; expect(act(f, m(0), { t: 'bet', x: f.s.g!.x, v: 80 }, 1, r)).toBe(f);
  [75, 50, 25].forEach((v, t) => { f = act(f, m(t), { t: 'bet', x: f.s.g!.x, v, lock: true }, 1, r); }); expect(f.s.g!.st).toBe('q');
  f = act(f, m(0), { t: 'tpick', x: f.s.g!.x, v: f.s.g!.d.ok }, 2, r); f = act(f, m(1), { t: 'tpick', x: f.s.g!.x, v: (f.s.g!.d.ok + 1) % 4 }, 2, r); f = act(f, null, { t: 'ctl', c: 'next' }, 3, r);
  expect(f.s.teams.map((t) => t.pts)).toEqual([70, 5, 0]);
});
it('question banks are complete', () => { for (const l of MIL.flat()) expect(new Set(l.split('|')).size, l).toBe(5); for (const l of BETS) expect(new Set(l.split('|')).size, l).toBe(6); });
it('a picture of a guest is asked among guests, and they do not count', () => {
  const r = seeded(2); let f = act(party(8, r), null, { t: 'ctl', c: 'pics', a: [{ id: 'q', n: 'J3 2' }] }, 0, r); f = act(f, null, { t: 'ctl', c: 'start', a: 'pixels', b: 1 }, 0, r);
  const d = f.s.g!.d; expect(d.right).toBe('J3'); expect(d.me).toBe('p3'); expect(d.co.every((x: string) => /^J\d$/.test(x))).toBe(true);
});
it('trap: somebody who is not here, and answering costs points', () => {
  const r = seeded(6); let f = act(party(8, r), null, { t: 'ctl', c: 'pics', a: [{ id: 'q', n: 'Absent', g: 1 }] }, 0, r); f = act(f, null, { t: 'ctl', c: 'start', a: 'pixels', b: 1 }, 0, r);
  const g = f.s.g!, d = g.d; expect(d.trap).toBe(true); expect(d.co.length).toBe(6); expect(d.co).not.toContain('Absent');
  const m = (t: number) => f.s.players.find((p) => p.team === t)!.id, say = (t: number, v: string) => act(f, m(t), { t: 'ans', x: g.x, v }, 1000, r);
  f = say(0, d.co[0]); expect(say(0, d.co[1])).toBe(f); expect(say(1, d.co[0])).toBe(f); f = say(1, d.co[1]); f = say(0, d.co[2]); f = act(f, null, { t: 'ctl', c: 'next' }, 2000, r);
  expect(f.s.g!.gain).toEqual([-4, -2, 0]); expect(f.s.teams.map((t) => t.pts)).toEqual([0, 0, 0]);
});
it('pixelats: the first right answer ends the round', () => {
  const r = seeded(6); let f = act(party(8, r), null, { t: 'ctl', c: 'pics', a: [{ id: 'q', n: 'Rosalía' }] }, 0, r); f = act(f, null, { t: 'ctl', c: 'start', a: 'pixels', b: 1 }, 0, r);
  const g = f.s.g!, m = f.s.players.find((p) => p.team === 1)!; f = act(f, m.id, { t: 'ans', x: g.x, v: 'Rosalía' }, 6000, r);
  expect(f.s.g!.st).toBe('r'); expect(f.s.g!.gain).toEqual([0, 4, 0]);
});
for (const T of [3, 4]) it(`l'excusa with ${T} teams: everybody judges the same, one answer per team, the most voted wins`, () => {
  const r = seeded(12); let f = act(party(17, r), null, { t: 'ctl', c: 'teams', a: T }, 0, r); f = act(f, null, { t: 'ctl', c: 'start', a: 'excusa' }, 0, r); expect(f.s.g!.n).toBe(2 * T); const j = Array(T).fill(0), of = (t: number) => f.s.players.filter((p) => p.team === t).map((p) => p.id);
  while (f.s.g) { const g = f.s.g, d = g.d;
    if (g.st === 'write') { j[d.jury]++; expect(d.pair.length).toBe(T - 1); expect(d.pair).not.toContain(d.jury); expect(act(f, of(d.jury)[0], { t: 'ans', x: g.x, v: 'jo' }, 1, r)).toBe(f);
      d.pair.forEach((t: number, i: number) => { const [a, b] = of(t); f = act(f, b, { t: 'ans', x: g.x, v: 'text ' + t }, 1, r); expect(act(f, a, { t: 'ans', x: g.x, v: 'segona' }, 1, r)).toBe(f); expect(f.s.g!.st).toBe(i < T - 2 ? 'write' : 'vote'); });
      expect(f.s.g!.d.texts.length).toBe(T - 1); continue; }
    if (g.st === 'vote') { const w = P(f.s, d.texts[1].pid)!.team; expect(act(f, d.texts[0].pid, { t: 'ans', x: g.x, v: 0 }, 1, r)).toBe(f); for (const [i, id] of of(d.jury).entries()) f = act(f, id, { t: 'ans', x: g.x, v: i ? 1 : 0 }, 1, r); expect(f.s.g!.st).toBe('r'); expect(f.s.g!.gain.map((x, t) => (x ? t : -1)).filter((t) => t >= 0)).toEqual([w]); expect(f.s.g!.gain[w]).toBe(3); }
    f = act(f, null, { t: 'ctl', c: 'next' }, 1, r); }
  expect(new Set(j)).toEqual(new Set([2]));
});
it('l\'excusa needs three teams', () => { const f = act(party(6), null, { t: 'ctl', c: 'teams', a: 2 }, 0); expect(act(f, null, { t: 'ctl', c: 'start', a: 'excusa' }, 0)).toBe(f); });
it('teams choose their name before the first game', () => {
  let f = party(6); f = act(f, null, { t: 'ctl', c: 'menu' }, 0); expect(f.s.phase).toBe('names');
  for (const t of [0, 1, 2]) f = act(f, f.s.players.find((p) => p.team === t)!.id, { t: 'team', name: 'Equip ' + t, emoji: '🔥' }, 0);
  f = act(f, null, { t: 'ctl', c: 'menu' }, 0); expect(f.s.phase).toBe('menu'); f = act(f, null, { t: 'ctl', c: 'lobby' }, 0); expect(act(f, null, { t: 'ctl', c: 'menu' }, 0).s.phase).toBe('menu');
});
it('only two passes per turn', () => {
  const r = seeded(4); let f = act(party(6, r), null, { t: 'ctl', c: 'start', a: 'bomba' }, 0, r); f = act(f, null, { t: 'ctl', c: 'next' }, 1, r);
  const pass = () => { const g = f.s.g!; return act(f, g.d.who, { t: 'bomb', x: g.x, i: g.d.i, v: 'pass' }, 2, r); };
  f = pass(); f = pass(); expect(f.s.g!.d.hits.length).toBe(2); expect(pass()).toBe(f);
});
it('impostor gives no points', () => { const r = seeded(9); let f = act(party(6, r), null, { t: 'ctl', c: 'start', a: 'impostor', b: 1 }, 0, r); while (f.s.g) f = act(f, null, { t: 'ctl', c: 'next' }, 1, r); expect(f.s.teams.map((t) => t.pts)).toEqual([0, 0, 0]); });
it('own words are used', () => {
  const r = seeded(5); let f = act(party(6, r), null, { t: 'ctl', c: 'own', a: { words: 'Xuxa: a, b', questions: 'Pròpia?' } }, 0, r);
  f = act(f, null, { t: 'ctl', c: 'start', a: 'majoria', b: 15 }, 0, r); const seen: string[] = [];
  while (f.s.g) { if (f.s.g.st === 'q') seen.push(f.s.g.d.q); f = act(f, null, { t: 'ctl', c: 'next' }, 1, r); }
  expect(seen).toContain('Pròpia?'); expect(new Set(seen).size).toBe(15);
});

describe('typing', () => {
  it('phrases: typos and spelling are forgiven, other words are not', () => {
    const t = 'Qui no té feina, el gat pentina';
    for (const x of ['qui no te feina el gat pentina', 'Qui no té feina el gat pantina', 'QUI NO TE FEYNA EL GAT PENTINA!', 'qui no tefeina el gat pentina']) expect(same(x, t), x).toBe(true);
    for (const x of ['qui no té feina el gos pentina', 'qui no té feina', 'el gat pentina', 'qui no té son el gat pentina', '']) expect(same(x, t), x).toBe(false);
    expect(same("l'home del sac", 'L’home del sac')).toBe(true); expect(same('l home del sac', "L'home del sac")).toBe(true); expect(same('lome del sac', "L'home del sac")).toBe(true);
  });
  it('songs: by title, artist, or with a typo', () => {
    const l = songList(); expect(new Set(l).size).toBe(l.length); expect(suggest('b', l)).toEqual([]);
    expect(suggest('boig', l)[0]).toBe('Boig per tu · Sau'); expect(suggest('emporda', l)).toContain("L'Empordà · Sopa de Cabra"); expect(suggest('sopa de cabra', l).length).toBeGreaterThan(1); expect(suggest('jenofer', l)).toContain('Jenifer · Els Catarres'); expect(suggest('zzzz', l)).toEqual([]);
    // every song can be reached by its own title
    for (const x of l) expect(suggest(x.split(' · ')[0], l, 8), x).toContain(x);
  });
});
it('tempo: exact is zero, late is measured, missing and extra taps cost', () => {
  const ok = Array.from({ length: TAPS }, (_, i) => (REF + i) * 600);
  expect(tempoErr(ok, 600).err).toBe(0); expect(tempoErr(ok.map((x) => x + 50), 600).err).toBeCloseTo(50);
  expect(tempoErr(ok.slice(1), 600).err).toBeCloseTo(300 / TAPS); expect(tempoErr([...ok, 6900], 600).err).toBeGreaterThan(300 / TAPS - 1); expect(tempoErr([], 600).err).toBe(300);
});
it('duels: title first, then who goes, then what it is; the last one stays unless somebody takes over', () => {
  const r = seeded(5); let f = act(party(9, r), null, { t: 'ctl', c: 'start', a: 'duels' }, 0, r); const nx = () => { f = act(f, null, { t: 'ctl', c: 'next' }, 1, r); };
  expect(f.s.g!.st).toBe('pick'); nx(); expect(f.s.g!.st).toBe('how'); const ch = [...f.s.g!.d.champs]; expect(ch.every(Boolean)).toBe(true); expect(act(f, 'p1', { t: 'champ', x: f.s.g!.x }, 1, r)).toBe(f);
  nx(); expect(f.s.g!.st).toBe('play'); nx(); nx(); expect(f.s.g!.st).toBe('pick'); expect(f.s.g!.d.champs).toEqual(ch);
  const o = f.s.players.find((p) => p.team === 1 && p.id !== ch[1])!.id; f = act(f, o, { t: 'champ', x: f.s.g!.x }, 1, r); expect(f.s.g!.d.champs).toEqual([ch[0], o, ch[2]]);
});
it('whats: everybody answers, the author too, and the points of the team add up', () => {
  const r = seeded(11); let f = act(party(9, r), null, { t: 'ctl', c: 'own', a: { whats: 'J0: hola' } }, 0, r); f = act(f, null, { t: 'ctl', c: 'start', a: 'whats', b: 1 }, 1000, r); const x = f.s.g!.x, bad = f.s.g!.d.co.find((n: string) => n !== 'J0');
  expect(waiting(f.s)).toContain('p0'); for (const p of f.s.players) f = act(f, p.id, { t: 'ans', x, v: p.team === 2 ? bad : 'J0' }, 1500, r);
  expect(f.s.g!.st).toBe('r'); expect(f.s.g!.gain).toEqual([15, 15, 0]);
});
it('bomba: one guesses all the turn, somebody else speaks at every word', () => {
  const r = seeded(4); let f = act(party(12, r), null, { t: 'ctl', c: 'start', a: 'bomba' }, 0, r); const d0 = f.s.g!.d, team = f.s.players.filter((p) => p.team === d0.team).map((p) => p.id), want = team.find((x) => x !== d0.guess)!, riv = f.s.players.find((p) => p.team !== d0.team)!.id;
  expect(act(f, riv, { t: 'champ', x: f.s.g!.x }, 1, r)).toBe(f); f = act(f, want, { t: 'champ', x: f.s.g!.x }, 1, r); expect(f.s.g!.d.guess).toBe(want); expect(act(f, riv, { t: 'go', x: f.s.g!.x }, 1, r)).toBe(f); f = act(f, want, { t: 'go', x: f.s.g!.x }, 1, r);
  const who: string[] = []; for (let i = 0; i < 6; i++) { const g = f.s.g!; who.push(g.d.who); expect(act(f, want, { t: 'bomb', x: g.x, i: g.d.i, v: 'ok' }, 2, r)).toBe(f); f = act(f, g.d.who, { t: 'bomb', x: g.x, i: g.d.i, v: 'ok' }, 2, r); }
  expect(who).not.toContain(want); expect(new Set(who).size).toBe(3); expect(who.slice(0, 3)).toEqual(who.slice(3));
});
