// The rules of the night. Pure: the host device owns the state and calls act() / tick(); phones only see S.
import type { Full, Game, GameId, H, Pid, Player, S } from './types';
import { WORDS } from './bank/paraules';
import { SONGS_IT } from './bank/cancons';
import { BETS, FRASES, MIL } from './bank/tancat';
import { PAIRS } from './mida/mida';
import { FACES_FAMOUS, IMPOSTOR, lines, PORRA, QUESTIONS, SITUATIONS } from './bank/altres';

export type Rnd = () => number;
export const GAMES: Record<GameId, { name: string; emoji: string; how: string; when: string; n: number; /** just for fun: gives no points */ fora?: boolean; /** retired: not in the menu */ off?: boolean }> = {
  majoria: { name: 'Qui de nosaltres?', emoji: '🫵', when: 'Aperitiu', n: 10, how: 'Surt una pregunta i cadascú vota una persona des del mòbil. Puntues si votes com la majoria, no si tens raó.' },
  bomba: { name: 'Paraula bomba', emoji: '💣', when: 'Després de sopar', n: 2, how: 'Una persona de l\'equip endevina durant 60 segons. Els companys li fan endevinar paraules sense dir les prohibides: un cada paraula, per torns, i només la veu qui parla. Els rivals ho veuen tot i tenen el botó de BOMBA. Encert +1, bomba −1.' },
  duels: { name: 'Duels en directe', emoji: '⚔️', when: 'Entre jocs', n: 5, how: 'Cada equip envia un campió. Cinc proves ràpides: primer en surt només el títol, decidiu qui hi va i llavors s\'explica. Tothom ho segueix en directe a la pantalla. 5, 3 i 1 punts.' },
  reves: { name: 'Al revés', emoji: '🔄', when: 'Plat fort', n: 3, how: 'L\'app dona una frase secreta d\'un tema: frases fetes, pel·lícules, amics 2026… Algú la grava d\'amagat, l\'app la fa sonar al revés i el rival l\'ha d\'imitar davant de tothom. L\'app torna a girar la gravació i el seu equip ha d\'escriure quina frase era: 5 punts a la primera, 3 a la segona i 1 a la tercera.' },
  excusa: { name: 'L\'excusa', emoji: '🤥', when: 'Sobretaula', n: 2, how: 'Un equip fa de jurat i els altres escriuen la seva excusa. Hi pot escriure tothom, però de cada equip només compta la primera que s\'envia. El jurat les llegeix sense saber de qui són i cadascú vota. L\'equip més votat s\'endú 3 punts. Tots els equips fan de jurat les mateixes vegades.' },
  impostor: { name: 'L\'impostor', emoji: '🕵️', when: 'Fora de concurs', fora: true, n: 1, how: 'Tothom rep la mateixa paraula menys l\'impostor. Per torns, dieu una paraula que hi tingui relació. Després, voteu qui dissimula.' },
  cancons: { name: 'Quina cançó és?', emoji: '🎵', when: 'Plat fort', n: 10, how: 'Sona un tros de cançó. Escriu el títol o el grup al mòbil i tria-la dels suggeriments. Al cap de 10 segons, a qui encara no hagi respost li surten sis opcions. Com abans encertes, més punts. Només un intent.' },
  pixels: { name: 'Pixelats', emoji: '🟪', when: 'Plat fort', n: 10, how: 'Una foto pixelada que es va veient més clara. El primer que l\'encerta s\'endú els punts per al seu equip: 5 si és de seguida, 1 al final. Si falles, l\'equip perd 2 punts i queda bloquejat fins que un altre equip ho provi. Compte: hi ha trampes, gent que avui no hi és.' },
  whats: { name: 'Qui ho ha escrit?', emoji: '💬', when: 'Sobretaula', n: 10, how: 'Surt un missatge real del grup de WhatsApp. Qui el va escriure? Respon tothom i se sumen els punts de tot l\'equip. Com abans encertes, més punts. Només un intent.' },
  mida: { name: 'Qui la té més gran?', emoji: '📏', when: 'Entre jocs', n: 3, how: 'Un campió per equip. Surten dos objectes: el blau ja és a escala i cal posar el groc a la mida que toca. Tothom ho veu en directe. Guanya qui s\'hi acosta més.' },
  milio: { name: 'Qui vol ser milionari?', emoji: '🤑', when: 'Plat fort', n: 10, how: 'Un concursant per equip i deu preguntes, cada cop més difícils. Tres comodins: 50 %, el públic (vota el teu equip) i la trucada (tries un company). Si falles, caus fins a l\'últim nivell segur: el 3 o el 6. També et pots plantar.' },
  aposta: { name: 'L\'aposta final', emoji: '🎰', when: 'Per acabar', n: 1, how: 'Surt la temàtica. Cada equip aposta entre el 25 % i el 75 % dels seus punts. Després surt la pregunta: si l\'encerteu, els sumeu; si no, els perdeu.' },
  porra: { name: 'La porra del 2027', emoji: '🔮', when: 'Abans de les campanades', n: 1, how: 'Cadascú fa les seves prediccions per al 2027: qui es casarà, qui tindrà un fill… Es pot triar més d\'una persona. Quan hi siguin totes, es miren els resultats i es guarden per comprovar-los d\'aquí un any. No puntua.' },
};
export const ORDER: GameId[] = ['majoria', 'cancons', 'bomba', 'duels', 'mida', 'milio', 'pixels', 'reves', 'whats', 'excusa', 'aposta', 'porra', 'impostor'];
export const TEAMS = [
  { name: 'Els del cava', emoji: '🍾', color: '#ffcc33' }, { name: 'Els del raïm', emoji: '🍇', color: '#b98bff' },
  { name: 'Els del cotilló', emoji: '🥳', color: '#ff6f9c' }, { name: 'Els de l\'endemà', emoji: '🤕', color: '#5bd0e3' },
];
/** El tempo: beats to listen to, and taps to give afterwards */
export const REF = 8, TAPS = 16;
/** `tease` is all they know when they choose who goes */
export const DUELS = [
  { id: 'raims', tease: 'Les dotze', te: '🕛', name: 'Els dotze raïms', emoji: '🍇', how: 'Toca els raïms en ordre, de l\'1 al 12, tan de pressa com puguis.', max: 40 },
  { id: 'cava', tease: 'El brindis', te: '🥂', name: 'Descorxa el cava', emoji: '🍾', how: 'Toca l\'ampolla tants cops com puguis en 10 segons.', max: 12 },
  { id: 'para', tease: 'L\'any nou', te: '📅', name: 'Para\'t a 20,27', emoji: '⏱️', how: 'Atura el rellotge a 20,27 segons. Als 4 segons desapareix i comptes tu.', max: 35 },
  { id: 'esquiva', tease: 'La ressaca', te: '🤕', name: 'Esquiva els taps', emoji: '☄️', how: 'Arrossega el dit i esquiva els taps de cava. Guanya l\'últim que queda viu.', max: 62 },
  { id: 'tempo', tease: 'La xaranga', te: '🎺', name: 'El tempo', emoji: '🥁', how: `Gireu-vos d\'esquena a la pantalla. Al mòbil sonaran ${REF} cops de ritme: continueu sols ${TAPS} cops més, sense perdre\'l.`, max: 24 },
] as const;
const MIDA_DEF = { id: 'mida', name: 'Qui la té més gran?', emoji: '📏', how: 'Arrossega l\'objecte groc fins que tingui la mida que toca al costat del blau, i bloqueja.', max: 30 };
export const duelDef = (id: string) => DUELS.find((x) => x.id === id) ?? MIDA_DEF;
/** One champion per team, all at once, live on the screen. */
export const isDuel = (k: GameId) => k === 'duels' || k === 'mida';
export const SAFE = [3, 6];
export const milFloor = (n: number) => Math.max(0, ...SAFE.filter((x) => x <= n));
export const BET = { min: 25, max: 75, step: 5, /** a team with nothing can still bet as if it had this */ floor: 5 };
export const stake = (pts: number, pct: number) => Math.max(1, Math.round((Math.max(BET.floor, pts) * pct) / 100));
export const LEAD = 5000; // countdown before a duel
/** Pixelats: points lost with each wrong guess. */
export const MISS = 2, JUDGE_PTS = 3;
export const PASSES = 2; // Paraula bomba, per turn
/** Six options, one try, more points the sooner. */
export const isQuiz = (k: GameId) => k === 'cancons' || k === 'pixels' || k === 'whats';
export const QUIZ_S = 30, LEVEL_S = 5, /** Pixelats: seconds of each step */ PIX_S = 3.5, /** songs: time to type before points go down */ TYPE_S = 5, /** songs: seconds before six options come up on the phones */ OPTS_S = 10, /** messages: slower, there is something to read and everybody has to have time */ READ_S = 8, WHATS_S = 60;
export const quizPts = (ms: number, k?: GameId) => Math.max(1, 5 - Math.floor(Math.max(0, k === 'cancons' ? ms - TYPE_S * 1000 : ms) / ((k === 'pixels' ? PIX_S : k === 'whats' ? READ_S : LEVEL_S) * 1000)));
/** Al revés: points for guessing at the first, second or third try */
export const GUESS = [5, 3, 1];
export const songLab = (l: string) => l.split('|').slice(1).join(' · ');
export const songList = () => lines(SONGS_IT).map(songLab);
const DUEL_PTS = [5, 3, 1, 0];
export const BOMB_MS = 60000;

