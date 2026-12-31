// The contest: the podium of the teams, the twelve grapes (one per test) and what comes next.
import { useEffect, useMemo, useState } from 'preact/hooks';
import { GAMES, ranking, SHOW, TITLE, type Act } from './engine';
import { Face, Fix, howOf, num, pl, Solo, tcol } from './ui';
import type { GameId, Pid, S } from './types';

type Do = (a: Act) => void;
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
/** Counts from one number to the other, so everybody sees the points go up. */
function useCount(from: number, to: number) {
  const [v, set] = useState(from);
  useEffect(() => { if (from === to || calm()) { set(to); return; } let id = 0; const t0 = performance.now() + 500, f = (t: number) => { const k = Math.min(1, Math.max(0, (t - t0) / 1300)); set(Math.round(from + (to - from) * (1 - (1 - k) ** 3))); if (k < 1) id = requestAnimationFrame(f); }; id = requestAnimationFrame(f); return () => cancelAnimationFrame(id); }, [to]);
  return v;
}
export function Confetti({ colors, n = 70, loop }: { colors: string[]; n?: number; loop?: boolean }) {
  const l = useMemo(() => Array.from({ length: n }, (_, i) => ({ x: Math.random() * 100, d: Math.random() * (loop ? 6 : 1.1), t: 2.6 + Math.random() * 2.2, c: colors[i % colors.length], w: 7 + Math.random() * 8, r: Math.random() * 360 })), []);
  return calm() ? null : <div class={'confetti' + (loop ? ' loop' : '')} aria-hidden="true">{l.map((p) => <i style={{ left: p.x + '%', width: p.w + 'px', height: p.w * 0.5 + 'px', background: p.c, animationDelay: p.d + 's', animationDuration: p.t + 's', '--r': p.r + 'deg' } as any} />)}</div>;
}
function Stand({ s, i, prev, act }: { s: S; i: number; prev: number; act?: Do }) {
  const t = s.teams[i], v = useCount(prev, t.pts), ps = s.players.filter((p) => p.team === i), max = Math.max(...s.teams.map((x) => x.pts)), lead = t.pts > 0 && t.pts === max && s.teams.filter((x) => x.pts === max).length === 1, [open, setOpen] = useState(false);
  return <div class={'stand' + (lead ? ' lead' : '')} style={{ ...tcol(s, i), '--k': max > 0 ? Math.max(0, v) / max : 0 }}>
    <div class="gang">{ps.map((p) => <figure key={p.id} class={!p.phone || s.on.includes(p.id) ? '' : 'off'}><Face p={p} big /><figcaption>{p.name}</figcaption></figure>)}</div>
    <div class="block" onClick={act && (() => setOpen(!open))} title={act ? 'Corregir punts' : undefined}><h2>{lead ? '👑' : t.emoji} {t.name}</h2><strong>{num(v)}</strong>
      {open && act && <span class="pm" onClick={(e) => e.stopPropagation()}><Fix i={i} name={t.name} act={act} /></span>}</div>
  </div>;
}
export function Podium({ s, act }: { s: S; act?: Do }) {
  const last = s.show?.on ? s.show.done[s.show.done.length - 1] : undefined;
  return <div class="podi">{s.teams.map((t, i) => s.players.some((p) => p.team === i) && <Stand key={i + '-' + (s.show?.done.length ?? 0)} s={s} i={i} prev={t.pts - (last?.pts[i] ?? 0)} act={act} />)}</div>;
}
/** Twelve tests, twelve grapes (fewer if some can't be played; the predictions have none). The ones already eaten show the test and the colour of who won it. */
function Grapes({ s }: { s: S }) {
  const sh = s.show!, teams = new Set(s.players.filter((p) => p.phone).map((p) => p.team)).size;
  // the tests that this room can't play have no grape
  const off = (k: GameId) => !sh.done.some((x) => x.k === k) && ((k === 'whats' && !s.cnt?.whats) || (k === 'pixels' && (s.cnt?.pixels ?? 0) < (s.cnt?.pics ? 1 : 4)) || (k === 'excusa' && teams < 3)), all = SHOW.filter((k) => k !== 'porra' && !off(k)), mid = sh.done.filter((x) => !['porra', 'propos', 'aposta'].includes(x.k)), find = (k: GameId) => sh.done.find((x) => x.k === k), seq = [find('propos'), ...Array.from({ length: all.length - 2 }, (_, i) => mid[i]), find('aposta')], now = seq.findIndex((x) => !x);
  return <div class="grapes" role="img" aria-label={`${seq.filter(Boolean).length} proves jugades de ${all.length}`}>{seq.map((x, i) => <span class={(x ? 'eaten' : '') + (i === now ? ' now' : '') + (i === seq.length - 1 ? ' gold' : '')} style={x ? tcol(s, x.win ?? undefined) : undefined} title={x ? GAMES[x.k].name : ''}>{x ? GAMES[x.k].emoji : i === seq.length - 1 ? '🎰' : ''}</span>)}</div>;
}
const rounds = (k: GameId, s: S) => { const T = new Set(s.players.filter((p) => p.phone).map((p) => p.team)).size, n = GAMES[k].n; return k === 'porra' || k === 'propos' ? 'Per escalfar: no dona punts' : k === 'bomba' ? `${n} torns per equip` : k === 'reves' ? `${n} frases per equip` : k === 'excusa' ? `${n * T} rondes` : k === 'milio' ? `${n} preguntes · ${s.solo ? 'una persona per equip' : 'hi juga tothom'}` : k === 'aposta' ? `${n} preguntes` : k === 'duels' ? `${n} duels` : `${n} rondes`; };
export function Hub({ s, act }: { s: S; act: Do }) {
  const sh = s.show!, last = sh.done[sh.done.length - 1], team = sh.by !== null ? s.teams[sh.by] : null, won = last?.win != null ? s.teams[last.win] : null;
  return <div class="hub">
    {won && <Confetti key={sh.done.length} colors={[won.color, '#fff3d6', '#b7e35f']} />}
    <h1 class="title">{s.title ?? TITLE}</h1>
    <Podium s={s} act={act} />
    <Grapes s={s} />
    <div class="next">
      {!sh.opts.length ? <><p class="say">S'han acabat els raïms!</p><button class="btn main xl" onClick={() => act({ t: 'ctl', c: 'final' })}>Veure qui ha guanyat</button></> : <>
        <p class={'say' + (sh.sel ? ' how' : '')}>{sh.sel ? howOf(sh.sel, s) : <>{won && sh.by === last!.win ? <><b style={tcol(s, sh.by!)} class="tc">{won.name}</b> guanya «{GAMES[last!.k].name}» i tria la següent</> : <>Tria <b style={tcol(s, sh.by!)} class="tc">{team?.name}</b></>}</>}</p>
        <div class={'opts2' + (sh.opts.length > 1 ? ' two' : '')}>{sh.opts.map((k) => <button key={k} class={'opt' + (sh.sel === k ? ' on' : sh.sel ? ' dim' : '')} style={sh.by !== null ? tcol(s, sh.by) : undefined} onClick={() => act({ t: 'ctl', c: 'choose', a: k })}><i>{GAMES[k].emoji}</i><span><b>{GAMES[k].name}</b><small>{rounds(k, s)}</small></span></button>)}</div>
        {sh.opts.includes('milio') && (!sh.sel || sh.sel === 'milio') && <Solo s={s} set={(a) => act({ t: 'ctl', c: 'solo', a })} />}
        <button class="btn main xl" disabled={!sh.sel} onClick={() => act({ t: 'ctl', c: 'go' })}>{sh.sel ? `Jugar a «${GAMES[sh.sel].name}»` : 'Esperant que triïn…'}</button></>}
    </div>
  </div>;
}
/** Less used things of the contest, behind one button. */
export function HubMenu({ s, act }: { s: S; act: Do }) {
  const [open, set] = useState(false), sh = s.show!, go = (a: any) => { set(false); act({ t: 'ctl', ...a }); };
  return <span class="more"><button class="btn sq ghost" aria-label="Opcions del concurs" aria-expanded={open} onClick={() => set(!open)}>☰</button>{open && <div class="card">
    {sh.sel && <button class="btn" onClick={() => go({ c: 'pass' })}>Saltar «{GAMES[sh.sel].name}»</button>}
    {!sh.done.some((x) => x.k === 'aposta') && sh.sel !== 'aposta' && <button class="btn" onClick={() => go({ c: 'last' })}>Anar ja a l'aposta final</button>}
    {s.cnt?.porra && <button class="btn" onClick={() => go({ c: 'porra' })}>Resultats de la porra</button>}
    <button class="btn" onClick={() => go({ c: 'final' })}>Classificació final</button>
    <button class="btn" onClick={() => go({ c: 'lobby' })}>Equips i jugadors</button>
    <button class="btn" onClick={() => go({ c: 'chill' })}>Passar al mode chill</button>
    <button class="btn" onClick={() => { if (confirm('Es posaran a zero els punts i tornareu a la primera prova. Segur?')) go({ c: 'concurs', a: 'nou' }); }}>Tornar a començar el concurs</button></div>}</span>;
}
/** The same moment on a phone. */
export function HubPhone({ s, me, pres, act }: { s: S; me: Pid; pres: boolean; act: Do }) {
  const sh = s.show!, p = pl(s, me)!, t = s.teams[p.team], mine = sh.by === p.team, r = ranking(s), pos = r.findIndex((x) => x.pts === t.pts) + 1;
  return <div class="hubp" style={tcol(s, p.team)}>
    <div class="block"><h2>{t.emoji} {t.name}</h2><strong>{num(t.pts)}</strong><small>{r[0].pts === 0 ? 'Tot per jugar' : `Aneu ${['primers', 'segons', 'tercers', 'quarts'][pos - 1]}`}</small></div>
    {mine ? <><h1 class="mid">Trieu la següent prova</h1><div class="opts2">{sh.opts.map((k) => <button key={k} class={'opt' + (sh.sel === k ? ' on' : '')} onClick={() => act({ t: 'choose', k })}><i>{GAMES[k].emoji}</i><span><b>{GAMES[k].name}</b><small>{rounds(k, s)}</small></span></button>)}</div>{sh.opts.includes('milio') && <Solo s={s} set={(v) => act({ t: 'solo', v })} />}<p class="mid muted">Pot triar qualsevol de l'equip. Mana l'últim toc.</p></>
      : <div class="stack mid"><div class="logo">{sh.sel ? GAMES[sh.sel].emoji : '🍇'}</div><h1>{sh.sel ? GAMES[sh.sel].name : sh.by !== null ? `Tria ${s.teams[sh.by].name}` : 'Mira la pantalla'}</h1>{sh.sel && <p>{howOf(sh.sel, s)}</p>}</div>}
    {pres && sh.opts.length > 0 && <div class="ctl"><button class="btn main" disabled={!sh.sel} onClick={() => act({ t: 'ctl', c: 'go' })}>{sh.sel ? 'Jugar!' : 'Esperant que triïn…'}</button></div>}</div>;
}
