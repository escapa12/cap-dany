// Voice notes. Everything travels as 16 kHz mono µ-law (8 bits): ~16 KB per second, and it plays the same on iPhone and
// Android, whatever format each one records in.
export const RATE = 16000;
let ctx: AudioContext | null = null;
const session = (t: string) => { try { const s = (navigator as any).audioSession; if (s && s.type !== t) s.type = t; } catch { /* old browsers */ } };
/** Call inside a click: phones only let sound start from a tap. */
export function unlock(): AudioContext {
  session('playback');
  if (!ctx || ctx.state === 'closed') ctx = new ((window as any).AudioContext || (window as any).webkitAudioContext)() as AudioContext;
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
  return ctx;
}
export const context = () => ctx;
export const running = () => ctx?.state === 'running';

export interface Rec { stop(): void; done: Promise<Float32Array> }
export async function record(maxMs: number, onLevel: (v: number) => void): Promise<Rec> {
  const ac = unlock(); session('play-and-record');
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: true, autoGainControl: true } });
  const mr = new MediaRecorder(stream), parts: Blob[] = [];
  const src = ac.createMediaStreamSource(stream), an = ac.createAnalyser(), buf = new Uint8Array(256); an.fftSize = 256; src.connect(an);
  const lv = setInterval(() => { an.getByteTimeDomainData(buf); let m = 0; for (const b of buf) m = Math.max(m, Math.abs(b - 128)); onLevel(Math.min(1, m / 90)); }, 80);
  mr.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); };
  const stop = () => { if (mr.state !== 'inactive') mr.stop(); };
  const to = setTimeout(stop, maxMs);
  const done = new Promise<Float32Array>((ok, ko) => {
    mr.onstop = async () => {
      clearTimeout(to); clearInterval(lv); src.disconnect(); stream.getTracks().forEach((t) => t.stop()); session('playback');
      try { ok(clean(await ac.decodeAudioData(await new Blob(parts, { type: mr.mimeType }).arrayBuffer()), maxMs)); } catch (e) { ko(e); }
    };
  });
  done.catch(() => {});
  mr.start(); return { stop, done };
}
function clean(b: AudioBuffer, maxMs: number): Float32Array {
  const a = b.getChannelData(0), k = b.sampleRate / RATE, n = Math.min(Math.floor(a.length / k), (RATE * maxMs) / 1000), o = new Float32Array(n);
  let top = 0;
  for (let i = 0; i < n; i++) { const p = Math.floor(i * k), q = Math.max(p + 1, Math.floor((i + 1) * k)); let v = 0; for (let j = p; j < q; j++) v += a[j] ?? 0; o[i] = v / (q - p); top = Math.max(top, Math.abs(o[i])); }
  if (top < 0.01) throw new Error('silenci');
  for (let i = 0; i < n; i++) o[i] *= 0.95 / top;
  return o;
}
export const reversed = (a: Float32Array) => Float32Array.from(a).reverse();
/** Plays and resolves at the end. */
export function play(a: Float32Array): { stop(): void; end: Promise<void> } {
  const ac = unlock(), b = ac.createBuffer(1, a.length, RATE), s = ac.createBufferSource();
  b.getChannelData(0).set(a); s.buffer = b; s.connect(ac.destination); s.start();
  return { stop: () => { try { s.stop(); } catch { /* */ } }, end: new Promise((r) => { s.onended = () => r(); }) };
}

// ── µ-law + base64 ──
export function encode(a: Float32Array): string {
  let s = '';
  for (let i = 0; i < a.length; i++) { const v = Math.max(-1, Math.min(1, a[i])), y = Math.sign(v) * Math.log1p(255 * Math.abs(v)) / Math.log(256); s += String.fromCharCode(Math.round((y + 1) * 127.5)); }
  return btoa(s);
}
export function decode(t: string): Float32Array {
  const s = atob(t), o = new Float32Array(s.length);
  for (let i = 0; i < s.length; i++) { const y = s.charCodeAt(i) / 127.5 - 1; o[i] = Math.sign(y) * (Math.pow(256, Math.abs(y)) - 1) / 255; }
  return o;
}

// ── sound effects (made here, no files) ──
function tone(f: number, at: number, len: number, type: OscillatorType = 'triangle', vol = 0.18, to?: number) {
  if (!ctx || ctx.state !== 'running') return; const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + len);
}
export const sfx = {
  tick: () => tone(1100, 0, 0.05, 'square', 0.06),
  ok: () => { tone(660, 0, 0.12); tone(990, 0.09, 0.2); },
  pass: () => tone(300, 0, 0.12),
  bomb: () => { tone(220, 0, 0.9, 'sawtooth', 0.35, 30); tone(90, 0, 0.9, 'square', 0.25, 25); },
  end: () => { tone(440, 0, 0.5, 'sawtooth', 0.2, 220); tone(330, 0.1, 0.6, 'sawtooth', 0.2, 165); },
  reveal: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.09, 0.35)),
  go: () => tone(880, 0, 0.5, 'square', 0.15),
  beat: () => tone(1500, 0, 0.06, 'square', 0.25),
};
