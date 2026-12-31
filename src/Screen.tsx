// The shared screen (TV, laptop or, if there is none, any phone). It is also the host.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import qrcode from 'qrcode-generator';
import { dropPic, forget, getPic, Host, savePic, saved } from './host';
import { playSong, primeMusic, stopSong, warmMusic } from './music';
import { LOCAL } from './net';
import { best, duelDef, GAMES, isDuel, isQuiz, TITLE, MIL_PTS, milTier, PIX, pixLevel, val, stake, GUESS, callers, porraRows, wordsOf, excuseOf, MISS, ranking, type Act } from './engine';
import { bg, CREDIT, musicOn, setTune, tune, TUNES, setMusic } from './bg';
import { play, reversed, running, sfx, unlock } from './audio';
import { Bars, Chip, Face, NameFace, OnlyFace, Clock, Controls, Menu, pl, Ready, Scores, tcol, Try, Fix, num, TeamsEdit, useSub, useTick } from './ui';
import { Confetti, Hub, HubMenu, Podium } from './Hub';
import { Count, TempoChart, Watch } from './duels';
import { Tags } from './mida/Mida';
import { fmtSize, midaQ } from './mida/mida';
import { download } from './porra';
import { forgetKey, hasKey, nit } from './nit';
import { PORRA } from './bank/altres';
import { appFaces, faceOf, loadPhoto } from './faces';
import type { Own, S } from './types';