const J = <T,>(x: T): T => JSON.parse(JSON.stringify(x));
export function shuffle<T>(a: T[], r: Rnd): T[] { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; }
export const newFull = (code: string): Full => ({
  s: { code, players: [], teams: TEAMS.slice(0, 3).map((t) => ({ ...t, pts: 0 })), pres: null, phase: 'lobby', g: null, log: [], on: [] },
  h: { used: {}, own: { words: '', questions: '', situations: '' }, porra: null },
});

// ───────── helpers ─────────
export const P = (s: S, id: Pid | null | undefined) => s.players.find((p) => p.id === id);
const phones = (s: S) => s.players.filter((p) => p.phone);
/** Who we wait for: phones that are connected right now. */
const live = (s: S) => phones(s).filter((p) => s.on.includes(p.id));
const teamsIn = (s: S) => s.teams.map((_, i) => i).filter((i) => phones(s).some((p) => p.team === i));
/** Draws n items, own ones first, without repeating until the bank runs out. */
function draw(h: H, bank: string, items: string[], n: number, r: Rnd, own = ''): string[] {
  const mine = lines(own), all = [...new Set([...mine, ...items])], out: string[] = [];
  let used = h.used[bank] ?? [];
  while (out.length < Math.min(n, all.length)) {
    let left = all.filter((x) => !used.includes(x) && !out.includes(x));
    if (!left.length) { used = [...out]; left = all.filter((x) => !out.includes(x)); }
    const m = left.filter((x) => mine.includes(x));
    // own items show up often, but not all in a row
    const from = m.length && (m.length === left.length || r() < 0.4) ? m : left.filter((x) => !mine.includes(x));
    const x = from[Math.floor(r() * from.length)]; out.push(x); used.push(x);
  }
  h.used[bank] = used; return out;
}
/** Teams have different sizes: what counts is the share of the team that got it right. */
function share(s: S, g: Game, hits: Pid[], voters: Pid[], max: number) {
  s.teams.forEach((_, t) => {
    const v = voters.filter((id) => P(s, id)?.team === t);
    if (v.length) g.gain[t] += Math.round((max * v.filter((id) => hits.includes(id)).length) / v.length);
  });
  for (const id of hits) bonus(s, id, 1);
}
const bonus = (s: S, id: Pid, n: number) => { if (s.g && GAMES[s.g.k].fora) return; const p = P(s, id); if (p) p.pts += n; };
const tally = (ans: Record<Pid, any>) => { const c: Record<string, number> = {}; for (const v of Object.values(ans)) if (v != null) c[v] = (c[v] ?? 0) + 1; return c; };
function step(g: Game, st: string, now: number, secs?: number) { g.st = st; g.x++; g.end = secs ? now + secs * 1000 : undefined; }
function round(s: S, g: Game) { g.gain = s.teams.map(() => 0); g.ans = {}; }
/** Adds the round's points to the teams. Called exactly once per round. */
function bank(s: S, g: Game) {
  let e = s.log[s.log.length - 1];
  if (!e) return;
  if (GAMES[g.k].fora) { g.gain = g.gain.map(() => 0); return; }
  // a team never goes below zero
  g.gain.forEach((n, t) => { const k = Math.max(n, -Math.max(0, s.teams[t].pts)); s.teams[t].pts += k; e.pts[t] = (e.pts[t] ?? 0) + k; });
}
/** Next in the rotation of a team, so everybody gets a turn before anybody repeats. */
function rotate(s: S, g: Game, t: number, n: number, key: string, r: Rnd): Pid[] {
  const c: Record<Pid, number> = ((g.d.turns ??= {})[key] ??= {});
  const on = live(s).filter((p) => p.team === t), pool = on.length ? on : phones(s).filter((p) => p.team === t);
  const out = shuffle(pool, r).sort((a, b) => (c[a.id] ?? 0) - (c[b.id] ?? 0)).slice(0, n).map((p) => p.id);
  for (const id of out) c[id] = (c[id] ?? 0) + 1;
  return out;
}
export const cardOf = (l: string) => { const [w, f = ''] = l.split(':'); return { w: w.trim(), f: f.split(',').map((x) => x.trim()).filter(Boolean) }; };

