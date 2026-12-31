// The shared screen (TV, laptop or, if there is none, any phone). It is also the host.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import qrcode from 'qrcode-generator';
import { forget, Host, saved } from './host';
import { LOCAL } from './net';
import { best, DUELS, GAMES, ranking, type Act } from './engine';
import { play, running, sfx, unlock } from './audio';
import { Bars, Chip, Face, Clock, Controls, Menu, pl, Ready, Scores, tcol, TeamsEdit, useSub, useTick } from './ui';
import { Count, Watch } from './duels';
import { download } from './porra';
import { appFaces } from './faces';
import type { Own, S } from './types';

const base = location.origin + location.pathname + (LOCAL ? '?local' : '');
function QR({ url }: { url: string }) { const svg = useMemo(() => { const q = qrcode(0, 'M'); q.addData(url); q.make(); return q.createSvgTag({ scalable: true, margin: 2 }); }, [url]); return <div class="qr" dangerouslySetInnerHTML={{ __html: svg }} />; }
export function Midnight() { useTick(1000); const d = new Date(), t = new Date(2027, 0, 1).getTime() - d.getTime(); if (t <= 0) return <span>🎉 Bon any 2027!</span>; const h = Math.floor(t / 36e5); if (h > 72) return null; const z = (n: number) => String(n).padStart(2, '0'); return <span title="Falta per al 2027">🕛 {h}:{z(Math.floor(t / 6e4) % 60)}:{z(Math.floor(t / 1000) % 60)}</span>; }

export function Screen() {
  const [host, setHost] = useState<Host | null>(null), old = useMemo(saved, []);
  useEffect(() => () => host?.close(), [host]);
  if (host) return <Live h={host} onNew={() => { host.close(); forget(); setHost(null); location.reload(); }} />;
  const go = (f: ReturnType<typeof saved>) => { unlock(); if (!f) forget(); setHost(new Host(f)); };
  return (
    <main class="page narrow stack mid"><div class="logo">🍾</div><h1>La pantalla de tots</h1>
      <p>Aquest dispositiu portarà la partida: posa'l a la tele, endollat i amb el volum amunt. No tanquis la pestanya.</p>
      {old && <button class="btn main" onClick={() => go(old)}>Continuar la sala {old.s.code}</button>}
      <button class={'btn' + (old ? '' : ' main')} onClick={() => { if (!old || confirm('Es perdrà la sala ' + old.s.code + ', amb els punts. Segur?')) go(null); }}>Crear una sala nova</button></main>
  );
}

