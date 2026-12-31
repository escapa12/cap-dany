import { describe, expect, it } from 'vitest';
import { act, answered, cardOf, GAMES, guestList, newFull, ORDER, P, tick, waiting } from './engine';
import { lines, IMPOSTOR, PORRA } from './bank/altres';
import { WORDS } from './bank/paraules';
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
    case 'cancons/q': case 'pixels/q': case 'whats/q': return pick(d.co);
    case 'imita/play': return { c: pick(d.co), p: pick(d.po) };
    case 'reves/play': return { c: pick(d.co) };
    case 'imita/rec': case 'reves/rec': return 1;
    case 'excusa/write': return 'text de ' + id;
    case 'excusa/vote': return pick(d.texts.map((x: any, i: number) => ({ x, i })).filter(({ x }: any) => P(f.s, x.pid)!.team !== P(f.s, id)!.team)).i;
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

for (const k of ORDER) for (const n of [2, 3, 7, 14]) it(`${GAMES[k].name}: a whole game with ${n} players`, () => {
  const r = seeded(n * 31 + k.length); let f = party(n, r), now = 1000;
  f = act(f, null, { t: 'ctl', c: 'own', a: { whats: 'J0: hola\nJ1: ei: què\nAnna: res' } }, now, r); f = act(f, 'p0', { t: 'face', d: 'data:image/png;base64,AA' }, now, r); f = act(f, null, { t: 'ctl', c: 'pics', a: [{ id: 'q', n: 'Rosalía' }] }, now, r);
  f = act(f, null, { t: 'ctl', c: 'start', a: k as GameId }, now, r);
  expect(f.s.g?.k).toBe(k);
  let guard = 0;
  while (f.s.g && guard++ < 400) {
    now += 1000; const g = f.s.g;
    if (g.k === 'bomba' && g.st === 'play') {
      const rival = f.s.players.find((p) => p.team !== g.d.team)!;
      f = act(f, g.d.who, { t: 'bomb', x: g.x, i: g.d.i, v: 'ok' }, now, r); f = act(f, g.d.who, { t: 'bomb', x: g.x, i: f.s.g!.d.i, v: 'ok' }, now, r);
      f = act(f, rival.id, { t: 'bomb', x: g.x, i: f.s.g!.d.i, v: 'bomb' }, now, r);
      const same = act(f, g.d.who, { t: 'bomb', x: g.x, i: 1, v: 'ok' }, now, r); expect(same).toBe(f); // old card
      f = tick(f, f.s.on, now + 61000, r); expect(f.s.g!.gain[g.d.team]).toBe(1); continue;
    }
    if (g.k === 'duels' && g.st === 'play') { g.d.champs.forEach((id: string | null, i: number) => { if (id) f = act(f, id, { t: 'duel', x: g.x, score: i, txt: 'x' }, now, r); }); expect(f.s.g!.st).toBe('r'); continue; }
    if (g.k === 'porra' && g.st === 'write') { f = act(f, 'p1', { t: 'ans', x: g.x, v: PORRA.map(() => 'a') }, now, r); }
    const w = waiting(f.s);
    if (!w.length) { f = act(f, null, { t: 'ctl', c: 'next', a: g.x }, now, r); continue; }
    for (const id of w) if (f.s.g?.x === g.x) f = act(f, id, { t: 'ans', x: g.x, v: answer(f, id, r) }, now, r);
    expect(f.s.g?.x).not.toBe(g.x); // everybody answered → it moves on by itself
  }
  expect(f.s.g).toBeNull(); expect(f.s.phase).toBe('menu');
  f.s.log[0].pts.forEach((x, t) => { expect(Number.isFinite(x)).toBe(true); expect(f.s.teams[t].pts).toBe(x); });
  if (k === 'porra') expect(f.h.porra!.by).toEqual([{ name: 'J1', a: PORRA.map(() => 'a') }]);
});

it('a phone that disconnects does not block the step', () => {
  const r = seeded(3); let f = act(party(5, r), null, { t: 'ctl', c: 'start', a: 'majoria' }, 0, r); const x = f.s.g!.x;
  for (const id of ['p0', 'p1', 'p2', 'p3']) f = act(f, id, { t: 'ans', x, v: 'p1' }, 1, r);
  expect(f.s.g!.st).toBe('q'); expect(answered(f.s, 'p4')).toBe(false);
  f = tick(f, ['p0', 'p1', 'p2', 'p3'], 2, r); expect(f.s.g!.st).toBe('r'); expect(f.s.g!.d.top).toEqual(['p1']);
});
it('quiz: sooner is better, one try, and the team average counts', () => {
  const r = seeded(11); let f = act(party(6, r), null, { t: 'ctl', c: 'start', a: 'cancons', b: 1 }, 1000, r); const g = f.s.g!, d = g.d, bad = d.co.find((x: string) => x !== d.right);
  expect(new Set(d.co).size).toBe(6); expect(d.co).toContain(d.right);
  const team = (t: number) => f.s.players.filter((p) => p.team === t).map((p) => p.id), [a, b] = team(0), [c, e] = team(1), [h, i] = team(2);
  const say = (id: string, v: string, ms: number) => { f = act(f, id, { t: 'ans', x: g.x, v }, 1000 + ms, r); };
  say(a, d.right, 1000); say(b, d.right, 12000); say(c, bad, 1000); say(c, d.right, 1500); say(e, d.right, 26000); say(h, bad, 100); say(i, bad, 27000);
  expect(f.s.g!.st).toBe('r'); expect(f.s.g!.gain).toEqual([4, 1, 0]); // (5+3)/2, (0+1)/2 rounded, 0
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