// ───────── rounds ─────────
function begin(f: Full, now: number, r: Rnd) {
  const { s, h } = f, g = s.g!; round(s, g); const d = g.d;
  switch (g.k) {
    case 'majoria': d.q = draw(h, 'q', lines(QUESTIONS), 1, r, h.own.questions)[0]; return step(g, 'q', now, 40);
    case 'bomba': {
      d.order ??= teamsIn(s); d.team = d.order[g.r % d.order.length]; d.guess = rotate(s, g, d.team, 1, 't' + d.team, r)[0]; d.who = null; d.line = [];
      d.card = null; d.i = 0; d.hits = []; return step(g, 'ready', now);
    }
    case 'milio': {
      if (!d.t) { d.t = s.teams.map(() => null); d.champs = s.teams.map(() => null); return step(g, 'pick', now); }
      const tier = g.r < 3 ? 0 : g.r < 7 ? 1 : 2, [t, ...o] = draw(h, 'mil' + tier, MIL[tier], 1, r)[0].split('|');
      d.q = t; d.o = shuffle(o, r); d.ok = d.o.indexOf(o[0]); d.say = {};
      for (const x of d.t) if (x) { x.hide = null; x.pub = null; x.tel = null; x.last = null; }
      return step(g, 'q', now, 40);
    }
    case 'aposta': {
      const [th, t, ...o] = draw(h, 'bet', BETS, 1, r)[0].split('|');
      d.th = th; d.q = t; d.o = shuffle(o, r); d.ok = d.o.indexOf(o[0]); d.bet = s.teams.map(() => 50); d.lock = s.teams.map(() => false); d.pick = s.teams.map(() => null);
      return step(g, 'bet', now, 90);
    }
    case 'mida': case 'duels': if (g.k === 'mida') { d.game = 'mida'; d.pair = draw(h, 'mida', PAIRS, 1, r)[0]; } else d.game = DUELS[g.r % DUELS.length].id;
      // in the duels, whoever went last stays unless somebody takes over
      d.champs = s.teams.map((_, t) => (g.k === 'duels' && live(s).some((p) => p.id === d.champs?.[t] && p.team === t) ? d.champs[t] : null)); d.seed = Math.floor(r() * 1e9); d.res = {}; return step(g, 'pick', now);
    case 'reves': {
      // every turn another team; each time round, everybody gets the same theme. The one about the group always comes up early.
      const ts = teamsIn(s), T = ts.length, c = Math.floor(g.r / T), i = g.r % T, a = (i + 1 + (c % (T - 1))) % T, am = lines(h.own.frases ?? '');
      if (!d.temes) { const o = shuffle(FRASES.map((x) => x.id), r); if (am.length) o.splice(1, 0, 'amics'); d.temes = o; }
      const id = d.temes[c % d.temes.length], F = FRASES.find((x) => x.id === id), [txt, ...alt] = draw(h, 'fr-' + id, F ? F.l : am, 1, r)[0].split('|');
      d.tema = F ? { name: F.name, emoji: F.emoji } : { name: 'Amics 2026', emoji: '🫂' }; d.txt = txt; d.alt = alt; d.team = ts[i]; d.from = ts[a]; d.reader = rotate(s, g, d.from, 1, 'r' + d.from, r)[0]; d.who = rotate(s, g, d.team, 1, 'w' + d.team, r)[0]; d.a = d.b = null; d.rp = 0; d.tries = [];
      return step(g, 'rec', now, 120);
    }
    case 'excusa': {
      // one team is the jury and all the others write; rounds are a multiple of the teams, so everybody judges the same number of times
      const ts = teamsIn(s); d.jury = (d.order ??= shuffle(ts, r))[g.r % d.order.length]; d.pair = ts.filter((t) => t !== d.jury);
      d.sit = draw(h, 'e', lines(SITUATIONS), 1, r, h.own.situations)[0]; d.texts = []; d.win = []; d.votes = {}; return step(g, 'write', now, 90);
    }
    case 'impostor': {
      const set = draw(h, 'i', lines(IMPOSTOR), 1, r)[0].split('|'), ps = live(s);
      d.opts = set; d.word = set[Math.floor(r() * set.length)]; d.speak = shuffle(ps, r).map((p) => p.id);
      d.imp = shuffle(ps, r).slice(0, ps.length > 9 ? 2 : 1).map((p) => p.id); d.caught = []; d.guess = {}; return step(g, 'word', now);
    }
    case 'porra': return step(g, 'write', now);
    case 'cancons': {
      const all = lines(SONGS_IT), it = draw(h, 'it', all, 1, r)[0];
      d.id = it.split('|')[0]; d.right = songLab(it); d.co = shuffle([d.right, ...shuffle(songList().filter((x) => x !== d.right), r).slice(0, 5)], r); break;
    }
    case 'pixels': {
      const here = s.players.filter((p) => p.fv && h.faces?.[p.id]).map((p) => 'p' + p.id), pics = (h.pics ?? []).map((x) => 'x' + x.id);
      // half people, half pictures, as long as there are both
      const left = (l: string[]) => l.filter((x) => !(h.used.px ?? []).includes(x)), a = left(here), b = left(pics);
      const it = draw(h, 'px', a.length && b.length ? (r() < 0.5 ? a : b) : a.length || b.length ? [...a, ...b] : [...here, ...pics], 1, r)[0];
      d.id = it; d.face = it[0] === 'p'; // a player's own face, or a picture
      // a picture of somebody in the room («Anna 2.jpg») plays like their face: same decoys, and they don't count
      const pic = h.pics?.find((x) => 'x' + x.id === it), pn = d.face ? '' : pic!.n.replace(/\s*\(?\d+\)?$/, ''), names = [...new Set([...s.players.map((p) => p.name), ...(s.guests ?? [])])], ours = names.find((n) => norm(n) === norm(pn));
      d.me = d.face ? it.slice(1) : s.players.find((p) => ours && norm(p.name) === norm(ours))?.id ?? null;
      // one of the group who isn't here: a trap. No option is right, and whoever answers loses points.
      d.trap = !d.face && !!pic?.g && !ours;
      const right = d.face ? P(s, d.me)!.name : ours ?? pn;
      const other = d.face || ours || pic?.g ? names : [...(h.pics ?? []).map((x) => x.n.replace(/\s*\(?\d+\)?$/, '')).filter((x) => !names.some((n) => norm(n) === norm(x))), ...lines(FACES_FAMOUS)];
      d.right = right; const no = shuffle([...new Set(other)].filter((x) => norm(x) !== norm(right)), r); d.co = d.trap ? no.slice(0, 6) : shuffle([right, ...no.slice(0, 5)], r); d.no = []; d.tries = []; d.win = null; d.lock = null; break;
    }
    case 'whats': {
      const all = whatsList(h.own.whats ?? ''), i = Number(draw(h, 'wa', all.map((_, k) => String(k)), 1, r)[0]), m = all[i];
      const others = [...new Set([...all.map((x) => x.n), ...s.players.map((p) => p.name)])].filter((x) => norm(x) !== norm(m.n));
      d.msg = m.t; d.right = m.n; d.me = null; /* whoever wrote it plays too */ d.co = shuffle([m.n, ...shuffle(others, r).slice(0, 5)], r); break;
    }
  }
  d.t0 = now; step(g, 'q', now, g.k === 'whats' ? WHATS_S : QUIZ_S);
}
/** «Name: message» */
export const whatsList = (t: string) => lines(t).map((l) => /^([^:]{1,20}):\s*(.+)$/.exec(l)).filter((m): m is RegExpExecArray => !!m).map((m) => ({ n: m[1].trim(), t: m[2].slice(0, 280) }));
export const counts = (f: Full) => ({ whats: whatsList(f.h.own.whats ?? '').length, pixels: f.s.players.filter((p) => p.fv && f.h.faces?.[p.id]).length + (f.h.pics?.length ?? 0), porra: !!f.h.porra?.by.length && f.h.porra.q.length === PORRA.length });
const card = (f: Full, r: Rnd) => { const d = f.s.g!.d; d.card = cardOf(draw(f.h, 'w', lines(WORDS), 1, r, f.h.own.words)[0]);
  // every word, another teammate speaks; whoever has lost the connection is skipped
  const on = live(f.s).map((p) => p.id), l: Pid[] = d.line; for (let k = 0; k < l.length; k++) { d.who = l[d.n % l.length]; d.n++; if (on.includes(d.who)) break; }
  d.i++; };

