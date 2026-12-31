import { REF, TAPS } from './engine';
/** Taps (ms from the first reference beat) against where they should be. Each target keeps its closest tap; the ones missing or left over cost half a beat. */
export function tempoErr(taps: number[], beat: number) {
  const m: (number | null)[] = Array(TAPS).fill(null); let extra = 0;
  for (const t of taps) { const k = Math.max(0, Math.min(TAPS - 1, Math.round(t / beat) - REF)), e = t - (REF + k) * beat; if (m[k] === null) m[k] = e; else { extra++; if (Math.abs(e) < Math.abs(m[k]!)) m[k] = e; } }
  return { m, err: (m.reduce<number>((a, e) => a + Math.min(beat / 2, e === null ? beat / 2 : Math.abs(e)), 0) + (extra * beat) / 2) / TAPS };
}
