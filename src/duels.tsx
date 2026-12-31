// The five live tests. The champion plays on the phone and reports ~3 times a second; the screen draws it.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { S, Pid } from './types';
import { duelDef, REF, TAPS } from './engine';
import { faceOf } from './faces';
import { tempoErr } from './tempo';
import { MidaPlay, MidaWatch } from './mida/Mida';
import { fmtSize, midaQ } from './mida/mida';
import { sfx, unlock } from './audio';
import { Face, pl, tcol, useTick } from './ui';

export const rng = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const W = 100, HH = 130, R0 = 4;
export interface Cork { t: number; x: number; y: number; vx: number; vy: number; r: number }
/** Same corks for everybody: position depends only on the seed and the time. */
export function corks(seed: number): Cork[] {
  const r = rng(seed), out: Cork[] = []; let t = 0.6;
  while (t < 60) {
    const side = Math.floor(r() * 4), a = r(), v = 26 + t * 1.1 + r() * 14, rad = 3.5 + r() * 2.5;
    const [x, y] = side === 0 ? [-8, a * HH] : side === 1 ? [W + 8, a * HH] : side === 2 ? [a * W, -8] : [a * W, HH + 8];
    const tx = 15 + r() * 70, ty = 20 + r() * 90, l = Math.hypot(tx - x, ty - y);
    out.push({ t, x, y, vx: ((tx - x) / l) * v, vy: ((ty - y) / l) * v, r: rad }); t += Math.max(0.17, 0.8 - t * 0.02);
  }
  return out;
}
export const at = (c: Cork, t: number) => ({ x: c.x + c.vx * (t - c.t), y: c.y + c.vy * (t - c.t) });
export const flying = (cs: Cork[], t: number) => cs.filter((c) => { if (t < c.t) return false; const p = at(c, t); return p.x > -12 && p.x < W + 12 && p.y > -12 && p.y < HH + 12; });
export function grapes(seed: number) {
  const r = rng(seed), out: { x: number; y: number }[] = [];
  while (out.length < 12) { let best = { x: 50, y: 50 }, bd = -1; for (let k = 0; k < 12; k++) { const p = { x: 9 + r() * 82, y: 9 + r() * 102 }, d = Math.min(...out.map((o) => Math.hypot(o.x - p.x, o.y - p.y)), 999); if (d > bd) { bd = d; best = p; } } out.push(best); }
  return out;
}
export const TARGET = 20270;
export const secs = (ms: number) => (ms / 1000).toFixed(2).replace('.', ',');
export const beatOf = (seed: number) => 60000 / (75 + (seed % 51));