/** The most voted wins the points for its team, however many people the jury has. A tie: all of them win. */
function verdict(s: S, g: Game) {
  const d = g.d, c = tally(g.ans), top = Math.max(0, ...Object.values(c)); d.votes = { ...g.ans };
  d.win = d.texts.length === 1 ? [0] : top ? Object.keys(c).filter((k) => c[k] === top).map(Number) : [];
  for (const i of d.win) { const x = d.texts[i]; g.gain[P(s, x.pid)?.team ?? 0] += JUDGE_PTS; bonus(s, x.pid, JUDGE_PTS); }
}
function toVote(f: Full, now: number, r: Rnd) {
  const { s } = f, g = s.g!, d = g.d;
  d.texts = shuffle(Object.keys(g.ans).map((w: Pid) => ({ pid: w, t: g.ans[w].trim().slice(0, 160) })), r);
  g.ans = {};
  if (d.texts.length < 2) { verdict(s, g); bank(s, g); return step(g, 'r', now); }
  step(g, 'vote', now, 60);
}

/** «Següent»: ends the current step. Also what the timers call. */
export function next(f: Full, now: number, r: Rnd) {
  const { s, h } = f, g = s.g; if (!g) return; const d = g.d;
  const more = () => { if (g.r + 1 < g.n && !(g.k === 'milio' && d.end)) { g.r++; begin(f, now, r); } else finish(f); };
  if (g.k === 'pixels' && g.st === 'q') {
    for (const x of d.tries) { g.gain[P(s, x.pid)?.team ?? 0] -= MISS; bonus(s, x.pid, -MISS); }
    if (d.win) { g.gain[P(s, d.win.pid)?.team ?? 0] += d.win.p; bonus(s, d.win.pid, d.win.p); }
    bank(s, g); return step(g, 'r', now);
  }
  if (isQuiz(g.k) && g.st === 'q') {
    // songs: the average of the team, so a big one has no advantage. Messages: everybody's points add up (Arnau's choice).
    const in_ = [...new Set([...live(s).map((p) => p.id), ...Object.keys(g.ans)])].filter((id) => id !== d.me), got = (id: Pid) => (g.ans[id]?.v === d.right ? g.ans[id].p : 0);
    s.teams.forEach((_, t) => { const v = in_.filter((id) => P(s, id)?.team === t); if (v.length) g.gain[t] = Math.round(v.reduce((a, id) => a + got(id), 0) / (g.k === 'whats' ? 1 : v.length)); });
    for (const id of in_) bonus(s, id, got(id));
    bank(s, g); return step(g, 'r', now);
  }
  if (g.k === 'porra' && g.st === 'r' && d.by.length && d.i < PORRA.length - 1) { d.i++; g.x++; return; } // results, one question at a time
  if (g.st === 'r') return more();
  switch (g.k + '/' + g.st) {
    case 'majoria/q': {
      const c = tally(g.ans), top = Math.max(0, ...Object.values(c));
      d.votes = c; d.top = top >= 2 ? Object.keys(c).filter((k) => c[k] === top) : [];
      share(s, g, Object.keys(g.ans).filter((id) => d.top.includes(g.ans[id])), Object.keys(g.ans), 3); bank(s, g); return step(g, 'r', now);
    }
    case 'bomba/ready': d.line = shuffle(live(s).filter((p) => p.team === d.team && p.id !== d.guess), r).map((p) => p.id); if (!d.line.length) d.line = [d.guess]; d.n = 0; card(f, r); return step(g, 'play', now, BOMB_MS / 1000);
    case 'bomba/play': {
      const n = d.hits.reduce((a: number, x: any) => a + (x.v === 'ok' ? 1 : x.v === 'bomb' ? -1 : 0), 0);
      g.gain[d.team] = n; bonus(s, d.guess, Math.max(0, n)); for (const x of d.hits) if (x.v === 'ok') bonus(s, x.who, 1); d.card = null; bank(s, g); return step(g, 'r', now);
    }
    case 'milio/pick': {
      for (const t of teamsIn(s)) { d.champs[t] ??= rotate(s, g, t, 1, 't' + t, r)[0]; d.t[t] = { who: d.champs[t], st: 'in', lvl: 0, used: [] }; }
      return begin(f, now, r);
    }
    case 'milio/q': {
      for (const x of d.t) if (x?.st === 'in') {
        const v = g.ans[x.who]; x.last = v ?? null;
        if (v === d.ok) x.lvl = g.r + 1; else if (v === -1) x.st = 'left'; else { x.st = 'out'; x.lvl = milFloor(g.r); }
      }
      d.end = g.r + 1 >= g.n || !d.t.some((x: any) => x?.st === 'in');
      if (d.end) { d.t.forEach((x: any, t: number) => { if (x) { g.gain[t] = x.lvl; bonus(s, x.who, x.lvl); } }); bank(s, g); }
      return step(g, 'r', now);
    }
    case 'aposta/bet': d.won = null; return step(g, 'q', now, 45);
    case 'aposta/q': {
      d.won = s.teams.map((t, i) => (teamsIn(s).includes(i) ? (d.pick[i] === d.ok ? stake(t.pts, d.bet[i]) : -Math.min(Math.max(0, t.pts), stake(t.pts, d.bet[i]))) : 0)) /* nobody goes below zero */; g.gain = [...d.won]; bank(s, g); return step(g, 'r', now);
    }
    case 'mida/pick': case 'duels/pick': case 'duels/how': {
      const ts = teamsIn(s); for (const t of ts) d.champs[t] ??= rotate(s, g, t, 1, 't' + t, r)[0];
      if (g.k === 'duels' && g.st === 'pick') return step(g, 'how', now); // only now they learn what it is about
      d.at = now + LEAD; return step(g, 'play', now, LEAD / 1000 + duelDef(d.game).max + 3);
    }
    case 'mida/play': case 'duels/play': {
      const ids = (d.champs as (Pid | null)[]).filter((x): x is Pid => !!x);
      const sc = (id: Pid) => d.res[id]?.score ?? -1e9;
      for (const id of ids) if (d.res[id]) { const k = ids.filter((o) => sc(o) > sc(id)).length; g.gain[P(s, id)!.team] = DUEL_PTS[k]; bonus(s, id, DUEL_PTS[k]); }
      bank(s, g); return step(g, 'r', now);
    }
    // nobody recorded: next turn
    case 'reves/rec': if (!g.ans[d.reader]) return more(); d.a = [g.x, d.reader]; g.ans = {}; return step(g, 'try', now, 120);
    case 'reves/try': if (!g.ans[d.who]) return more(); d.b = [g.x, d.who]; g.ans = {}; return step(g, 'play', now, 90);
    case 'reves/play': {
      const i = d.tries.findIndex((x: any) => x.ok), n = i < 0 ? 0 : GUESS[i];
      g.gain[d.team] = n; bonus(s, d.who, n); bank(s, g); return step(g, 'r', now);
    }
    case 'excusa/write': return toVote(f, now, r);
    case 'excusa/vote': verdict(s, g); bank(s, g); return step(g, 'r', now);
    case 'impostor/word': g.ans = {}; return step(g, 'vote', now, 60);
    case 'impostor/vote': {
      const c = tally(g.ans), k = d.imp.length, rank = Object.keys(c).sort((a, b) => c[b] - c[a]);
      // caught = among the k most voted (ties count as caught), with at least 2 votes
      const cut = c[rank[k - 1]] ?? c[rank[rank.length - 1]] ?? 0;
      d.votes = c; d.caught = d.imp.filter((id: Pid) => (c[id] ?? 0) >= Math.max(2, cut));
      const voters = Object.keys(g.ans).filter((id) => !d.imp.includes(id));
      share(s, g, voters.filter((id) => d.imp.includes(g.ans[id])), voters, 3);
      for (const id of d.imp) if (!d.caught.includes(id)) { g.gain[P(s, id)!.team] += 4; bonus(s, id, 4); }
      g.ans = {};
      if (d.caught.length) return step(g, 'guess', now, 30);
      bank(s, g); return step(g, 'r', now);
    }
    case 'impostor/guess':
      for (const id of d.caught) if (g.ans[id] === d.word) { d.guess[id] = true; g.gain[P(s, id)!.team] += 2; bonus(s, id, 2); }
      bank(s, g); return step(g, 'r', now);
    case 'porra/write': {
      const cl = (x: any) => (Array.isArray(x) ? [...new Set(x.map((y) => String(y).trim().slice(0, 20)).filter(Boolean))].slice(0, 30) : String(x ?? '').trim().slice(0, 200));
      const by = Object.keys(g.ans).filter((id) => Array.isArray(g.ans[id])).map((id) => ({ name: P(s, id)?.name ?? '?', a: g.ans[id].map(cl) }));
      h.porra = { at: now, code: s.code, q: PORRA.map((x) => x.q), by }; d.by = by; d.i = 0; g.ans = {}; return step(g, 'r', now);
    }
  }
}
function finish(f: Full) { f.s.g = null; f.s.phase = 'menu'; }

