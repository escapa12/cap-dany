import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { Client, me0, saveMe } from './client';
import { best, DUELS, GAMES, ranking, type Act } from './engine';
import { encode, play, record, reversed, unlock, type Rec } from './audio';
import { Chip, Clock, Controls, Menu, pl, Scores, tcol, TeamsEdit, useSub } from './ui';
import { Play } from './duels';
import { PORRA } from './bank/altres';
import type { S } from './types';

const FACES = '🍾 🍇 🥳 🤕 🦄 🐗 🐙 🦑 🐸 🦥 🐔 🦩 🧀 🥓 🌶️ 🍆 🍑 🥑 🤡 👽 🤖 🧟 🧛 👻 💩 🗿 🪩 🚜'.split(' ');
export function Phone({ code }: { code: string }) {
  const c = useMemo(() => new Client(code), [code]); useEffect(() => () => c.close(), [c]); useSub(c);
  const s = c.s, me = s && pl(s, c.pid), [edit, setEdit] = useState(false), [ctl, setCtl] = useState(false);
  const act = (a: Act) => { unlock(); void c.send(a); };
  if (!s) return <main class="page narrow stack mid"><div class="logo pulse">🍾</div><h1>Sala {code}</h1><p>{c.up ? 'Buscant la sala… La pantalla de tots ha d\'estar oberta.' : 'Connectant…'}</p><a class="btn ghost" href="#/">Canviar de codi</a></main>;
  if (!me || edit) return <Join code={code} busy={c.pending > 0} onJoin={(m) => { saveMe(m); unlock(); c.send({ t: 'join', ...m }).then(() => setEdit(false)); }} />;
  const pres = s.pres === c.pid, t = s.teams[me.team], g = s.g;
  return (
    <main class="page narrow phone" style={tcol(s, me.team)}>
      <header><button class="chip me" onClick={() => setEdit(true)}><i>{me.emoji}</i>{me.name}</button><span class="tc grow">{t?.emoji} {t?.name} · <b>{t?.pts}</b></span>{pres && <button class={'btn sq' + (ctl ? ' main' : ' ghost')} aria-label="Comandament" onClick={() => setCtl(!ctl)}>👑</button>}</header>
      {(c.lost || !c.up) && <div class="warn card">Sense connexió amb la pantalla. Reconnectant…</div>}
      <section class="body stack">
        {pres && ctl && !g && s.phase !== 'game' ? (s.phase === 'lobby' ? <><TeamsEdit s={s} act={act} /><button class="btn main" onClick={() => act({ t: 'ctl', c: 'menu' })}>Comencem ▶</button></> : <Menu s={s} act={act} />)
          : g ? <Step key={g.x} c={c} s={s} act={act} />
          : s.phase === 'final' ? <div class="stack mid"><div class="logo">🏆</div><h1>{ranking(s)[0].i === me.team ? 'Heu guanyat!' : 'No heu guanyat, però heu sopat.'}</h1><Scores s={s} /><p>Has fet {me.pts} {me.pts === 1 ? 'punt' : 'punts'}. Posició {best(s).findIndex((p) => p.pts === me.pts) + 1} de {best(s).length}.</p></div>
          : <div class="stack mid"><div class="logo">{t?.emoji}</div><h1>Ets de l'equip<br />{t?.name}</h1><div class="chips mid">{s.players.filter((p) => p.team === me.team).map((p) => <Chip s={s} p={p} />)}</div><p>{s.phase === 'menu' ? 'Ara es tria el joc. Mira la pantalla.' : 'Esperant la gent.'}</p>{pres && <p class="card">👑 Portes el comandament: toca la corona per triar jocs i passar de pantalla.</p>}</div>}
      </section>
      {pres && g && !(g.k === 'duels' && g.st === 'play' && g.d.champs.includes(c.pid)) && <Controls s={s} act={act} />}
    </main>
  );
}
function Join({ code, busy, onJoin }: { code: string; busy: boolean; onJoin: (m: { name: string; emoji: string; app: boolean }) => void }) {
  const [m, set] = useState(() => { const x = me0(); return { ...x, emoji: x.emoji || FACES[Math.floor(Math.random() * FACES.length)] }; });
  return <main class="page narrow"><form class="stack" onSubmit={(e) => { e.preventDefault(); if (m.name.trim()) onJoin(m); }}><div class="logo mid">{m.emoji}</div><h1 class="mid">Sala {code}</h1>
    <label>Com et diuen?<input value={m.name} maxLength={16} autoComplete="off" onInput={(e) => set({ ...m, name: e.currentTarget.value })} placeholder="El nom que cridaran" /></label>
    <div class="faces">{FACES.map((f) => <button type="button" class={f === m.emoji ? 'on' : ''} onClick={() => set({ ...m, emoji: f })}>{f}</button>)}</div>
    <label class="check"><input type="checkbox" checked={m.app} onChange={(e) => set({ ...m, app: e.currentTarget.checked })} />Soc a l'app dels col·legues (serveix per equilibrar els equips)</label>
    <button class="btn main xl" disabled={busy || !m.name.trim()}>{busy ? 'Entrant…' : 'Entrar'}</button></form></main>;
}

const Wait = ({ e, t, p }: { e: string; t: string; p?: string }) => <div class="stack mid wait"><div class="logo">{e}</div><h1>{t}</h1>{p && <p>{p}</p>}</div>;
function Step({ c, s, act }: { c: Client; s: S; act: (a: Act) => void }) {
  const g = s.g!, d = g.d, id = c.pid, me = pl(s, id)!, nm = (x: string) => pl(s, x)?.name ?? '?', now = () => c.now();
  // what I just answered, before the host confirms it
  const [mine, setMine] = useState<any>(g.ans[id]); const ans = (v: any) => { setMine(v); act({ t: 'ans', x: g.x, v }); };
  const Top = <div class="row"><small class="grow">{GAMES[g.k].emoji} {GAMES[g.k].name}</small><Clock end={g.end} now={now} /></div>;
  const pick = (o: { v: any; l: any }[], cur: any, f: (v: any) => void) => <div class="picks">{o.map((x) => <button key={x.v} class={cur === x.v ? 'on' : ''} onClick={() => f(x.v)}>{x.l}</button>)}</div>;
  const people = (l: string[]) => l.map((x) => ({ v: x, l: <><i>{pl(s, x)?.emoji}</i> {nm(x)}</> }));
  const gain = g.gain[me.team] ?? 0;
  const Res = <Wait e={gain > 0 ? '🎉' : gain < 0 ? '💣' : '🫠'} t={gain ? `${gain > 0 ? '+' : '−'}${Math.abs(gain)} ${Math.abs(gain) === 1 ? 'punt' : 'punts'} per a l'equip` : 'Zero punts per a l\'equip'} />;
  switch (g.k + '/' + g.st) {
    case 'majoria/q': return <>{Top}<h2 class="q">{d.q}</h2>{pick(people(s.players.map((p) => p.id)), mine, ans)}</>;
    case 'bomba/ready': return <>{Top}{d.who === id ? <div class="stack mid"><div class="logo">🗣️</div><h1>Et toca parlar</h1><p>Fes endevinar cada paraula sense dir-la, ni les prohibides, ni traduccions, ni gestos.</p><Go s={s} act={act} /></div> : me.team === d.team ? <Wait e="👂" t={`Endevineu el que digui ${nm(d.who)}`} p="Crideu-ho tot. No mireu els mòbils rivals." /> : <Wait e="💣" t="Us toca vigilar" p={`Poseu-vos darrere de ${nm(d.who)}. Si diu una paraula prohibida: BOMBA.`} />}</>;
    case 'bomba/play': if (me.team === d.team && d.who !== id) return <>{Top}<Wait e="👂" t="Endevina!" p="La paraula només la veuen els altres." /></>;
      return <>{Top}<div class="card word" key={d.i}><h1>{d.card.w}</h1>{d.card.f.map((x: string) => <span>{x}</span>)}</div>
        {d.who === id ? <div class="row two"><button class="btn xl" onClick={() => act({ t: 'bomb', x: g.x, i: d.i, v: 'pass' })}>Passo</button><button class="btn xl good" onClick={() => act({ t: 'bomb', x: g.x, i: d.i, v: 'ok' })}>Encertada!</button></div> : <button class="bomb" onClick={() => act({ t: 'bomb', x: g.x, i: d.i, v: 'bomb' })}>💣<br />BOMBA</button>}</>;
    case 'duels/pick': { const D = DUELS.find((x) => x.id === d.game)!, ch = d.champs[me.team]; return <div class="stack mid"><div class="logo">{D.emoji}</div><h1>{D.name}</h1><p>{D.how}</p>{ch === id ? <p class="card">Hi vas tu. Que Déu ens agafi confessats.</p> : <><p>{ch ? <>Hi va <b>{nm(ch)}</b>.</> : 'El teu equip encara no té campió.'}</p><button class="btn main xl" onClick={() => act({ t: 'champ', x: g.x })}>{ch ? 'Treu, hi vaig jo' : 'Hi vaig jo'}</button></>}</div>; }
    case 'duels/play': if (!d.champs.includes(id)) return <Wait e="👀" t="Mira la pantalla i crida" p={'Hi va ' + nm(d.champs[me.team]) + '.'} />;
      return d.res[id] || mine ? <Wait e="🏁" t={mine ?? d.res[id].txt} p="Mira la pantalla." /> : <Play game={d.game} seed={d.seed} t0={d.at} now={now} live={(x, f) => c.live(x, f)} done={(score, txt) => { setMine(txt); act({ t: 'duel', x: g.x, score, txt }); }} />;
    case 'imita/rec': return !d.who[id] ? <Wait e="👂" t="Has arribat tard" p="En aquesta ronda només endevines." /> : <>{Top}<Imita c={c} s={s} act={act} sent={!!g.ans[id]} /></>;
    case 'reves/rec': return !d.perf.some((x: any) => x.pid === id) ? <Wait e="🍷" t="Ara canten uns altres" p={d.perf.map((x: any) => nm(x.pid)).join(', ')} /> : <>{Top}<Reves c={c} s={s} act={act} sent={!!g.ans[id]} /></>;
    case 'imita/play': { const v = mine ?? {}, own = d.order[d.i] === id; return <>{Top}{own && <p class="card mid">🤫 Ets tu! Vota igualment i dissimula: el teu vot no compta.</p>}<h3>A qui imita?</h3>{pick(d.co.map((x: string) => ({ v: x, l: x })), v.c, (x) => ans({ ...v, c: x }))}<h3>Qui és?</h3>{pick(people(d.po), v.p, (x) => ans({ ...v, p: x }))}</>; }
    case 'reves/play': return d.order[d.i] === id ? <Wait e="🎤" t="Estan patint la teva cançó" p="Cara de pòquer." /> : <>{Top}<h2 class="q">Quina cançó és?</h2>{pick(d.co.map((x: string) => ({ v: x, l: x })), mine?.c, (x) => ans({ c: x }))}</>;
    case 'excusa/write': return !d.writers.includes(id) ? <Wait e="✍️" t="Ara escriuen uns altres" p={d.writers.filter((x: string) => pl(s, x)?.team === me.team).map(nm).join(' i ') + ' per al teu equip. Bufeu-los idees.'} /> : <>{Top}<Write q={d.sit} sent={mine} onSend={ans} /></>;
    case 'excusa/vote': return <>{Top}<h2 class="q">Quina és la millor?</h2>{pick(d.texts.map((x: any, i: number) => ({ v: i, l: x.t, t: pl(s, x.pid)?.team })).filter((x: any) => x.t !== me.team), mine, ans)}</>;
    case 'impostor/word': return <Secret text={d.imp.includes(id) ? '🕵️ Ets l\'impostor' : d.speak.includes(id) ? d.word : 'Has arribat tard: només votes'} hint={d.imp.includes(id) ? 'No saps la paraula. Escolta, dissimula i no suïs.' : 'Digues una paraula que hi tingui relació, sense ser massa clar.'} />;
    case 'impostor/vote': return <>{Top}<h2 class="q">Qui és l'impostor?</h2>{pick(people(d.speak.filter((x: string) => x !== id)), mine, ans)}</>;
    case 'impostor/guess': return d.caught.includes(id) ? <>{Top}<h2 class="q">T'han enxampat. Quina era la paraula?</h2>{pick(d.opts.map((x: string) => ({ v: x, l: x })), mine, ans)}</> : <Wait e="🚨" t={'Enxampat: ' + d.caught.map(nm).join(' i ')} />;
    case 'porra/write': return <Porra s={s} sent={!!mine} onSend={ans} />;
    case 'porra/r': return <Wait e="🔐" t="Porra segellada" p="Ens veiem el 31 de desembre de 2027." />;
    default: return Res;
  }
}
const Go = ({ s, act }: { s: S; act: (a: Act) => void }) => <button class="btn main xl" onClick={() => act({ t: 'go', x: s.g!.x })}>Som-hi!</button>;
function Secret({ text, hint }: { text: string; hint: string }) { const [o, set] = useState(false); return <div class="stack mid"><button class="card secret" onClick={() => set(!o)}>{o ? <><h1>{text}</h1><p>{hint}</p></> : <><div class="logo">🙈</div><p>Toca per mirar-ho. Que no et vegin.</p></>}</button></div>; }
function Write({ q, sent, onSend }: { q: string; sent?: string; onSend: (v: string) => void }) { const [t, set] = useState(sent ?? ''); return <div class="stack"><h2 class="q">{q}</h2><textarea rows={4} maxLength={160} value={t} onInput={(e) => set(e.currentTarget.value)} placeholder="Escriu la millor resposta" /><small class="mid">{t.length} de 160</small><button class="btn main xl" disabled={!t.trim() || t === sent} onClick={() => onSend(t)}>{sent ? 'Canviar-la' : 'Enviar'}</button>{sent && <p class="mid">Enviada ✓</p>}</div>; }
function Porra({ s, sent, onSend }: { s: S; sent: boolean; onSend: (v: string[]) => void }) {
  const [a, set] = useState<string[]>(() => PORRA.map(() => '')), put = (i: number, v: string) => set(a.map((x, k) => (k === i ? v : x)));
  if (sent) return <Wait e="🔐" t="Porra enviada" p="Quan hi siguin totes, se segellen." />;
  return <div class="stack">{PORRA.map((p, i) => <div class="card stack tight"><b>{p.q}</b>{p.t === 't' ? <textarea rows={2} maxLength={200} value={a[i]} onInput={(e) => put(i, e.currentTarget.value)} /> : <div class="picks small">{(p.o ?? s.players.map((x) => x.name)).map((o) => <button class={a[i] === o ? 'on' : ''} onClick={() => put(i, o)}>{o}</button>)}</div>}</div>)}<button class="btn main xl" disabled={a.filter(Boolean).length < PORRA.length - 1} onClick={() => onSend(a)}>Segellar la meva porra</button><small class="mid">Es pot deixar una en blanc. Després no es pot canviar.</small></div>;
}

// ── recording ──
function Recorder({ max, label, onDone }: { max: number; label: string; onDone: (a: Float32Array) => void }) {
  const [st, setSt] = useState<'' | 'ask' | 'rec' | 'work'>(''), [lv, setLv] = useState(0), [err, setErr] = useState(''), rec = useRef<Rec | null>(null), gone = useRef(false);
  useEffect(() => () => { gone.current = true; rec.current?.stop(); }, []);
  const go = async () => {
    if (st === 'rec') { rec.current?.stop(); return; } if (st) return;
    setErr(''); setSt('ask');
    try { const r = rec.current = await record(max, setLv); if (gone.current) { r.stop(); return; } setSt('rec'); const a = await r.done; if (!gone.current) { setSt(''); onDone(a); } }
    catch (e: any) { setSt(''); setErr(e?.name === 'NotAllowedError' ? 'El navegador no deixa fer servir el micròfon. Dona-li permís i torna-ho a provar (si has obert l\'enllaç des de WhatsApp o Instagram, obre\'l a Safari o Chrome).' : e?.message === 'silenci' ? 'No s\'ha sentit res. Acosta\'t el mòbil i torna-hi.' : 'No s\'ha pogut gravar. Torna-ho a provar.'); }
  };
  return <div class="stack mid"><button class={'mic ' + st} style={{ '--lv': lv } as any} onClick={go}>{st === 'rec' ? '⏹️' : '🎙️'}</button><b>{st === 'rec' ? 'Gravant… toca per parar' : st ? 'Un moment…' : label}</b>{st === 'rec' && <div class="prog" style={{ '--d': max + 'ms' } as any}><i /></div>}{err && <p class="warn card">{err}</p>}</div>;
}
function Send({ c, x, a, redo }: { c: Client; x: number; a: Float32Array; redo: () => void }) {
  const [p, setP] = useState<number | null>(null);
  return <div class="row wrap two"><button class="btn" disabled={p !== null} onClick={() => play(a)}>▶️ Escoltar</button><button class="btn" disabled={p !== null} onClick={redo}>Repetir</button><button class="btn main xl" disabled={p !== null} onClick={() => { setP(0); void c.clip(x, encode(a), setP); }}>{p === null ? 'Enviar' : `Enviant… ${Math.round(p * 100)} %`}</button></div>;
}
const Swap = ({ s, id, act, label }: { s: S; id: string; act: (a: Act) => void; label: string }) => { const left = 3 - (s.g!.d.swaps?.[id] ?? 0); return left > 0 ? <button class="btn ghost" onClick={() => act({ t: 'swap', x: s.g!.x })}>{label} ({left})</button> : null; };
function Imita({ c, s, act, sent }: { c: Client; s: S; act: (a: Act) => void; sent: boolean }) {
  const [a, setA] = useState<Float32Array | null>(null);
  if (sent) return <Wait e="🤐" t="Enviat" p="Torna a la sala com si res." />;
  return <div class="stack mid"><p>Has d'imitar</p><h1 class="card">{s.g!.d.who[c.pid]}</h1>{!a ? <><Recorder max={10000} label="Toca i grava (màx. 10 s)" onDone={setA} /><Swap s={s} id={c.pid} act={act} label="No sé qui és, canvia" /></> : <Send c={c} x={s.g!.x} a={a} redo={() => setA(null)} />}</div>;
}
function Reves({ c, s, act, sent }: { c: Client; s: S; act: (a: Act) => void; sent: boolean }) {
  const song = s.g!.d.perf.find((x: any) => x.pid === c.pid).song, [a, setA] = useState<Float32Array | null>(null), [b, setB] = useState<Float32Array | null>(null);
  if (sent) return <Wait e="🎶" t="Enviat" p="Ja has fet prou el ridícul. De moment." />;
  if (!a) return <div class="stack mid"><p><b>1.</b> Canta un tros de</p><h1 class="card">{song}</h1><Recorder max={6000} label="Toca i canta (màx. 6 s)" onDone={(x) => setA(reversed(x))} /><Swap s={s} id={c.pid} act={act} label="No la conec, canvia" /></div>;
  if (!b) return <div class="stack mid"><p><b>2.</b> Aprèn-te aquest soroll</p><button class="btn xl" onClick={() => play(a)}>▶️ Escoltar-ho al revés</button><p><b>3.</b> Imita'l tan bé com puguis</p><Recorder max={8000} label="Toca i imita el soroll" onDone={(x) => setB(reversed(x))} /><button class="btn ghost" onClick={() => setA(null)}>Tornar a cantar</button></div>;
  return <div class="stack mid"><p><b>4.</b> Girat del dret, queda així</p><Send c={c} x={s.g!.x} a={b} redo={() => setB(null)} /></div>;
}
