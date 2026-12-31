// Stage and controls of «Qui la té més gran?» (from som-joves).
import { useEffect, useRef, useState } from 'preact/hooks';
import { ART, artLen, type Art } from './MidaArt';
import { MH, MW, midaLayout } from './midaLayout';
import { midaQ, type MidaQ, type MidaThing } from './mida';
export const box = (a: Art) => ({ w: a.w, h: a.h, len: artLen(a) });

/** Size arrow along the measured segment (stage px). */
function Dim({ a, k, cls }: { a: Art; k: number; cls: string }) {
  const [x0, y0, x1, y1] = a.m, v = x0 === x1;
  // the arrow keeps a constant distance to the drawing whatever its size
  const off = 9;
  const X0 = v ? (x0 > a.w ? a.w * k + off : x0 * k) : x0 * k, X1 = v ? X0 : x1 * k, Y0 = v ? y0 * k : -off, Y1 = v ? y1 * k : -off;
  const t = 5;
  return (
    <g class={'mida-dim ' + cls}>
      <line x1={X0} y1={Y0} x2={X1} y2={Y1} />
      {v ? <><line x1={X0 - t} y1={Y0} x2={X0 + t} y2={Y0} /><line x1={X0 - t} y1={Y1} x2={X0 + t} y2={Y1} /></>
        : <><line x1={X0} y1={Y0 - t} x2={X0} y2={Y0 + t} /><line x1={X1} y1={Y0 - t} x2={X1} y2={Y0 + t} /></>}
    </g>
  );
}

export function Stage({ q, zoom, k: baseK, setK, locked, guessK: baseGuess }: { q: MidaQ; zoom: number; k: number; setK: (f: (k: number) => number) => void; locked: boolean; guessK: number | null }) {
  const ra = ART[q.ref.art], ta = ART[q.target.art], real = midaLayout(q, box(ra), box(ta)).kReal;
  // after locking, keep the player's size in view too (unless it's huge: then it runs off the screen)
  const L = midaLayout(q, box(ra), box(ta), baseGuess === null ? baseK : Math.max(baseK, Math.min(baseGuess, real * 2.5)), zoom);
  const k = baseK * L.z, kRef = L.kRef * L.z, guessK = baseGuess === null ? null : baseGuess * L.z;
  const svg = useRef<SVGSVGElement>(null);
  const drag = useRef<number | null>(null);
  const stack = q.layout === 'stack', ext = stack ? ta.w : ta.h;
  const pos = (e: PointerEvent) => { const b = svg.current!.getBoundingClientRect(); return stack ? ((e.clientX - b.left) / b.width) * MW : -((e.clientY - b.top) / b.height) * MH; };
  // the edge follows the finger 1:1; once the camera is zooming out, the same gesture multiplies the size instead
  const move = (d: number) => setK((v) => (midaLayout(q, box(ra), box(ta), v).fit < 1 ? v * Math.exp(d / 110) : v + d / (ext * zoom)));
  // finger past the edge of the scene (no room left to drag): it keeps growing by itself while held there
  const grow = useRef(0);
  const edge = (p: number) => {
    const out = stack ? p > MW - 4 : p > -8;
    if (out && !grow.current) grow.current = window.setInterval(() => setK((v) => v * 1.025), 40);
    if (!out && grow.current) { clearInterval(grow.current); grow.current = 0; }
  };
  const drop = () => { drag.current = null; clearInterval(grow.current); grow.current = 0; };
  useEffect(() => { if (locked) drop(); return drop; }, [locked]);
  const at = (a: Art, kk: number, o: { x: number; y: number }) => `translate(${stack ? o.x : o.x - (a.w * kk) / 2} ${o.y - a.h * kk})`;
  const lim = (v: number, hi: number) => Math.min(hi - 18, Math.max(18, v)); // zoomed in, the handle stays on screen
  const hx = stack ? L.tgt.x + ta.w * k : L.tgt.x + ta.w * k * ((ta.hx ?? 0.5) - 0.5), hy = stack ? L.tgt.y - (ta.h * k) / 2 : L.tgt.y - ta.h * k - (ta.m[1] === ta.m[3] ? 28 : 0);
  return (
    <svg ref={svg} viewBox={`0 0 ${MW} ${MH}`} class={'mida-stage' + (locked ? '' : ' live')} role="img" aria-label={`${q.ref.name} i ${q.target.name}`}
      onPointerDown={(e) => { if (locked) return; (e.currentTarget as any).setPointerCapture?.(e.pointerId); drag.current = pos(e); }}
      onPointerMove={(e) => { if (locked || drag.current === null) return; const p = pos(e); move(p - drag.current); drag.current = p; edge(p); }}
      onPointerUp={drop} onPointerCancel={drop}>
      <defs><pattern id="mida-grid" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="#ffffff0d" /></pattern></defs>
      <rect width={MW} height={MH} fill="url(#mida-grid)" />
      <line x1={8} x2={MW - 8} y1={L.tgt.y + 1} y2={L.tgt.y + 1} class="mida-ground" />
      {stack && <line x1={8} x2={MW - 8} y1={L.ref.y + 1} y2={L.ref.y + 1} class="mida-ground" />}
      <g transform={at(ra, kRef, L.ref)}><g transform={`scale(${kRef})`}>{ra.draw(q.ref.who, null)}</g><Dim a={ra} k={kRef} cls="ref" /></g>
      <g transform={at(ta, k, L.tgt)}><g transform={`scale(${k})`}>{ta.draw(q.target.who, null)}</g><Dim a={ta} k={k} cls={guessK === null ? 'tgt' : 'ok'} /></g>
      {guessK !== null && baseGuess! < real * 2.6 && (stack
        ? <><line x1={L.tgt.x + ta.w * guessK} x2={L.tgt.x + ta.w * guessK} y1={MH / 2 + 12} y2={L.tgt.y} class="mida-guess" /><text x={L.tgt.x + ta.w * guessK} y={MH / 2 + 8} class="mida-gl" text-anchor={ta.w * guessK > MW - 60 ? 'end' : 'middle'}>tu</text></>
        : <rect x={L.tgt.x - (ta.w * guessK) / 2} y={L.tgt.y - ta.h * guessK} width={ta.w * guessK} height={ta.h * guessK} rx={4} class="mida-guess" />)}
      {!locked && <g transform={`translate(${lim(hx, MW)} ${lim(hy, MH)})`} class="mida-handle"><circle r={13} /><path d={stack ? 'M-6 0H6M-6 0l4-4M-6 0l4 4M6 0l-4-4M6 0l-4 4' : 'M0-6V6M0-6l-4 4M0-6l4 4M0 6l-4-4M0 6l4-4'} /></g>}
    </svg>
  );
}