/** L'excusa: who has already sent the answer of this team. The first one counts. */
export const excuseOf = (s: S, t: number): Pid | undefined => Object.keys(s.g!.ans).find((id) => P(s, id)?.team === t);
/** Pids whose answer ends the step early. Empty = nobody, wait for «Següent». */
export function waiting(s: S): Pid[] {
  const g = s.g; if (!g) return []; const d = g.d, on = live(s).map((p) => p.id);
  switch (g.k + '/' + g.st) {
    case 'majoria/q': case 'impostor/vote': case 'cancons/q': case 'whats/q': return on;
    case 'reves/rec': return [d.reader];
    case 'reves/try': return [d.who];
    case 'excusa/write': return on.filter((id) => d.pair.includes(P(s, id)?.team) && !excuseOf(s, P(s, id)!.team));
    case 'excusa/vote': return on.filter((id) => P(s, id)?.team === d.jury);
    case 'impostor/guess': return d.caught.filter((id: Pid) => on.includes(id));
    case 'mida/play': case 'duels/play': return d.champs.filter(Boolean);
    case 'milio/q': return d.t.filter((x: any) => x?.st === 'in').map((x: any) => x.who);
    default: return [];
  }
}
export const answered = (s: S, id: Pid) => (s.g && isDuel(s.g.k) ? !!s.g.d.res[id] : s.g?.ans[id] != null);
const allIn = (s: S) => { if (s.g?.k === 'excusa' && s.g.st === 'write') return false; const w = waiting(s); return w.length > 0 && w.every((id) => answered(s, id)); };

