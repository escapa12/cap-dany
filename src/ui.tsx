import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { answered, GAMES, ORDER, waiting } from './engine';
import type { Act } from './engine';
import { PORRA } from './bank/altres';
import { faceOf, lastFace, onFace } from './faces';
import type { GameId, Pid, Player, S } from './types';

/** Redraws when the host / client changes. */
export function useSub(o: { sub(f: () => void): () => void }) { const [, d] = useState(0); useEffect(() => o.sub(() => d((x) => x + 1)), [o]); }
export function useTick(ms: number) { const [, d] = useState(0); useEffect(() => { const i = setInterval(() => d((x) => x + 1), ms); return () => clearInterval(i); }, [ms]); }

export function Clock({ end, now, onSec }: { end?: number; now: () => number; onSec?: (s: number) => void }) {
  useTick(200); const s = end ? Math.max(0, Math.ceil((end - now()) / 1000)) : null, last = useRef<number | null>(null);
  useEffect(() => { if (s !== null && s !== last.current) { last.current = s; onSec?.(s); } });
  if (s === null) return null;
  return <span class={'clock' + (s <= 10 ? ' hot' : '')}>{s >= 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : s}</span>;
}
export const tcol = (s: S, t: number | undefined) => ({ '--tc': s.teams[t ?? -1]?.color ?? '#a69fc0' }) as any;
/** Face of somebody on the guest list, before they join. */
export function GuestFace({ s, n }: { s: S; n: string }) { const [, d] = useState(0); useEffect(() => onFace(() => d((x) => x + 1)), []); const f = faceOf('g:' + n, s.gfv?.[n]); return f ? <img src={f} alt="" draggable={false} /> : <i>{n[0]}</i>; }
/** The face if there is one, else the emoji. */
export function Face({ p, big }: { p?: Player; big?: boolean }) {
  const [, d] = useState(0); useEffect(() => onFace(() => d((x) => x + 1)), []); const f = p && p.fv ? faceOf(p.id, p.fv) ?? lastFace(p.id) ?? lastFace('g:' + p.name) : undefined; // while it arrives, the one from the guest list
  return f ? <img class={'face' + (big ? ' big' : '') + (f.startsWith('data:image/jpeg') ? ' round' : '')} src={f} alt="" draggable={false} /> : <i>{p?.emoji}</i>;
}
/** Face of somebody by name, whether they have come in or are only on the guest list. Nothing if there is none. */
export function NameFace({ s, n }: { s: S; n: string }) {
  const [, d] = useState(0); useEffect(() => onFace(() => d((x) => x + 1)), []); const p = s.players.find((x) => x.name === n && x.fv), f = (p && (faceOf(p.id, p.fv) ?? lastFace(p.id))) ?? lastFace('g:' + n);
  return f ? <img class={'face big' + (f.startsWith('data:image/jpeg') ? ' round' : '')} src={f} alt="" draggable={false} /> : null;
}
/** Just the face, as an answer. Whoever has none keeps the name. */
export function OnlyFace({ s, n }: { s: S; n: string }) { const has = s.players.some((x) => x.name === n && x.fv) || !!s.gfv?.[n]; return <><NameFace s={s} n={n} />{has ? <span class="vh">{n}</span> : <b>{n}</b>}</>; }
export function Chip({ s, p, on, children, onClick }: { s: S; p?: Player; on?: boolean; children?: ComponentChildren; onClick?: () => void }) {
  if (!p) return null; const T: any = onClick ? 'button' : 'span';
  return <T class={'chip' + (on === false ? ' off' : '')} style={tcol(s, p.team)} onClick={onClick}><Face p={p} />{p.name}{children}</T>;
}
/** 12.350 */
export const num = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '.');
export const pl = (s: S, id: Pid) => s.players.find((p) => p.id === id);
export function Ready({ s }: { s: S }) {
  const w = waiting(s); if (!w.length) return null;
  return <div class="chips mid">{w.map((id) => { const p = pl(s, id); return p && <Chip key={id} s={s} p={p} on={answered(s, id)}>{answered(s, id) ? ' ✓' : ''}</Chip>; })}</div>;
}
/** With `act` (only on the shared screen), touching a team shows − and + to correct its points. */
export function Scores({ s, gain, act }: { s: S; gain?: number[]; act?: (a: Act) => void }) {
  const [open, setOpen] = useState(-1), n = s.teams[open]?.pts; useEffect(() => { if (open < 0) return; const t = setTimeout(() => setOpen(-1), 6000); return () => clearTimeout(t); }, [open, n]);
  return <div class="scores">{s.teams.map((t, i) => <div key={i} style={tcol(s, i)} class={act ? 'fix' : ''} title={act ? 'Corregir punts' : undefined} onClick={act && (() => setOpen(open === i ? -1 : i))}>{open === i && <span class="pm" onClick={(e) => e.stopPropagation()}><Fix i={i} name={t.name} act={act!} /></span>}<span>{t.emoji} {t.name}</span><b>{num(t.pts)}</b>{!!gain?.[i] && <em key={gain.join() + s.g?.x}>{gain[i] > 0 ? '+' : '−'}{num(Math.abs(gain[i]))}</em>}</div>)}</div>;
}
const NEXT: Record<string, string> = {
  'majoria/q': 'Tancar la votació', 'cancons/q': 'Revelar', 'pixels/q': 'Revelar', 'whats/q': 'Revelar', 'bomba/ready': 'Començar el torn', 'bomba/play': 'Acabar el torn', 'mida/pick': 'Començar', 'mida/play': 'Acabar', 'milio/pick': 'Començar', 'milio/q': 'Tancar i revelar', 'aposta/bet': 'Tancar les apostes', 'aposta/q': 'Revelar', 'duels/pick': 'Veure què s\'ha de fer', 'duels/how': 'Començar el duel', 'duels/play': 'Acabar el duel',
  'reves/rec': 'Saltar', 'reves/try': 'Saltar', 'reves/play': 'Revelar', 'excusa/write': 'Tancar i votar',
  'excusa/vote': 'Tancar la votació', 'impostor/word': 'Votar', 'impostor/vote': 'Tancar la votació', 'impostor/guess': 'Tancar', 'porra/write': 'Tancar la porra', 'propos/write': 'Tancar i llegir-los', 'propos/q': 'Revelar',
};
/** Buttons of the presenter: the same on the screen and on their phone. */
export function Controls({ s, act }: { s: S; act: (a: Act) => void }) {
  const [sure, setSure] = useState(false), g = s.g;
  useEffect(() => { if (sure) { const t = setTimeout(() => setSure(false), 3000); return () => clearTimeout(t); } }, [sure]);
  if (!g) return null;
  const last = g.st === 'r' && (g.k !== 'porra' || g.d.later || !g.d.by?.length || g.d.i >= PORRA.length - 1) && g.r + 1 >= g.n;
  return (
    <div class="ctl">
      <button class="btn ghost" onClick={() => { if (sure) act({ t: 'ctl', c: 'quit' }); setSure(!sure); }}>{sure ? 'Segur?' : 'Plegar'}</button>
      {g.end && !['bomba', 'duels', 'mida'].includes(g.k) && <button class="btn ghost" onClick={() => act({ t: 'ctl', c: 'time' })}>+30 s</button>}
      {g.k === 'porra' && g.st === 'r' && g.d.i > 0 && <button class="btn ghost" onClick={() => act({ t: 'ctl', c: 'back' })}>◀ Anterior</button>}
      <button class="btn main" onClick={() => act({ t: 'ctl', c: 'next', a: g.x })}>{g.st === 'r' ? (last ? (g.show ? (g.k === 'porra' ? 'Seguir' : g.k === 'propos' ? 'Comença el concurs' : 'Veure com queda') : 'Tornar al menú') : 'Següent') : NEXT[g.k + '/' + g.st]} ▶</button>
    </div>
  );
}
/** Milionari: everybody, or one person per team. */
export const Solo = ({ s, set }: { s: S; set: (v: boolean) => void }) => <div class="seat" role="group" aria-label="Qui juga al milionari"><span>🤑 Al milionari hi juga</span><button type="button" class={s.solo ? '' : 'on'} aria-pressed={!s.solo} onClick={() => set(false)}>Tothom</button><button type="button" class={s.solo ? 'on' : ''} aria-pressed={!!s.solo} onClick={() => set(true)}>Una persona per equip</button></div>;
export const howOf = (k: GameId, s: S) => (k === 'milio' && s.solo ? 'Quinze preguntes, cada cop més difícils. Cada equip tria una sola persona, que juga totes les preguntes amb tres comodins: 50 %, públic (2 minuts extres) i trucada (el temps s\'atura per buscar-ho a internet). La resta feu de públic des del mòbil: els vostres vots són l\'ajuda del comodí.' : GAMES[k].how);
export function Menu({ s, act }: { s: S; act: (a: Act) => void }) {
  const [open, setOpen] = useState<string | null>(null), [n, setN] = useState(1);
  const pts = s.teams.some((t) => t.pts > 0);
  return (
    <div class="stack">
      <button class="btn main" onClick={() => { if (s.show || !pts || confirm('El concurs comença amb tots els punts a zero. Som-hi?')) act({ t: 'ctl', c: 'concurs' }); }}>🍇 {s.show?.done.length ? 'Tornar al concurs' : 'Començar el concurs'}</button>
      <div class="menu">{ORDER.filter((k) => !GAMES[k].off && (k !== 'whats' || !!s.cnt?.whats)).map((k) => {
        const G = GAMES[k], none = (k === 'whats' && !s.cnt?.whats) || (k === 'pixels' && (s.cnt?.pixels ?? 0) < (s.cnt?.pics ? 1 : 4)), few = k === 'excusa' && new Set(s.players.filter((p) => p.phone).map((p) => p.team)).size < 3, done = s.log.some((l) => l.k === k);
        return (
          <div class={'card game' + (open === k ? ' open' : '')} key={k}>
            <button onClick={() => { setOpen(open === k ? null : k); setN(G.n); }}><i>{G.emoji}</i><span><b>{G.name}</b><small>{done ? '✓ Jugat · ' : ''}{G.when}</small></span></button>
            {open === k && <div class="stack tight"><p>{howOf(k, s)}</p>{k === 'milio' && <Solo s={s} set={(a) => act({ t: 'ctl', c: 'solo', a })} />}{G.fora && <p><b>No dona punts.</b></p>}{few && <p class="warn card">Calen 3 equips com a mínim: un fa de jurat i els altres escriuen.</p>}{none && <p class="warn card">{k === 'whats' ? 'Falten missatges: s\'afegeixen a ⚙️, a la pantalla.' : 'Falten fotos: afegiu-ne a ⚙️, o que almenys 4 persones entrin amb selfie.'}</p>}
              {k !== 'porra' && k !== 'propos' && k !== 'milio' && <div class="row"><span class="grow">{k === 'bomba' ? 'Torns per equip' : k === 'reves' ? 'Frases per equip' : k === 'excusa' ? 'Vegades de jurat per equip' : k === 'aposta' ? 'Preguntes' : 'Rondes'}</span><button class="btn sq" onClick={() => setN(Math.max(1, n - 1))}>−</button><b class="num">{n}</b><button class="btn sq" onClick={() => setN(Math.min(20, n + 1))}>+</button></div>}
              <button class="btn main" disabled={none || few} onClick={() => act({ t: 'ctl', c: 'start', a: k, b: n })}>Jugar ▶</button></div>}
          </div>
        );
      })}</div>
      <div class="row wrap mid"><button class="btn ghost" onClick={() => act({ t: 'ctl', c: 'lobby' })}>👥 Equips i jugadors</button><button class="btn ghost" onClick={() => act({ t: 'ctl', c: 'final' })}>🏆 Classificació final</button>{s.cnt?.porra && <button class="btn ghost" onClick={() => act({ t: 'ctl', c: 'porra' })}>🔮 Resultats de la porra</button>}</div>
    </div>
  );
}
export function TeamsEdit({ s, act }: { s: S; act: (a: Act) => void }) {
  const [name, setName] = useState(''), [sel, setSel] = useState<Pid | null>(null), p = sel ? pl(s, sel) : undefined;
  return (
    <div class="stack">
      <div class="row wrap mid"><span>Equips:</span>{[2, 3, 4].map((n) => <button class={'btn sq' + (s.teams.length === n ? ' main' : '')} onClick={() => act({ t: 'ctl', c: 'teams', a: n })}>{n}</button>)}<button class="btn" onClick={() => act({ t: 'ctl', c: 'mix' })}>🎲 Barrejar</button></div>
      <div class="teams">{s.teams.map((t, i) => (
        <div class="card team" style={tcol(s, i)} key={i}>
          <div class="row"><i class="big">{t.emoji}</i><input value={t.name} maxLength={22} aria-label="Nom de l'equip" onChange={(e) => act({ t: 'ctl', c: 'tname', a: i, b: e.currentTarget.value })} /></div>
          <div class="chips">{s.players.filter((x) => x.team === i).map((x) => <Chip key={x.id} s={s} p={x} on={!x.phone || s.on.includes(x.id)} onClick={() => setSel(sel === x.id ? null : x.id)}>{s.pres === x.id ? ' 👑' : ''}</Chip>)}</div>
        </div>))}</div>
      {p ? <div class="card row wrap mid"><b>{p.name}</b><button class="btn" onClick={() => act({ t: 'ctl', c: 'move', a: p.id })}>Canviar d'equip</button>
        {p.phone && <button class="btn" onClick={() => act({ t: 'ctl', c: 'pres', a: p.id })}>👑 Fer presentador/a</button>}
        {p.fv && <button class="btn" onClick={() => act({ t: 'ctl', c: 'noface', a: p.id })}>Treure la foto</button>}
        <button class="btn ghost" onClick={() => { act({ t: 'ctl', c: 'kick', a: p.id }); setSel(null); }}>Treure</button></div>
        : <p class="muted mid">Toca una persona per canviar-la d'equip, treure-la o donar-li el comandament (👑).</p>}
      <form class="row" onSubmit={(e) => { e.preventDefault(); act({ t: 'ctl', c: 'add', a: name }); setName(''); }}><input value={name} onInput={(e) => setName(e.currentTarget.value)} maxLength={16} placeholder="Afegir algú sense mòbil" /><button class="btn">Afegir</button></form>
    </div>
  );
}
export const Bars = ({ rows }: { rows: { k: string; label: ComponentChildren; n: number; hit?: boolean; extra?: ComponentChildren }[] }) => {
  const m = Math.max(1, ...rows.map((r) => r.n));
  return <div class="bars">{rows.map((r) => <div key={r.k} class={r.hit ? 'hit' : ''}><i style={{ width: (r.n / m) * 100 + '%' }} /><span>{r.label}</span><b>{r.extra ?? r.n}</b></div>)}</div>;
};
/** An attempt at the hidden phrase: right words in green. */
export const Try = ({ x }: { x: { v: string; by: string; ok: boolean; hit: boolean[] } }) => <div class="card try">{x.ok ? '✅' : '❌'} {x.v.trim().split(/\s+/).map((w, i) => <><b class={x.ok || x.hit[i] ? 'yes' : 'no'}>{w}</b> </>)}<small>{x.by}</small></div>;
/** Corrects the points of a team by hand. */
export const Fix = ({ i, name, act }: { i: number; name: string; act: (a: Act) => void }) => <>{[-50, -10, 10, 50].map((b) => <button aria-label={`${b < 0 ? 'Treure' : 'Sumar'} ${Math.abs(b)} punts a ${name}`} onClick={() => act({ t: 'ctl', c: 'pts', a: i, b })}>{b < 0 ? '−' : '+'}{Math.abs(b)}</button>)}</>;
