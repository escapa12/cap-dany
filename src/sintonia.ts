// The lounge tune of the shared screen, made note by note. Not in the page: public/music/sintonia.mp3 is this, rendered once
// (too slow to do every time). To change it, edit here, call lounge() in a browser and save the result as mp3.
const RATE = 32000, BPM = 112, BEAT = 60 / BPM, BARS = 32;
const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);
// chords: bass note, then the hand. 32 bars, AABA like the old ones.
const C: Record<string, number[]> = { C: [36, 64, 67, 69, 74], A: [33, 61, 67, 71, 76], D: [38, 60, 65, 69, 76], G: [31, 59, 65, 69, 76], E: [40, 62, 67, 71, 74], F: [41, 60, 64, 67, 69], Fm: [41, 60, 62, 65, 68], D7: [38, 60, 66, 69, 76] };
const A1 = ['C', 'A', 'D', 'G', 'E', 'A', 'D G', 'C'], B = ['F', 'Fm', 'E', 'A', 'D7', 'D7', 'D', 'G'], FORM = [...A1, ...A1, ...B, ...A1];
// melody: eight swung quavers per bar, 0 = rest
const M1 = [[76, 79, 0, 81, 0, 79, 76, 0], [73, 0, 76, 79, 0, 0, 0, 0], [77, 81, 0, 84, 0, 81, 77, 0], [74, 0, 77, 83, 0, 0, 0, 0], [79, 0, 83, 0, 79, 76, 0, 74], [73, 76, 0, 79, 0, 82, 81, 0], [77, 0, 81, 0, 79, 77, 74, 71], [72, 0, 76, 0, 84, 0, 0, 0]];
const M2 = [...M1.slice(0, 6), [81, 0, 77, 0, 74, 77, 79, 83], [84, 0, 79, 0, 72, 0, 0, 0]];
const MB = [[81, 0, 0, 84, 0, 81, 0, 77], [80, 0, 0, 84, 0, 80, 0, 77], [79, 0, 0, 83, 0, 79, 0, 76], [79, 0, 76, 0, 73, 0, 76, 0], [78, 0, 81, 0, 84, 0, 81, 0], [78, 0, 0, 0, 76, 0, 74, 0], [77, 0, 81, 0, 84, 0, 86, 0], [83, 0, 79, 0, 77, 0, 74, 0]];
const TUNE = [...M1, ...M2, ...MB, ...M2];
export async function lounge(): Promise<AudioBuffer> {
  const len = BARS * 4 * BEAT, ac = new OfflineAudioContext(2, Math.ceil((len + 2.5) * RATE), RATE), out = ac.createGain(); out.connect(ac.destination);
  const noise = ac.createBuffer(1, RATE, RATE), nd = noise.getChannelData(0); let z = 7; for (let i = 0; i < nd.length; i++) { z = (z * 16807) % 2147483647; nd[i] = (z / 1073741823.5) - 1; }
  const at = (bar: number, q: number) => (bar * 4 + Math.floor(q / 2) + (q % 2 ? 0.64 : 0)) * BEAT; // swing
  const osc = (f: number, t: number, d: number, v: number, type: OscillatorType = 'sine', pan = 0, a = 0.004) => { const o = ac.createOscillator(), g = ac.createGain(), p = ac.createStereoPanner(); o.type = type; o.frequency.value = f; p.pan.value = pan; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0005, t + d); o.connect(g).connect(p).connect(out); o.start(t); o.stop(t + d + 0.02); return o; };
  const hiss = (t: number, d: number, v: number, type: BiquadFilterType, f: number, pan = 0) => { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(), p = ac.createStereoPanner(); s.buffer = noise; b.type = type; b.frequency.value = f; p.pan.value = pan; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0005, t + d); s.connect(b).connect(g).connect(p).connect(out); s.start(t, (t * 0.37) % 0.6); s.stop(t + d + 0.02); };
  FORM.forEach((cell, bar) => {
    const cs = cell.split(' ').map((k) => C[k]), next = C[FORM[(bar + 1) % BARS].split(' ')[0]][0], [c1, c2 = c1] = cs;
    // walking bass
    const walk = cs.length > 1 ? [c1[0], c1[0] + 7, c2[0], next + (next > c2[0] ? -1 : 1)] : [c1[0], c1[0] + 4 - (cell === 'D' || cell === 'E' || cell === 'Fm' ? 1 : 0), c1[0] + 7, next + (next > c1[0] ? -1 : 1)];
    walk.forEach((n, i) => { osc(hz(n), at(bar, i * 2), 0.5, 0.3, 'triangle', 0, 0.01); osc(hz(n + 12), at(bar, i * 2), 0.25, 0.05); });
    // electric piano, off the beat
    for (const [q, c] of [[3, c1], [6, c2]] as const) c.slice(1).forEach((n, i) => { osc(hz(n), at(bar, q), 0.7, 0.045, 'sine', -0.35 + i * 0.05, 0.008); osc(hz(n) * 2, at(bar, q), 0.35, 0.016, 'sine', -0.35); });
    // brushes and finger snaps
    for (let q = 0; q < 8; q++) hiss(at(bar, q), q % 2 ? 0.05 : 0.09, q % 2 ? 0.035 : 0.05, 'highpass', 6500, 0.3);
    for (const q of [2, 6]) { hiss(at(bar, q), 0.09, 0.22, 'bandpass', 2100, 0.15); }
    for (const q of [0, 4]) { const t = at(bar, q), o = osc(120, t, 0.2, 0.3); o.frequency.exponentialRampToValueAtTime(45, t + 0.12); }
    // marimba; the last time round, a bell above
    TUNE[bar].forEach((n, q) => { if (!n) return; const t = at(bar, q); osc(hz(n), t, 0.55, 0.17, 'sine', 0.2); osc(hz(n) * 4, t, 0.12, 0.05, 'sine', 0.2); osc(hz(n) * 10, t, 0.04, 0.02, 'sine', 0.2); if (bar >= 24) osc(hz(n + 12), t, 0.9, 0.03, 'sine', -0.2); });
  });
  const b = await ac.startRendering(), n = Math.round(len * RATE), o = new AudioBuffer({ numberOfChannels: 2, length: n, sampleRate: RATE });
  // what rings after the last bar goes on top of the first, so the loop has no seam
  for (const ch of [0, 1]) { const x = b.getChannelData(ch), y = o.getChannelData(ch); y.set(x.subarray(0, n)); for (let i = n; i < x.length; i++) y[i - n] += x[i]; let top = 0; for (const v of y) top = Math.max(top, Math.abs(v)); if (top > 0.95) for (let i = 0; i < n; i++) y[i] *= 0.95 / top; }
  return o;
}