function Live({ h, onNew }: { h: Host; onNew: () => void }) {
  useSub(h); const s = h.full.s, g = s.g, url = `${base}#/${s.code}`, act = (a: Act) => { unlock(); h.do(a); }, [set, setSet] = useState(false);
  useEffect(() => { let w: any; const f = () => { if (document.visibilityState === 'visible') (navigator as any).wakeLock?.request('screen').then((x: any) => { w = x; }, () => {}); }; f(); document.addEventListener('visibilitychange', f); return () => { document.removeEventListener('visibilitychange', f); w?.release?.(); }; }, []);
  // sounds
  const was = useRef(''); useEffect(() => { const k = (g?.k ?? s.phase) + (g?.st ?? '') + (g?.x ?? ''); if (was.current && k !== was.current) { if (g?.st === 'r') (g.k === 'bomba' ? sfx.end : sfx.reveal)(); else if (g?.st === 'play' && g.k === 'bomba') sfx.go(); else if (s.phase === 'final') sfx.reveal(); } was.current = k; });
  const nh = g?.k === 'bomba' ? g.d.hits.length : 0, ph = useRef(0); useEffect(() => { if (nh > ph.current) ({ ok: sfx.ok, pass: sfx.pass, bomb: sfx.bomb } as any)[g!.d.hits[nh - 1].v]?.(); ph.current = nh; }, [nh]);
  return (
    <main class="page screen">
      <header><b class="code">{s.phase === 'lobby' ? '🍾 Cap d\'any' : <>Sala <u>{s.code}</u></>}</b>{s.phase !== 'lobby' && <Scores s={s} gain={g?.st === 'r' ? g.gain : undefined} />}<span class="row"><Midnight />{!h.up && <span class="warn">Connectant…</span>}<button class="btn sq ghost" aria-label="Configuració" onClick={() => setSet(true)}>⚙️</button></span></header>
      {h.clash && <div class="warn card">Aquesta sala és oberta també en una altra pestanya o dispositiu. Tanca'n una, o la partida es trepitjarà.</div>}
      {!running() && <button class="btn warn" onClick={() => { unlock(); setTimeout(() => location.hash = location.hash, 100); }}>🔇 Toca aquí per activar el so</button>}
      <section class="body">
        {s.phase === 'lobby' && <Lobby h={h} s={s} url={url} act={act} />}
        {s.phase === 'menu' && <><h1 class="mid">Què juguem?</h1><Menu s={s} act={act} /></>}
        {s.phase === 'final' && <Final s={s} act={act} />}
        {g && <Stage h={h} s={s} />}
      </section>
      {g && <Controls s={s} act={act} />}
      {set && <Settings h={h} url={url} act={act} close={() => setSet(false)} onNew={onNew} />}
    </main>
  );
}
function Lobby({ h, s, url, act }: { h: Host; s: S; url: string; act: (a: Act) => void }) {
  const n = s.players.length, ph = s.players.filter((p) => p.phone).length;
  return <div class="lobby"><div class="stack mid"><QR url={url} /><div>Escaneja o entra a<br /><b>{url.replace(/^https?:\/\//, '')}</b></div><div class="bigcode">{s.code}</div></div>
    <div class="stack">{!s.guests?.length && <Guests act={act} />}<h2>{n ? `${n} ${n === 1 ? 'persona' : 'persones'} a la sala` : 'Encara no hi ha ningú'}</h2><AppFaces h={h} act={act} /><TeamsEdit s={s} act={act} /><button class="btn main xl" disabled={ph < 2} onClick={() => act({ t: 'ctl', c: 'menu' })}>Comencem ▶</button></div></div>;
}
function Guests({ act, now = '', onDone }: { act: (a: Act) => void; now?: string; onDone?: () => void }) {
  const [t, set] = useState(now);
  return <details class="card" open={!!onDone}><summary>📋 Llista de convidats i cares</summary><div class="stack tight"><p class="muted">Un nom per línia. Entre parèntesis, el nom que té a Som joves, i l'app hi posarà la seva cara.</p>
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
function Final({ s, act }: { s: S; act: (a: Act) => void }) {
  const r = ranking(s), b = best(s).slice(0, 5);
  return <div class="stack mid"><h1>{r[0].pts === r[1]?.pts ? 'Empat! Es decideix bevent aigua.' : <>Guanyen {r[0].emoji} {r[0].name}</>}</h1>
    <div class="podium">{r.map((t, i) => <div class="card" style={{ ...tcol(s, t.i), '--h': `${[11, 8, 6, 5][i]}rem` } as any}><span class="big">{['🥇', '🥈', '🥉', '🍋'][r.findIndex((x) => x.pts === t.pts)]}</span><b>{t.name}</b><strong>{t.pts}</strong></div>)}</div>
    <h2>Els que han carregat l'equip</h2><div class="chips mid">{b.map((p) => <Chip s={s} p={p}> · {p.pts}</Chip>)}</div>
    {s.log.length > 0 && <table><thead><tr><th></th>{s.teams.map((t) => <th>{t.emoji}</th>)}</tr></thead><tbody>{s.log.filter((l) => l.k !== 'porra').map((l) => <tr><td>{GAMES[l.k].emoji} {GAMES[l.k].name}</td>{s.teams.map((_, i) => <td>{l.pts[i] ?? 0}</td>)}</tr>)}</tbody></table>}
    <button class="btn" onClick={() => act({ t: 'ctl', c: 'menu' })}>Tornar al menú</button></div>;
}

function Stage({ h, s }: { h: Host; s: S }) {
  const g = s.g!, d = g.d, G = GAMES[g.k], now = Date.now, nm = (id: string) => pl(s, id)?.name ?? '?';
  const sub = g.k === 'imita' || g.k === 'reves' ? (g.st !== 'rec' ? `Àudio ${d.i + 1} de ${d.order.length}` : g.n > 1 ? `Ronda ${g.r + 1} de ${g.n}` : '') : g.n > 1 ? `${g.k === 'bomba' ? 'Torn' : g.k === 'duels' ? 'Duel' : 'Ronda'} ${g.r + 1} de ${g.n}` : '';
  const k = g.k + '/' + g.st;
  return (
    <div class="stage stack">
      <div class="row head"><h2 class="grow">{G.emoji} {G.name} <small>{sub}</small></h2><Clock end={g.end} now={now} onSec={(x) => { if (x <= 5 && x > 0 && g.k !== 'duels') sfx.tick(); }} /></div>
      {k === 'majoria/q' && <><h1 class="q">{d.q}</h1><p class="mid">Vota al mòbil. Puntues si votes com la majoria.</p></>}
      {k === 'majoria/r' && <><h1 class="q">{d.q}</h1>{d.top.length ? <p class="mid xl">{d.top.map((id: string) => <span class="star"><Face p={pl(s, id)} big /> {nm(id)}</span>)}</p> : <p class="mid xl">Cap acord. Tothom és sospitós.</p>}
        <Bars rows={Object.keys(d.votes).sort((a, b) => d.votes[b] - d.votes[a]).slice(0, 7).map((id) => ({ k: id, label: <><Face p={pl(s, id)} /> {nm(id)}</>, n: d.votes[id], hit: d.top.includes(id) }))} /></>}
      {g.k === 'bomba' && <div class="stack mid" style={tcol(s, d.team)}>
        <h1 class="tc">{s.teams[d.team].emoji} {s.teams[d.team].name}</h1><p class="xl"><b>{nm(d.who)}</b> {g.st === 'ready' ? 'fa endevinar. Rivals, a prop amb el botó de BOMBA.' : g.st === 'play' ? 'parla. Endevineu!' : 'ja pot respirar.'}</p>
        {g.st !== 'ready' && <><div class={'huge' + (d.hits[d.hits.length - 1]?.v === 'bomb' && g.st === 'play' ? ' shake' : '')} key={d.hits.length}>{d.hits.reduce((a: number, x: any) => a + (x.v === 'ok' ? 1 : x.v === 'bomb' ? -1 : 0), 0)}</div>
          <div class="chips mid">{d.hits.map((x: any) => <span class={'chip v-' + x.v}>{({ ok: '✅', pass: '⏭️', bomb: '💣' } as any)[x.v]} {x.w}{x.v === 'bomb' && <small> ({x.by})</small>}</span>)}</div></>}</div>}
      {g.k === 'duels' && <Duel h={h} s={s} />}
      {k === 'imita/rec' && <><h1 class="q">Shhh. Cadascú té un personatge al mòbil.</h1><p class="mid">Busqueu un racó (el lavabo també val) i graveu fins a 10 segons. No digueu a ningú qui us ha tocat.</p></>}
      {k === 'reves/rec' && <><h1 class="q">{d.perf.map((x: any) => nm(x.pid)).join(', ')}: a cantar!</h1><p class="mid">Aneu a un racó. La resta, a omplir els gots: això triga un parell de minuts.</p></>}
      {['imita', 'reves'].includes(g.k) && g.st !== 'rec' && <Clip h={h} s={s} key={d.rx + '-' + d.i} />}
      {k === 'excusa/write' && <><h1 class="q">{d.sit}</h1><p class="mid">Escriuen dues persones per equip. La resta podeu ajudar o molestar.</p></>}
      {k === 'excusa/vote' && <><h2 class="q">{d.sit}</h2><div class="texts">{d.texts.map((x: any, i: number) => <div class="card"><b>{i + 1}</b> {x.t}</div>)}</div></>}
      {k === 'excusa/r' && <><h2 class="q">{d.sit}</h2>{d.none ? <p class="mid xl">No hi ha prou respostes per votar. Silenci administratiu.</p> : <div class="texts">{d.texts.map((x: any, i: number) => ({ ...x, n: d.votes[i] ?? 0 })).sort((a: any, b: any) => b.n - a.n).map((x: any) => <div class="card" style={tcol(s, pl(s, x.pid)?.team)}><b>{x.n} {x.n === 1 ? 'vot' : 'vots'}</b> {x.t}<div><Chip s={s} p={pl(s, x.pid)} /></div></div>)}</div>}</>}
      {k === 'impostor/word' && <><h1 class="q">Mira el mòbil. {d.imp.length > 1 ? 'Dues persones no saben' : 'Algú no sap'} la paraula.</h1><p class="mid">En aquest ordre, digueu <b>una sola paraula</b> que hi tingui relació. Feu-ne dues voltes i voteu.</p><ol class="chips mid">{d.speak.map((id: string, i: number) => <Chip s={s} p={pl(s, id)}><small> {i + 1}</small></Chip>)}</ol></>}
      {k === 'impostor/vote' && <h1 class="q">Qui dissimula? Voteu al mòbil.</h1>}
      {k === 'impostor/guess' && <><h1 class="q">Enxampat: {d.caught.map(nm).join(' i ')}!</h1><p class="mid">Última oportunitat: si endevina la paraula, esgarrapa 2 punts.</p></>}
      {k === 'impostor/r' && <><p class="mid xl">La paraula era <b>{d.word}</b></p><h1 class="q">{d.imp.length > 1 ? 'Impostors' : 'Impostor'}: {d.imp.map((id: string) => `${nm(id)} ${d.caught.includes(id) ? (d.guess[id] ? '(enxampat, però l\'ha endevinada)' : '(enxampat)') : '(se n\'ha sortit!)'}`).join(' · ')}</h1>
        <Bars rows={Object.keys(d.votes).sort((a, b) => d.votes[b] - d.votes[a]).slice(0, 6).map((id) => ({ k: id, label: <><Face p={pl(s, id)} /> {nm(id)}</>, n: d.votes[id], hit: d.imp.includes(id) }))} /></>}
      {k === 'porra/write' && <><h1 class="q">Què passarà el 2027?</h1><p class="mid">Ompliu la porra al mòbil. No es veurà res fins al 31 de desembre de 2027.</p><div class="chips mid">{s.players.filter((p) => p.phone).map((p) => <Chip s={s} p={p} on={!!g.ans[p.id]}>{g.ans[p.id] ? ' ✓' : ''}</Chip>)}</div></>}
      {k === 'porra/r' && <div class="stack mid"><div class="huge">🔐</div><h1>{d.n} {d.n === 1 ? 'porra segellada' : 'porres segellades'}</h1><p>Baixa el fitxer i guarda'l bé (envia'l al grup, per exemple). D'aquí un any s'obre a la mateixa web.</p>{h.full.h.porra && <button class="btn main" onClick={() => download(h.full.h.porra!)}>⬇️ Baixar la porra</button>}</div>}
      {g.st !== 'r' && g.k !== 'bomba' && g.k !== 'duels' && <Ready s={s} />}
    </div>
  );
}
function Duel({ h, s }: { h: Host; s: S }) {
  const g = s.g!, d = g.d, D = DUELS.find((x) => x.id === d.game)!, ids: string[] = d.champs.filter(Boolean);
  if (g.st === 'pick') return <div class="stack mid"><div class="huge">{D.emoji}</div><h1>{D.name}</h1><p class="xl">{D.how}</p><div class="chips mid">{s.teams.map((t, i) => s.players.some((p) => p.phone && p.team === i) && <span class="chip" style={tcol(s, i)}>{t.emoji} {t.name}: <b> {d.champs[i] ? pl(s, d.champs[i])?.name : 'falta campió'}</b></span>)}</div><p>Qui hi vagi, que toqui «Hi vaig jo» al mòbil. Si ningú s'hi atreveix, tria la sort.</p></div>;
  const sorted = g.st === 'r' ? [...ids].sort((a, b) => (d.res[b]?.score ?? -1e9) - (d.res[a]?.score ?? -1e9)) : ids;
  return <><h1 class="mid">{D.emoji} {D.name}</h1>{g.st === 'play' && Date.now() < d.at && <Count at={d.at} now={Date.now} />}<div class="watchers">{sorted.map((id) => <Watch key={id} s={s} pid={id} l={h.live[id]} now={Date.now} />)}</div>{g.st === 'r' && d.game === 'para' && <p class="mid">Calia parar a 20,27 s.</p>}</>;
}
function Clip({ h, s }: { h: Host; s: S }) {
  const g = s.g!, d = g.d, pid: string = d.order[d.i], [st, setSt] = useState<'…' | 'on' | 'off' | 'ko'>('…'), cur = useRef<{ stop(): void } | null>(null), nm = (id: string) => pl(s, id)?.name ?? '?';
  const go = async () => { const c = await h.clip(d.rx, pid); if (!c) { setSt('ko'); return; } cur.current?.stop(); const p = play(c); cur.current = p; setSt('on'); await p.end; if (cur.current === p) setSt('off'); };
  useEffect(() => { const t = setTimeout(go, 1200); return () => { clearTimeout(t); cur.current?.stop(); cur.current = null; }; }, []);
  const im = g.k === 'imita', right = im ? d.who[pid] : d.perf.find((x: any) => x.pid === pid).song, ans = Object.entries(g.ans).filter(([id]) => id !== pid) as [string, any][];
  return (
    <div class="stack mid"><button class={'speaker ' + (st === 'on' ? 'on' : '')} aria-label="Tornar a escoltar" onClick={go}>{st === 'on' ? '🔊' : st === 'ko' ? '🙊' : '▶️'}</button>
      {st === 'ko' ? <p>Aquest àudio s'ha perdut. Passeu al següent.</p> : <small>Toca per tornar-lo a escoltar</small>}
      {g.st === 'play' ? <><h1>{im ? 'A qui imita? I, sobretot, qui és?' : <>{nm(pid)} canta… què?</>}</h1><div class="opts">{d.co.map((c: string) => <span class="card">{c}</span>)}</div></>
        : <><h1>{im ? <><Face p={pl(s, pid)} big /> {nm(pid)} fent de <u>{right}</u></> : <>Era «{right}»</>}</h1>
          <p>{ans.filter(([, a]) => a.c === right).length} de {ans.length} {im ? 'han reconegut el personatge' : 'l\'han reconeguda'}{im && <> i {ans.filter(([, a]) => a.p === pid).length} han enxampat qui era</>}.</p>
          {im && <div class="chips mid">{ans.filter(([, a]) => a.p === pid).map(([id]) => <Chip s={s} p={pl(s, id)} />)}</div>}</>}
    </div>
  );
}
const OWN: [keyof Own, string, string][] = [['words', 'Paraula bomba', 'La furgoneta: lloguer, viatge, cotxe, conduir, vermella'], ['questions', 'Qui de nosaltres?', 'Qui tornarà a perdre les claus?'], ['characters', 'Personatges per imitar', 'El veí del cinquè'], ['situations', 'L\'excusa', 'Has cremat la paella davant de tothom.']];
function Settings({ h, url, act, close, onNew }: { h: Host; url: string; act: (a: Act) => void; close: () => void; onNew: () => void }) {
  const [o, setO] = useState<Own>(h.full.h.own), s = h.full.s;
  return <div class="modal" onClick={(e) => { if (e.target === e.currentTarget) close(); }}><div class="card stack"><div class="row"><h2 class="grow">Configuració</h2><button class="btn sq" aria-label="Tancar" onClick={close}>✕</button></div>
    <div class="row wrap"><div class="qrs"><QR url={url} /></div><div>Per entrar tard: <b>{s.code}</b><br /><small>{url.replace(/^https?:\/\//, '')}</small></div></div>
    <h3>Coses nostres</h3><p class="muted">Bromes del grup, una per línia. Només es guarden en aquest dispositiu i surten barrejades amb la resta. No les miris si vols jugar net.</p>
    {OWN.map(([k, l, ph]) => <label>{l}<textarea rows={3} placeholder={ph} value={o[k] ?? ''} onInput={(e) => setO({ ...o, [k]: e.currentTarget.value })} /></label>)}
    <button class="btn main" onClick={() => { const { guests: _, ...rest } = o; act({ t: 'ctl', c: 'own', a: rest }); close(); }}>Desar</button>
    <Guests act={act} now={h.full.h.own.guests ?? ''} onDone={close} />
    <h3>Corregir punts</h3>{s.teams.map((t, i) => <div class="row"><span class="grow">{t.emoji} {t.name}: <b>{t.pts}</b></span><button class="btn sq" onClick={() => act({ t: 'ctl', c: 'pts', a: i, b: -1 })}>−</button><button class="btn sq" onClick={() => act({ t: 'ctl', c: 'pts', a: i, b: 1 })}>+</button></div>)}
    {h.full.h.porra && <button class="btn" onClick={() => download(h.full.h.porra!)}>⬇️ Baixar la porra segellada</button>}
    <button class="btn ghost" onClick={() => { if (confirm('Es perdran els punts, els jugadors i la porra si no l\'has baixada. Segur?')) onNew(); }}>Tancar la sala i fer-ne una de nova</button></div></div>;
}