/** Is this answer allowed in this step? */
function valid(s: S, id: Pid, v: any): boolean {
  const g = s.g!, d = g.d;
  switch (g.k + '/' + g.st) {
    case 'majoria/q': return !!P(s, v);
    case 'cancons/q': return !g.ans[id] && songList().includes(v);
    case 'pixels/q': case 'whats/q': return !g.ans[id] && d.co.includes(v);
    case 'milio/q': { const x = d.t.find((y: any) => y?.who === id); return x?.st === 'in' && g.ans[id] === undefined && (v === -1 || (Number.isInteger(v) && v >= 0 && v < 4 && !x.hide?.includes(v))); }
    case 'reves/rec': return id === d.reader;
    case 'reves/try': return id === d.who;
    case 'excusa/write': return typeof v === 'string' && !!v.trim() && d.pair.includes(P(s, id)?.team) && !excuseOf(s, P(s, id)!.team);
    case 'excusa/vote': return !!d.texts[v] && P(s, id)?.team === d.jury;
    case 'impostor/vote': return v !== id && d.speak.includes(v);
    case 'impostor/guess': return d.caught.includes(id) && d.opts.includes(v);
    case 'porra/write': return Array.isArray(v) && v.length === PORRA.length;
    default: return false;
  }
}

export type Act =
  | { t: 'join'; name: string; emoji: string }
  | { t: 'face'; d: string }
  | { t: 'team'; name: string; emoji: string }
  | { t: 'ans'; x: number; v: any }
  | { t: 'bomb'; x: number; i: number; v: 'ok' | 'pass' | 'bomb' }
  | { t: 'champ'; x: number }
  | { t: 'life'; x: number; k: 'ff' | 'pub' | 'tel'; to?: Pid }
  | { t: 'help'; x: number; v: number }
  | { t: 'bet'; x: number; v: number; lock?: boolean }
  | { t: 'tpick'; x: number; v: number }
  | { t: 'go'; x: number }
  | { t: 'again'; x: number }
  | { t: 'guess'; x: number; v: string }
  | { t: 'duel'; x: number; score: number; txt: string }
  | { t: 'ctl'; c: string; a?: any; b?: any };

