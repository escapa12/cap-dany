// The five live tests. The champion plays on the phone and reports ~3 times a second; the screen draws it.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { S, Pid } from './types';
import { duelDef, LEAD } from './engine';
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
export function tempoScore(taps: number[], beat: number) { const iv = taps.slice(1).map((t, i) => Math.abs(t - taps[i] - beat)); return iv.reduce((a, b) => a + b, 0) / iv.length; }
export const beatOf = (seed: number) => 60000 / (75 + (seed % 51));

export function Count({ at: t0, now }: { at: number; now: () => number }) {
  useTick(100); const s = Math.ceil((t0 - now()) / 1000);
  return <div class="count" key={s}>{s > 3 ? '👀' : s > 0 ? s : 'Va!'}</div>;
}
interface Pr { seed: number; t0: number; now: () => number; live: (d: any, force?: boolean) => void; done: (score: number, txt: string) => void }
export function Play({ game, pair, ...p }: { game: string; pair?: string } & Pr) {
  useTick(100); const G = { raims: Raims, cava: Cava, para: Para, esquiva: Esquiva, tempo: Tempo }[game]!;
  if (p.now() < p.t0) return <div class="stack mid"><p>{duelDef(game).how}</p><Count at={p.t0} now={p.now} /></div>;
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
  const beat = beatOf(seed), taps = useRef<number[]>([]), lastB = useRef(-1), over = useRef(false), [, d] = useState(0), e = now() - t0, b = Math.floor(e / beat);
  useEffect(() => { if (b < 4 && b !== lastB.current) { lastB.current = b; sfx.beat(); } if (e > 24000 && !over.current) { over.current = true; done(-1e6, 'S\'ha perdut'); } });
  const tap = () => { if (b < 3 || over.current) return; taps.current.push(performance.now()); const n = taps.current.length; live({ n }, true); if (n === 8) { over.current = true; const err = tempoScore(taps.current, beat); done(-err, Math.round(err) + ' ms d\'error'); } d((x) => x + 1); };
  return <button class={'drum' + (b < 4 ? ' b' + (b % 2) : '')} onPointerDown={tap}><span>🥁</span><b>{b < 4 ? b + 1 : taps.current.length + ' / 8'}</b><small>{b < 4 ? 'Escolta i mira' : 'Continua tu!'}</small></button>;
}

/** What the screen shows of one champion. */
export function Watch({ s, pid, l, now }: { s: S; pid: Pid; l: any; now: () => number }) {
  const d = s.g!.d, p = pl(s, pid), res = d.res[pid], cs = useMemo(() => corks(d.seed), [d.seed]), [, dr] = useState(0), e = now() - d.at, live = s.g!.st === 'play';
  useEffect(() => { if (!live) return; let id = 0; const f = () => { dr((x) => x + 1); id = requestAnimationFrame(f); }; f(); return () => cancelAnimationFrame(id); }, [live]);
  const n = l?.n ?? 0, bar = (v: number, big: string, view: any) => <div class="wrow"><div class="wbar"><div><i style={{ height: Math.min(100, v * 100) + '%' }} /></div><b>{big}</b></div><div class="mirror">{view}</div></div>;
  const pos = useMemo(() => grapes(d.seed), [d.seed]), beat = beatOf(d.seed), b = Math.floor(e / beat), busy = live && !res && e > 0;
  return (
    <div class="card watch" style={tcol(s, p?.team)}>
      <h3><Face p={p} big /> {p?.name}</h3>
      {d.game === 'raims' && bar(n / 12, '🍇 ' + n + '/12', <svg viewBox="0 0 100 120">{pos.map((p, i) => i >= n && <g key={i} class={l?.bad === i ? 'shake' : ''}><circle cx={p.x} cy={p.y} r="8.5" fill={l?.bad === i ? '#ff6b6b' : i === n ? '#c9f58f' : '#8fd45a'} stroke="#4f8a2b" /><text x={p.x} y={p.y + 2.8} text-anchor="middle" font-size="8" font-weight="800" fill="#14330a">{i + 1}</text></g>)}</svg>)}
      {d.game === 'cava' && bar(n / 120, '🍾 ' + n, <div class={'mbottle' + (busy && n ? ' on' : '')}><span>🍾</span>{busy && n > 0 && <em key={n}>💦</em>}<b>{n}</b></div>)}
      {d.game === 'tempo' && bar(n / 8, '🥁 ' + n + '/8', <div class={'mdrum' + (busy && b < 4 ? ' b' + (b % 2) : '')}><span key={n} class={n && busy ? 'hit' : ''}>🥁</span><b>{busy && b < 4 ? b + 1 : n}</b></div>)}
      {d.game === 'para' && <div class="huge">{l?.stop ? '✋' : e < 0 ? '0,00' : e < 4000 ? secs(e) : '⏳'}</div>}
      {d.game === 'esquiva' && <svg class="arena" viewBox={`0 0 ${W} ${HH}`}>{live && !res && <Corks cs={cs} t={Math.max(0, e / 1000)} />}<g style={{ transform: `translate(${l?.x ?? 50}px, ${l?.y ?? 75}px)`, transition: 'transform .33s linear' }}><text y="3.4" font-size="9.5" text-anchor="middle">{l?.dead || res ? '💥' : '🥂'}</text></g></svg>}
      {d.game === 'mida' && <MidaWatch id={d.pair} cm={l?.cm} end={!live} />}
      <b class="res">{res ? ((d.game === 'para' || d.game === 'mida') && live ? 'Parat!' : res.txt) : live ? ' ' : 'No ha acabat'}</b>
    </div>
  );
}
export { LEAD, unlock };