export function Count({ at: t0, now }: { at: number; now: () => number }) {
  useTick(100); const s = Math.ceil((t0 - now()) / 1000);
  return <div class="count" key={s}>{s > 3 ? '👀' : s > 0 ? s : 'Va!'}</div>;
}
interface Pr { seed: number; t0: number; now: () => number; live: (d: any, force?: boolean) => void; done: (score: number, txt: string) => void }
export function Play({ game, pair, ...p }: { game: string; pair?: string } & Pr) {
  useTick(100); const G = { raims: Raims, cava: Cava, para: Para, esquiva: Esquiva, tempo: Tempo }[game]!;
  if (p.now() < p.t0) return <div class="stack mid">{game === 'tempo' && <h1>🙈 D'esquena a la pantalla!</h1>}<p>{duelDef(game).how}</p><Count at={p.t0} now={p.now} /></div>;
  if (game === 'mida') { const real = midaQ(pair!).target.cm; return <MidaPlay id={pair!} left={p.t0 + 30000 - p.now()} onLive={(cm) => p.live({ cm })} onLock={(cm) => { p.live({ cm }, true); const pct = Math.round((cm / real - 1) * 100); p.done(-Math.abs(Math.log(cm / real)) * 1000, pct === 0 ? 'Clavat!' : `${fmtSize(cm)} (${pct > 0 ? '+' : '−'}${Math.abs(pct)} %)`); }} />; }
  return <G {...p} />;
}
function Raims({ seed, t0, now, live, done }: Pr) {
  const pos = useMemo(() => grapes(seed), [seed]), [n, setN] = useState(0), [bad, setBad] = useState(-1), over = useRef(false);
  const end = (k: number) => { if (over.current) return; over.current = true; const t = now() - t0; done(k === 12 ? -t : -1e6 + k * 1000, k === 12 ? secs(t) + ' s' : k + ' raïms'); };
  useEffect(() => { if (n < 12 && now() - t0 > 40000) end(n); });
  return <svg class="arena" viewBox="0 0 100 120">{pos.map((p, i) => i >= n && <g key={i} class={bad === i ? 'shake' : ''} onPointerDown={() => { if (i !== n) { setBad(i); setTimeout(() => setBad(-1), 250); live({ n, bad: i }, true); return; } setN(n + 1); live({ n: n + 1 }, true); if (n === 11) end(12); }}><circle cx={p.x} cy={p.y} r="8.5" fill={bad === i ? '#ff6b6b' : '#8fd45a'} stroke="#4f8a2b" /><text x={p.x} y={p.y + 2.8} text-anchor="middle" font-size="8" font-weight="800" fill="#14330a">{i + 1}</text></g>)}</svg>;
}
function Cava({ t0, now, live, done }: Pr) {
  const n = useRef(0), over = useRef(false), [, d] = useState(0), left = Math.max(0, 10000 - (now() - t0));
  useEffect(() => { if (!left && !over.current) { over.current = true; done(n.current, n.current + ' tocs'); } });
  return <button class="bottle" onPointerDown={() => { if (left) { n.current++; live({ n: n.current }); d((x) => x + 1); } }}><span style={{ transform: `rotate(${(n.current % 2 ? 1 : -1) * 7}deg)` }}>🍾</span><b>{n.current}</b><small>{(left / 1000).toFixed(1).replace('.', ',')} s</small></button>;
}
function Para({ t0, now, live, done }: Pr) {
  const [t, setT] = useState<number | null>(null), e = now() - t0;
  const stop = () => { if (t !== null) return; const v = now() - t0; setT(v); live({ stop: true }, true); done(-Math.abs(v - TARGET), secs(v) + ' s'); };
  useEffect(() => { if (t === null && e > 34500) stop(); });
  return <div class="stack mid"><div class="huge">{t !== null ? secs(t) : e < 4000 ? secs(e) : '??,??'}</div><button class="btn main stop" disabled={t !== null} onPointerDown={stop}>{t === null ? 'PARA!' : 'Parat'}</button></div>;
}
function Corks({ cs, t }: { cs: Cork[]; t: number }) { return <>{flying(cs, t).map((c) => { const p = at(c, t); return <g key={c.t} transform={`translate(${p.x} ${p.y}) rotate(${t * 220 + c.t * 90})`}><rect x={-c.r * 0.7} y={-c.r} width={c.r * 1.4} height={c.r * 2} rx={c.r * 0.5} fill="#d9a066" /><rect x={-c.r * 0.9} y={-c.r} width={c.r * 1.8} height={c.r * 0.8} rx={c.r * 0.35} fill="#ffcc33" /></g>; })}</>; }
function Esquiva({ seed, t0, now, live, done }: Pr) {
  const cs = useMemo(() => corks(seed), [seed]), me = useRef({ x: 50, y: 75 }), dead = useRef(false), svg = useRef<SVGSVGElement>(null), grab = useRef<{ px: number; py: number; x: number; y: number } | null>(null), [, d] = useState(0);
  useEffect(() => {
    let id = 0; const f = () => {
      const t = (now() - t0) / 1000;
      if (!dead.current) {
        const hit = flying(cs, t).some((c) => { const p = at(c, t); return Math.hypot(p.x - me.current.x, p.y - me.current.y) < c.r * 0.85 + R0 * 0.85; });
        if (hit || t > 60) { dead.current = true; live({ ...me.current, dead: true }, true); done(t * 1000, secs(t * 1000) + ' s'); } else live(me.current);
      }
      d((x) => x + 1); id = requestAnimationFrame(f);
    }; id = requestAnimationFrame(f); return () => cancelAnimationFrame(id);
  }, []);
  const pt = (e: PointerEvent) => { const b = svg.current!.getBoundingClientRect(); return { px: ((e.clientX - b.left) / b.width) * W, py: ((e.clientY - b.top) / b.height) * HH }; };
  return <svg ref={svg} class="arena" viewBox={`0 0 ${W} ${HH}`} onPointerDown={(e) => { (e.currentTarget as any).setPointerCapture(e.pointerId); grab.current = { ...pt(e), ...me.current }; }}
    onPointerMove={(e) => { const g = grab.current; if (!g || dead.current) return; const p = pt(e); me.current = { x: Math.max(R0, Math.min(W - R0, g.x + (p.px - g.px) * 1.2)), y: Math.max(R0, Math.min(HH - R0, g.y + (p.py - g.py) * 1.2)) }; }} onPointerUp={() => { grab.current = null; }}>
    <Corks cs={cs} t={(now() - t0) / 1000} /><text x={me.current.x} y={me.current.y + 3.4} font-size="9.5" text-anchor="middle">{dead.current ? '💥' : '🥂'}</text></svg>;
}
function Tempo({ seed, t0, now, live, done }: Pr) {
  // its own clock: the shared one may be corrected in the middle
  const beat = beatOf(seed), z = useRef(performance.now() + t0 - now()), taps = useRef<number[]>([]), lastB = useRef(-1), over = useRef(false), [, d] = useState(0), e = performance.now() - z.current, b = Math.floor(e / beat), ref = b < REF;
  useEffect(() => { let id = 0; const f = () => {
    const e = performance.now() - z.current, b = Math.floor(e / beat);
    if (b < REF && b !== lastB.current) { lastB.current = b; sfx.beat(); }
    if (e > (REF + TAPS - 0.45) * beat && !over.current) { over.current = true; const r = tempoErr(taps.current, beat); done(taps.current.length ? -r.err : -1e6, taps.current.length ? Math.round(r.err) + ' ms d\'error' : 'S\'ha adormit'); }
    d((x) => x + 1); id = requestAnimationFrame(f);
  }; id = requestAnimationFrame(f); return () => cancelAnimationFrame(id); }, []);
  const tap = () => { const e = performance.now() - z.current; if (e < (REF - 0.5) * beat || over.current) return; taps.current.push(Math.round(e)); live({ taps: taps.current }, true); };
  return <div class="stack mid"><b class="card">🙈 D'esquena a la pantalla!</b><button class={'drum' + (ref ? ' b' + (b % 2) : '')} onPointerDown={tap}><span>🥁</span><b>{ref ? b + 1 : `${taps.current.length} / ${TAPS}`}</b><small>{ref ? (b === REF - 1 ? 'Ara tu!' : 'Escolta el ritme') : 'Continua tu, al mateix ritme!'}</small></button></div>;
}
/** The screen: where every tap had to be and where it was, live. Height = early (up) or late (down). */
export function TempoChart({ s, ids, live }: { s: S; ids: Pid[]; live: Record<Pid, any> }) {
  const d = s.g!.d, play = s.g!.st === 'play', beat = beatOf(d.seed), [, dr] = useState(0);
  useEffect(() => { if (!play) return; let id = 0; const f = () => { dr((x) => x + 1); id = requestAnimationFrame(f); }; f(); return () => cancelAnimationFrame(id); }, [play]);
  const L = 150, RW = 870, H = 128, top = 34, N = REF + TAPS, X = (ms: number) => L + ((ms / beat + 0.6) / (N + 0.2)) * (RW - L), e = play ? Date.now() - d.at : 1e9, hgt = top + ids.length * H, col = (x: number) => (Math.abs(x) < beat * 0.07 ? '#5fe3a1' : Math.abs(x) < beat * 0.17 ? '#ffcc33' : '#ff6b6b'), Y = (x: number) => Math.max(-46, Math.min(46, (x / (beat / 2)) * 70));
  return <svg class="tempo" viewBox={`0 0 1000 ${hgt}`}>
    <rect x={X(-0.5 * beat)} y={top - 6} width={X((REF - 0.5) * beat) - X(-0.5 * beat)} height={hgt - top + 2} rx="12" fill="#ffffff" opacity=".05" />
    <text x={(X(0) + X((REF - 1) * beat)) / 2} y="18" class="lab">👂 El ritme</text><text x={(X(REF * beat) + X((N - 1) * beat)) / 2} y="18" class="lab">🥁 De memòria</text>
    {ids.map((id, i) => { const p = pl(s, id), res = d.res[id], y = top + i * H + H / 2 - 4, taps: number[] = live[id]?.taps ?? [], r = tempoErr(taps, beat), c = s.teams[p?.team ?? 0]?.color, f = p && p.fv ? faceOf(p.id, p.fv) : undefined;
      const pts = taps.map((t) => { const k = Math.max(0, Math.min(TAPS - 1, Math.round(t / beat) - REF)), er = t - (REF + k) * beat; return { x: X(t), y: y + Y(er), er }; }), seen = r.m.filter((v): v is number => v !== null), avg = seen.length ? seen.reduce((a, b) => a + Math.abs(b), 0) / seen.length : 0;
      return <g key={id}><rect x={X(-0.5 * beat)} y={y - 54} width={RW - X(-0.5 * beat) + 4} height="108" rx="12" fill="none" stroke={c} opacity=".45" />
        <rect x={X((REF - 0.5) * beat)} y={y - 10} width={RW - X((REF - 0.5) * beat) + 4} height="20" fill="#5fe3a1" opacity=".16" />
        {f ? <image href={f} x="6" y={y - 48} width="64" height="66" /> : <text x="38" y={y} font-size="44" text-anchor="middle">{p?.emoji}</text>}<text x="4" y={y + 40} fill={c} font-size="20" font-weight="800">{p?.name}</text>
        <text x="108" y={y - 34} class="tiny">abans</text><text x="108" y={y + 48} class="tiny">tard</text>
        {Array.from({ length: N }, (_, k) => { const ref = k < REF, on = e >= k * beat, hot = on && e < k * beat + 160; return <g key={k}><line x1={X(k * beat)} x2={X(k * beat)} y1={y - 48} y2={y + 48} stroke={ref ? '#fff' : '#b9aee0'} stroke-width={ref && hot ? 7 : ref ? 3 : 1.5} stroke-dasharray={ref ? '' : '4 5'} opacity={on ? 0.9 : 0.28} />{ref ? <circle cx={X(k * beat)} cy={y} r={hot ? 13 : 7} fill={on ? '#fff' : '#6a5b9a'} /> : <circle cx={X(k * beat)} cy={y} r="6" fill="none" stroke="#b9aee0" stroke-width="2" opacity={on ? 1 : 0.4} />}</g>; })}
        {pts.length > 1 && <polyline points={pts.map((q) => q.x + ',' + q.y).join(' ')} fill="none" stroke={c} stroke-width="3" stroke-linejoin="round" opacity=".7" />}
        {pts.map((q, k) => <g key={k}><circle class="ping" cx={q.x} cy={q.y} r="9" fill="none" stroke={col(q.er)} stroke-width="3" /><circle cx={q.x} cy={q.y} r="8.5" fill={col(q.er)} stroke="#120d24" stroke-width="2" /></g>)}
        <text x="996" y={y + 4} text-anchor="end" fill={seen.length ? '#fff' : '#6a5b9a'} font-size="30" font-weight="900">{res ? (seen.length ? Math.round(r.err) : '—') : seen.length ? '±' + Math.round(avg) : '·'}</text><text x="996" y={y + 24} class="tiny" text-anchor="end">{res ? 'ms d\'error' : 'ms'}</text></g>; })}
    {play && e > -beat / 2 && e < (N - 0.4) * beat && <line x1={X(e)} x2={X(e)} y1={top - 8} y2={hgt - 4} stroke="#ffcc33" stroke-width="4" stroke-linecap="round" class="head" />}
  </svg>;
}

/** What the screen shows of one champion. */
export function Watch({ s, pid, l, now }: { s: S; pid: Pid; l: any; now: () => number }) {
  const d = s.g!.d, p = pl(s, pid), res = d.res[pid], cs = useMemo(() => corks(d.seed), [d.seed]), [, dr] = useState(0), e = now() - d.at, live = s.g!.st === 'play';
  // result: the best one is circled (all of them, if they tie)
  const top = Math.max(...Object.values(d.res as Record<Pid, { score: number }>).map((x) => x.score)), win = !live && !!res && res.score === top, er = d.game === 'mida' && !live && res ? /\((.)(\d+) %\)/.exec(res.txt) : null, clav = d.game === 'mida' && !live && res && !er;
  useEffect(() => { if (!live) return; let id = 0; const f = () => { dr((x) => x + 1); id = requestAnimationFrame(f); }; f(); return () => cancelAnimationFrame(id); }, [live]);
  const n = l?.n ?? 0, bar = (v: number, big: string, view: any) => <div class="wrow"><div class="wbar"><div><i style={{ height: Math.min(100, v * 100) + '%' }} /></div><b>{big}</b></div><div class="mirror">{view}</div></div>;
  const pos = useMemo(() => grapes(d.seed), [d.seed]), busy = live && !res && e > 0;
  return (
    <div class={'card watch' + (win ? ' win' : live ? '' : ' lose')} style={tcol(s, p?.team)}>
      {win && <span class="crown">🏆 Guanya!</span>}
      <h3><Face p={p} big /> {p?.name}</h3>
      {d.game === 'raims' && bar(n / 12, '🍇 ' + n + '/12', <svg viewBox="0 0 100 120">{pos.map((p, i) => i >= n && <g key={i} class={l?.bad === i ? 'shake' : ''}><circle cx={p.x} cy={p.y} r="8.5" fill={l?.bad === i ? '#ff6b6b' : i === n ? '#c9f58f' : '#8fd45a'} stroke="#4f8a2b" /><text x={p.x} y={p.y + 2.8} text-anchor="middle" font-size="8" font-weight="800" fill="#14330a">{i + 1}</text></g>)}</svg>)}
      {d.game === 'cava' && bar(n / 120, '🍾 ' + n, <div class={'mbottle' + (busy && n ? ' on' : '')}><span>🍾</span>{busy && n > 0 && <em key={n}>💦</em>}<b>{n}</b></div>)}
      {d.game === 'para' && <div class="huge">{l?.stop ? '✋' : e < 0 ? '0,00' : e < 4000 ? secs(e) : '⏳'}</div>}
      {d.game === 'esquiva' && <svg class="arena" viewBox={`0 0 ${W} ${HH}`}>{live && !res && <Corks cs={cs} t={Math.max(0, e / 1000)} />}<g style={{ transform: `translate(${l?.x ?? 50}px, ${l?.y ?? 75}px)`, transition: 'transform .33s linear' }}><text y="3.4" font-size="9.5" text-anchor="middle">{l?.dead || res ? '💥' : '🥂'}</text></g></svg>}
      {d.game === 'mida' && <MidaWatch id={d.pair} cm={l?.cm} end={!live} />}
      {er || clav ? <div class="err"><strong>{er ? er[1] + er[2] + ' %' : '🎯 Clavat!'}</strong>{er && <span>{er[1] === '+' ? 'Massa gran' : 'Massa petit'}: {res.txt.replace(/ \(.*/, '')}</span>}</div> : <b class="res">{res ? ((d.game === 'para' || d.game === 'mida') && live ? 'Parat!' : res.txt) : live ? ' ' : 'No ha acabat'}</b>}
    </div>
  );
}
export { unlock };
