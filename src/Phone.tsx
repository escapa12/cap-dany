import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { Client, me0, saveMe } from './client';
import { best, BET, duelDef, GAMES, GUESS, excuseOf, isDuel, MISS, norm, OPTS_S, PASSES, ranking, songList, stake, suggest, wordsOf, type Act } from './engine';
import { encode, play, record, unlock, type Rec } from './audio';
import { Chip, Clock, Face, GuestFace, NameFace, Controls, Menu, pl, Scores, tcol, TeamsEdit, Try, useSub } from './ui';
import { Play } from './duels';
import { NOBODY, PORRA } from './bank/altres';
import type { Player, S } from './types';

const FACES = '🍾 🍇 🥳 🤕 🦄 🐗 🐙 🦑 🐸 🦥 🐔 🦩 🧀 🥓 🌶️ 🍆 🍑 🥑 🤡 👽 🤖 🧟 🧛 👻 💩 🗿 🪩 🚜'.split(' ');
export function Phone({ code }: { code: string }) {
  const c = useMemo(() => new Client(code), [code]); useEffect(() => () => c.close(), [c]); useSub(c);
  const s = c.s, me = s && pl(s, c.pid), [edit, setEdit] = useState(false), [ctl, setCtl] = useState(false), [fail, setFail] = useState(false);
  const act = (a: Act) => { unlock(); void c.send(a); };
  if (!s) return <main class="page narrow stack mid"><div class="logo pulse">🍾</div><h1>Sala {code}</h1><p>{c.up ? 'Buscant la sala… La pantalla de tots ha d\'estar oberta.' : 'Connectant…'}</p><a class="btn ghost" href="#/">Canviar de codi</a></main>;
  if (!me || edit) return <Join s={s} pid={c.pid} code={code} busy={c.pending > 0} fail={fail && !me} onBack={me ? () => setEdit(false) : undefined} onJoin={(m) => { saveMe(m); unlock(); setFail(false); c.send({ t: 'join', ...m }).then(() => { setEdit(false); setTimeout(() => setFail(true), 1500); }); }} />;
  const pres = s.pres === c.pid, t = s.teams[me.team], g = s.g;
  return (
    <main class="page narrow phone" style={tcol(s, me.team)}>
      <header><button class="chip me" onClick={() => setEdit(true)}><Face p={me} />{me.name}</button><span class="tc grow">{(s.mixed || s.phase !== 'lobby') && <>{t?.emoji} {t?.name} · <b>{t?.pts}</b></>}</span>{pres && <button class={'btn sq' + (ctl ? ' main' : ' ghost')} aria-label="Comandament" onClick={() => setCtl(!ctl)}>👑</button>}</header>
      {(c.lost || !c.up) && <div class="warn card">Sense connexió amb la pantalla. Reconnectant…</div>}
      <section class="body stack">
        {pres && ctl && !g && s.phase !== 'game' && s.phase !== 'names' ? (s.phase === 'lobby' ? <><TeamsEdit s={s} act={act} /><button class="btn main" onClick={() => act({ t: 'ctl', c: 'menu' })}>Comencem ▶</button></> : <Menu s={s} act={act} />)
          : g ? <Step key={g.x} c={c} s={s} act={act} />
          : s.phase === 'final' ? <div class="stack mid"><div class="logo">🏆</div><h1>{ranking(s)[0].i === me.team ? 'Heu guanyat!' : 'No heu guanyat, però heu sopat.'}</h1><Scores s={s} /><p>Has fet {me.pts} {me.pts === 1 ? 'punt' : 'punts'}. Posició {best(s).findIndex((p) => p.pts === me.pts) + 1} de {best(s).length}.</p></div>
          : <div class="stack mid">{s.mixed ? <><div class="logo">{t?.emoji}</div><h1>Ets de l'equip<br />{t?.name}</h1></> : <h1>Ja hi ets, {me.name}!</h1>}{!s.mixed && <Face p={me} big />}{(s.phase === 'names' || (s.mixed && s.phase === 'lobby')) && <TeamName key={me.team} s={s} me={me} act={act} />}{s.mixed && <div class="chips mid">{s.players.filter((p) => p.team === me.team).map((p) => <Chip s={s} p={p} />)}</div>}<p>{s.phase === 'names' ? 'Quan tots els equips tinguin nom, comencem.' : s.phase === 'menu' ? 'Ara es tria el joc. Mira la pantalla.' : s.mixed ? 'Quan tothom estigui a punt, comencem.' : 'Esperant la gent. Els equips es faran a sorts.'}</p>{pres && <p class="card">👑 Portes el comandament: toca la corona per triar jocs i passar de pantalla.</p>}</div>}
      </section>
      {pres && s.phase === 'names' && <div class="ctl"><button class="btn main" onClick={() => act({ t: 'ctl', c: 'menu' })}>A jugar! ▶</button></div>}
      {pres && g && !(g.k === 'porra' && g.st === 'write' && !g.ans[c.pid]) && !(isDuel(g.k) && g.st === 'play' && g.d.champs.includes(c.pid)) && <Controls s={s} act={act} />}
    </main>
  );
}
function Join({ s, pid, code, busy, fail, onJoin, onBack }: { s: S; pid: string; code: string; busy: boolean; fail: boolean; onJoin: (m: { name: string; emoji: string }) => void; onBack?: () => void }) {
  const [m, set] = useState(() => { const x = me0(); return { ...x, emoji: x.emoji || FACES[Math.floor(Math.random() * FACES.length)] }; }), [other, setOther] = useState(false);
  const list = s.guests ?? [], by = (n: string) => s.players.find((p) => norm(p.name) === norm(n)), free = list.length > 0 && !other;
  return <main class="page narrow"><form class="stack" onSubmit={(e) => { e.preventDefault(); if (m.name.trim()) onJoin(m); }}><h1 class="mid">Sala {code}</h1>
    {free ? <><h2 class="mid">Qui ets? Toca la teva cara</h2><div class="who">{list.map((n) => { const p = by(n), taken = !!p && p.id !== pid && p.phone && s.on.includes(p.id); return <button type="button" disabled={taken} class={norm(m.name) === norm(n) ? 'on' : ''} onClick={() => set({ ...m, name: n })}><span><GuestFace s={s} n={n} /></span><b>{n}</b>{taken && <small>ja hi és</small>}</button>; })}
      <button type="button" class="new" onClick={() => { setOther(true); set({ ...m, name: '' }); }}><span><i>➕</i></span><b>No hi soc</b></button></div></>
      : <label>Com et diuen?<input value={m.name} maxLength={16} autoComplete="off" onInput={(e) => set({ ...m, name: e.currentTarget.value })} placeholder="El nom que cridaran" />{list.length > 0 && <button type="button" class="btn ghost" onClick={() => setOther(false)}>Tornar a la llista</button>}</label>}
    {!free && <details><summary>El teu emoji: {m.emoji}</summary><div class="faces">{FACES.map((f) => <button type="button" class={f === m.emoji ? 'on' : ''} onClick={() => set({ ...m, emoji: f })}>{f}</button>)}</div></details>}
    {fail && <p class="warn card">Aquest nom ja el fa servir algú que està connectat. Tria'n un altre.</p>}
    <button class="btn main xl enter" disabled={busy || !m.name.trim() || (free && !list.some((n) => norm(n) === norm(m.name)))}>{busy ? 'Entrant…' : onBack ? 'Desar' : m.name.trim() && (!free || list.some((n) => norm(n) === norm(m.name))) ? `Entrar com a ${m.name}` : free ? 'Tria qui ets' : 'Entrar'}</button>{onBack && <button type="button" class="btn ghost" onClick={onBack}>Tornar</button>}</form></main>;
}
const TE = '🍾 🍇 🥳 🤕 🔥 🦄 🐗 🐙 🦥 🐔 🧀 🌶️ 🍆 🍑 👽 💀 👑 🚜'.split(' ');
function TeamName({ s, me, act }: { s: S; me: Player; act: (a: Act) => void }) {
  const t = s.teams[me.team], [n, set] = useState(''), [e, setE] = useState(t.emoji);
  return <form class="card stack" onSubmit={(ev) => { ev.preventDefault(); if (n.trim()) { act({ t: 'team', name: n, emoji: e }); set(''); } }}><b>{t.named ? 'Canviar el nom' : 'Trieu el nom de l\'equip'}</b><input value={n} maxLength={22} placeholder={t.name} aria-label="Nom de l'equip" onInput={(x) => set(x.currentTarget.value)} /><div class="faces">{TE.map((f) => <button type="button" class={f === e ? 'on' : ''} onClick={() => setE(f)}>{f}</button>)}</div><button class="btn main" disabled={!n.trim()}>Batejar l'equip</button><small>Ho pot canviar qualsevol de l'equip. Mana l'últim.</small></form>;
}

const Wait = ({ e, t, p }: { e: string; t: string; p?: string }) => <div class="stack mid wait"><div class="logo">{e}</div><h1>{t}</h1>{p && <p>{p}</p>}</div>;
function Step({ c, s, act }: { c: Client; s: S; act: (a: Act) => void }) {
  const g = s.g!, d = g.d, id = c.pid, me = pl(s, id)!, nm = (x: string) => pl(s, x)?.name ?? '?', now = () => c.now();
  // what I just answered, before the host confirms it
  const [mine, setMine] = useState<any>(g.ans[id]); const ans = (v: any) => { setMine(v); act({ t: 'ans', x: g.x, v }); };
  const Top = <div class="row"><small class="grow">{GAMES[g.k].emoji} {GAMES[g.k].name}</small><Clock end={g.end} now={now} /></div>;
  const pick = (o: { v: any; l: any }[], cur: any, f: (v: any) => void) => <div class="picks">{o.map((x) => <button key={x.v} class={cur === x.v ? 'on' : ''} onClick={() => f(x.v)}>{x.l}</button>)}</div>;
  const people = (l: string[]) => l.map((x) => ({ v: x, l: <><Face p={pl(s, x)} /> {nm(x)}</> }));
  const gain = g.gain[me.team] ?? 0;
  const Res = GAMES[g.k].fora ? <Wait e="🍷" t="Fora de concurs" p="Aquest joc no dona punts. Mira la pantalla." /> : <Wait e={gain > 0 ? '🎉' : gain < 0 ? '💣' : '🫠'} t={gain ? `${gain > 0 ? '+' : '−'}${Math.abs(gain)} ${Math.abs(gain) === 1 ? 'punt' : 'punts'} per a l'equip` : 'Zero punts per a l\'equip'} />;
  switch (g.k + '/' + g.st) {
    case 'majoria/q': return <>{Top}<h2 class="q">{d.q}</h2>{pick(people(s.players.map((p) => p.id)), mine, ans)}</>;
    case 'pixels/q': { const lock = d.lock === me.team; return d.me === id ? <>{Top}<Wait e="🤫" t="Ets tu!" p="Calla i dissimula. Aquesta no la pots respondre." /></> : <>{Top}<h2 class="q">Qui és?</h2>{lock && <p class="card mid warn">🔒 Heu fallat. Bloquejats fins que un altre equip ho provi.</p>}<div class="picks">{d.co.map((x: string) => <button disabled={lock || d.no.includes(x)} onClick={() => act({ t: 'ans', x: g.x, v: x })}>{d.no.includes(x) ? <s>{x}</s> : x}</button>)}</div><p class="mid muted">El primer que l'encerta guanya. Si falles, l'equip perd {MISS} punts i es bloqueja. Hi pot haver trampa!</p></>; }
    case 'pixels/r': return <Wait e={d.win ? (pl(s, d.win.pid)?.team === me.team ? '🎉' : '🫠') : d.trap ? '🪤' : '🫠'} t={(d.trap ? 'Trampa! Era ' : 'Era ') + d.right} p={`${d.win ? `L'ha encertat ${nm(d.win.pid)}. ` : d.trap ? 'Avui no hi és. ' : 'Ningú no l\'ha encertat. '}El teu equip: ${gain > 0 ? '+' + gain : gain < 0 ? '−' + -gain : 0}.`} />;
    case 'cancons/q': { const v = mine?.v ?? mine; return <>{Top}<h2 class="q">Quina cançó és?</h2>{v === undefined ? now() - d.t0 >= OPTS_S * 1000 && d.co ? <>{pick(d.co.map((x: string) => { const [a, b] = x.split(' · '); return { v: x, l: <span>{a}<br /><small>{b}</small></span> }; }), undefined, ans)}<p class="mid muted">Una d'aquestes sis. Només un intent.</p></> : <SongPick left={Math.ceil(OPTS_S - (now() - d.t0) / 1000)} onPick={ans} /> : <><p class="card mid xl"><b>{v}</b></p><p class="mid muted">Respost. Ja no es pot canviar.</p></>}</>; }
    case 'whats/q': { const v = mine?.v ?? mine; return <>{Top}<h2 class="q">Qui ho ha escrit?</h2>{pick(d.co.map((x: string) => ({ v: x, l: <><NameFace s={s} n={x} /> {x}</> })), v, (x) => { if (v === undefined) ans(x); })}<p class="mid muted">{v === undefined ? 'Només un intent. Com abans, més punts.' : `Respost. Esperant els altres: ${Object.keys(g.ans).length} de ${s.players.filter((p) => p.phone && s.on.includes(p.id)).length}.`}</p></>; }
    case 'cancons/r': case 'whats/r': { const a = g.ans[id]; return <Wait e={d.me === id ? '😎' : a?.v === d.right ? '🎉' : '🫠'} t={d.right} p={`${d.me === id ? '' : a ? (a.v === d.right ? `Encertat: ${a.p} ${a.p === 1 ? 'punt' : 'punts'}. ` : `Has dit ${a.v}. `) : 'No has respost. '}L'equip suma ${gain}.`} />; }
    case 'bomba/ready': return <>{Top}{me.team === d.team ? <div class="stack mid"><div class="logo">{d.guess === id ? '🤔' : '🗣️'}</div><h1>{d.guess === id ? 'Endevines tu' : `Endevina ${nm(d.guess)}`}</h1><p>{d.guess === id ? 'Els companys et faran endevinar paraules, un cada paraula. Digues tot el que et passi pel cap.' : 'Parlareu per torns, un cada paraula. Quan et toqui, et sortirà aquí: fes-la endevinar sense dir-la, ni les prohibides, ni traduccions, ni gestos.'}</p>{d.guess !== id && <button class="btn" onClick={() => act({ t: 'champ', x: g.x })}>Vull endevinar jo</button>}<Go s={s} act={act} /></div> : <Wait e="💣" t="Us toca vigilar" p="Veureu totes les paraules i les prohibides. Si en diuen una: BOMBA." />}</>;
    case 'bomba/play': {
      const talk = d.who === id, nxt = d.line[d.n % d.line.length] === id;
      if (me.team === d.team && !talk) return <>{Top}{d.guess === id ? <Wait e="👂" t="Endevina!" p={`Parla ${nm(d.who)}. Crida tot el que et vingui al cap.`} /> : <Wait key={d.i} e={nxt ? '😬' : '🤐'} t={nxt ? 'Prepara\'t: la pròxima és teva' : `Ara parla ${nm(d.who)}`} p="Tu, ni piu: només parla un." />}</>;
      return <>{Top}<p class="mid">{talk ? <b>🗣️ Et toca! Fes-la endevinar a {nm(d.guess)}</b> : <>Parla <b>{nm(d.who)}</b></>}</p><div class="card word" key={d.i} ref={talk ? buzz : undefined}><h1>{d.card.w}</h1>{d.card.f.map((x: string) => <span>{x}</span>)}</div>
        {talk ? <div class="row two"><button class="btn xl" disabled={d.hits.filter((x: any) => x.v === 'pass').length >= PASSES} onClick={() => act({ t: 'bomb', x: g.x, i: d.i, v: 'pass' })}>Passo ({PASSES - d.hits.filter((x: any) => x.v === 'pass').length})</button><button class="btn xl good" onClick={() => act({ t: 'bomb', x: g.x, i: d.i, v: 'ok' })}>Encertada!</button></div> : <button class="bomb" onClick={() => act({ t: 'bomb', x: g.x, i: d.i, v: 'bomb' })}>💣<br />BOMBA</button>}</>; }
    case 'duels/how': { const D = duelDef(d.game), go = d.champs.includes(id); return <div class="stack mid"><div class="logo">{D.emoji}</div><h1>{D.name}</h1><p>{D.how}</p>{go ? <p class="card">{d.game === 'tempo' ? <>🙈 Hi vas tu. <b>Posa't d'esquena a la pantalla.</b></> : 'Hi vas tu. A punt!'}</p> : <p>Hi va <b>{nm(d.champs[me.team])}</b>.</p>}</div>; }
    case 'milio/pick': case 'mida/pick': case 'duels/pick': { const X: any = g.k === 'milio' ? GAMES.milio : duelDef(d.game), D = g.k === 'duels' ? { emoji: X.te, name: X.tease, how: 'Què s\'ha de fer? Ho sabreu quan estigui decidit qui hi va.' } : X, ch = d.champs[me.team]; return <div class="stack mid"><div class="logo">{D.emoji}</div><h1>{D.name}</h1><p>{D.how}</p>{ch === id ? <p class="card">Hi vas tu. Que Déu ens agafi confessats.</p> : <><p>{ch ? <>Hi va <b>{nm(ch)}</b>.</> : 'El teu equip encara no té campió.'}</p><button class="btn main xl" onClick={() => act({ t: 'champ', x: g.x })}>{ch ? 'Treu, hi vaig jo' : 'Hi vaig jo'}</button></>}</div>; }
    case 'milio/q': case 'milio/r': return <Milio s={s} me={me} act={act} mine={mine} ans={ans} top={Top} />;
    case 'aposta/bet': return <>{Top}<Bet key={'b' + me.team} s={s} me={me} act={act} /></>;
    case 'aposta/q': return <>{Top}<h2 class="q">{d.q}</h2>{pick(d.o.map((x: string, i: number) => ({ v: i, l: x })), d.pick[me.team], (v) => act({ t: 'tpick', x: g.x, v }))}<p class="mid">Una sola resposta per equip: poseu-vos d'acord. Mana l'últim toc.<br /><b>Us hi jugueu {stake(t0(s, me), d.bet[me.team])} punts.</b></p></>;
    case 'mida/play': case 'duels/play': if (!d.champs.includes(id)) return <Wait e="👀" t="Mira la pantalla i crida" p={'Hi va ' + nm(d.champs[me.team]) + '.'} />;
      return d.res[id] || mine ? <Wait e="🏁" t={mine ?? d.res[id].txt} p="Mira la pantalla." /> : <Play game={d.game} pair={d.pair} seed={d.seed} t0={d.at} now={now} live={(x, f) => c.live(x, f)} done={(score, txt) => { setMine(txt); act({ t: 'duel', x: g.x, score, txt }); }} />;
    case 'reves/rec': return d.reader === id ? <>{Top}<div class="stack mid"><p class="card">🤫 <b>Que no et sentin!</b> Surt un moment i llegeix-la ben clar, a prop del mòbil.</p><h1 class="card">{d.txt}</h1><Take c={c} x={g.x} max={7000} label="Toca i llegeix" hear sent={!!g.ans[id]} /></div></> : d.who === id ? <Wait e="😰" t="Ara et toca a tu" p="Quan soni al revés, l'hauràs d'imitar davant de tothom." /> : <Wait e="🤫" t={`${nm(d.reader)} està gravant`} p={me.team === d.team ? 'La frase és secreta: després l\'haureu d\'endevinar vosaltres. Tema: ' + d.tema.name + '.' : `«${d.txt}» No ho digueu!`} />;
    case 'reves/try': return d.who === id ? <>{Top}<div class="stack mid"><p>Escolta la pantalla i imita aquell soroll</p><button class="btn" onClick={() => act({ t: 'again', x: g.x })}>🔁 Tornar-ho a posar</button><Take c={c} x={g.x} max={9000} label="Toca i imita'l" sent={!!g.ans[id]} /></div></> : <Wait e="👂" t={`${nm(d.who)} parla al revés`} p={me.team === d.team ? 'Silenci mentre grava. Després haureu d\'endevinar la frase.' : `Silenci mentre grava. La frase és «${d.txt}», no ho digueu!`} />;
    case 'reves/play': return me.team === d.team ? <>{Top}<Guess s={s} act={act} /></> : <Wait e="🤐" t={`«${d.txt}»`} p="L'han d'endevinar els rivals. No digueu res!" />;
    case 'excusa/write': { const tn = (t: number) => s.teams[t].name, by = excuseOf(s, me.team); return me.team === d.jury ? <Wait e="⚖️" t="Feu de jurat" p={`Escriuen ${d.pair.map(tn).join(' i ')}. Després votareu la millor.`} /> : by ? <Wait e="📨" t={by === id ? 'La teva és la de l\'equip!' : `S'ha avançat ${nm(by)}`} p={`«${g.ans[by]}»`} /> : <>{Top}<Write q={d.sit} onSend={ans} onType={() => c.live({ ty: 1 })} /></>; }
    case 'excusa/vote': return me.team === d.jury ? <>{Top}<h2 class="q">Quina és la millor?</h2>{pick(d.texts.map((x: any, i: number) => ({ v: i, l: <><b>{'ABC'[i]}</b> {x.t}</> })), mine, ans)}<p class="mid muted">Vota tot l'equip. No sabreu de qui són fins al final.</p></> : <Wait e="⚖️" t={`Vota ${s.teams[d.jury].name}`} p="No digueu quina és la vostra!" />;
    case 'impostor/word': return <Secret text={d.imp.includes(id) ? '🕵️ Ets l\'impostor' : d.speak.includes(id) ? d.word : 'Has arribat tard: només votes'} hint={d.imp.includes(id) ? 'No saps la paraula. Escolta, dissimula i no suïs.' : 'Digues una paraula que hi tingui relació, sense ser massa clar.'} />;
    case 'impostor/vote': return <>{Top}<h2 class="q">Qui és l'impostor?</h2>{pick(people(d.speak.filter((x: string) => x !== id)), mine, ans)}</>;
    case 'impostor/guess': return d.caught.includes(id) ? <>{Top}<h2 class="q">T'han enxampat. Quina era la paraula?</h2>{pick(d.opts.map((x: string) => ({ v: x, l: x })), mine, ans)}</> : <Wait e="🚨" t={'Enxampat: ' + d.caught.map(nm).join(' i ')} />;
    case 'porra/write': return <Porra s={s} sent={!!mine} onSend={ans} />;
    case 'porra/r': { const b = d.by.find((x: any) => x.name === me.name), a = b && [].concat(b.a[d.i] || []).join(', '); return <Wait e="🔮" t={PORRA[d.i].q} p={b ? (a ? 'Tu has dit: ' + a : 'La vas deixar en blanc.') : 'Mira la pantalla.'} />; }
    default: return Res;
  }
}
const buzz = (e: HTMLElement | null) => { if (e) try { navigator.vibrate?.(120); } catch { /* */ } };
const Go = ({ s, act }: { s: S; act: (a: Act) => void }) => <button class="btn main xl" onClick={() => act({ t: 'go', x: s.g!.x })}>Som-hi!</button>;
function Secret({ text, hint }: { text: string; hint: string }) { const [o, set] = useState(false); return <div class="stack mid"><button class="card secret" onClick={() => set(!o)}>{o ? <><h1>{text}</h1><p>{hint}</p></> : <><div class="logo">🙈</div><p>Toca per mirar-ho. Que no et vegin.</p></>}</button></div>; }
function Write({ q, onSend, onType }: { q: string; onSend: (v: string) => void; onType: () => void }) { const [t, set] = useState(''); return <div class="stack"><h2 class="q">{q}</h2><textarea rows={4} maxLength={160} value={t} onInput={(e) => { set(e.currentTarget.value); onType(); }} placeholder="La vostra millor excusa" /><small class="mid">{t.length} de 160</small><button class="btn main xl" disabled={!t.trim()} onClick={() => onSend(t)}>Enviar per l'equip</button><p class="mid"><b>Només compta la primera que s'enviï.</b> Pots escriure tu o qualsevol del teu equip.</p></div>; }
function Porra({ s, sent, onSend }: { s: S; sent: boolean; onSend: (v: (string | string[])[]) => void }) {
  const [a, set] = useState<(string | string[])[]>(() => PORRA.map((p) => (p.t === 'p' ? [] : ''))), [more, setMore] = useState<string[]>([]), put = (i: number, v: string | string[]) => set(a.map((x, k) => (k === i ? v : x)));
  const names = [...new Set([...s.players.map((p) => p.name), ...(s.guests ?? []).filter((n) => !s.players.some((p) => norm(p.name) === norm(n))), ...more])].sort((x, y) => x.localeCompare(y, 'ca'));
  const tog = (i: number, n: string) => { const l = a[i] as string[]; put(i, l.includes(n) ? l.filter((x) => x !== n) : n === NOBODY ? [n] : [...l.filter((x) => x !== NOBODY), n]); };
  const n = a.filter((x) => x.length).length;
  if (sent) return <Wait e="🔮" t="Porra enviada" p="Quan hi siguin totes, mirarem els resultats a la pantalla." />;
  return <div class="stack"><p class="mid">Tria tantes persones com vulguis. Al final, tothom veurà què ha dit cadascú.</p>{PORRA.map((p, i) => <div class="card stack tight"><b>{p.q}</b>{p.t === 't' ? <textarea rows={2} maxLength={200} value={a[i] as string} onInput={(e) => put(i, e.currentTarget.value)} />
    : p.t === 'o' ? <div class="picks small">{p.o!.map((o) => <button class={a[i] === o ? 'on' : ''} onClick={() => put(i, a[i] === o ? '' : o)}>{o}</button>)}</div>
    : <div class="who mini">{[...names, NOBODY].map((o) => <button aria-pressed={a[i].includes(o)} class={(a[i] as string[]).includes(o) ? 'on' : ''} onClick={() => tog(i, o)}><span>{o === NOBODY ? <i>🙅</i> : <><i>{o[0]}</i><NameFace s={s} n={o} /></>}</span><b>{o}</b></button>)}<Other onAdd={(o) => { setMore([...more, o]); put(i, [...(a[i] as string[]).filter((x) => x !== NOBODY && x !== o), o]); }} /></div>}</div>)}
    <button class="btn main xl" disabled={!n} onClick={() => onSend(a)}>Enviar la meva porra ({n} de {PORRA.length})</button><small class="mid">Es poden deixar preguntes en blanc. Després no es pot canviar.</small></div>;
}
/** Somebody who isn't here tonight. */
function Other({ onAdd }: { onAdd: (n: string) => void }) {
  const [t, set] = useState<string | null>(null);
  return t === null ? <button class="new" onClick={() => set('')}><span><i>➕</i></span><b>Algú altre</b></button> : <form class="other" onSubmit={(e) => { e.preventDefault(); if (t.trim()) onAdd(t.trim()); set(null); }}><input value={t} autoFocus maxLength={16} aria-label="Nom" placeholder="Nom" onInput={(e) => set(e.currentTarget.value)} /><button class="btn">Afegir</button></form>;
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
/** Record, check, send. */
function Take({ c, x, max, label, hear, sent }: { c: Client; x: number; max: number; label: string; hear?: boolean; sent: boolean }) {
  const [a, setA] = useState<Float32Array | null>(null), [p, setP] = useState<number | null>(null);
  if (sent) return <p>Enviat ✓</p>;
  if (!a) return <Recorder max={max} label={label} onDone={setA} />;
  return <div class="row wrap two">{hear && <button class="btn" disabled={p !== null} onClick={() => play(a)}>▶️ Escoltar</button>}<button class="btn" disabled={p !== null} onClick={() => setA(null)}>Repetir</button><button class="btn main xl" disabled={p !== null} onClick={() => { setP(0); void c.clip(x, encode(a), setP); }}>{p === null ? 'Enviar' : `Enviant… ${Math.round(p * 100)} %`}</button></div>;
}
/** Type a title or an artist, touch the song. */
function SongPick({ onPick, left }: { onPick: (v: string) => void; left: number }) {
  const all = useMemo(songList, []), [t, set] = useState(''), l = suggest(t, all);
  return <form class="stack" onSubmit={(e) => { e.preventDefault(); if (l.length === 1) onPick(l[0]); }}><input value={t} autoFocus autoComplete="off" autoCorrect="off" spellcheck={false} enterkeyhint="done" aria-label="Títol o grup" placeholder="Títol o grup…" onInput={(e) => set(e.currentTarget.value)} />
    {l.length > 0 ? <div class="picks sug">{l.map((x) => { const [a, b] = x.split(' · '); return <button type="button" key={x} onClick={() => onPick(x)}><b>{a}</b><small>{b}</small></button>; })}</div> : <p class="mid muted">{wordsOf(t).join('').length < 2 ? 'Escriu un parell de lletres i tria-la de la llista.' : 'Cap cançó amb aquest nom. Prova amb el grup.'}</p>}
    <p class="mid muted">Només un intent. {left > 0 && <>Sis opcions d'aquí a <b>{Math.min(left, OPTS_S)} s</b>.</>}</p></form>;
}
/** The team writes the phrase it has heard. */
function Guess({ s, act }: { s: S; act: (a: Act) => void }) {
  const g = s.g!, d = g.d, [t, set] = useState(''), n = d.tries.length, left = GUESS.length - n, w = wordsOf(d.txt).length;
  return <form class="stack" onSubmit={(e) => { e.preventDefault(); if (t.trim()) act({ t: 'guess', x: g.x, v: t }); }}><h2 class="q">Quina frase és?</h2><p class="mid"><b>{d.tema.emoji} {d.tema.name}.</b> Són {w} {w === 1 ? 'paraula' : 'paraules'}. Parleu-ne: {left === 1 ? 'us queda 1 intent' : `teniu ${left} intents`} per a tot l'equip.</p>
    {d.tries.map((x: any) => <Try x={x} />)}<textarea rows={2} maxLength={90} value={t} autoCorrect="off" aria-label="La frase" placeholder="Escriviu el que heu entès" onInput={(e) => set(e.currentTarget.value)} />
    <button class="btn main xl" disabled={!t.trim()}>Provar-ho ({GUESS[n]} {GUESS[n] === 1 ? 'punt' : 'punts'})</button><button type="button" class="btn" onClick={() => act({ t: 'again', x: g.x })}>🔁 Tornar-ho a escoltar</button><small class="mid">Les faltes d'ortografia no compten.</small></form>;
}
const t0 = (s: S, me: Player) => s.teams[me.team].pts;
function Bet({ s, me, act }: { s: S; me: Player; act: (a: Act) => void }) {
  const d = s.g!.d, x = s.g!.x, pts = s.teams[me.team].pts, [v, set] = useState<number>(d.bet[me.team]), locked = d.lock[me.team], cur = locked ? d.bet[me.team] : v;
  return <div class="stack mid"><p>Temàtica</p><h1 class="card">{d.th}</h1><p>Teniu <b>{pts}</b> punts. Quant hi aposteu?</p><div class="huge">{cur} %</div><input type="range" min={BET.min} max={BET.max} step={BET.step} value={cur} disabled={locked} aria-label="Aposta" onInput={(e) => set(Number(e.currentTarget.value))} /><p class="xl"><b>{stake(pts, cur)} punts</b></p>
    <button class={'btn xl' + (locked ? '' : ' main')} onClick={() => act({ t: 'bet', x, v: cur, lock: !locked })}>{locked ? 'Apostat ✓ Canviar' : 'Apostar'}</button><small>N'hi ha prou que ho faci una persona de l'equip.</small></div>;
}
function Milio({ s, me, act, mine, ans, top }: { s: S; me: Player; act: (a: Act) => void; mine: any; ans: (v: any) => void; top: any }) {
  const g = s.g!, d = g.d, x = d.t[me.team], [call, setCall] = useState(false), [sel, setSel] = useState<number | null>(null), nm = (id: string) => pl(s, id)?.name;
  if (!x) return <Wait e="👀" t="Mira la pantalla" />;
  const cur = g.ans[me.id] ?? mine, champ = x.who === me.id, end = g.st === 'r';
  if (end) return <Wait e={x.st === 'in' ? '🤑' : x.st === 'left' ? '🫡' : '💸'} t={x.st === 'in' ? (x.lvl >= g.n ? 'Milionari!' : `Nivell ${x.lvl}`) : x.st === 'left' ? `Plantat al nivell ${x.lvl}` : `Fora, amb el nivell ${x.lvl}`} p={'La resposta era: ' + d.o[d.ok]} />;
  if (x.st !== 'in') return <Wait e="🍷" t="El vostre equip ja ha acabat" p={`Nivell ${x.lvl}. A mirar i a callar.`} />;
  const opts = (on: any, f: (i: number) => void, off = false) => <div class="picks">{d.o.map((o: string, i: number) => <button key={i} class={on === i ? 'on' : ''} disabled={off || (champ && x.hide?.includes(i))} onClick={() => f(i)}><b>{'ABCD'[i]}</b> {champ && x.hide?.includes(i) ? '' : o}{champ && x.pub && <small> · {Object.values(x.pub).filter((v) => v === i).length} 🙋</small>}</button>)}</div>;
  if (!champ) { const tel = x.tel?.to === me.id, asked = tel || x.pub, my = tel ? x.tel.v : x.pub?.[me.id]; return <>{top}<h2 class="q">{d.q}</h2>{asked ? <><p class="card mid">{tel ? `📞 ${nm(x.who)} et truca! Què contestes?` : `🙋 ${nm(x.who)} demana ajuda al públic. Vota!`}</p>{opts(my, (v) => act({ t: 'help', x: g.x, v }))}</> : <p class="mid">Juga <b>{nm(x.who)}</b>. Si demana ajuda, et sortirà aquí. Mentrestant, silenci.</p>}</>; }
  if (cur !== undefined) return <>{top}<Wait e="🔒" t={cur === -1 ? 'T\'has plantat' : `Resposta ${'ABCD'[cur]}`} p="Mira la pantalla." /></>;
  const life = (k: 'ff' | 'pub' | 'tel', e: string, l: string) => <button class="btn" disabled={x.used.includes(k)} onClick={() => (k === 'tel' ? setCall(!call) : act({ t: 'life', x: g.x, k }))}><span>{e}</span>{l}</button>;
  return <>{top}<small class="mid">Pregunta {g.r + 1} de {g.n}</small><h2 class="q">{d.q}</h2>{opts(sel, setSel)}
    {x.tel && <p class="card mid">📞 {nm(x.tel.to)}: {x.tel.v === null ? 'pensant…' : <b>{'ABCD'[x.tel.v]}. {d.o[x.tel.v]}</b>}</p>}
    <button class="btn main xl" disabled={sel === null || x.hide?.includes(sel)} onClick={() => ans(sel)}>Resposta definitiva</button>
    <div class="life">{life('ff', '✂️', '50 %')}{life('pub', '🙋', 'Públic')}{life('tel', '📞', 'Trucada')}</div>
    {call && !x.used.includes('tel') && <div class="card stack"><b>A qui truques?</b><div class="picks">{s.players.filter((p) => p.team === me.team && p.id !== me.id && p.phone && s.on.includes(p.id)).map((p) => <button onClick={() => { act({ t: 'life', x: g.x, k: 'tel', to: p.id }); setCall(false); }}><Face p={p} /> {p.name}</button>)}</div></div>}
    {g.r > 0 && <button class="btn ghost" onClick={() => ans(-1)}>Plantar-me amb el nivell {x.lvl}</button>}</>;
}