const Tag = ({ t, cls }: { t: MidaThing; cls: string }) => <div class={'mida-tag ' + cls}><b>{t.name}</b><small>{t.dim}{cls === 'ref' ? ' · a escala' : ' · ajusta-ho'}</small></div>;
export const Tags = ({ q }: { q: MidaQ }) => <div class="mida-tags"><Tag t={q.ref} cls="ref" /><Tag t={q.target} cls="tgt" /></div>;
const useQ = (id: string) => { const q = midaQ(id), L = midaLayout(q, box(ART[q.ref.art]), box(ART[q.target.art])); return { q, L, cm: (k: number) => (k / L.kReal) * q.target.cm, k: (cm: number) => (cm / q.target.cm) * L.kReal }; };
/** The champion's phone. */
export function MidaPlay({ id, left, onLive, onLock }: { id: string; left: number; onLive: (cm: number) => void; onLock: (cm: number) => void }) {
  const { q, L, cm } = useQ(id), ta = ART[q.target.art], [k, setK] = useState(L.kStart), [zoom, setZoom] = useState(1), done = useRef(false);
  const lock = () => { if (done.current) return; done.current = true; onLock(cm(k)); };
  useEffect(() => { onLive(cm(k)); }, [k]); useEffect(() => { if (left <= 0) lock(); });
  return <div class="stack"><Tags q={q} /><div class="mida-wrap"><Stage q={q} zoom={zoom} k={k} setK={(f) => setK((v) => Math.max(2 / Math.max(ta.w, ta.h), f(v)))} locked={false} guessK={null} />
    <div class="mida-zoom"><button type="button" aria-label="Allunya" onClick={() => setZoom((z) => Math.max(0.2, z / 1.6))}>−</button><button type="button" aria-label="Apropa" onClick={() => setZoom((z) => Math.min(60, z * 1.6))}>+</button></div></div>
    <button class="btn main xl" onClick={lock}>🔒 Bloquejar ({Math.max(0, Math.ceil(left / 1000))} s)</button></div>;
}
/** The same scene on the screen: live, or with the real size and the guess once revealed. */
export function MidaWatch({ id, cm, end }: { id: string; cm?: number; end: boolean }) {
  const { q, L, k } = useQ(id); return <Stage q={q} zoom={1} k={end ? L.kReal : cm ? k(cm) : L.kStart} setK={() => {}} locked guessK={end && cm ? k(cm) : null} />;
}