const base = location.origin + location.pathname + (LOCAL ? '?local' : '');
function QR({ url }: { url: string }) { const svg = useMemo(() => { const q = qrcode(0, 'M'); q.addData(url); q.make(); return q.createSvgTag({ scalable: true, margin: 2 }); }, [url]); return <div class="qr" dangerouslySetInnerHTML={{ __html: svg }} />; }
/** The time in Barcelona, whatever the computer says. */
function Now() { useTick(5000); return <span class="now">{new Date().toLocaleTimeString('ca-ES', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Madrid' })}</span>; }

export function Screen() {
  // the screen too: ask for the newest page once, before starting
  useEffect(() => { if (LOCAL) return; fetch(location.pathname, { cache: 'reload' }).then((x) => x.text()).then((t) => { const now = /assets\/index-[\w-]+\.js/.exec(t)?.[0], mine = [...document.scripts].map((x) => x.src).find((x) => /assets\/index-/.test(x)); if (now && mine && !mine.endsWith(now) && !sessionStorage.getItem('capdany-' + now)) { sessionStorage.setItem('capdany-' + now, '1'); location.reload(); } }).catch(() => {}); }, []);
  const [host, setHost] = useState<Host | null>(null), old = useMemo(saved, []);
  useEffect(() => () => host?.close(), [host]);
  if (host) return <Live h={host} onNew={() => { host.close(); forget(); setHost(null); location.reload(); }} />;
  const go = (f: ReturnType<typeof saved>) => { unlock(); primeMusic(); warmMusic(); if (!f) forget(); setHost(new Host(f)); };
  return (
    <main class="page narrow stack mid"><div class="logo">🍾</div><h1>La pantalla de tots</h1>
      <p>Aquest dispositiu portarà la partida: posa'l a la tele, endollat i amb el volum amunt. No tanquis la pestanya.</p>
      {old && <button class="btn main" onClick={() => go(old)}>Continuar la sala {old.s.code}</button>}
      <button class={'btn' + (old ? '' : ' main')} onClick={() => { if (!old || confirm('Es perdrà la sala ' + old.s.code + ', amb els punts. Segur?')) go(null); }}>Crear una sala nova</button></main>
  );
}

function Live({ h, onNew }: { h: Host; onNew: () => void }) {
  useSub(h); const s = h.full.s, g = s.g, url = `${base}#/${s.code}`, act = (a: Act) => { unlock(); primeMusic(); h.do(a); }, [set, setSet] = useState(false);
  useEffect(() => { let w: any; const f = () => { if (document.visibilityState === 'visible') (navigator as any).wakeLock?.request('screen').then((x: any) => { w = x; }, () => {}); }; f(); document.addEventListener('visibilitychange', f); return () => { document.removeEventListener('visibilitychange', f); w?.release?.(); }; }, []);
  // music: the lounge tune while people come in and choose, softer while they think, nothing when there is something to listen to
  const [mus, setMus] = useState(musicOn), quiet = !!g && (['cancons', 'reves', 'bomba'].includes(g.k) || (g.k === 'duels' && g.st === 'play')), track = !mus || quiet ? null : g?.k === 'mida' ? 'mida' as const : 'party' as const, vol = track === 'mida' ? 0.45 : g ? 0.12 : 0.26, // the same song all along, softer while they think
    snd = running();
  useEffect(() => { bg(track, vol); }, [track, vol, snd]); useEffect(() => () => bg(null), []);
  useEffect(() => { if (snd) return; const i = setInterval(() => { if (running()) bg(track, vol); }, 700); return () => clearInterval(i); }, [snd, track, vol]);
  const hub = s.phase === 'menu' && !!s.show?.on;
  // sounds
  const was = useRef(''); useEffect(() => { const k = (g?.k ?? s.phase) + (g?.st ?? '') + (g?.x ?? ''); if (was.current && k !== was.current) { if (g?.st === 'r') (g.k === 'bomba' ? sfx.end : sfx.reveal)(); else if (g?.st === 'play' && g.k === 'bomba') sfx.go(); else if (s.phase === 'final') sfx.reveal(); } was.current = k; });
  const nh = g?.k === 'bomba' ? g.d.hits.length : 0, ph = useRef(0); useEffect(() => { if (nh > ph.current) ({ ok: sfx.ok, pass: sfx.pass, bomb: sfx.bomb } as any)[g!.d.hits[nh - 1].v]?.(); ph.current = nh; }, [nh]);
  return (
    <main class={'page screen' + (hub ? ' inhub' : '')}>
      <header><b class="code">{s.phase === 'lobby' ? '🍾 ' + (s.title ?? TITLE) : <>Sala <u>{s.code}</u></>}</b>{s.phase !== 'lobby' && s.phase !== 'final' && !hub && <Scores s={s} gain={g?.st === 'r' ? g.gain : undefined} act={act} />}<span class="row"><Now />{hub && <HubMenu s={s} act={act} />}{!h.up && <span class="warn">Connectant…</span>}<button class={'btn sq ghost' + (mus ? '' : ' mute')} aria-label={mus ? 'Treure la música' : 'Posar música'} onClick={() => { unlock(); setMusic(!mus); setMus(!mus); }}>🎵</button><button class="btn sq ghost" aria-label="Configuració" onClick={() => setSet(true)}>⚙️</button></span></header>
      {h.clash && <div class="warn card">Aquesta sala és oberta també en una altra pestanya o dispositiu. Tanca'n una, o la partida es trepitjarà.</div>}
      {!running() && <button class="btn warn" onClick={() => { unlock(); setTimeout(() => location.hash = location.hash, 100); }}>🔇 Toca aquí per activar el so</button>}
      <section class="body">
        {s.phase === 'lobby' && <Lobby h={h} s={s} url={url} act={act} />}
        {s.phase === 'names' && <Names s={s} act={act} />}
        {hub ? <Hub s={s} act={act} /> : s.phase === 'menu' && <><h1 class="mid">Què juguem?</h1><Menu s={s} act={act} /></>}
        {s.phase === 'final' && <Final s={s} act={act} />}
        {g && <Stage h={h} s={s} />}
      </section>
      {g && <Controls s={s} act={act} />}
      {set && <Settings h={h} url={url} act={act} close={() => setSet(false)} onNew={onNew} />}
    </main>
  );
}
function Lobby({ h, s, url, act }: { h: Host; s: S; url: string; act: (a: Act) => void }) {
  const priv = useNit(h), n = s.players.length, ph = s.players.filter((p) => p.phone).length;
  return <div class="lobby"><div class="stack mid"><QR url={url} /><div>Escaneja o entra a<br /><b>{url.replace(/^https?:\/\//, '')}</b></div><div class="bigcode">{s.code}</div></div>
    <div class="stack">{priv.st === 'work' && !h.full.h.gf && <p class="card">Carregant els convidats…</p>}{(priv.st === 'clau' || priv.st === 'xarxa') && <div class="card row wrap"><span class="grow">{priv.st === 'clau' ? 'L\'enllaç d\'aquesta pantalla no és correcte: torna a obrir el que tens guardat.' : 'No s\'han pogut carregar els convidats. Mira la connexió.'}</span>{priv.st === 'clau' ? <button class="btn" onClick={() => { forgetKey(); location.reload(); }}>Seguir sense</button> : <button class="btn" onClick={priv.go}>Tornar-ho a provar</button>}</div>}{!h.full.h.gf && !hasKey() && !h.full.h.own.guests && <p class="card">📸 Escanegeu el codi amb el mòbil. Cadascú escriu el seu nom i es fa un selfie.</p>}<h2>{n ? `${n} ${n === 1 ? 'persona' : 'persones'} a la sala` : 'Encara no hi ha ningú'}</h2><AppFaces h={h} act={act} /><TeamsEdit s={s} act={act} /><button class="btn main xl" disabled={ph < 2} onClick={() => act({ t: 'ctl', c: 'concurs' })}>{s.show?.done.length ? 'Continuar el concurs' : 'Començar el concurs'} ▶</button><button class="btn ghost" disabled={ph < 2} onClick={() => act({ t: 'ctl', c: 'chill' })}>Mode chill: trieu vosaltres què jugueu</button></div></div>;
}
/** Loads guests, faces, pictures and messages. */
async function pack(p: any, act: (a: Act) => void, nit?: string) { const pics = []; for (const x of p.pics ?? []) { await savePic(x.id, x.d); pics.push({ id: x.id, n: x.n, g: x.g }); } act({ t: 'ctl', c: 'pack', a: { ...p, pics, nit } }); return pics; }
/** What travels with the page for this browser, if it has the key. */
function useNit(h: Host) {
  const [st, set] = useState<'' | 'work' | 'clau' | 'xarxa'>(''), go = () => { if (!hasKey()) return; set('work'); nit(h.full.h.nit).then(async (x) => { if (x) await pack(x.p, (a) => h.do(a), x.v); set(''); }).catch((e) => set(e?.message === 'clau' ? 'clau' : 'xarxa')); };
  useEffect(go, [h]); return { st, go };
}
function Guests({ act, now = '', open, onDone }: { act: (a: Act) => void; now?: string; open?: boolean; onDone?: () => void }) {
  const [t, set] = useState(now), [msg, setMsg] = useState('');
  return <details class="card" open={open || !!onDone}><summary>📋 Llista de convidats i cares</summary><div class="stack tight"><p class="muted">Un nom per línia. Entre parèntesis, el nom que té a Som joves, i l'app hi posarà la seva cara.</p>
    <label class="btn main">📂 Carregar el fitxer de convidats<input type="file" accept=".json,application/json" hidden onChange={async (e) => { const el = e.currentTarget; try { const p = JSON.parse(await el.files![0].text()); if (p.capdany !== 1) throw 0; const pics = await pack(p, act); set(p.guests ?? t); setMsg(`Fet: ${Object.keys(p.faces ?? {}).length} cares i ${pics.length} fotos carregades.`); } catch { setMsg('Aquest fitxer no és una llista de convidats.'); } el.value = ''; }} /></label>{msg && <p class="card">{msg}</p>}
    <textarea rows={7} placeholder={'Anna\nJordi (Jordiet)'} value={t} onInput={(e) => set(e.currentTarget.value)} /><button class="btn main" disabled={!t.trim()} onClick={() => { act({ t: 'ctl', c: 'own', a: { guests: t } }); onDone?.(); }}>Desar la llista</button></div></details>;
}
/** Reads the faces from Som joves, if this browser is signed in there. */
function AppFaces({ h, act }: { h: Host; act: (a: Act) => void }) {
  const [st, set] = useState<'' | 'work' | 'ok' | 'ko'>(''), need = /\(/.test(h.full.h.own.guests ?? ''), have = Object.keys(h.full.h.app ?? {}).length;
  const go = async () => { set('work'); try { act({ t: 'ctl', c: 'app', a: await appFaces() }); set('ok'); } catch { set('ko'); } };
  useEffect(() => { if (need && !have) void go(); }, [need]);
  if (!need || (have && st !== 'ok')) return null;
  return st === 'ok' ? <p class="muted">Cares de Som joves carregades: {have}.</p> : <div class="card row wrap">{st === 'ko' ? <span class="grow">No puc llegir les cares. <a href="https://escapa12.github.io/som-joves/" target="_blank">Entra a Som joves</a> en aquest mateix navegador i torna-ho a provar.</span> : <span class="grow">Carregant les cares de Som joves…</span>}{st === 'ko' && <button class="btn" onClick={go}>Tornar-ho a provar</button>}</div>;
}
function Names({ s, act }: { s: S; act: (a: Act) => void }) {
  const ts = s.teams.map((t, i) => ({ ...t, i, ps: s.players.filter((p) => p.team === i) })).filter((t) => t.ps.length), left = ts.filter((t) => !t.named).length;
  return <div class="stack mid"><h1>Trieu el nom de l'equip</h1><p class="xl">Poseu-vos d'acord i escriviu-lo al mòbil.</p><div class="milt wide">{ts.map((t) => <div class="card" style={tcol(s, t.i)}><div class="huge">{t.named ? t.emoji : '🤔'}</div><h2 class="tc">{t.named ? t.name : 'Pensant…'}</h2><div class="mates">{t.ps.map((p) => <span><Face p={p} big />{p.name}</span>)}</div></div>)}</div>
    <button class={'btn xl' + (left ? '' : ' main')} onClick={() => act({ t: 'ctl', c: 'menu' })}>{left ? 'Continuar sense esperar' : 'A jugar!'} ▶</button></div>;
}
function Final({ s, act }: { s: S; act: (a: Act) => void }) {
  const r = ranking(s), b = best(s).slice(0, 5);
  return <div class="stack mid hub fin"><Confetti colors={r[0].pts === r[1]?.pts ? r.map((x) => x.color) : [r[0].color, '#fff3d6', '#b7e35f']} n={90} loop /><h1 class="title">{r[0].pts === r[1]?.pts ? 'Empat! Es decideix bevent aigua' : <>Guanyen {r[0].name}!</>}</h1>
    <Podium s={s} />
    <h2>Els que han carregat l'equip</h2><div class="chips mid">{b.map((p) => <Chip s={s} p={p}> · {p.pts}</Chip>)}</div>
    {s.log.length > 0 && <details><summary>Prova per prova</summary><table><thead><tr><th></th>{s.teams.map((t) => <th>{t.emoji}</th>)}</tr></thead><tbody>{s.log.filter((l) => l.k !== 'porra' && l.k !== 'propos' && GAMES[l.k] && !GAMES[l.k].fora).map((l) => <tr><td>{GAMES[l.k].emoji} {GAMES[l.k].name}</td>{s.teams.map((_, i) => <td>{l.pts[i] ?? 0}</td>)}</tr>)}</tbody></table></details>}
    <div class="row wrap mid">{s.cnt?.porra && <button class="btn main" onClick={() => act({ t: 'ctl', c: 'porra' })}>🔮 Resultats de la porra</button>}<button class="btn" onClick={() => act({ t: 'ctl', c: 'menu' })}>Tornar al menú</button></div></div>;
}

function Stage({ h, s }: { h: Host; s: S }) {
  const g = s.g!, d = g.d, G = GAMES[g.k], now = Date.now, nm = (id: string) => pl(s, id)?.name ?? '?';
  const sub = g.n > 1 ? `${g.k === 'bomba' || g.k === 'reves' ? 'Torn' : g.k === 'duels' ? 'Duel' : g.k === 'propos' ? 'Propòsit' : 'Ronda'} ${g.r + 1} de ${g.n}` : '';
  const k = g.k + '/' + g.st;
  return (
    <div class="stage stack">
      <div class="row head"><h2 class="grow">{G.emoji} {G.name} <small>{sub}</small></h2><Clock end={g.end} now={now} onSec={(x) => { if (x <= 5 && x > 0 && !isDuel(g.k)) sfx.tick(); }} /></div>
      {k === 'majoria/q' && <><h1 class="q">{d.q}</h1><p class="mid">Vota al mòbil. Puntues si votes com la majoria.</p></>}
      {k === 'majoria/r' && <><h1 class="q">{d.q}</h1>{d.top.length ? <p class="mid xl">{d.top.map((id: string) => <span class="star"><Face p={pl(s, id)} big /> {nm(id)}</span>)}</p> : <p class="mid xl">Cap acord. Tothom és sospitós.</p>}
        <Bars rows={Object.keys(d.votes).sort((a, b) => d.votes[b] - d.votes[a]).slice(0, 7).map((id) => ({ k: id, label: <><Face p={pl(s, id)} /> {nm(id)}</>, n: d.votes[id], hit: d.top.includes(id) }))} /></>}
      {g.k === 'bomba' && <div class="stack mid" style={tcol(s, d.team)}>
        <h1 class="tc">{s.teams[d.team].emoji} {s.teams[d.team].name}</h1>{g.st === 'ready' ? <><p class="xl star"><Face p={pl(s, d.guess)} big /> Endevina <b>{nm(d.guess)}</b></p><p>Si hi vol anar algú altre de l'equip, que toqui «Vull endevinar jo». Els companys parlaran per torns, un cada paraula. Rivals, a punt amb el botó de BOMBA.</p></>
          : g.st === 'play' ? <p class="xl star"><Face p={pl(s, d.who)} big /> <b>{nm(d.who)}</b>&nbsp;parla&nbsp; → &nbsp;<Face p={pl(s, d.guess)} big /> <b>{nm(d.guess)}</b>&nbsp;endevina</p> : <p class="xl"><b>{nm(d.guess)}</b> ja pot respirar.</p>}
        {g.st !== 'ready' && <><div class={'huge' + (d.hits[d.hits.length - 1]?.v === 'bomb' && g.st === 'play' ? ' shake' : '')} key={d.hits.length}>{d.hits.reduce((a: number, x: any) => a + (x.v === 'ok' ? 1 : x.v === 'bomb' ? -1 : 0), 0)}</div>
          <div class="chips mid">{d.hits.map((x: any) => <span class={'chip v-' + x.v}>{({ ok: '✅', pass: '⏭️', bomb: '💣' } as any)[x.v]} {x.w}{x.v === 'bomb' && <small> ({x.by})</small>}</span>)}</div></>}</div>}
      {isDuel(g.k) && <Duel h={h} s={s} />}
      {g.k === 'milio' && <MilioTV s={s} />}
      {g.k === 'aposta' && <Aposta s={s} />}
      {isQuiz(g.k) && <Quiz h={h} s={s} key={g.r} />}
      {g.k === 'reves' && <Reves h={h} s={s} key={g.r} />}
      {k === 'excusa/write' && <><h1 class="q">{d.sit}</h1><Writing h={h} s={s} /><p class="mid xl" style={tcol(s, d.jury)}>⚖️ Jurat: <b class="tc">{s.teams[d.jury].emoji} {s.teams[d.jury].name}</b></p></>}
      {k === 'excusa/vote' && <><h2 class="q">{d.sit}</h2><div class="texts">{d.texts.map((x: any, i: number) => <div class="card"><b>{'ABC'[i]}</b> {x.t}</div>)}</div><p class="mid xl">⚖️ Vota tot l'equip <b class="tc" style={tcol(s, d.jury)}>{s.teams[d.jury].name}</b>. De qui són? Ja es veurà.</p></>}
      {k === 'excusa/r' && <><h2 class="q">{d.sit}</h2>{!d.texts.length ? <p class="mid xl">Ningú no ha escrit res. Silenci administratiu.</p> : <div class="texts">{d.texts.map((x: any, i: number) => <div class="card" style={{ ...tcol(s, pl(s, x.pid)?.team), opacity: d.win.includes(i) ? 1 : 0.6 }}>{d.win.includes(i) && <b>🏆 {d.win.length > 1 ? 'Empat!' : 'Guanya!'}</b>} {x.t}<div class="row wrap"><b class="tc">{s.teams[pl(s, x.pid)?.team ?? 0]?.name}</b><Chip s={s} p={pl(s, x.pid)} /></div>{d.texts.length > 1 && <div class="chips"><small>{Object.values(d.votes).filter((v) => v === i).length} {Object.values(d.votes).filter((v) => v === i).length === 1 ? 'vot' : 'vots'}</small>{Object.keys(d.votes).filter((v) => d.votes[v] === i).map((v) => <Chip s={s} p={pl(s, v)} />)}</div>}</div>)}</div>}{!d.win.length && d.texts.length > 0 && <p class="mid">El jurat no s'ha mullat. Zero punts.</p>}</>}
      {k === 'impostor/word' && <><h1 class="q">Mira el mòbil. {d.imp.length > 1 ? 'Dues persones no saben' : 'Algú no sap'} la paraula.</h1><p class="mid">En aquest ordre, digueu <b>una sola paraula</b> que hi tingui relació. Feu-ne dues voltes i voteu.</p><ol class="chips mid">{d.speak.map((id: string, i: number) => <Chip s={s} p={pl(s, id)}><small> {i + 1}</small></Chip>)}</ol></>}
      {k === 'impostor/vote' && <h1 class="q">Qui dissimula? Voteu al mòbil.</h1>}
      {k === 'impostor/guess' && <><h1 class="q">Enxampat: {d.caught.map(nm).join(' i ')}!</h1><p class="mid">Última oportunitat: si endevina la paraula, salva l'honor.</p></>}
      {k === 'impostor/r' && <><p class="mid xl">La paraula era <b>{d.word}</b></p><h1 class="q">{d.imp.length > 1 ? 'Impostors' : 'Impostor'}: {d.imp.map((id: string) => `${nm(id)} ${d.caught.includes(id) ? (d.guess[id] ? '(enxampat, però l\'ha endevinada)' : '(enxampat)') : '(se n\'ha sortit!)'}`).join(' · ')}</h1>
        <Bars rows={Object.keys(d.votes).sort((a, b) => d.votes[b] - d.votes[a]).slice(0, 6).map((id) => ({ k: id, label: <><Face p={pl(s, id)} /> {nm(id)}</>, n: d.votes[id], hit: d.imp.includes(id) }))} /></>}
      {g.k === 'propos' && <Propos s={s} />}
      {k === 'porra/write' && <><h1 class="q">Què passarà el 2027?</h1><p class="mid">Ompliu la porra al mòbil. Quan hi siguin totes, seguim.</p><div class="chips mid">{s.players.filter((p) => p.phone).map((p) => <Chip s={s} p={p} on={!!g.ans[p.id]}>{g.ans[p.id] ? ' ✓' : ''}</Chip>)}</div></>}
      {k === 'porra/r' && <PorraTV h={h} s={s} />}
      {g.st !== 'r' && g.k !== 'bomba' && !isDuel(g.k) && g.k !== 'aposta' && !g.d.champs && g.st !== 'pick' && !(g.k === 'reves' && g.st !== 'play') && k !== 'excusa/write' && <Ready s={s} />}
    </div>
  );
}
/** L'excusa: who is typing right now in each team, and which team has already sent it. */
function Writing({ h, s }: { h: Host; s: S }) {
  useTick(400); const d = s.g!.d;
  return <div class="milt wide">{d.pair.map((t: number) => { const by = excuseOf(s, t), ty = s.players.filter((p) => p.team === t && Date.now() - (h.live[p.id]?._t ?? 0) < 3500 && h.live[p.id]?.ty); return <div class="card" style={tcol(s, t)}><h2 class="tc">{s.teams[t].emoji} {s.teams[t].name}</h2>{by ? <p class="xl">✅ L'ha enviada <b>{pl(s, by)?.name}</b></p> : ty.length ? <><div class="mates">{ty.map((p) => <span><Face p={p} big />{p.name}</span>)}</div><p class="dots">{ty.length > 1 ? 'Estan escrivint' : 'Està escrivint'}</p></> : <p class="xl">🤔 Pensant…</p>}</div>; })}</div>;
}
function Duel({ h, s }: { h: Host; s: S }) {
  const g = s.g!, d = g.d, D = duelDef(d.game), ids: string[] = d.champs.filter(Boolean);
  const T = g.k === 'duels' && g.st === 'pick' ? { emoji: (D as any).te, name: (D as any).tease } : D;
  if (g.st === 'how') return <div class="stack mid"><div class="huge">{D.emoji}</div><h1>{D.name}</h1><p class="xl">{D.how}</p>{d.game === 'tempo' && <p class="card xl">🙈 Els que juguen, <b>d'esquena a la pantalla</b>!</p>}<div class="mates xl">{ids.map((id) => <span style={tcol(s, pl(s, id)?.team)} class="tc"><Face p={pl(s, id)} big />{pl(s, id)?.name}</span>)}</div></div>;
  if (g.st === 'pick') return <div class="stack mid"><div class="huge">{T.emoji}</div><h1>{T.name}</h1>{g.k === 'duels' && <p class="xl">Qui hi va? Encara no us diem què s'ha de fer.</p>}{g.k !== 'duels' && <p class="xl">{D.how}</p>}<div class="chips mid">{s.teams.map((t, i) => s.players.some((p) => p.phone && p.team === i) && <span class="chip" style={tcol(s, i)}>{t.emoji} {t.name}: <b> {d.champs[i] ? pl(s, d.champs[i])?.name : 'falta campió'}</b></span>)}</div><p>{g.k === 'duels' && g.r > 0 ? 'Per canviar de participant, qui hi vulgui anar que toqui «Hi vaig jo» al mòbil.' : 'Qui hi vagi, que toqui «Hi vaig jo» al mòbil. Si ningú s\'hi atreveix, tria la sort.'}</p></div>;
  const sorted = g.st === 'r' ? [...ids].sort((a, b) => (d.res[b]?.score ?? -1e9) - (d.res[a]?.score ?? -1e9)) : ids;
  return <>{g.k !== 'mida' && <h1 class="mid">{D.emoji} {D.name}</h1>}{g.st === 'play' && Date.now() < d.at && <Count at={d.at} now={Date.now} />}{g.k === 'mida' && g.st !== 'r' && Date.now() >= d.at && <Tags q={midaQ(d.pair)} />}{g.st === 'r' && g.k === 'mida' && <p class="mid xl">{midaQ(d.pair).target.name}: <b>{fmtSize(midaQ(d.pair).target.cm)}</b> · {midaQ(d.pair).ref.name}: {fmtSize(midaQ(d.pair).ref.cm)}</p>}{d.game === 'tempo' ? <>{g.st === 'play' && Date.now() < d.at && <p class="mid xl">🙈 <b>D'esquena a la pantalla!</b></p>}<TempoChart s={s} ids={sorted} live={h.live} />{g.st === 'r' && <p class="mid">Com més a prop de la línia, millor. La mitjana de l'error és el que compta.</p>}</> : <div class="watchers">{sorted.map((id) => <Watch key={id} s={s} pid={id} l={h.live[id]} now={Date.now} />)}</div>}{g.st === 'r' && d.game === 'para' && <p class="mid">Calia parar a 20,27 s.</p>}</>;
}
function Pixels({ h, s }: { h: Host; s: S }) {
  const g = s.g!, d = g.d, cv = useRef<HTMLCanvasElement>(null), [im, setIm] = useState<HTMLImageElement | null>(null), [ko, setKo] = useState(false); useTick(120);
  useEffect(() => { let dead = false; (async () => { const p = d.face ? s.players.find((x) => x.id === d.me) : null, src = p ? faceOf(p.id, p.fv) : await getPic(d.id.slice(1)); if (!src) throw 0; const i = new Image(); i.src = src; await i.decode(); if (!dead) setIm(i); })().catch(() => setKo(true)); return () => { dead = true; }; }, []);
  const lv = g.st === 'r' ? PIX.length - 1 : pixLevel(Date.now() - d.t0);
  useEffect(() => {
    const c = cv.current; if (!c || !im) return; const N = 720, k = N / Math.max(im.width, im.height), w = d.face ? N : Math.round(im.width * k), hh = d.face ? N : Math.round(im.height * k), iw = im.width * k, ih = im.height * k, n = Math.round(PIX[lv][0] * (d.face ? 0.7 : 1)); // a cut-out face fills the picture: fewer squares
    c.width = w; c.height = hh; const x = c.getContext('2d')!;
    const full = document.createElement('canvas'); full.width = w; full.height = hh; const f = full.getContext('2d')!; f.fillStyle = '#6a5b9a'; f.fillRect(0, 0, w, hh); f.imageSmoothingQuality = 'high'; f.drawImage(im, (w - iw) / 2, (hh - ih) / 2, iw, ih);
    if (!n) { x.drawImage(full, 0, 0); return; }
    // real average of each square, so nothing leaks
    const px = f.getImageData(0, 0, w, hh).data, q = N / n;
    for (let r = 0; r * q < hh; r++) for (let a = 0; a * q < w; a++) { const y0 = Math.floor(r * q), y1 = Math.min(hh, Math.floor((r + 1) * q)), x0 = Math.floor(a * q), x1 = Math.min(w, Math.floor((a + 1) * q)); if (y1 <= y0 || x1 <= x0) continue; let R = 0, G = 0, B = 0, m = 0; for (let y = y0; y < y1; y += 2) for (let z = x0; z < x1; z += 2) { const i = (y * w + z) * 4; R += px[i]; G += px[i + 1]; B += px[i + 2]; m++; } x.fillStyle = `rgb(${R / m},${G / m},${B / m})`; x.fillRect(x0, y0, x1 - x0, y1 - y0); }
  }, [im, lv]);
  return ko ? <p class="mid">Aquesta imatge s'ha perdut. Passeu a la següent.</p> : <canvas ref={cv} class="pix" width={720} height={720} />;
}
function Song({ s }: { s: S }) {
  const g = s.g!, [st, set] = useState<'…' | 'on' | 'ko'>('…'), go = async () => set((await playSong(g.d.id)) ? 'on' : 'ko');
  useEffect(() => { void go(); return stopSong; }, []);
  return <div class="stack mid"><button class={'speaker' + (st === 'on' ? ' on' : '')} aria-label="Tornar a escoltar" onClick={go}>{st === 'ko' ? '🙊' : '🎵'}</button>{st === 'ko' && <p class="warn card">No sona. Mireu la connexió i toqueu el botó, o passeu a la següent.</p>}</div>;
}
/** Songs (typed), pixelated faces and messages (six options). */
function Quiz({ h, s }: { h: Host; s: S }) {
  const g = s.g!, d = g.d, end = g.st === 'r', by = Object.keys(g.ans).filter((id) => id !== d.me && g.ans[id].v === d.right).sort((a, b) => g.ans[b].p - g.ans[a].p);
  return <div class="quiz"><div>{g.k === 'cancons' ? <Song s={s} /> : g.k === 'pixels' ? <Pixels h={h} s={s} /> : <blockquote class="wa">{d.msg}</blockquote>}</div>
    <div class="stack">{!end && <h1>{g.k === 'cancons' ? 'Quina cançó és?' : g.k === 'pixels' ? 'Qui és?' : 'Qui ho ha escrit?'}</h1>}{end && <h1>{g.k === 'whats' && <NameFace s={s} n={d.right} />} {d.trap ? <>🪤 Trampa! Era {d.right}</> : d.right}</h1>}
      {!end && g.k === 'cancons' && <p class="xl">Escriviu el títol o el grup al mòbil. Al cap de 10 segons us sortiran sis opcions.</p>}
      {!end && g.k !== 'cancons' && <div class={'opts' + (g.k === 'whats' ? ' solo' : '')}>{d.co.map((c: string) => <span class={'card' + (d.no?.includes(c) ? ' gone' : '')}>{g.k === 'whats' ? <OnlyFace s={s} n={c} /> : c}</span>)}</div>}
      {g.k === 'pixels' && <>{!end && d.lock !== null && <p class="xl">🔒 <b>{s.teams[d.lock].name}</b>, bloquejats fins que un altre equip ho provi.</p>}{end && <p class="xl">{d.win ? <span class="star"><Face p={pl(s, d.win.pid)} big /> <b>{pl(s, d.win.pid)?.name}</b>&nbsp;+{d.win.p}</span> : d.trap ? 'Avui no hi és.' : 'Ningú. Quina vergonya.'}</p>}{d.tries.length > 0 && <div class="chips">{d.tries.map((x: any) => <Chip s={s} p={pl(s, x.pid)}> ha dit {x.v} · −{num(val(g, MISS))}</Chip>)}</div>}</>}
      {end && g.k === 'whats' && <Votes s={s} />}
      {end && g.k === 'cancons' && (by.length ? <><p>L'han encertat:</p><div class="chips">{by.map((id) => <Chip s={s} p={pl(s, id)}> +{g.ans[id].p}</Chip>)}</div><small>Per a l'equip compta la mitjana de tots els seus membres.</small></> : <p class="xl">Ningú. Quina vergonya.</p>)}
      {end && g.k === 'cancons' && <small>Fragment d'iTunes · <a href={'https://music.apple.com/es/song/' + d.id} target="_blank">Escoltar-la sencera</a></small>}</div></div>;
}
/** Who has voted what, the right one first. */
function Votes({ s }: { s: S }) {
  const g = s.g!, d = g.d, who = (c: string) => s.players.filter((p) => g.ans[p.id]?.v === c), none = s.players.filter((p) => p.phone && !g.ans[p.id]), rows = [...(d.co as string[])].map((c) => ({ c, l: who(c) })).filter((x) => x.l.length || x.c === d.right).sort((a, b) => Number(b.c === d.right) - Number(a.c === d.right) || b.l.length - a.l.length);
  return <div class="votes">{rows.map((x) => <div class={'card' + (x.c === d.right ? ' ok' : '')}><span class="vn"><NameFace s={s} n={x.c} /> <b>{x.c}</b> {x.c === d.right && '✅'}</span><div class="chips">{x.l.length ? x.l.map((p) => <Chip s={s} p={p}>{x.c === d.right ? ` +${g.ans[p.id].p}` : ''}</Chip>) : <small>Ningú. Quina vergonya.</small>}</div></div>)}
    {none.length > 0 && <div class="card"><span class="vn"><b>Sense resposta</b></span><div class="chips">{none.map((p) => <Chip s={s} p={p} on={false} />)}</div></div>}<small>Per a l'equip compta la mitjana de tothom.</small></div>;
}
function PorraTV({ h, s }: { h: Host; s: S }) {
  const d = s.g!.d, p = PORRA[d.i], rows = porraRows(d.by, d.i), top = rows[0]?.who.length ?? 1, face = (n: string) => <NameFace s={s} n={n} />;
  if (!d.by.length) return <p class="mid xl">Ningú no ha enviat la porra.</p>;
  if (d.later) return <div class="stack mid"><div class="huge">🔐</div><h1>{d.by.length} {d.by.length === 1 ? 'porra guardada' : 'porres guardades'}</h1><p class="xl">Els resultats, al final de la nit. Ara, el següent.</p></div>;
  return <div class="stack mid"><small>Pregunta {d.i + 1} de {PORRA.length}</small><h1 class="q">{p.q}</h1>
    {p.t === 't' ? <div class="preds">{d.by.filter((b: any) => b.a[d.i]).map((b: any) => <div class="card"><b>{face(b.name)} {b.name}</b> {b.a[d.i]}</div>)}</div>
      : rows.length ? <div class="porra">{rows.slice(0, 7).map((x) => <div class={x.who.length === top ? 'hit' : ''}><i style={{ width: (x.who.length / top) * 100 + '%' }} /><span class="vn">{p.t === 'p' && face(x.v)}<b>{x.v}</b></span><span class="by">{x.who.map(face)}</span><strong>{x.who.length}</strong></div>)}{rows.length > 7 && <small>I també: {rows.slice(7).map((x) => `${x.v} (${x.who.length})`).join(', ')}</small>}</div> : <p class="xl">Ningú no s'ha mullat.</p>}
    {d.i === PORRA.length - 1 && h.full.h.porra && <button class="btn" onClick={() => download(h.full.h.porra!)}>⬇️ Guardar la porra per comprovar-la d'aquí un any</button>}</div>;
}
/** Propòsits creuats: write, read aloud, guess who. */
function Propos({ s }: { s: S }) {
  const g = s.g!, d = g.d, nm = (id: string) => pl(s, id)?.name ?? '?';
  if (g.st === 'write') return <div class="stack mid"><h1 class="q">Escriviu un propòsit per al 2027</h1><p class="xl">Al mòbil us surt per a qui és, a l'atzar. Que ningú vegi a qui li escriviu!</p></div>;
  const c = d.cur, end = g.st === 'r', ok = d.guess === c.from, last = end && g.r === g.n - 1;
  return <div class="stack mid propos"><p class="xl star"><Face p={pl(s, c.to)} big /> Propòsit per a <b>{nm(c.to)}</b></p><h1 class="q card">«{c.t}»</h1>
    {!end ? <p class="xl">Llegiu-lo en veu alta. <b>{nm(c.to)}</b>, qui te l'ha escrit?</p>
      : <><p class="xl star">L'ha escrit <Face p={pl(s, c.from)} big /> <b>{nm(c.from)}</b></p><p class="xl">{ok ? '🎯 Encertat!' : d.guess ? <>🙈 {nm(c.to)} ha dit {nm(d.guess)}.</> : ''}</p></>}
    {last && d.hits.length > 0 && <div class="card stack tight mid"><b>Han enxampat qui els escrivia</b><div class="chips mid">{d.hits.map((id: string) => pl(s, id) && <Chip s={s} p={pl(s, id)!} />)}</div></div>}</div>;
}
/** Milionari, one per team: who sits down. */
const Champs = ({ s }: { s: S }) => <div class="stack mid"><h1 class="q">Qui seu a la cadira?</h1><div class="milt wide">{s.teams.map((t, i) => { const p = pl(s, s.g!.d.champs[i]); return s.players.some((x) => x.phone && x.team === i) && <div class="card" style={tcol(s, i)}><h2 class="tc">{t.emoji} {t.name}</h2><div class="huge">{p ? <Face p={p} big /> : '🪑'}</div><b class="xl">{p?.name ?? 'Falta algú'}</b></div>; })}</div><p class="xl">Qui hi vulgui jugar, que toqui «Hi jugo jo» al mòbil. Respondrà totes les preguntes. La resta fareu de públic.</p><p>Si un equip no es decideix, tria la sort.</p></div>;
function MilioTV({ s }: { s: S }) {
  const g = s.g!, d = g.d; if (g.st === 'pick') return <Champs s={s} />;
  const end = g.st === 'r', last = end && g.r === g.n - 1, top = Object.keys(d.hits).filter((id) => pl(s, id)).sort((a, b) => d.hits[b] - d.hits[a]), best = d.hits[top[0]] ?? 0;
  if (last && d.show !== false && best > 0) return <><h1 class="q">{d.q}</h1><p class="mid xl">✅ <b>{d.o[d.ok]}</b></p><h2 class="mid">Els milionaris de la nit</h2><div class="mates rich">{top.slice(0, 6).map((id) => <span class={d.hits[id] === best ? 'tc' : ''} style={tcol(s, pl(s, id)?.team)}><Face p={pl(s, id)} big />{pl(s, id)?.name}<b>{d.hits[id]} de {g.n}</b></span>)}</div></>;
  return <><div class="ladder">{Array.from({ length: g.n }, (_, i) => <i class={'t' + milTier(i) + (i < g.r || (end && i === g.r) ? ' on' : i === g.r ? ' cur' : '')}>{i + 1}</i>)}</div><p class="mid muted">Val fins a {val(g, MIL_PTS[milTier(g.r)])} punts per equip</p><h1 class="q">{d.q}</h1>
    {d.champs && !end && <p class="mid xl star">{d.champs.map((id: string | null) => { const p = pl(s, id!); return p && <span class="star" style={tcol(s, p.team)}><Face p={p} /> <b class="tc">{p.name}</b> {g.ans[p.id] !== undefined ? '🔒' : s.on.includes(p.id) ? '🤔' : '📵'}</span>; })}</p>}
    {!end && callers(s).length > 0 && <p class="mid xl star">{callers(s).map((id) => <span class="star"><Face p={pl(s, id)} />{d.tel[id] ? '📞' : '🙋'}</span>)} {d.ext ? 'Temps extra per als comodins' : 'Fent servir comodins'}…</p>}
    <div class="mil">{d.o.map((o: string, i: number) => <div class={'card' + (end && i === d.ok ? ' ok' : end ? ' gone' : '')}><b>{'ABCD'[i]}</b><span>{o}{end && <span class="by">{s.players.filter((p) => d.votes[p.id] === i).map((p) => <Face p={p} />)}</span>}</span></div>)}</div></>;
}
function Aposta({ s }: { s: S }) {
  const g = s.g!, d = g.d, st = g.st, ts = s.teams.map((t, i) => ({ ...t, i })).filter((t) => s.players.some((p) => p.phone && p.team === t.i));
  // after the reveal the points have already changed: d.won has the stake
  return <div class="stack">{st === 'bet' ? <><p class="mid xl">{g.r === g.n - 1 && g.n > 1 ? 'L\'última pregunta de la nit va de…' : 'La pregunta va de…'}</p><div class="mid huge">{d.th}</div><p class="mid">{g.n > 1 ? 'Cada pregunta té una bossa amb una part dels vostres punts. N\'aposteu entre el 25 % i el 75 %.' : 'Aposteu entre el 25 % i el 75 % dels vostres punts.'}</p></>
    : <><h1 class="q">{d.q}</h1><div class="mil">{d.o.map((o: string, i: number) => <div class={'card' + (st === 'r' ? (i === d.ok ? ' ok' : ' gone') : '')}><b>{'ABCD'[i]}</b>{o}</div>)}</div></>}
    <div class="milt">{ts.map((t) => <div class="card" style={tcol(s, t.i)}><h3 class="tc">{t.emoji} {t.name}</h3>{st === 'bet' ? <p>{d.lock[t.i] ? '🔒 Aposta feta' : '🤔 Discutint…'}</p> : st === 'q' ? <><p class="xl"><b>{num(stake(d.bag[t.i], d.bet[t.i]))}</b> punts en joc</p><small>{d.pick[t.i] === null ? 'Pensant…' : 'Té resposta'}</small></> : <><div class="xl"><b>{d.won[t.i] > 0 ? '🎉 +' : d.won[t.i] < 0 ? '💸 −' : '🫠 '}{num(Math.abs(d.won[t.i]))}</b></div><small>{d.pick[t.i] === null ? 'Sense resposta' : 'Ha dit ' + d.o[d.pick[t.i]]} · queden amb {num(t.pts)}</small></>}</div>)}</div></div>;
}
function Reves({ h, s }: { h: Host; s: S }) {
  const g = s.g!, d = g.d, [st, setSt] = useState<'' | 'on' | 'ko'>(''), cur = useRef<{ stop(): void } | null>(null), who = pl(s, d.who), src = g.st === 'try' ? d.a : g.st === 'rec' ? null : d.b;
  const go = async () => { if (!src) return; const c = await h.clip(src[0], src[1]); if (!c) { setSt('ko'); return; } cur.current?.stop(); const p = play(reversed(c)); cur.current = p; setSt('on'); await p.end; if (cur.current === p) setSt(''); };
  useEffect(() => { if (g.st === 'rec' || g.st === 'r') return; const t = setTimeout(go, d.rp ? 0 : 900); return () => { clearTimeout(t); cur.current?.stop(); cur.current = null; }; }, [g.st, d.rp]);
  const team = <span class="tc" style={tcol(s, d.team)}>{s.teams[d.team].emoji} {s.teams[d.team].name}</span>;
  const words = wordsOf(d.txt).length, tries: any[] = d.tries ?? [], won = tries.findIndex((x) => x.ok);
  return <div class="stack mid">{g.st === 'r' ? <h1 class="q">«{d.txt}»</h1> : <><p class="xl">{d.tema.emoji} <b>{d.tema.name}</b></p><h1 class="q">Una frase secreta de {words} {words === 1 ? 'paraula' : 'paraules'}</h1></>}
    {g.st === 'rec' ? <p class="xl">🤫 <b>{pl(s, d.reader)?.name}</b> surt a gravar-la on ningú no el senti. Després, <span class="star"><Face p={who} big /> <b>{who?.name}</b></span> l'haurà de dir al revés.</p> : <>
      <button class={'speaker' + (st === 'on' ? ' on' : '')} aria-label="Tornar a escoltar" onClick={go}>{st === 'on' ? '🔊' : st === 'ko' ? '🙊' : '▶️'}</button>{st === 'ko' && <p>Aquest àudio s'ha perdut.</p>}
      {g.st === 'try' && <p class="xl">Així sona al revés. <span class="star"><Face p={who} big /> <b>{who?.name}</b></span>, a imitar-ho!</p>}
      {g.st === 'play' && <p class="xl">I així ha quedat <b>{who?.name}</b> girat del dret. {team}, quina frase és? Escriviu-la al mòbil: us {GUESS.length - tries.length === 1 ? 'queda 1 intent' : `queden ${GUESS.length - tries.length} intents`}, per {val(g, GUESS[tries.length])} punts.</p>}
      {tries.length > 0 && <div class="tries">{tries.map((x) => <Try x={x} />)}</div>}
      {g.st === 'r' && <h1>{won >= 0 ? '🎉 ' : '🫠 '}{num(g.gain[d.team])} punts per a {team}</h1>}</>}</div>;
}
/** Background song: touch one and it plays. */
function TunePick() {
  const [t, set] = useState(tune); return <><h3>Música de fons</h3><div class="picks small">{TUNES.map((x) => <button class={x === t ? 'on' : ''} onClick={() => { unlock(); setTune(x); set(x); }}>{x || 'Sintonia pròpia'}</button>)}</div><small>De {CREDIT.by}, amb llicència <a href={CREDIT.url} target="_blank">{CREDIT.l}</a>, tret de la pròpia. La pots treure amb 🎵.</small></>;
}
const OWN: [keyof Own, string, string][] = [['words', GAMES.bomba.name, 'La furgoneta: lloguer, viatge, cotxe, conduir, vermella'], ['questions', 'Qui de nosaltres?', 'Qui tornarà a perdre les claus?'], ['whats', 'Qui ho ha escrit? (Nom: missatge)', 'Anna: Ja soc aquí, on sou?'], ['frases', 'Al revés: amics 2026', 'L\'Anna s\'ha tret el carnet'], ['situations', 'L\'excusa', 'Has cremat la paella davant de tothom.']];
/** Pictures for Pixelats, from this computer. The file name is the answer. */
function Pics({ h, act }: { h: Host; act: (a: Act) => void }) {
  const l = h.full.h.pics ?? [], put = (a: typeof l) => act({ t: 'ctl', c: 'pics', a });
  const add = async (fs: FileList) => { const out = [...l]; for (const f of Array.from(fs)) try { const i = await loadPhoto(f), k = Math.min(1, 700 / Math.max(i.width, i.height)), c = document.createElement('canvas'); c.width = Math.round(i.width * k); c.height = Math.round(i.height * k); c.getContext('2d')!.drawImage(i, 0, 0, c.width, c.height); const id = Date.now().toString(36) + out.length; await savePic(id, c.toDataURL('image/jpeg', 0.85)); out.push({ id, n: f.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim().slice(0, 30) }); } catch { /* not a picture */ } put(out); };
  return <details class="card"><summary>🟪 Fotos per a Pixelats ({l.length})</summary><div class="stack tight"><p class="muted">Famosos o gent de la llista, una persona per foto. El nom del fitxer és la resposta: «Rosalía.jpg», «Anna 2.jpg». Millor si la cara omple la foto. Només es guarden en aquest dispositiu.</p><label class="btn">Afegir fotos<input type="file" accept="image/*" multiple hidden onChange={(e) => { const el = e.currentTarget; if (el.files?.length) void add(el.files).then(() => { el.value = ''; }); }} /></label>
    {l.map((p) => <div class="row" key={p.id}><input value={p.n} aria-label="Qui és" onChange={(e) => put(l.map((x) => (x.id === p.id ? { ...x, n: e.currentTarget.value.trim() || x.n } : x)))} /><button class="btn sq" aria-label={'Treure ' + p.n} onClick={() => { void dropPic(p.id); put(l.filter((x) => x.id !== p.id)); }}>✕</button></div>)}</div></details>;
}
function Settings({ h, url, act, close, onNew }: { h: Host; url: string; act: (a: Act) => void; close: () => void; onNew: () => void }) {
  const [o, setO] = useState<Own>(h.full.h.own), s = h.full.s;
  return <div class="modal" onClick={(e) => { if (e.target === e.currentTarget) close(); }}><div class="card stack"><div class="row"><h2 class="grow">Configuració</h2><button class="btn sq" aria-label="Tancar" onClick={close}>✕</button></div>
    <div class="row wrap"><div class="qrs"><QR url={url} /></div><div>Per entrar tard: <b>{s.code}</b><br /><small>{url.replace(/^https?:\/\//, '')}</small></div></div>
    <a class="btn" target="_blank" href={LOCAL ? url : `${base}?prova#/${s.code}`}>🧪 Obrir un mòbil de prova (cada pestanya, una persona)</a>
    <h3>Coses nostres</h3><p class="muted">Bromes del grup, una per línia. Només es guarden en aquest dispositiu i surten barrejades amb la resta. No les obris si vols jugar net.</p>
    {OWN.map(([k, l, ph]) => <details><summary>{l}{o[k] ? ` (${o[k]!.split('\n').filter((x) => x.trim()).length})` : ''}</summary><textarea aria-label={l} rows={3} placeholder={ph} value={o[k] ?? ''} onInput={(e) => setO({ ...o, [k]: e.currentTarget.value })} /></details>)}
    <button class="btn main" onClick={() => { const { guests: _, ...rest } = o; act({ t: 'ctl', c: 'own', a: rest }); close(); }}>Desar</button>
    <Guests act={act} now={h.full.h.own.guests ?? ''} onDone={close} />
    <Pics h={h} act={act} />
    <h3>Corregir punts</h3>{s.teams.map((t, i) => <div class="row"><span class="grow">{t.emoji} {t.name}: <b>{t.pts}</b></span><span class="pmr"><Fix i={i} name={t.name} act={act} /></span></div>)}
    {h.full.h.porra && <button class="btn" onClick={() => download(h.full.h.porra!)}>⬇️ Baixar la porra</button>}
    <TunePick />
    <button class="btn ghost" onClick={() => { if (confirm('Es perdran els punts, els jugadors i la porra si no l\'has baixada. Segur?')) onNew(); }}>Tancar la sala i fer-ne una de nova</button></div></div>;
}