/** who = null: the host screen itself. Returns the new state (same object if nothing changed). */
export function act(f0: Full, who: Pid | null, a: Act, now: number, r: Rnd = Math.random): Full {
  const f = J(f0), { s, h } = f, g = s.g;
  if (a.t === 'join') {
    const name = String(a.name).trim().slice(0, 16); if (!who || !name) return f0;
    const me = P(s, who);
    if (me) { me.name = name; me.emoji = a.emoji; faces(f); return f; }
    const old = s.players.find((p) => norm(p.name) === norm(name));
    if (old) {
      // same person from another browser (WhatsApp → Safari): keeps team and points. Not while the first one is connected.
      if (old.phone && s.on.includes(old.id)) return f0;
      const n: Full = JSON.parse(JSON.stringify(f).split(old.id).join(who)), p = P(n.s, who)!;
      p.phone = true; p.emoji = a.emoji; n.s.pres ??= who; if (!n.s.on.includes(who)) n.s.on.push(who); return n;
    }
    s.players.push({ id: who, name, emoji: a.emoji, app: false, phone: true, team: smallest(s), pts: 0 }); s.pres ??= who; faces(f);
    if (!s.on.includes(who)) s.on.push(who);
    return f;
  }
  if (a.t === 'ctl') { if (who !== null && who !== s.pres) return f0; return ctl(f, a, now, r) ? f : f0; }
  const p = P(s, who); if (!p) return f0;
  if (a.t === 'face') { if (!/^data:image\/(webp|png|jpeg);base64,/.test(a.d) || a.d.length > 60000) return f0; (h.faces ??= {})[p.id] = a.d; p.fv = (p.fv ?? 0) + 1; return f; }
  if (a.t === 'team') { const n = String(a.name).trim().slice(0, 22), t = s.teams[p.team]; if (g || !n) return f0; t.name = n; t.named = true; if (a.emoji) t.emoji = String(a.emoji).slice(0, 8); return f; }
  if (!g || a.x !== g.x) return f0;
  if (a.t === 'ans' && g.k === 'pixels') {
    // a race: the first right answer ends it; a wrong one blocks the whole team until another team tries
    const d = g.d; if (g.st !== 'q' || p.id === d.me || d.lock === p.team || !d.co.includes(a.v) || d.no.includes(a.v)) return f0;
    if (!d.trap && a.v === d.right) { d.win = { pid: p.id, p: quizPts(now - d.t0, 'pixels') }; next(f, now, r); return f; }
    d.no.push(a.v); d.tries.push({ pid: p.id, v: a.v }); d.lock = p.team; if (d.no.length >= d.co.length) next(f, now, r); return f;
  }
  if (a.t === 'ans') { if (!valid(s, p.id, a.v)) return f0; g.ans[p.id] = isQuiz(g.k) ? { v: a.v, p: quizPts(now - g.d.t0, g.k) } : a.v; }
  else if (a.t === 'bomb') {
    if (g.k !== 'bomba' || g.st !== 'play' || a.i !== g.d.i) return f0;
    if ((a.v === 'bomb') === (p.team === g.d.team)) return f0; // only rivals press BOMBA…
    if (a.v !== 'bomb' && p.id !== g.d.who) return f0; // …and only the describer the other two
    if (a.v === 'pass' && g.d.hits.filter((x: any) => x.v === 'pass').length >= PASSES) return f0;
    g.d.hits.push({ w: g.d.card.w, v: a.v, by: p.name, who: g.d.who }); card(f, r); return f;
  } else if (a.t === 'guess') {
    // the team of the one who imitated writes the phrase: the app decides
    const v = String(a.v).trim().slice(0, 90); if (g.k !== 'reves' || g.st !== 'play' || p.team !== g.d.team || !bare(v) || g.d.tries.some((x: any) => bare(x.v) === bare(v))) return f0;
    const all: string[] = [g.d.txt, ...g.d.alt], n = (h: boolean[]) => h.filter(Boolean).length;
    g.d.tries.push({ v, by: p.name, ok: all.some((x) => same(v, x)), hit: all.map((x) => wordHits(v, x)).sort((x, y) => n(y) - n(x))[0] }); if (g.d.tries.at(-1).ok || g.d.tries.length >= GUESS.length) next(f, now, r); return f;
  } else if (a.t === 'again') {
    // play it once more on the screen
    if (g.k !== 'reves' || !(g.st === 'try' ? g.d.who === p.id : g.st === 'play' && g.d.team === p.team)) return f0; g.d.rp++; return f;
  } else if (a.t === 'go') { if (g.k !== 'bomba' || g.st !== 'ready' || g.d.team !== p.team) return f0; next(f, now, r); return f; }
  else if (a.t === 'life') {
    const x = g.k === 'milio' && g.st === 'q' ? g.d.t.find((y: any) => y?.who === p.id && y.st === 'in') : null; if (!x || x.used.includes(a.k) || g.ans[p.id] !== undefined) return f0;
    if (a.k === 'ff') { const bad = shuffle([0, 1, 2, 3].filter((i) => i !== g.d.ok), r); x.hide = bad.slice(0, 2); }
    else if (a.k === 'pub') x.pub = {};
    else { const to = P(s, a.to); if (!to?.phone || to.team !== p.team || to.id === p.id) return f0; x.tel = { to: to.id, v: null }; }
    x.used.push(a.k); g.end = Math.max(g.end!, now + 25000); return f;
  } else if (a.t === 'help') {
    const x = g.k === 'milio' && g.st === 'q' ? g.d.t[p.team] : null; if (!x || x.who === p.id || !(a.v >= 0 && a.v < 4)) return f0;
    if (x.tel?.to === p.id) x.tel.v = a.v; if (x.pub) x.pub[p.id] = a.v; if (x.tel?.to !== p.id && !x.pub) return f0; return f;
  } else if (a.t === 'bet') {
    if (g.k !== 'aposta' || g.st !== 'bet') return f0; const v = Math.round(Number(a.v)); if (!(v >= BET.min && v <= BET.max)) return f0;
    g.d.bet[p.team] = v; g.d.lock[p.team] = !!a.lock; if (teamsIn(s).every((t) => g.d.lock[t])) next(f, now, r); return f;
  } else if (a.t === 'tpick') {
    // one answer per team: anybody can change it until time is up
    if (g.k !== 'aposta' || g.st !== 'q' || !(a.v >= 0 && a.v < 4)) return f0; g.d.pick[p.team] = a.v; return f;
  } else if (a.t === 'champ' && g.k === 'bomba') { if (g.st !== 'ready' || p.team !== g.d.team) return f0; g.d.guess = p.id; return f;
  } else if (a.t === 'champ') { if ((!isDuel(g.k) && g.k !== 'milio') || g.st !== 'pick') return f0; g.d.champs[p.team] = p.id; return f; }
  else if (a.t === 'duel') { if (!isDuel(g.k) || g.st !== 'play' || !g.d.champs.includes(p.id) || g.d.res[p.id] || !Number.isFinite(a.score)) return f0; g.d.res[p.id] = { score: a.score, txt: String(a.txt).slice(0, 40) }; }
  if (g.k === 'excusa' && g.st === 'write' ? g.d.pair.every((t: number) => excuseOf(s, t)) : allIn(s)) next(f, now, r);
  return f;
}
// ── comparing what people type ──
export function edits(a: string, b: string): number {
  let p = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const q = [i]; for (let j = 1; j <= b.length; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = q; }
  return p[b.length];
}
/** Words without accents, apostrophes or silent letters: «L'home» = «lome» */
export const wordsOf = (t: string) => norm(t).replace(/['’`´·-]/g, '').replace(/[^a-z0-9\s]/g, ' ').replace(/h/g, '').replace(/v/g, 'b').split(/\s+/).filter(Boolean);
const bare = (t: string) => wordsOf(t).join('');
const near = (a: string, b: string) => edits(a, b) <= Math.floor((Math.max(a.length, b.length) + 2) / 4);
/** Same phrase, forgiving typos and spelling but not a different word. */
export function same(a: string, b: string): boolean {
  const x = wordsOf(a), y = wordsOf(b); if (!x.length || !y.length) return false;
  if (x.length === y.length) return x.every((w, i) => near(w, y[i])) && edits(x.join(''), y.join('')) <= Math.max(1, Math.floor(y.join('').length * 0.2));
  return edits(x.join(''), y.join('')) <= Math.floor(y.join('').length * 0.08); // words joined or split
}
/** Which words of the guess are in the phrase. */
export const wordHits = (a: string, b: string) => { const y = wordsOf(b); return a.trim().split(/\s+/).map((w) => { const x = bare(w); return !!x && y.some((z) => near(x, z) && (x.length > 2 || x === z)); }); };
/** Songs that match what is being typed, title or artist, forgiving a typo. */
export function suggest(t: string, all: string[], n = 6): string[] {
  const q = wordsOf(t); if (q.join('').length < 2) return [];
  const sc = (l: string) => { const ws = [...wordsOf(l), ...wordsOf(l.replace(/['’]/g, ' '))]; let v = 0; for (const x of q) { const k = ws.some((w) => w.startsWith(x)) ? 0 : x.length > 3 && ws.some((w) => edits(x, w.slice(0, x.length)) <= 1) ? 1 : 9; v += k; } return v; };
  return all.map((l) => ({ l, v: sc(l) })).filter((x) => x.v < 9).sort((a, b) => a.v - b.v || a.l.localeCompare(b.l, 'ca')).slice(0, n).map((x) => x.l);
}
export const norm = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
/** «3. Aniol (Aniol)» → name + nickname. Repeated names get a number. */
export function guestList(t: string): { n: string; a?: string }[] {
  const out: { n: string; a?: string }[] = [];
  for (const l of lines(t)) {
    const m = /^(?:\d+\s*[.)-]\s*)?([^(]+?)\s*(?:\(([^)]*)\))?\s*$/.exec(l); if (!m) continue;
    const b = m[1].slice(0, 14); let n = b, i = 2; while (out.some((x) => norm(x.n) === norm(n))) n = b + ' ' + i++;
    out.push({ n, a: m[2]?.trim() });
  }
  return out;
}
/** Face of a guest who may not have joined yet: from the guests file, else from Som joves. */
export function guestFaces(h: H): Record<string, string> {
  const out: Record<string, string> = {}, app = Object.entries(h.app ?? {}), gf = Object.entries(h.gf ?? {});
  for (const g of guestList(h.own.guests ?? '')) { const d = gf.find(([k]) => norm(k) === norm(g.n))?.[1] ?? (g.a ? app.find(([k]) => norm(k) === norm(g.a!))?.[1] : undefined); if (d) out[g.n] = d; }
  return out;
}
/** Puts the Som joves face on the guests that have one (never over a photo they took). */
function faces(f: Full) {
  const app = Object.entries(f.h.app ?? {}), gf = Object.entries(f.h.gf ?? {}); if (!app.length && !gf.length) return;
  for (const g of guestList(f.h.own.guests ?? '')) {
    const p = f.s.players.find((x) => norm(x.name) === norm(g.n)), d = gf.find(([k]) => norm(k) === norm(g.n))?.[1] ?? (g.a && app.find(([k]) => norm(k) === norm(g.a!))?.[1]);
    if (p && d && !p.fv) { (f.h.faces ??= {})[p.id] = d; p.fv = 1; }
  }
}
function smallest(s: S) { const c = s.teams.map((_, i) => s.players.filter((p) => p.team === i).length); return c.indexOf(Math.min(...c)); }

function ctl(f: Full, a: { c: string; a?: any; b?: any }, now: number, r: Rnd): boolean {
  const { s, h } = f, tidy = !s.g; // teams can't change in the middle of a game
  switch (a.c) {
    case 'next': if (!s.g || (a.a !== undefined && a.a !== s.g.x)) return false; next(f, now, r); return true;
    case 'time': if (!s.g?.end) return false; s.g.end += 30000; return true;
    case 'start': {
      const k = a.a as GameId; if (!GAMES[k] || s.g || phones(s).length < 2 || (k !== 'porra' && teamsIn(s).length < (k === 'excusa' ? 3 : 2)) || (k === 'whats' && counts(f).whats < 1) || (k === 'pixels' && counts(f).pixels < 1)) return false;
      const n = Math.max(1, Math.min(20, Number(a.b) || GAMES[k].n));
      s.phase = 'game'; s.g = { k, r: 0, n: k === 'bomba' || k === 'reves' || k === 'excusa' ? n * teamsIn(s).length : n, st: '', x: Date.now() % 1e9, ans: {}, d: {}, gain: [] };
      s.log.push({ k, pts: s.teams.map(() => 0) }); begin(f, now, r); return true;
    }
    // look at the predictions again
    case 'porra': if (s.g || !h.porra?.by.length || h.porra.q.length !== PORRA.length) return false; s.phase = 'game'; s.g = { k: 'porra', r: 0, n: 1, st: 'r', x: now % 1e9, ans: {}, d: { by: h.porra.by, i: 0 }, gain: [] }; return true;
    case 'back': if (s.g?.k !== 'porra' || s.g.st !== 'r' || !s.g.d.i) return false; s.g.d.i--; s.g.x++; return true;
    case 'skip': if (!s.g) return false; if (s.g.r + 1 < s.g.n) { s.g.r++; begin(f, now, r); } else finish(f); return true;
    case 'quit': if (!s.g) return false; finish(f); return true;
    // the first time, every team chooses its name before the games
    case 'menu': s.phase = s.phase === 'lobby' && teamsIn(s).some((t) => !s.teams[t].named) ? 'names' : 'menu'; s.mixed = true; s.g = null; return true;
    case 'lobby': if (!tidy) return false; s.phase = 'lobby'; return true;
    case 'final': if (!tidy) return false; s.phase = 'final'; return true;
    case 'teams': { if (!tidy) return false; const n = Math.max(2, Math.min(4, Number(a.a))); s.teams = TEAMS.slice(0, n).map((t, i) => s.teams[i] ?? { ...t, pts: 0 }); mix(s, r); return true; }
    case 'mix': if (!tidy) return false; mix(s, r); return true;
    case 'move': { const p = P(s, a.a); if (!p || !tidy) return false; p.team = (p.team + 1) % s.teams.length; return true; }
    case 'tname': { const t = s.teams[a.a], n = String(a.b ?? '').trim().slice(0, 22); if (!t || !n) return false; t.name = n; t.named = true; return true; }
    case 'add': { const n = String(a.a ?? '').trim().slice(0, 16); if (!n || !tidy) return false; s.players.push({ id: 'x' + now.toString(36) + s.players.length, name: n, emoji: '👤', app: false, phone: false, team: smallest(s), pts: 0 }); return true; }
    case 'kick': if (!tidy || !P(s, a.a)) return false; s.players = s.players.filter((p) => p.id !== a.a); s.on = s.on.filter((x) => x !== a.a); if (s.pres === a.a) s.pres = s.players.find((p) => p.phone)?.id ?? null; return true;
    case 'pres': if (!P(s, a.a)?.phone) return false; s.pres = a.a; return true;
    case 'pts': { const t = s.teams[a.a]; if (!t) return false; t.pts += Number(a.b) || 0; return true; }
    case 'own': h.own = { ...h.own, ...a.a }; s.guests = guestList(h.own.guests ?? '').map((x) => x.n); faces(f); return true;
    case 'pack': h.own.guests = String(a.a.guests ?? h.own.guests ?? ''); h.gf = { ...h.gf, ...a.a.faces }; if (a.a.whats) h.own.whats = String(a.a.whats); if (a.a.frases) h.own.frases = String(a.a.frases); if (a.a.pics) h.pics = [...(h.pics ?? []).filter((x) => !a.a.pics.some((y: any) => y.id === x.id)), ...a.a.pics]; s.guests = guestList(h.own.guests).map((x) => x.n); faces(f); return true;
    case 'pics': h.pics = a.a; return true;
    case 'app': h.app = a.a; faces(f); return true;
    case 'noface': { const p = P(s, a.a); if (!p) return false; delete h.faces?.[p.id]; delete p.fv; return true; }
    default: return false;
  }
}
/** New random teams, as equal in size as possible. */
function mix(s: S, r: Rnd) {
  shuffle(s.players, r).forEach((p, i) => { p.team = i % s.teams.length; }); s.mixed = true;
}
/** Timers + connected phones. */
export function tick(f0: Full, on: Pid[], now: number, r: Rnd = Math.random): Full {
  const s0 = f0.s, same = on.length === s0.on.length && on.every((x) => s0.on.includes(x)), late = !!s0.g?.end && now >= s0.g.end;
  if (same && !late) return f0;
  const f = J(f0); f.s.on = on;
  if (late || allIn(f.s)) next(f, now, r);
  return f;
}
export const ranking = (s: S) => s.teams.map((t, i) => ({ ...t, i })).sort((a, b) => b.pts - a.pts);
export const best = (s: S): Player[] => [...s.players].filter((p) => p.phone).sort((a, b) => b.pts - a.pts);
/** Results of one question of the predictions, the most named first. */
export function porraRows(by: { name: string; a: (string | string[])[] }[], i: number) {
  const m = new Map<string, string[]>(); for (const b of by) for (const x of ([] as string[]).concat(b.a[i] || [])) m.set(x, [...(m.get(x) ?? []), b.name]);
  return [...m].map(([v, who]) => ({ v, who })).sort((a, b) => b.who.length - a.who.length || a.v.localeCompare(b.v, 'ca'));
}
